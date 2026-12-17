import bcrypt from 'bcryptjs';
import { Rol } from './enums.js';
import { invalido } from '../errors.js';

// Funciones del sistema que cada rol puede ejecutar (RNF-02, HU-02, HU-24).
const INVESTIGADOR = ['catalogo.consultar', 'reservas.reservar', 'reservas.propias'];

export const PERMISOS = Object.freeze({
  [Rol.ADMINISTRADOR]: [
    'catalogo.consultar',
    'catalogo.gestionar',
    'solicitudes.revisar',
    'usuarios.gestionar',
    'historial.consultar',
    'averias.consultar',
    'informes.uso',
    'informes.actividad',
    'facturas.consultar',
    'correo.consultar',
  ],
  [Rol.UCO]: INVESTIGADOR,
  [Rol.EXTERNO_EMPRESA]: INVESTIGADOR,
  [Rol.TECNICO]: [
    'catalogo.consultar',
    'equipos.estado',
    'revisiones.registrar',
    'averias.consultar',
    'averias.registrar',
    'averias.resolver',
    'supervision.consultar',
    'historial.consultar',
  ],
  [Rol.FACTURACION]: [
    'catalogo.consultar',
    'informes.uso',
    'informes.actividad',
    'facturas.emitir',
    'facturas.consultar',
  ],
  // [Q11] Funciones pendientes de definir con el cliente: solo consulta del catálogo.
  [Rol.USUARIO_CICT]: ['catalogo.consultar'],
});

export class Usuario {
  constructor(d) {
    if (new.target === Usuario) throw new TypeError('Usuario es una clase abstracta');
    this.id = d.id;
    this.nombre = d.nombre;
    this.apellidos = d.apellidos;
    this.email = d.email;
    this.contrasenaHash = d.contrasenaHash;
    this.rol = d.rol;
    this.activo = d.activo ?? true;
    this.telefono = d.telefono ?? null;
    this.clienteId = d.clienteId ?? null;
  }

  async autenticar(contrasena) {
    if (typeof contrasena !== 'string' || contrasena.length === 0) return false;
    return bcrypt.compare(contrasena, this.contrasenaHash);
  }

  tienePermiso(funcion) {
    return (PERMISOS[this.rol] ?? []).includes(funcion);
  }

  cambiarRol(rol) {
    if (!Object.values(Rol).includes(rol)) throw invalido('Rol no válido');
    this.rol = rol;
  }

  nombreCompleto() {
    return `${this.nombre} ${this.apellidos}`.trim();
  }

  // Vista que viaja al cliente: nunca incluye el hash de la contraseña (RGPD / AS-01).
  aPublico() {
    return {
      id: this.id,
      nombre: this.nombre,
      apellidos: this.apellidos,
      email: this.email,
      rol: this.rol,
      activo: this.activo,
      telefono: this.telefono,
      clienteId: this.clienteId,
      permisos: PERMISOS[this.rol] ?? [],
    };
  }

  // Fábrica: la jerarquía de subclases se resuelve a partir del rol almacenado (decisión de diseño 8).
  static desde(fila) {
    const Clase = {
      [Rol.ADMINISTRADOR]: Administrador,
      [Rol.UCO]: InvestigadorUCO,
      [Rol.EXTERNO_EMPRESA]: InvestigadorExterno,
      [Rol.TECNICO]: Tecnico,
      [Rol.FACTURACION]: ResponsableFacturacion,
      [Rol.USUARIO_CICT]: UsuarioCICT,
    }[fila.rol];
    if (!Clase) throw new Error(`Rol desconocido: ${fila.rol}`);
    return new Clase(fila);
  }
}

export class Administrador extends Usuario {}

export class Investigador extends Usuario {
  constructor(d) {
    super(d);
    if (new.target === Investigador) throw new TypeError('Investigador es una clase abstracta');
  }

  // Operación abstracta: prioridad en conflictos de reserva (RF-06).
  getPrioridad() {
    throw new Error('getPrioridad() debe implementarse en la subclase');
  }
}

export class InvestigadorUCO extends Investigador {
  constructor(d) {
    super(d);
    this.codigoUCO = d.codigoUCO ?? null;
  }
  getPrioridad() {
    return 2;
  }
}

export class InvestigadorExterno extends Investigador {
  constructor(d) {
    super(d);
    this.tipoAcceso = d.tipoAcceso ?? null;
    this.entidad = d.entidad ?? null;
  }
  getPrioridad() {
    return 1;
  }
}

export class Tecnico extends Usuario {
  constructor(d) {
    super(d);
    this.especialidad = d.especialidad ?? null;
  }
}

export class ResponsableFacturacion extends Usuario {
  constructor(d) {
    super(d);
    this.departamento = d.departamento ?? null;
  }
}

// Rol sin funciones definidas todavía (HU-22, Q11).
export class UsuarioCICT extends Usuario {}
