import { EstadoReserva, EstadoSolicitudTecnico } from './enums.js';
import { Franja } from './franja.js';
import { config } from '../config.js';
import { conflicto } from '../errors.js';
import { MS_DIA } from '../util.js';

// SolicitudTecnico forma parte de Reserva (composición) y puede asignarse a un técnico (CU-08, CU-11).
export class SolicitudTecnico {
  constructor(d) {
    this.id = d.id;
    this.reservaId = d.reservaId;
    this.fecha = d.fecha;
    this.estado = d.estado ?? EstadoSolicitudTecnico.PENDIENTE;
    this.tecnicoId = d.tecnicoId ?? null;
  }
  asignar(tecnico) {
    if (this.estado === EstadoSolicitudTecnico.ASIGNADA) {
      throw conflicto('YA_ASIGNADA', 'Esta solicitud ya tiene un técnico asignado');
    }
    this.tecnicoId = tecnico.id;
    this.estado = EstadoSolicitudTecnico.ASIGNADA;
  }
}

export class Reserva {
  constructor(d) {
    this.id = d.id;
    this.equipoId = d.equipoId;
    this.investigadorId = d.investigadorId;
    this.clienteId = d.clienteId ?? null;
    this.fechaInicio = new Date(d.fechaInicio);
    this.fechaFin = new Date(d.fechaFin);
    this.fechaSolicitud = new Date(d.fechaSolicitud ?? Date.now());
    this.estado = d.estado ?? EstadoReserva.CONFIRMADA;
    this.motivoNoConcedida = d.motivoNoConcedida ?? null;
    // Referencia en memoria al solicitante (no se persiste); necesaria para comparar prioridades.
    this.investigador = d.investigador ?? null;
  }

  get franja() {
    return new Franja(this.fechaInicio, this.fechaFin);
  }

  // RF-04 / HU-07: la reserva se solicita con 7 días de antelación como mínimo (>= 7 días).
  cumpleAntelacion(ahora = new Date(), dias = config.antelacionDias) {
    return this.fechaInicio.getTime() - ahora.getTime() >= dias * MS_DIA;
  }

  solapaCon(otra) {
    return this.franja.solapaCon(otra.franja);
  }

  // RF-06 / CU-07: gana quien tiene mayor prioridad (UCO > externo). No depende de condicionales de tipo.
  tienePrioridadSobre(otra) {
    return this.investigador.getPrioridad() > otra.investigador.getPrioridad();
  }

  // RF-07 / HU-09: solo se cancela con 7 días o más, incluso siendo usuario UCO.
  esCancelable(ahora = new Date()) {
    return this.estado === EstadoReserva.CONFIRMADA && this.cumpleAntelacion(ahora);
  }

  confirmar() {
    this.estado = EstadoReserva.CONFIRMADA;
    this.motivoNoConcedida = null;
  }

  cancelar() {
    this.estado = EstadoReserva.CANCELADA;
  }

  marcarNoConcedida(motivo) {
    this.estado = EstadoReserva.NO_CONCEDIDA;
    this.motivoNoConcedida = motivo;
  }

  aFila() {
    return {
      equipoId: this.equipoId,
      investigadorId: this.investigadorId,
      clienteId: this.clienteId,
      fechaInicio: this.fechaInicio,
      fechaFin: this.fechaFin,
      fechaSolicitud: this.fechaSolicitud,
      estado: this.estado,
      motivoNoConcedida: this.motivoNoConcedida,
    };
  }
}
