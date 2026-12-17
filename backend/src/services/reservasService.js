import { Equipo, Zona } from '../domain/equipo.js';
import { Franja } from '../domain/franja.js';
import { Reserva, SolicitudTecnico } from '../domain/reserva.js';
import { Investigador } from '../domain/usuario.js';
import { EstadoReserva, EstadoSolicitudTecnico } from '../domain/enums.js';
import { conflicto, invalido, noEncontrado, prohibido, ErrorNegocio } from '../errors.js';
import { r, validar } from '../validacion.js';

const MOTIVOS = {
  RETIRADO: 'El equipo ya no está en el catálogo',
  AVERIADO: 'El equipo está averiado',
  EN_MANTENIMIENTO: 'El equipo estará en mantenimiento en esa franja',
};

export class ReservasService {
  #cerrojos = new Map();

  constructor({ store, reloj, config, bitacora, usuarios }) {
    Object.assign(this, { store, reloj, config, bitacora, usuarios });
  }

  // Exclusión mutua por equipo: evita que dos solicitudes simultáneas se salten la comprobación de solapamiento.
  // (Con Supabase, además lo garantiza la restricción EXCLUDE de la tabla `reservas`.)
  async #conCerrojo(clave, fn) {
    const previo = this.#cerrojos.get(clave) ?? Promise.resolve();
    let liberar;
    const actual = new Promise((res) => (liberar = res));
    const cola = previo.then(() => actual);
    this.#cerrojos.set(clave, cola);
    await previo;
    try {
      return await fn();
    } finally {
      liberar();
      if (this.#cerrojos.get(clave) === cola) this.#cerrojos.delete(clave);
    }
  }

