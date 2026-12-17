import pg from 'pg';
import { conflicto } from '../errors.js';

// Tipos de PostgreSQL → los mismos que usa MemoryStore (fechas ISO, DATE como 'AAAA-MM-DD', números JS).
pg.types.setTypeParser(1082, (v) => v); // date
pg.types.setTypeParser(1184, (v) => new Date(v).toISOString()); // timestamptz
pg.types.setTypeParser(1114, (v) => new Date(`${v}Z`).toISOString()); // timestamp
pg.types.setTypeParser(1700, (v) => Number(v)); // numeric
pg.types.setTypeParser(20, (v) => Number(v)); // bigint

// Excepciones a la conversión automática (siglas)
const ALIAS = { codigoUCO: 'codigo_uco' };
const ALIAS_INV = Object.fromEntries(Object.entries(ALIAS).map(([k, v]) => [v, k]));
const aSnake = (s) => ALIAS[s] ?? s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const aCamel = (s) => ALIAS_INV[s] ?? s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
const ident = (s) => {
  const n = aSnake(s);
  if (!/^[a-z_][a-z0-9_]*$/.test(n)) throw new Error(`Identificador no válido: ${s}`);
  return `"${n}"`;
};
const fila = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [aCamel(k), v]));
const valor = (v) => (v instanceof Date ? v.toISOString() : v);

// Implementa el contrato de MemoryStore sobre PostgreSQL (Supabase). Todas las consultas están parametrizadas.
export class PgStore {
  constructor(connectionString) {
    this.pool = new pg.Pool({ connectionString, ssl: { rejectUnauthorized: false }, max: 10 });
  }

  #donde(where, desde = 1) {
    const partes = [];
    const params = [];
    for (const [k, v] of Object.entries(where)) {
      if (Array.isArray(v)) {
        params.push(v);
        partes.push(`${ident(k)} = ANY($${desde + params.length - 1})`);
      } else if (v === null) {
        partes.push(`${ident(k)} IS NULL`);
      } else {
        params.push(valor(v));
        partes.push(`${ident(k)} = $${desde + params.length - 1}`);
      }
    }
    return { sql: partes.length ? `WHERE ${partes.join(' AND ')}` : '', params };
  }

  async #consulta(sql, params) {
    try {
      return await this.pool.query(sql, params);
    } catch (e) {
      // Restricción EXCLUDE de `reservas`: dos reservas confirmadas solapadas (RF-06)
      if (e.code === '23P01') throw conflicto('FRANJA_NO_DISPONIBLE', 'La franja solicitada ya está ocupada');
      throw e;
    }
  }

  async crear(tabla, datos) {
    const entradas = Object.entries(datos).filter(([, v]) => v !== undefined);
    const cols = entradas.map(([k]) => ident(k)).join(', ');
    const marcas = entradas.map((_, i) => `$${i + 1}`).join(', ');
    const sql = entradas.length ? `INSERT INTO ${ident(tabla)} (${cols}) VALUES (${marcas}) RETURNING *` : `INSERT INTO ${ident(tabla)} DEFAULT VALUES RETURNING *`;
    const r = await this.#consulta(sql, entradas.map(([, v]) => valor(v)));
    return fila(r.rows[0]);
  }

  async porId(tabla, id) {
    const r = await this.#consulta(`SELECT * FROM ${ident(tabla)} WHERE id = $1`, [Number(id)]);
    return r.rows[0] ? fila(r.rows[0]) : null;
  }

  async buscarUno(tabla, where) {
    return (await this.buscar(tabla, where, { limite: 1 }))[0] ?? null;
  }

  async buscar(tabla, where = {}, { orden, desc = false, limite } = {}) {
    const { sql: w, params } = this.#donde(where);
    const o = orden ? ` ORDER BY ${ident(orden)} ${desc ? 'DESC' : 'ASC'}` : '';
    const l = limite ? ` LIMIT ${Number(limite)}` : '';
    const r = await this.#consulta(`SELECT * FROM ${ident(tabla)} ${w}${o}${l}`, params);
    return r.rows.map(fila);
  }

  async actualizar(tabla, id, cambios) {
    const entradas = Object.entries(cambios).filter(([, v]) => v !== undefined);
    if (!entradas.length) return this.porId(tabla, id);
    const sets = entradas.map(([k], i) => `${ident(k)} = $${i + 1}`).join(', ');
    const r = await this.#consulta(
      `UPDATE ${ident(tabla)} SET ${sets} WHERE id = $${entradas.length + 1} RETURNING *`,
      [...entradas.map(([, v]) => valor(v)), Number(id)],
    );
    return r.rows[0] ? fila(r.rows[0]) : null;
  }

  async eliminar(tabla, id) {
    const r = await this.#consulta(`DELETE FROM ${ident(tabla)} WHERE id = $1`, [Number(id)]);
    return r.rowCount > 0;
  }

  // Solo para pruebas: vacía todas las tablas y reinicia los identificadores.
  async vaciar() {
    await this.pool.query(
      'TRUNCATE clientes, usuarios, solicitudes_registro, zonas, equipos, reservas, solicitudes_tecnico, revisiones, partes_averia, facturas, cargos, eventos, notificaciones, correos RESTART IDENTITY CASCADE',
    );
  }

  cerrar() {
    return this.pool.end();
  }
}
