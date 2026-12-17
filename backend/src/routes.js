import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { autenticar, firmarToken, requiere } from './middleware/auth.js';
import { ErrorNegocio } from './errors.js';
import { r, validar } from './validacion.js';

const num = (v) => (v == null || v === '' ? undefined : Number(v));
const idDe = (req, nombre = 'id') => {
  const n = Number(req.params[nombre]);
  if (!Number.isInteger(n) || n < 1) throw new ErrorNegocio('DATOS_INVALIDOS', 'Identificador no válido', 422);
  return n;
};

export const crearRutas = ({ cict, config, limitarLogin = true }) => {
  const api = Router();
  const auth = autenticar(cict, config);
  const limite = limitarLogin
    ? rateLimit({
        windowMs: 60_000,
        limit: 10,
        standardHeaders: true,
        legacyHeaders: false,
        handler: (_req, res) =>
          res.status(429).json({ error: { codigo: 'DEMASIADOS_INTENTOS', mensaje: 'Demasiados intentos. Espera un minuto.' } }),
      })
    : (_req, _res, next) => next();

  api.get('/salud', (_req, res) => res.json({ ok: true, demo: config.datosDemo, almacen: config.almacen }));

  // --- Acceso (RF-01, CU-01) ---------------------------------------------------------------
  api.post('/auth/login', limite, async (req, res) => {
    const usuario = await cict.identificarUsuario(req.body?.email, req.body?.contrasena);
    res.json({ token: firmarToken(usuario, config), usuario: usuario.aPublico() });
  });
  api.post('/registro', limite, async (req, res) => {
    res.status(201).json({ solicitud: await cict.registrarSolicitud(req.body) });
  });
  api.get('/auth/yo', auth, (req, res) => res.json({ usuario: req.usuario.aPublico() }));

  // Todo lo que sigue exige sesión.
  api.use(auth);

  // --- Administración: solicitudes, usuarios, catálogo (CU-02, CU-03, CU-04) ----------------
  api.get('/solicitudes', requiere('solicitudes.revisar'), async (req, res) => {
    res.json({ solicitudes: await cict.usuarios.listarSolicitudes(req.query.estado) });
  });
  api.post('/solicitudes/:id/aprobar', requiere('solicitudes.revisar'), async (req, res) => {
    res.json(await cict.usuarios.revisarSolicitud(req.usuario, idDe(req), true));
  });
  api.post('/solicitudes/:id/rechazar', requiere('solicitudes.revisar'), async (req, res) => {
    const { motivo } = validar(req.body, { motivo: r.texto({ max: 300, requerido: false }) });
    res.json(await cict.usuarios.revisarSolicitud(req.usuario, idDe(req), false, motivo));
  });
  api.get('/usuarios', requiere('usuarios.gestionar'), async (_req, res) => {
    res.json({ usuarios: await cict.usuarios.listarUsuarios() });
  });
  api.patch('/usuarios/:id/rol', requiere('usuarios.gestionar'), async (req, res) => {
    res.json({ usuario: await cict.usuarios.asignarRol(req.usuario, idDe(req), req.body) });
  });
  api.get('/clientes', requiere('usuarios.gestionar', 'informes.uso'), async (_req, res) => {
    res.json({ clientes: await cict.usuarios.listarClientes() });
  });
  api.get('/correo', requiere('correo.consultar'), async (_req, res) => {
    res.json({ correos: await cict.correosEnviados() });
  });

  // --- Catálogo (CU-05, HU-06) -----------------------------------------------------------------
  api.get('/zonas', requiere('catalogo.consultar'), async (_req, res) => {
    res.json({ zonas: await cict.catalogo.listarZonas() });
  });
  api.post('/zonas', requiere('catalogo.gestionar'), async (req, res) => {
    res.status(201).json({ zona: await cict.catalogo.crearZona(req.usuario, req.body) });
  });
  api.get('/equipos', requiere('catalogo.consultar'), async (req, res) => {
    const { q, ubicacion, zonaId, supervision, soloDisponibles } = req.query;
    res.json(
      await cict.buscarEquipos({
        q: typeof q === 'string' ? q : '',
        ubicacion: typeof ubicacion === 'string' && ubicacion ? ubicacion : undefined,
        zonaId: num(zonaId),
        supervision: supervision === 'true' ? true : supervision === 'false' ? false : undefined,
        soloDisponibles: soloDisponibles === 'true',
      }),
    );
  });
  api.get('/equipos/:id', requiere('catalogo.consultar'), async (req, res) => {
    res.json({ equipo: await cict.catalogo.obtenerEquipo(idDe(req)) });
  });
  api.post('/equipos', requiere('catalogo.gestionar'), async (req, res) => {
    res.status(201).json({ equipo: await cict.catalogo.crearEquipo(req.usuario, req.body) });
  });
  api.put('/equipos/:id', requiere('catalogo.gestionar'), async (req, res) => {
    res.json({ equipo: await cict.catalogo.editarEquipo(req.usuario, idDe(req), req.body) });
  });
  api.delete('/equipos/:id', requiere('catalogo.gestionar'), async (req, res) => {
    await cict.catalogo.retirarEquipo(req.usuario, idDe(req));
    res.status(204).end();
  });

  // --- Mantenimiento (CU-12, CU-13, CU-14, CU-16) ----------------------------------------------
  api.patch('/equipos/:id/estado', requiere('equipos.estado'), async (req, res) => {
    res.json(await cict.mantenimiento.cambiarEstadoEquipo(req.usuario, idDe(req), req.body));
  });
  api.get('/equipos/:id/revisiones', requiere('averias.consultar', 'revisiones.registrar'), async (req, res) => {
    res.json({ revisiones: await cict.mantenimiento.listarRevisiones(idDe(req)) });
  });
  api.post('/equipos/:id/revisiones', requiere('revisiones.registrar'), async (req, res) => {
    res.status(201).json({ revision: await cict.mantenimiento.registrarRevision(req.usuario, idDe(req), req.body) });
  });
  api.get('/equipos/:id/historial', requiere('historial.consultar'), async (req, res) => {
    res.json({ eventos: await cict.mantenimiento.historial(idDe(req)) });
  });
  api.get('/averias', requiere('averias.consultar'), async (req, res) => {
    res.json({ partes: await cict.mantenimiento.listarPartes(req.query.estado) });
  });
  api.post('/averias', requiere('averias.registrar'), async (req, res) => {
    res.status(201).json(await cict.registrarAveria(req.usuario, req.body));
  });
  api.post('/averias/:id/resolver', requiere('averias.resolver'), async (req, res) => {
    res.json(await cict.resolverAveria(req.usuario, idDe(req), req.body));
  });

  // --- Reservas (CU-06 … CU-11) --------------------------------------------------------------------
  api.post('/reservas', requiere('reservas.reservar'), async (req, res) => {
    res.status(201).json(await cict.reservarEquipo(req.usuario, req.body));
  });
  api.get('/reservas/mias', requiere('reservas.propias'), async (req, res) => {
    res.json({ reservas: await cict.reservas.misReservas(req.usuario) });
  });
  api.post('/reservas/:id/cancelar', requiere('reservas.propias'), async (req, res) => {
    res.json({ reserva: await cict.reservas.cancelarReserva(req.usuario, idDe(req)) });
  });
  api.get('/supervision', requiere('supervision.consultar'), async (_req, res) => {
    res.json({ reservas: await cict.reservas.reservasSupervision() });
  });
  api.post('/supervision/:id/asignar', requiere('supervision.consultar'), async (req, res) => {
    res.json({ solicitud: await cict.reservas.asignarTecnico(req.usuario, idDe(req)) });
  });

  // --- Facturación (CU-18, CU-19, CU-20) ---------------------------------------------------------
  api.get('/informes/uso', requiere('informes.uso'), async (req, res) => {
    res.json(await cict.facturacion.informeUso(req.query));
  });
  api.get('/informes/actividad', requiere('informes.actividad'), async (req, res) => {
    res.json({ informe: await cict.facturacion.informeActividad(req.query) });
  });
  api.get('/facturas', requiere('facturas.consultar'), async (req, res) => {
    res.json({ facturas: await cict.facturacion.listarFacturas({ mes: num(req.query.mes), anio: num(req.query.anio) }) });
  });
  api.post('/facturas/emitir', requiere('facturas.emitir'), async (req, res) => {
    res.status(201).json(await cict.emitirFacturas(req.usuario, req.body));
  });

  // --- Notificaciones (RF-17) --------------------------------------------------------------------------
  api.get('/notificaciones', async (req, res) => {
    res.json({ notificaciones: await cict.notificaciones(req.usuario) });
  });
  api.post('/notificaciones/leer', async (req, res) => {
    res.json({ marcadas: await cict.marcarNotificacionesLeidas(req.usuario) });
  });

  return api;
};
