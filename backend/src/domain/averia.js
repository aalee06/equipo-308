import { EstadoParte } from './enums.js';
import { conflicto } from '../errors.js';

// Revisión periódica de mantenimiento (RF-09, CU-13).
export class Revision {
  constructor(d) {
    this.id = d.id;
    this.equipoId = d.equipoId;
    this.tecnicoId = d.tecnicoId;
    this.fecha = d.fecha;
    this.resultado = d.resultado;
  }
  getFecha() {
    return this.fecha;
  }
  getResultado() {
    return this.resultado;
  }
}

// Parte de incidencia (RF-10, CU-14). Afecta a una zona (RF-11).
export class ParteAveria {
  constructor(d) {
    this.id = d.id;
    this.equipoId = d.equipoId;
    this.zonaId = d.zonaId;
    this.tecnicoId = d.tecnicoId;
    this.fecha = d.fecha;
    this.descripcion = d.descripcion;
    this.estado = d.estado ?? EstadoParte.ABIERTO;
    this.fechaResolucion = d.fechaResolucion ?? null;
    this.resueltoPor = d.resueltoPor ?? null;
    this.notasResolucion = d.notasResolucion ?? null;
  }

  estaAbierto() {
    return this.estado === EstadoParte.ABIERTO;
  }

  resolver(fecha, tecnicoId, notas = null) {
    if (!this.estaAbierto()) {
      throw conflicto('PARTE_NO_ABIERTO', 'El parte de avería ya está resuelto');
    }
    this.estado = EstadoParte.RESUELTO;
    this.fechaResolucion = fecha;
    this.resueltoPor = tecnicoId;
    this.notasResolucion = notas;
  }
}
