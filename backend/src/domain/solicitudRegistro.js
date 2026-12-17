import { EstadoSolicitud, TipoAcceso, TipoCliente, Rol } from './enums.js';
import { conflicto } from '../errors.js';

export const validarContrasena = (c) => {
  if (typeof c !== 'string' || c.length < 8) return 'Mínimo 8 caracteres';
  if (c.length > 72) return 'Máximo 72 caracteres';
  if (!/[A-Za-z]/.test(c) || !/\d/.test(c)) return 'Debe incluir letras y números';
  return null;
};

// Solicitud de acceso de una persona que aún no tiene cuenta (CU-01). Al aprobarla se crea el Usuario (CU-02).
export class SolicitudRegistro {
  constructor(d) {
    this.id = d.id;
    this.nombre = d.nombre;
    this.apellidos = d.apellidos;
    this.email = d.email;
    this.contrasenaHash = d.contrasenaHash;
    this.telefono = d.telefono ?? null;
    this.tipoAcceso = d.tipoAcceso;
    this.departamento = d.departamento ?? null; // acceso institucional
    this.entidad = d.entidad ?? null; // acceso de empresa / institución externa
    this.tipoCliente = d.tipoCliente ?? null;
    this.cif = d.cif ?? null;
    this.estado = d.estado ?? EstadoSolicitud.PENDIENTE;
    this.fechaSolicitud = d.fechaSolicitud;
    this.motivoRechazo = d.motivoRechazo ?? null;
    this.resueltaPor = d.resueltaPor ?? null;
    this.fechaResolucion = d.fechaResolucion ?? null;
  }

  // Devuelve un objeto {campo: mensaje}; vacío si los datos son válidos.
  validarDatos({ dominioInstitucional }) {
    const e = {};
    if (this.tipoAcceso === TipoAcceso.INSTITUCIONAL) {
      if (!this.email.endsWith(`@${dominioInstitucional}`) && !this.email.endsWith(`.${dominioInstitucional}`)) {
        e.email = `El acceso institucional requiere un correo @${dominioInstitucional}`;
      }
      if (!this.departamento) e.departamento = 'Indica tu departamento';
    } else {
      if (!this.entidad) e.entidad = 'Indica la empresa o institución';
      if (![TipoCliente.EMPRESA, TipoCliente.INSTITUCION_EXTERNA].includes(this.tipoCliente)) {
        e.tipoCliente = 'Indica si es empresa o institución externa';
      }
      if (!this.cif || !/^[A-Za-z0-9]{8,12}$/.test(this.cif)) e.cif = 'Identificación fiscal no válida';
    }
    return e;
  }

  esDuplicada(solicitudes, usuarios) {
    return (
      usuarios.some((u) => u.email === this.email) ||
      solicitudes.some(
        (s) =>
          s.id !== this.id &&
          s.email === this.email &&
          [EstadoSolicitud.PENDIENTE, EstadoSolicitud.APROBADA].includes(s.estado),
      )
    );
  }

  #asegurarPendiente() {
    if (this.estado !== EstadoSolicitud.PENDIENTE) {
      throw conflicto('SOLICITUD_RESUELTA', 'La solicitud ya fue resuelta');
    }
  }

  // Devuelve los datos del usuario activo que debe crearse.
  aprobar(administradorId, ahora) {
    this.#asegurarPendiente();
    this.estado = EstadoSolicitud.APROBADA;
    this.resueltaPor = administradorId;
    this.fechaResolucion = ahora;
    return {
      nombre: this.nombre,
      apellidos: this.apellidos,
      email: this.email,
      contrasenaHash: this.contrasenaHash,
      telefono: this.telefono,
      activo: true,
      rol: this.tipoAcceso === TipoAcceso.INSTITUCIONAL ? Rol.UCO : Rol.EXTERNO_EMPRESA,
      tipoAcceso: this.tipoAcceso,
      entidad: this.entidad,
    };
  }

  rechazar(administradorId, ahora, motivo = null) {
    this.#asegurarPendiente();
    this.estado = EstadoSolicitud.RECHAZADA;
    this.resueltaPor = administradorId;
    this.fechaResolucion = ahora;
    this.motivoRechazo = motivo;
  }

  aPublico() {
    const { contrasenaHash, ...resto } = this; // eslint-disable-line no-unused-vars
    return resto;
  }
}
