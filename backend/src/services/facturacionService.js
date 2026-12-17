import { Equipo } from '../domain/equipo.js';
import { Reserva } from '../domain/reserva.js';
import { Cargo, Cliente, Factura, InformeActividad, InformeUso } from '../domain/facturacion.js';
import { EstadoReserva } from '../domain/enums.js';
import { ErrorNegocio, noEncontrado } from '../errors.js';
import { enMes } from '../util.js';
import { r, validar } from '../validacion.js';

export class FacturacionService {
  constructor({ store, reloj, config, bitacora }) {
    Object.assign(this, { store, reloj, config, bitacora });
  }

  #periodo(entrada) {
    return validar(entrada, {
      mes: r.entero({ min: 1, max: 12 }),
      anio: r.entero({ min: 2000, max: 2100 }),
    });
  }

  // CU-18 / CU-20 / CU-19: los informes y facturas se generan al cierre de mes.
  #exigirMesFinalizado(informeLike) {
    if (!informeLike.mesFinalizado(this.reloj())) {
      throw new ErrorNegocio('MES_NO_FINALIZADO', 'El mes seleccionado aún no ha finalizado', 409);
    }
  }

  // Reservas que generan uso facturable: confirmadas y ya finalizadas, con inicio dentro del mes.
  async #reservasFacturables(anio, mes) {
    const ahora = this.reloj();
    const filas = await this.store.buscar('reservas', { estado: EstadoReserva.CONFIRMADA });
    return filas.filter((f) => enMes(f.fechaInicio, anio, mes) && new Date(f.fechaFin) <= ahora).map((f) => new Reserva(f));
  }

  // CU-18 / HU-19 / RF-13
  async informeUso(entrada) {
    const { mes, anio } = this.#periodo(entrada);
    const { clienteId } = validar(entrada, { clienteId: r.entero({ min: 1, requerido: false }) });
    const base = new InformeUso({ mes, anio, fechaGeneracion: this.reloj(), cliente: null });
    this.#exigirMesFinalizado(base);

    const clientes = new Map((await this.store.buscar('clientes')).map((c) => [c.id, new Cliente(c)]));
    if (clienteId && !clientes.has(clienteId)) throw noEncontrado('Cliente');
    const equipos = new Map((await this.store.buscar('equipos')).map((e) => [e.id, new Equipo(e)]));
    const reservas = (await this.#reservasFacturables(anio, mes)).filter((x) => !clienteId || x.clienteId === clienteId);

    const porCliente = new Map();
    for (const x of reservas) porCliente.set(x.clienteId, [...(porCliente.get(x.clienteId) ?? []), x]);

    const informes = [...porCliente.entries()].map(([cid, lista]) => {
      const inf = new InformeUso({ mes, anio, fechaGeneracion: base.fechaGeneracion, cliente: clientes.get(cid) ?? { id: cid, nombre: 'Sin cliente' } });
      return inf.generar(lista, equipos);
    });
    return {
      mes,
      anio,
      fechaGeneracion: base.fechaGeneracion,
      sinDatos: informes.length === 0,
      mensaje: informes.length === 0 ? 'No hay uso de equipos en el periodo elegido' : null,
      informes,
    };
  }

  // CU-20 / HU-21 / RF-14
  async informeActividad(entrada) {
    const { mes, anio } = this.#periodo(entrada);
    const informe = new InformeActividad({ mes, anio, fechaGeneracion: this.reloj() });
    this.#exigirMesFinalizado(informe);
    const [reservas, partes, equipos, clientes] = await Promise.all([
      this.store.buscar('reservas'),
      this.store.buscar('partesAveria'),
      this.store.buscar('equipos'),
      this.store.buscar('clientes'),
    ]);
    informe.generar({
      reservas: reservas.filter((x) => enMes(x.fechaInicio, anio, mes)).map((x) => new Reserva(x)),
      partes: partes.filter((p) => enMes(p.fecha, anio, mes)),
      equipos: new Map(equipos.map((e) => [e.id, e])),
      clientes: new Map(clientes.map((c) => [c.id, c])),
    });
    return informe;
  }

  async #numeroFactura(anio, mes) {
    const previas = await this.store.buscar('facturas', { anio, mes });
    return `F-${anio}${String(mes).padStart(2, '0')}-${String(previas.length + 1).padStart(4, '0')}`;
  }

  // CICT.emitirFacturas — CU-19 / HU-20 / RF-13. Ver diagrama de secuencia 6.4.
  async emitirFacturas(responsable, entrada) {
    const { mes, anio } = this.#periodo(entrada);
    this.#exigirMesFinalizado(new InformeActividad({ mes, anio }));

    // 1.1 clientes con cargos pendientes de facturar (una reserva se factura una sola vez)
    const yaFacturadas = new Set((await this.store.buscar('cargos', { mes, anio })).map((c) => c.reservaId));
    const pendientes = (await this.#reservasFacturables(anio, mes)).filter((x) => !yaFacturadas.has(x.id));
    if (pendientes.length === 0) {
      return { facturas: [], mensaje: 'No existen cargos pendientes de facturar en el mes' };
    }
    const clientes = new Map((await this.store.buscar('clientes')).map((c) => [c.id, new Cliente(c)]));
    const equipos = new Map((await this.store.buscar('equipos')).map((e) => [e.id, e]));

    const porCliente = new Map();
    for (const x of pendientes) porCliente.set(x.clienteId, [...(porCliente.get(x.clienteId) ?? []), x]);

    const emitidas = [];
    for (const [clienteId, reservas] of porCliente) {
      const cliente = clientes.get(clienteId);
      if (!cliente) continue;
      const factura = new Factura({
        numero: await this.#numeroFactura(anio, mes),
        clienteId,
        mes,
        anio,
        fechaEmision: this.reloj(),
      });
      for (const x of reservas) {
        const cargo = new Cargo({
          reservaId: x.id,
          concepto: `Uso de ${equipos.get(x.equipoId)?.nombre ?? `equipo ${x.equipoId}`} (${x.fechaInicio.toISOString().slice(0, 10)})`,
          mes,
          anio,
        });
        cargo.calcularImporte(x, cliente.tarifaHora(this.config.tarifasHora)); // 1.4
        factura.anadirCargo(cargo);
      }
      factura.calcularTotal(); // 1.5
      const fila = await this.store.crear('facturas', {
        numero: factura.numero,
        clienteId,
        mes,
        anio,
        fechaEmision: factura.fechaEmision,
        total: factura.total,
        emitidaPor: responsable.id,
      });
      for (const c of factura.cargos) {
        await this.store.crear('cargos', { ...c, id: undefined, facturaId: fila.id });
      }
      emitidas.push({ ...fila, cliente: cliente.nombre, cargos: factura.cargos });
    }
    await this.bitacora.evento({
      tipo: 'FACTURAS_EMITIDAS',
      usuarioId: responsable.id,
      descripcion: `${emitidas.length} factura(s) emitida(s) para ${String(mes).padStart(2, '0')}/${anio}`,
    });
    return { facturas: emitidas, mensaje: null };
  }

  async listarFacturas({ mes, anio } = {}) {
    const where = {};
    if (mes) where.mes = mes;
    if (anio) where.anio = anio;
    const filas = await this.store.buscar('facturas', where, { orden: 'fechaEmision', desc: true });
    const clientes = new Map((await this.store.buscar('clientes')).map((c) => [c.id, c]));
    const cargos = filas.length ? await this.store.buscar('cargos', { facturaId: filas.map((f) => f.id) }) : [];
    return filas.map((f) => ({
      ...f,
      cliente: clientes.get(f.clienteId)?.nombre,
      cargos: cargos.filter((c) => c.facturaId === f.id),
    }));
  }
}
