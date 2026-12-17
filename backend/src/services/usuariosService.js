import bcrypt from 'bcryptjs';
import { Usuario, Investigador } from '../domain/usuario.js';
import { SolicitudRegistro, validarContrasena } from '../domain/solicitudRegistro.js';
import { Cliente } from '../domain/facturacion.js';
import { EstadoSolicitud, Rol, TipoAcceso, TipoCliente, valores } from '../domain/enums.js';
import { ErrorNegocio, conflicto, invalido, noAutenticado, noEncontrado, prohibido } from '../errors.js';
import { r, validar } from '../validacion.js';

// Hash de cortesía para igualar el tiempo de respuesta cuando el correo no existe.
const HASH_FALSO = bcrypt.hashSync('no-existe', 10);

export class UsuariosService {
  constructor({ store, reloj, config, bitacora, correo }) {
    Object.assign(this, { store, reloj, config, bitacora, correo });
  }

  async cargar(id) {
    const fila = await this.store.porId('usuarios', id);
    return fila ? Usuario.desde(fila) : null;
  }

  async cargarMapa(ids) {
    const unicos = [...new Set(ids.filter((i) => i != null))];
    const filas = unicos.length ? await this.store.buscar('usuarios', { id: unicos }) : [];
    return new Map(filas.map((f) => [f.id, Usuario.desde(f)]));
  }

  // CICT.identificarUsuario: autentica y devuelve el usuario según su rol.
  async identificarUsuario(email, contrasena) {
    const correo = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const fila = correo ? await this.store.buscarUno('usuarios', { email: correo }) : null;
    if (fila) {
      const usuario = Usuario.desde(fila);
      if (await usuario.autenticar(contrasena)) {
        if (!usuario.activo) {
          throw new ErrorNegocio('CUENTA_DESACTIVADA', 'Tu cuenta está desactivada. Contacta con el CICT.', 403);
        }
        return usuario;
      }
      throw noAutenticado();
    }
    // Sin cuenta: si hay una solicitud con esa contraseña, informamos de su estado (sin filtrar datos).
    const sol = correo ? await this.store.buscarUno('solicitudesRegistro', { email: correo }) : null;
    if (sol && typeof contrasena === 'string' && (await bcrypt.compare(contrasena, sol.contrasenaHash))) {
      if (sol.estado === EstadoSolicitud.PENDIENTE) {
        throw new ErrorNegocio('SOLICITUD_PENDIENTE', 'Tu solicitud de acceso está pendiente de aprobación.', 403);
      }
      if (sol.estado === EstadoSolicitud.RECHAZADA) {
        throw new ErrorNegocio('SOLICITUD_RECHAZADA', 'Tu solicitud de acceso fue rechazada.', 403);
      }
    } else {
      await bcrypt.compare(String(contrasena ?? ''), HASH_FALSO);
    }
    throw noAutenticado();
  }

  // CU-01 / HU-04 / HU-05 / RF-01
  async registrarSolicitud(entrada) {
    const d = validar(entrada, {
      nombre: r.texto({ max: 80 }),
      apellidos: r.texto({ max: 120 }),
      email: r.email(),
      contrasena: r.texto({ min: 1, max: 72 }),
      telefono: r.texto({ max: 30, requerido: false }),
      tipoAcceso: r.enumerado(valores(TipoAcceso)),
      departamento: r.texto({ max: 120, requerido: false }),
      entidad: r.texto({ max: 120, requerido: false }),
      tipoCliente: r.enumerado(valores(TipoCliente), { requerido: false }),
      cif: r.texto({ max: 12, requerido: false }),
    });
    const solicitud = new SolicitudRegistro({
      ...d,
      contrasenaHash: null,
      estado: EstadoSolicitud.PENDIENTE,
      fechaSolicitud: this.reloj(),
    });
    const errores = solicitud.validarDatos(this.config);
    const errorPw = validarContrasena(d.contrasena);
    if (errorPw) errores.contrasena = errorPw;
    if (Object.keys(errores).length) throw invalido('Hay datos no válidos', errores);
    solicitud.contrasenaHash = await bcrypt.hash(d.contrasena, 10);

    const [solicitudes, usuarios] = await Promise.all([
      this.store.buscar('solicitudesRegistro', { email: d.email }),
      this.store.buscar('usuarios', { email: d.email }),
    ]);
    if (solicitud.esDuplicada(solicitudes, usuarios)) {
      throw conflicto('SOLICITUD_DUPLICADA', 'Ya existe una solicitud o una cuenta con este correo');
    }
    const { id: _sinId, ...datosFila } = solicitud; // eslint-disable-line no-unused-vars
    const fila = await this.store.crear('solicitudesRegistro', datosFila);
    return new SolicitudRegistro(fila).aPublico();
  }

