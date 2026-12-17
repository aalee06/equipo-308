import { Equipo, Zona } from '../domain/equipo.js';
import { ParteAveria, Revision } from '../domain/averia.js';
import { EstadoEquipo, EstadoParte, EstadoReserva, Rol, valores } from '../domain/enums.js';
import { conflicto, invalido, noEncontrado } from '../errors.js';
import { r, validar } from '../validacion.js';

export class MantenimientoService {
  constructor({ store, reloj, bitacora, correo }) {
    Object.assign(this, { store, reloj, bitacora, correo });
  }

  async #equipo(id) {
    const fila = await this.store.porId('equipos', id);
    if (!fila) throw noEncontrado('Equipo');
    return new Equipo(fila);
  }

  // Reservas confirmadas y futuras sobre los equipos indicados (para avisar a los afectados, RF-17).
  async #reservasFuturas(equipoIds, { desde, hasta } = {}) {
    const ahora = this.reloj();
    const filas = await this.store.buscar('reservas', { equipoId: equipoIds, estado: EstadoReserva.CONFIRMADA });
    return filas.filter((x) => {
      if (new Date(x.fechaFin) <= ahora) return false;
      if (desde && hasta) return new Date(x.fechaInicio) < hasta && new Date(x.fechaFin) > desde;
      return true;
    });
  }

  // CU-12 / HU-14 / RF-08
  async cambiarEstadoEquipo(tecnico, equipoId, entrada) {
    const d = validar(entrada, {
      estado: r.enumerado(valores(EstadoEquipo)),
      desde: r.fecha({ requerido: false }),
      hasta: r.fecha({ requerido: false }),
    });
    const equipo = await this.#equipo(equipoId);
    if (d.estado === EstadoEquipo.DISPONIBLE) {
      const abiertos = await this.store.buscar('partesAveria', { equipoId, estado: EstadoParte.ABIERTO });
      if (abiertos.length > 0) {
        throw conflicto('PARTE_ABIERTO', 'El equipo tiene un parte de avería abierto: resuélvelo para volver a ponerlo disponible');
      }
    }
    equipo.cambiarEstado(d.estado, { desde: d.desde, hasta: d.hasta });
    await this.store.actualizar('equipos', equipoId, {
      estado: equipo.estado,
      mantenimientoDesde: equipo.mantenimientoDesde,
      mantenimientoHasta: equipo.mantenimientoHasta,
    });

    let afectadas = 0;
    if (d.estado === EstadoEquipo.EN_MANTENIMIENTO) {
      const fin = new Date(new Date(equipo.mantenimientoHasta).getTime() + 86_400_000);
      const choques = await this.#reservasFuturas([equipoId], { desde: new Date(equipo.mantenimientoDesde), hasta: fin });
      for (const x of choques) {
        await this.bitacora.notificar(x.investigadorId, {
          tipo: 'RESERVA_AFECTADA',
          titulo: 'Tu reserva puede verse afectada',
          mensaje: `«${equipo.nombre}» estará en mantenimiento del ${equipo.mantenimientoDesde} al ${equipo.mantenimientoHasta}. Contacta con el CICT.`,
          datos: { reservaId: x.id, equipoId },
        });
      }
      afectadas = choques.length;
    }
    await this.bitacora.evento({
      tipo: 'ESTADO_EQUIPO',
      equipoId,
      usuarioId: tecnico.id,
      descripcion: `Estado cambiado a ${d.estado}${equipo.mantenimientoDesde ? ` (${equipo.mantenimientoDesde} → ${equipo.mantenimientoHasta})` : ''}`,
    });
    return { equipo: { ...equipo }, reservasAfectadas: afectadas };
  }

  // CU-13 / HU-13 / RF-09
  async registrarRevision(tecnico, equipoId, entrada) {
    const d = validar(entrada, {
      fecha: r.fecha({ requerido: true }),
      resultado: r.texto({ min: 3, max: 600 }),
    });
    const equipo = await this.#equipo(equipoId);
    const fila = await this.store.crear('revisiones', {
      equipoId,
      tecnicoId: tecnico.id,
      fecha: d.fecha.toISOString().slice(0, 10),
      resultado: d.resultado,
    });
    await this.bitacora.evento({
      tipo: 'REVISION',
      equipoId,
      usuarioId: tecnico.id,
      descripcion: `Revisión periódica de «${equipo.nombre}»: ${d.resultado}`,
    });
    return new Revision(fila);
  }

  async listarRevisiones(equipoId) {
    await this.#equipo(equipoId);
    const filas = await this.store.buscar('revisiones', { equipoId }, { orden: 'fecha', desc: true });
    const tecnicos = await this.store.buscar('usuarios', { id: [...new Set(filas.map((f) => f.tecnicoId))] });
    return filas.map((f) => ({
      ...new Revision(f),
      tecnico: tecnicos.find((t) => t.id === f.tecnicoId)?.nombre ?? null,
    }));
  }

  // CICT.registrarAveria — CU-14 (incluye CU-15). Ver diagrama de secuencia 6.2.
  async registrarAveria(tecnico, entrada) {
    const d = validar(entrada, {
      equipoId: r.id(),
      descripcion: r.texto({ min: 5, max: 1000 }),
      zonaId: r.entero({ min: 1, requerido: false }),
      fecha: r.fecha({ requerido: false }),
    });
    const equipo = await this.#equipo(d.equipoId);
    const ahora = this.reloj();
    const fecha = d.fecha ?? ahora;
    if (fecha > ahora) throw invalido('La fecha de la avería no puede ser futura', { fecha: 'Fecha futura' });

    const abiertos = await this.store.buscar('partesAveria', { equipoId: equipo.id, estado: EstadoParte.ABIERTO });
    if (abiertos.length > 0) throw conflicto('PARTE_ABIERTO_EXISTENTE', 'Este equipo ya tiene un parte de avería abierto');

    const zonaId = d.zonaId ?? equipo.zonaId;
    const zonaFila = await this.store.porId('zonas', zonaId);
    if (!zonaFila) throw noEncontrado('Zona');
    const zona = new Zona(zonaFila);

    // 1.1–1.2 crear y registrar el parte; 1.3 equipo averiado; 1.4 (CU-15) bloquear la zona
    const parte = await this.store.crear('partesAveria', {
      equipoId: equipo.id,
      zonaId,
      tecnicoId: tecnico.id,
      fecha,
      descripcion: d.descripcion,
      estado: EstadoParte.ABIERTO,
      fechaResolucion: null,
      resueltoPor: null,
      notasResolucion: null,
    });
    equipo.cambiarEstado(EstadoEquipo.AVERIADO);
    await this.store.actualizar('equipos', equipo.id, {
      estado: equipo.estado,
      mantenimientoDesde: null,
      mantenimientoHasta: null,
    });
    zona.bloquear();
    await this.store.actualizar('zonas', zona.id, { bloqueada: true });

    // RF-17: avisar a quienes tienen reservas confirmadas en la zona (el diseño solo bloquea las nuevas, Q3)
    const equiposZona = await this.store.buscar('equipos', { zonaId });
    const afectadas = await this.#reservasFuturas(equiposZona.map((e) => e.id));
    for (const x of afectadas) {
      await this.bitacora.notificar(x.investigadorId, {
        tipo: 'RESERVA_AFECTADA',
        titulo: 'Tu reserva puede verse afectada por una avería',
        mensaje: `Se ha registrado una avería en «${equipo.nombre}» (zona ${zona.nombre}). Tu reserva #${x.id} podría verse afectada.`,
        datos: { reservaId: x.id, equipoId: x.equipoId },
      });
    }
    await this.bitacora.evento({
      tipo: 'AVERIA_REGISTRADA',
      equipoId: equipo.id,
      usuarioId: tecnico.id,
      descripcion: `Avería: ${d.descripcion}. Zona «${zona.nombre}» bloqueada`,
    });
    return { parte: new ParteAveria(parte), zona: { ...zona }, reservasAfectadas: afectadas.length };
  }

  // [Q7] Destinatarios del aviso: todos los investigadores activos.
  async determinarDestinatarios() {
    const filas = await this.store.buscar('usuarios', { rol: [Rol.UCO, Rol.EXTERNO_EMPRESA], activo: true });
    return filas.map((f) => ({ id: f.id, nombre: f.nombre, email: f.email }));
  }

  // CICT.resolverAveria — CU-16 (incluye CU-17). Ver diagrama de secuencia 6.3.
  async resolverAveria(tecnico, parteId, entrada = {}) {
    const fila = await this.store.porId('partesAveria', parteId);
    if (!fila) throw noEncontrado('Parte de avería');
    const parte = new ParteAveria(fila);
    const notas = validar(entrada, { notas: r.texto({ max: 600, requerido: false }) }).notas;

    parte.resolver(this.reloj(), tecnico.id, notas); // lanza PARTE_NO_ABIERTO si ya estaba resuelto
    await this.store.actualizar('partesAveria', parte.id, {
      estado: parte.estado,
      fechaResolucion: parte.fechaResolucion,
      resueltoPor: parte.resueltoPor,
      notasResolucion: parte.notasResolucion,
    });

    const equipo = await this.#equipo(parte.equipoId);
    const otrosDelEquipo = await this.store.buscar('partesAveria', { equipoId: equipo.id, estado: EstadoParte.ABIERTO });
    if (otrosDelEquipo.length === 0) {
      equipo.cambiarEstado(EstadoEquipo.DISPONIBLE);
      await this.store.actualizar('equipos', equipo.id, {
        estado: equipo.estado,
        mantenimientoDesde: null,
        mantenimientoHasta: null,
      });
    }
    // La zona solo se reabre si no queda ningún otro parte abierto sobre ella.
    const otrosDeZona = await this.store.buscar('partesAveria', { zonaId: parte.zonaId, estado: EstadoParte.ABIERTO });
    if (otrosDeZona.length === 0) await this.store.actualizar('zonas', parte.zonaId, { bloqueada: false });

    // CU-17: aviso automático por correo + notificación interna
    const destinatarios = await this.determinarDestinatarios();
    const enviados = await this.correo.enviarAvisoReparacion(equipo, destinatarios);
    for (const d of destinatarios) {
      await this.bitacora.notificar(d.id, {
        tipo: 'EQUIPO_REPARADO',
        titulo: 'Equipo reparado',
        mensaje: `«${equipo.nombre}» ya está reparado y puede reservarse de nuevo.`,
        datos: { equipoId: equipo.id },
      });
    }
    await this.bitacora.evento({
      tipo: 'AVERIA_RESUELTA',
      equipoId: equipo.id,
      usuarioId: tecnico.id,
      descripcion: `Avería resuelta${notas ? `: ${notas}` : ''}. Reservas reabiertas`,
    });
    return { parte: { ...parte }, correosEnviados: enviados };
  }

  async listarPartes(estado) {
    const filas = await this.store.buscar('partesAveria', estado ? { estado } : {}, { orden: 'fecha', desc: true });
    const equipos = new Map((await this.store.buscar('equipos')).map((e) => [e.id, e]));
    const zonas = new Map((await this.store.buscar('zonas')).map((z) => [z.id, z]));
    return filas.map((f) => ({
      ...new ParteAveria(f),
      equipo: equipos.get(f.equipoId)?.nombre,
      zona: zonas.get(f.zonaId)?.nombre,
    }));
  }

  // RF-16 [P]: histórico de reservas, cambios de estado e incidencias por equipo.
  async historial(equipoId) {
    await this.#equipo(equipoId);
    return this.store.buscar('eventos', { equipoId }, { orden: 'fecha', desc: true, limite: 200 });
  }
}
