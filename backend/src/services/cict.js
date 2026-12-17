import { Bitacora } from './bitacora.js';
import { ServicioCorreo } from './servicioCorreo.js';
import { UsuariosService } from './usuariosService.js';
import { CatalogoService } from './catalogoService.js';
import { ReservasService } from './reservasService.js';
import { MantenimientoService } from './mantenimientoService.js';
import { FacturacionService } from './facturacionService.js';

// Clase de control CICT: recibe las peticiones de los actores y coordina al resto de clases
// (es la línea de vida que recibe el primer mensaje en los diagramas de secuencia).
// Las operaciones del diagrama de clases (identificarUsuario, registrarSolicitud, buscarEquipos,
// reservarEquipo, registrarAveria, resolverAveria, emitirFacturas) están expuestas aquí;
// el resto de casos de uso se delegan directamente en el servicio de su subsistema.
export class CICT {
  constructor({ store, reloj = () => new Date(), config, transporteCorreo = null }) {
    this.nombre = 'Centro de Instrumentación Científica y Técnica';
    this.ubicacion = 'Campus de Rabanales';
    this.store = store;
    this.reloj = reloj;
    this.config = config;

    this.bitacora = new Bitacora(store, reloj);
    this.correo = new ServicioCorreo({ store, reloj, transporte: transporteCorreo });
    const base = { store, reloj, config, bitacora: this.bitacora, correo: this.correo };

    this.usuarios = new UsuariosService(base);
    this.catalogo = new CatalogoService(base);
    this.reservas = new ReservasService({ ...base, usuarios: this.usuarios });
    this.mantenimiento = new MantenimientoService(base);
    this.facturacion = new FacturacionService(base);
  }

  identificarUsuario = (email, contrasena) => this.usuarios.identificarUsuario(email, contrasena);
  registrarSolicitud = (datos) => this.usuarios.registrarSolicitud(datos);
  buscarEquipos = (filtro) => this.catalogo.buscarEquipos(filtro);
  reservarEquipo = (investigador, datos) => this.reservas.reservarEquipo(investigador, datos);
  registrarAveria = (tecnico, datos) => this.mantenimiento.registrarAveria(tecnico, datos);
  resolverAveria = (tecnico, parteId, datos) => this.mantenimiento.resolverAveria(tecnico, parteId, datos);
  emitirFacturas = (responsable, datos) => this.facturacion.emitirFacturas(responsable, datos);

  // Notificaciones internas (RF-17)
  async notificaciones(usuario) {
    return this.store.buscar('notificaciones', { usuarioId: usuario.id }, { orden: 'fecha', desc: true, limite: 100 });
  }
  async marcarNotificacionesLeidas(usuario) {
    const pendientes = await this.store.buscar('notificaciones', { usuarioId: usuario.id, leida: false });
    for (const n of pendientes) await this.store.actualizar('notificaciones', n.id, { leida: true });
    return pendientes.length;
  }

  // Bandeja de salida de correo (administración)
  correosEnviados() {
    return this.store.buscar('correos', {}, { orden: 'fecha', desc: true, limite: 100 });
  }
}
