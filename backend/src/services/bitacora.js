// Historial de eventos por equipo (RF-16) y notificaciones internas al investigador (RF-17).
export class Bitacora {
  constructor(store, reloj) {
    this.store = store;
    this.reloj = reloj;
  }

  evento({ tipo, equipoId = null, usuarioId = null, descripcion, datos = null }) {
    return this.store.crear('eventos', { tipo, equipoId, usuarioId, descripcion, datos, fecha: this.reloj() });
  }

  notificar(usuarioId, { tipo, titulo, mensaje, datos = null }) {
    return this.store.crear('notificaciones', {
      usuarioId,
      tipo,
      titulo,
      mensaje,
      datos,
      leida: false,
      fecha: this.reloj(),
    });
  }
}