  async #hidratar(filas) {
    const usuarios = await this.usuarios.cargarMapa(filas.map((f) => f.investigadorId));
    return filas.map((f) => new Reserva({ ...f, investigador: usuarios.get(f.investigadorId) }));
  }

  #vista(reserva, extra = {}) {
    return {
      id: reserva.id,
      equipoId: reserva.equipoId,
      investigadorId: reserva.investigadorId,
      fechaInicio: reserva.fechaInicio,
      fechaFin: reserva.fechaFin,
      fechaSolicitud: reserva.fechaSolicitud,
      estado: reserva.estado,
      motivoNoConcedida: reserva.motivoNoConcedida,
      ...extra,
    };
  }

  // CICT.reservarEquipo — CU-06 (incluye CU-07, extiende CU-08 y CU-09). Ver diagrama de secuencia 6.1.
  async reservarEquipo(investigador, entrada) {
    if (!(investigador instanceof Investigador)) throw prohibido('Solo los investigadores pueden reservar equipos');
    const d = validar(entrada, {
      equipoId: r.id(),
      inicio: r.fecha(),
      fin: r.fecha(),
      solicitarTecnico: r.booleano(),
    });
    const franja = new Franja(d.inicio, d.fin);
    const ahora = this.reloj();

    const filaEquipo = await this.store.porId('equipos', d.equipoId);
    if (!filaEquipo || filaEquipo.retirado) throw noEncontrado('Equipo');
    const equipo = new Equipo(filaEquipo);

    if (!investigador.clienteId) {
      throw conflicto('SIN_CLIENTE', 'Tu cuenta no está asociada a un departamento o empresa. Contacta con el CICT.');
    }
    const nueva = new Reserva({
      equipoId: equipo.id,
      investigadorId: investigador.id,
      clienteId: investigador.clienteId,
      fechaInicio: franja.inicio,
      fechaFin: franja.fin,
      fechaSolicitud: ahora,
      estado: EstadoReserva.CONFIRMADA,
      investigador,
    });

    // 1.2 / 2a — antelación mínima
    if (!nueva.cumpleAntelacion(ahora, this.config.antelacionDias)) {
      throw new ErrorNegocio(
        'ANTELACION_INSUFICIENTE',
        `Las reservas deben solicitarse con al menos ${this.config.antelacionDias} días de antelación`,
        422,
      );
    }

    return this.#conCerrojo(`equipo:${equipo.id}`, async () => {
      // 1.3 / 2b — equipo bloqueado o no disponible
      const zona = new Zona(await this.store.porId('zonas', equipo.zonaId));
      const motivo = equipo.motivoNoDisponible(franja, zona);
      if (motivo === 'ZONA_BLOQUEADA') {
        throw conflicto('EQUIPO_BLOQUEADO', `La zona «${zona.nombre}» está bloqueada por una avería. No admite reservas hasta que se repare.`);
      }
      if (motivo) throw conflicto('EQUIPO_NO_DISPONIBLE', MOTIVOS[motivo]);

      if (d.solicitarTecnico && !equipo.requiereTecnico()) {
        throw invalido('Este equipo no requiere supervisión de técnico', { solicitarTecnico: 'Opción no disponible para este equipo' });
      }

      // 1.4–1.7 — CU-07 resolver conflicto por prioridad
      const confirmadas = await this.#hidratar(
        await this.store.buscar('reservas', { equipoId: equipo.id, estado: EstadoReserva.CONFIRMADA }),
      );
      const solapadas = confirmadas.filter((x) => equipo.getReservaSolapada(franja, [x]));
      const desplazadas = [];

      if (solapadas.length > 0) {
        const puedeDesplazar =
          this.config.ucoPuedeDesplazarConfirmadas &&
          solapadas.every((x) => nueva.tienePrioridadSobre(x) && x.esCancelable(ahora));
        if (!puedeDesplazar) {
          if (solapadas.some((x) => x.tienePrioridadSobre(nueva))) {
            // CU-09: el solicitante externo pierde ante un usuario UCO
            nueva.marcarNoConcedida('Prioridad de un usuario UCO en la misma franja');
            const fila = await this.store.crear('reservas', nueva.aFila());
            await this.bitacora.notificar(investigador.id, {
              tipo: 'RESERVA_NO_CONCEDIDA',
              titulo: 'Reserva no concedida',
              mensaje: `Tu solicitud para «${equipo.nombre}» no se ha podido conceder por la prioridad de un usuario UCO. Puedes elegir otra franja.`,
              datos: { reservaId: fila.id, equipoId: equipo.id },
            });
            throw conflicto(
              'RESERVA_NO_CONCEDIDA',
              'Tu solicitud no se ha concedido por la prioridad de un usuario UCO en esa franja. Elige otra franja.',
              { reserva: this.#vista(new Reserva(fila)), equipoId: equipo.id },
            );
          }
          throw conflicto('FRANJA_NO_DISPONIBLE', 'La franja solicitada ya está ocupada', {
            ocupadas: solapadas.map((x) => ({ inicio: x.fechaInicio, fin: x.fechaFin })),
          });
        }
        desplazadas.push(...solapadas);
      }

      // Prevalece la solicitud UCO: las reservas externas solapadas pasan a «no concedida» (diagrama 6.1, 1.7)
      for (const x of desplazadas) {
        x.marcarNoConcedida('Desplazada por la prioridad de un usuario UCO');
        await this.store.actualizar('reservas', x.id, { estado: x.estado, motivoNoConcedida: x.motivoNoConcedida });
        const sts = await this.store.buscar('solicitudesTecnico', { reservaId: x.id });
        for (const st of sts) await this.store.eliminar('solicitudesTecnico', st.id);
        await this.bitacora.notificar(x.investigadorId, {
          tipo: 'RESERVA_NO_CONCEDIDA',
          titulo: 'Tu reserva ha sido desplazada',
          mensaje: `Tu reserva de «${equipo.nombre}» ha sido desplazada por la prioridad de un usuario UCO. Puedes elegir otra franja.`,
          datos: { reservaId: x.id, equipoId: equipo.id },
        });
        await this.bitacora.evento({
          tipo: 'RESERVA_DESPLAZADA',
          equipoId: equipo.id,
          usuarioId: investigador.id,
          descripcion: `Reserva #${x.id} desplazada por prioridad UCO`,
        });
      }

      // 4–5 — confirmar y registrar
      nueva.confirmar();
      const fila = await this.store.crear('reservas', nueva.aFila());
      let solicitudTecnico = null;
      if (equipo.requiereTecnico() && (d.solicitarTecnico || this.config.supervisionObligatoria)) {
        const st = await this.store.crear('solicitudesTecnico', {
          reservaId: fila.id,
          fecha: ahora,
          estado: EstadoSolicitudTecnico.PENDIENTE,
          tecnicoId: null,
        });
        solicitudTecnico = new SolicitudTecnico(st);
      }
      await this.bitacora.evento({
        tipo: 'RESERVA_CONFIRMADA',
        equipoId: equipo.id,
        usuarioId: investigador.id,
        descripcion: `Reserva #${fila.id} confirmada (${franja.inicio.toISOString()} → ${franja.fin.toISOString()})`,
      });
      await this.bitacora.notificar(investigador.id, {
        tipo: 'RESERVA_CONFIRMADA',
        titulo: 'Reserva confirmada',
        mensaje: `Tu reserva de «${equipo.nombre}» ha quedado confirmada.`,
        datos: { reservaId: fila.id, equipoId: equipo.id },
      });
      return { reserva: this.#vista(new Reserva(fila)), solicitudTecnico, desplazadas: desplazadas.length };
    });
  }

  // CU-10 / HU-09 / RF-07
  async cancelarReserva(investigador, id) {
    const fila = await this.store.porId('reservas', id);
    if (!fila || fila.investigadorId !== investigador.id) throw noEncontrado('Reserva');
    const reserva = new Reserva(fila);
    if (reserva.estado !== EstadoReserva.CONFIRMADA) {
      throw conflicto('RESERVA_NO_CANCELABLE', 'Solo se pueden cancelar reservas confirmadas');
    }
    const ahora = this.reloj();
    if (!reserva.esCancelable(ahora)) {
      throw new ErrorNegocio(
        'CANCELACION_FUERA_DE_PLAZO',
        `No se puede cancelar: faltan menos de ${this.config.antelacionDias} días para el inicio`,
        422,
      );
    }
    reserva.cancelar();
    await this.store.actualizar('reservas', id, { estado: reserva.estado });
    for (const st of await this.store.buscar('solicitudesTecnico', { reservaId: id })) {
      await this.store.eliminar('solicitudesTecnico', st.id);
    }
    await this.bitacora.evento({
      tipo: 'RESERVA_CANCELADA',
      equipoId: reserva.equipoId,
      usuarioId: investigador.id,
      descripcion: `Reserva #${id} cancelada por el investigador`,
    });
    return this.#vista(reserva);
  }

  async misReservas(investigador) {
    const ahora = this.reloj();
    const filas = await this.store.buscar('reservas', { investigadorId: investigador.id }, { orden: 'fechaInicio', desc: true });
    const equipos = new Map((await this.store.buscar('equipos')).map((e) => [e.id, e]));
    const solicitudes = await this.store.buscar('solicitudesTecnico', { reservaId: filas.map((f) => f.id) });
    return filas.map((f) => {
      const reserva = new Reserva(f);
      const st = solicitudes.find((s) => s.reservaId === f.id) ?? null;
      return this.#vista(reserva, {
        equipo: equipos.get(f.equipoId)?.nombre ?? `Equipo ${f.equipoId}`,
        cancelable: reserva.esCancelable(ahora),
        solicitudTecnico: st ? { id: st.id, estado: st.estado } : null,
      });
    });
  }

  // CU-11 / HU-18
  async reservasSupervision() {
    const ahora = this.reloj();
    const solicitudes = await this.store.buscar('solicitudesTecnico');
    if (!solicitudes.length) return [];
    const reservas = await this.store.buscar('reservas', { id: solicitudes.map((s) => s.reservaId), estado: EstadoReserva.CONFIRMADA });
    const equipos = new Map((await this.store.buscar('equipos')).map((e) => [e.id, e]));
    const usuarios = await this.usuarios.cargarMapa([
      ...reservas.map((x) => x.investigadorId),
      ...solicitudes.map((s) => s.tecnicoId),
    ]);
    return reservas
      .filter((x) => new Date(x.fechaFin) > ahora)
      .map((x) => {
        const st = solicitudes.find((s) => s.reservaId === x.id);
        return {
          solicitudId: st.id,
          reservaId: x.id,
          equipo: equipos.get(x.equipoId)?.nombre,
          equipoId: x.equipoId,
          inicio: x.fechaInicio,
          fin: x.fechaFin,
          investigador: usuarios.get(x.investigadorId)?.nombreCompleto(),
          estado: st.estado,
          tecnico: usuarios.get(st.tecnicoId)?.nombreCompleto() ?? null,
          tecnicoId: st.tecnicoId,
        };
      })
      .sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
  }

  async asignarTecnico(tecnico, solicitudId) {
    const fila = await this.store.porId('solicitudesTecnico', solicitudId);
    if (!fila) throw noEncontrado('Solicitud de técnico');
    const st = new SolicitudTecnico(fila);
    st.asignar(tecnico);
    await this.store.actualizar('solicitudesTecnico', st.id, { tecnicoId: st.tecnicoId, estado: st.estado });
    const reserva = await this.store.porId('reservas', st.reservaId);
    await this.bitacora.notificar(reserva.investigadorId, {
      tipo: 'TECNICO_ASIGNADO',
      titulo: 'Técnico asignado',
      mensaje: `${tecnico.nombreCompleto()} supervisará tu reserva #${reserva.id}.`,
      datos: { reservaId: reserva.id },
    });
    return st;
  }
}
