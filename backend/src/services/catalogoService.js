import { Equipo, Zona } from '../domain/equipo.js';
import { EstadoReserva } from '../domain/enums.js';
import { conflicto, noEncontrado } from '../errors.js';
import { normalizar } from '../util.js';
import { r, validar } from '../validacion.js';

export class CatalogoService {
  constructor({ store, reloj, bitacora }) {
    Object.assign(this, { store, reloj, bitacora });
  }

  async listarZonas() {
    return (await this.store.buscar('zonas', {}, { orden: 'nombre' })).map((z) => new Zona(z));
  }

  async crearZona(admin, entrada) {
    const d = validar(entrada, { nombre: r.texto({ max: 120 }) });
    const fila = await this.store.crear('zonas', { nombre: d.nombre, bloqueada: false });
    return new Zona(fila);
  }

  #vista(equipo, zona, { ocupadoAhora = false, ahora } = {}) {
    const disponibilidad = equipo.disponibilidadActual(zona);
    return {
      id: equipo.id,
      nombre: equipo.nombre,
      categoria: equipo.categoria,
      descripcion: equipo.descripcion,
      ubicacion: equipo.ubicacion,
      zona: zona ? { id: zona.id, nombre: zona.nombre, bloqueada: zona.bloqueada } : null,
      estado: equipo.estado,
      mantenimientoDesde: equipo.mantenimientoDesde,
      mantenimientoHasta: equipo.mantenimientoHasta,
      requiereSupervision: equipo.requiereSupervision,
      retirado: equipo.retirado,
      disponibilidad,
      reservable: disponibilidad === 'DISPONIBLE',
      ocupadoAhora: disponibilidad === 'DISPONIBLE' && ocupadoAhora,
      consultadoEn: ahora,
    };
  }

  // CU-05 / RF-03 / RF-04 / RNF-01: catálogo con ubicación y disponibilidad en tiempo real.
  async buscarEquipos(filtro = {}) {
    const inicio = performance.now();
    const ahora = this.reloj();
    const [equipos, zonas, reservas] = await Promise.all([
      this.store.buscar('equipos', { retirado: false }, { orden: 'nombre' }),
      this.store.buscar('zonas'),
      this.store.buscar('reservas', { estado: EstadoReserva.CONFIRMADA }),
    ]);
    const zonaPorId = new Map(zonas.map((z) => [z.id, new Zona(z)]));
    const ocupados = new Set(
      reservas
        .filter((x) => new Date(x.fechaInicio) <= ahora && ahora < new Date(x.fechaFin))
        .map((x) => x.equipoId),
    );

    const q = normalizar(filtro.q ?? '');
    const resultado = equipos
      .map((f) => new Equipo(f))
      .filter((e) => {
        const zona = zonaPorId.get(e.zonaId);
        if (q && !normalizar(`${e.nombre} ${e.categoria} ${e.ubicacion} ${zona?.nombre}`).includes(q)) return false;
        if (filtro.ubicacion && e.ubicacion !== filtro.ubicacion) return false;
        if (filtro.zonaId && e.zonaId !== filtro.zonaId) return false;
        if (filtro.supervision != null && e.requiereSupervision !== filtro.supervision) return false;
        if (filtro.soloDisponibles && e.disponibilidadActual(zonaPorId.get(e.zonaId)) !== 'DISPONIBLE') return false;
        return true;
      })
      .map((e) => this.#vista(e, zonaPorId.get(e.zonaId), { ocupadoAhora: ocupados.has(e.id), ahora }));

    const ubicaciones = [...new Set(equipos.map((e) => e.ubicacion))].sort();
    return { equipos: resultado, ubicaciones, total: resultado.length, ms: Math.round(performance.now() - inicio) };
  }

  async #cargarEquipo(id, { incluirRetirados = false } = {}) {
    const fila = await this.store.porId('equipos', id);
    if (!fila || (fila.retirado && !incluirRetirados)) throw noEncontrado('Equipo');
    return new Equipo(fila);
  }

  // Detalle con las franjas ya ocupadas (sin datos personales de quien reservó).
  async obtenerEquipo(id) {
    const equipo = await this.#cargarEquipo(id);
    const ahora = this.reloj();
    const [zonaFila, reservas] = await Promise.all([
      this.store.porId('zonas', equipo.zonaId),
      this.store.buscar('reservas', { equipoId: id, estado: EstadoReserva.CONFIRMADA }, { orden: 'fechaInicio' }),
    ]);
    const zona = new Zona(zonaFila);
    const futuras = reservas.filter((x) => new Date(x.fechaFin) > ahora);
    const ocupadoAhora = futuras.some((x) => new Date(x.fechaInicio) <= ahora);
    return {
      ...this.#vista(equipo, zona, { ocupadoAhora, ahora }),
      franjasOcupadas: futuras.map((x) => ({ inicio: x.fechaInicio, fin: x.fechaFin })),
    };
  }

  #datosEquipo(entrada) {
    return validar(entrada, {
      nombre: r.texto({ max: 160 }),
      categoria: r.texto({ max: 80, requerido: false }),
      descripcion: r.texto({ max: 600, requerido: false }),
      ubicacion: r.texto({ max: 160 }),
      zonaId: r.id(),
      requiereSupervision: r.booleano(),
    });
  }

  // CU-04 / HU-03 / RF-15[P]
  async crearEquipo(admin, entrada) {
    const d = this.#datosEquipo(entrada);
    if (!(await this.store.porId('zonas', d.zonaId))) throw noEncontrado('Zona');
    const fila = await this.store.crear('equipos', { ...d, estado: 'DISPONIBLE', mantenimientoDesde: null, mantenimientoHasta: null, retirado: false });
    await this.bitacora.evento({ tipo: 'EQUIPO_ALTA', equipoId: fila.id, usuarioId: admin.id, descripcion: `Alta del equipo «${d.nombre}»` });
    return this.obtenerEquipo(fila.id);
  }

  async editarEquipo(admin, id, entrada) {
    await this.#cargarEquipo(id);
    const d = this.#datosEquipo(entrada);
    if (!(await this.store.porId('zonas', d.zonaId))) throw noEncontrado('Zona');
    await this.store.actualizar('equipos', id, d);
    await this.bitacora.evento({ tipo: 'EQUIPO_EDICION', equipoId: id, usuarioId: admin.id, descripcion: `Edición de «${d.nombre}»` });
    return this.obtenerEquipo(id);
  }

  async retirarEquipo(admin, id) {
    const equipo = await this.#cargarEquipo(id);
    const ahora = this.reloj();
    const futuras = (await this.store.buscar('reservas', { equipoId: id, estado: EstadoReserva.CONFIRMADA })).filter(
      (x) => new Date(x.fechaFin) > ahora,
    );
    if (futuras.length > 0) {
      throw conflicto('EQUIPO_CON_RESERVAS', `No se puede retirar: tiene ${futuras.length} reserva(s) confirmada(s) pendientes`);
    }
    await this.store.actualizar('equipos', id, { retirado: true });
    await this.bitacora.evento({ tipo: 'EQUIPO_RETIRADO', equipoId: id, usuarioId: admin.id, descripcion: `Equipo «${equipo.nombre}» retirado del catálogo` });
  }
}
