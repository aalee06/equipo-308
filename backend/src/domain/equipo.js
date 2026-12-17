import { EstadoEquipo, EstadoReserva } from './enums.js';
import { invalido } from '../errors.js';
import { MS_DIA, soloFecha } from '../util.js';

// Zona: área o dispositivo cuyo bloqueo impide nuevas reservas (RF-11, CU-15).
export class Zona {
  constructor(d) {
    this.id = d.id;
    this.nombre = d.nombre;
    this.bloqueada = d.bloqueada ?? false;
  }
  bloquear() {
    this.bloqueada = true;
  }
  desbloquear() {
    this.bloqueada = false;
  }
  estaBloqueada() {
    return this.bloqueada;
  }
}

export class Equipo {
  constructor(d) {
    this.id = d.id;
    this.nombre = d.nombre;
    this.categoria = d.categoria ?? null;
    this.descripcion = d.descripcion ?? null;
    this.ubicacion = d.ubicacion;
    this.zonaId = d.zonaId;
    this.estado = d.estado ?? EstadoEquipo.DISPONIBLE;
    this.requiereSupervision = d.requiereSupervision ?? false;
    this.mantenimientoDesde = d.mantenimientoDesde ?? null; // 'AAAA-MM-DD'
    this.mantenimientoHasta = d.mantenimientoHasta ?? null; // 'AAAA-MM-DD' (inclusive)
    this.retirado = d.retirado ?? false;
  }

  requiereTecnico() {
    return this.requiereSupervision;
  }

  // CU-12: en mantenimiento exige el periodo previsto (HU-14).
  cambiarEstado(estado, periodo) {
    if (!Object.values(EstadoEquipo).includes(estado)) throw invalido('Estado de equipo no válido');
    if (estado === EstadoEquipo.EN_MANTENIMIENTO) {
      const desde = new Date(periodo?.desde ?? NaN);
      const hasta = new Date(periodo?.hasta ?? NaN);
      if (Number.isNaN(desde.getTime()) || Number.isNaN(hasta.getTime())) {
        throw invalido('Debes indicar el periodo previsto de mantenimiento', {
          periodo: 'Indica fecha de inicio y de fin',
        });
      }
      if (hasta < desde) {
        throw invalido('El fin del mantenimiento no puede ser anterior al inicio', {
          periodo: 'Periodo no válido',
        });
      }
      this.mantenimientoDesde = soloFecha(desde);
      this.mantenimientoHasta = soloFecha(hasta);
    } else {
      this.mantenimientoDesde = null;
      this.mantenimientoHasta = null;
    }
    this.estado = estado;
  }

  #periodoMantenimiento() {
    if (!this.mantenimientoDesde || !this.mantenimientoHasta) return null;
    return {
      inicio: new Date(this.mantenimientoDesde),
      fin: new Date(new Date(this.mantenimientoHasta).getTime() + MS_DIA), // día final inclusive
    };
  }

  // Motivo por el que el equipo no admite reservas en la franja, o null si puede reservarse.
  motivoNoDisponible(franja, zona) {
    if (this.retirado) return 'RETIRADO';
    if (this.estado === EstadoEquipo.AVERIADO) return 'AVERIADO';
    if (zona?.estaBloqueada()) return 'ZONA_BLOQUEADA';
    if (this.estado === EstadoEquipo.EN_MANTENIMIENTO) {
      const p = this.#periodoMantenimiento();
      // Sin periodo conocido se bloquea todo; con periodo solo la franja que lo solape.
      if (!p || (franja.inicio < p.fin && franja.fin > p.inicio)) return 'EN_MANTENIMIENTO';
    }
    return null;
  }

  getReservaSolapada(franja, reservas) {
    return reservas.find((r) => r.estado === EstadoReserva.CONFIRMADA && r.franja.solapaCon(franja)) ?? null;
  }

  estaDisponible(franja, zona, reservas) {
    return this.motivoNoDisponible(franja, zona) === null && this.getReservaSolapada(franja, reservas) === null;
  }

  // Disponibilidad «en tiempo real» que muestra el catálogo (HU-06):
  // un equipo con la zona bloqueada no aparece como disponible aunque su estado lo sea.
  disponibilidadActual(zona) {
    if (this.estado === EstadoEquipo.AVERIADO) return 'AVERIADO';
    if (zona?.estaBloqueada()) return 'ZONA_BLOQUEADA';
    if (this.estado === EstadoEquipo.EN_MANTENIMIENTO) return 'EN_MANTENIMIENTO';
    return 'DISPONIBLE';
  }
}