  // CU-02 / HU-01
  async listarSolicitudes(estado) {
    const where = estado ? { estado } : {};
    const filas = await this.store.buscar('solicitudesRegistro', where, { orden: 'fechaSolicitud', desc: true });
    return filas.map((f) => new SolicitudRegistro(f).aPublico());
  }

  async #clienteDe(sol) {
    const esUCO = sol.tipoAcceso === TipoAcceso.INSTITUCIONAL;
    const nombre = esUCO ? sol.departamento : sol.entidad;
    const existente = esUCO
      ? await this.store.buscarUno('clientes', { tipo: TipoCliente.DEPARTAMENTO_UCO, nombre })
      : await this.store.buscarUno('clientes', { cif: sol.cif.toUpperCase() });
    if (existente) return existente;
    return this.store.crear('clientes', {
      nombre,
      tipo: esUCO ? TipoCliente.DEPARTAMENTO_UCO : sol.tipoCliente,
      cif: esUCO ? null : sol.cif.toUpperCase(),
    });
  }

  async revisarSolicitud(administrador, id, aprobar, motivo = null) {
    const fila = await this.store.porId('solicitudesRegistro', id);
    if (!fila) throw noEncontrado('Solicitud');
    const sol = new SolicitudRegistro(fila);
    const ahora = this.reloj();
    let usuario = null;

    if (aprobar) {
      const datos = sol.aprobar(administrador.id, ahora);
      const cliente = await this.#clienteDe(sol);
      usuario = await this.store.crear('usuarios', { ...datos, clienteId: cliente.id, creadoEn: ahora });
      await this.correo.enviar({
        para: sol.email,
        asunto: 'Tu acceso a SG-CICT ha sido aprobado',
        cuerpo: `Hola ${sol.nombre},\n\nTu solicitud de acceso ha sido aprobada. Ya puedes iniciar sesión en SG-CICT.\n\nCICT · Universidad de Córdoba`,
      });
    } else {
      sol.rechazar(administrador.id, ahora, motivo);
      await this.correo.enviar({
        para: sol.email,
        asunto: 'Tu solicitud de acceso a SG-CICT',
        cuerpo: `Hola ${sol.nombre},\n\nTu solicitud de acceso no ha sido aprobada.${motivo ? ` Motivo: ${motivo}` : ''}\n\nCICT · Universidad de Córdoba`,
      });
    }
    const { id: _omitido, ...cambios } = sol; // eslint-disable-line no-unused-vars
    const guardada = await this.store.actualizar('solicitudesRegistro', id, cambios);
    return { solicitud: new SolicitudRegistro(guardada).aPublico(), usuario: usuario ? Usuario.desde(usuario).aPublico() : null };
  }

  // CU-03 / HU-02
  async listarUsuarios() {
    const filas = await this.store.buscar('usuarios', {}, { orden: 'apellidos' });
    const clientes = new Map((await this.store.buscar('clientes')).map((c) => [c.id, c]));
    return filas.map((f) => ({ ...Usuario.desde(f).aPublico(), cliente: clientes.get(f.clienteId)?.nombre ?? null }));
  }

  async asignarRol(administrador, usuarioId, entrada) {
    const d = validar(entrada, {
      rol: r.enumerado(valores(Rol)),
      clienteId: (v) => (v == null || v === '' ? null : r.id()(v)),
    });
    const usuario = await this.cargar(usuarioId);
    if (!usuario) throw noEncontrado('Usuario');
    if (usuario.id === administrador.id) throw prohibido('No puedes cambiar tu propio rol');

    usuario.cambiarRol(d.rol);
    const destino = Usuario.desde({ ...usuario, rol: d.rol });
    let clienteId = d.clienteId ?? usuario.clienteId;
    if (destino instanceof Investigador) {
      if (!clienteId) {
        throw invalido('Un investigador debe estar asociado a un departamento o empresa', {
          clienteId: 'Selecciona el departamento o empresa',
        });
      }
      if (!(await this.store.porId('clientes', clienteId))) throw noEncontrado('Cliente');
    } else {
      clienteId = d.clienteId ?? usuario.clienteId;
    }
    const guardado = await this.store.actualizar('usuarios', usuario.id, { rol: d.rol, clienteId });
    await this.bitacora.evento({
      tipo: 'ROL_CAMBIADO',
      usuarioId: administrador.id,
      descripcion: `Rol de ${usuario.email} cambiado a ${d.rol}`,
    });
    return Usuario.desde(guardado).aPublico();
  }

  async listarClientes() {
    const filas = await this.store.buscar('clientes', {}, { orden: 'nombre' });
    return filas.map((c) => new Cliente(c));
  }
}
