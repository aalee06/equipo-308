import { invalido } from '../errors.js';
import { MS_HORA } from '../util.js';

// Tipo estructurado «Franja» (fechaInicio, fechaFin) del diseño.
export class Franja {
  constructor(inicio, fin) {
    this.inicio = new Date(inicio);
    this.fin = new Date(fin);
    if (Number.isNaN(this.inicio.getTime()) || Number.isNaN(this.fin.getTime())) {
      throw invalido('La franja horaria no es válida');
    }
    if (this.fin <= this.inicio) {
      throw invalido('La hora de fin debe ser posterior a la de inicio');
    }
  }

  // Intervalos semiabiertos [inicio, fin): dos franjas contiguas no se solapan.
  solapaCon(otra) {
    return this.inicio < otra.fin && otra.inicio < this.fin;
  }

  get horas() {
    return (this.fin - this.inicio) / MS_HORA;
  }
}
