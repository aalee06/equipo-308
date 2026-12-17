import jwt from 'jsonwebtoken';
import { noAutenticado, prohibido } from '../errors.js';

export const firmarToken = (usuario, config) =>
  jwt.sign({ sub: usuario.id, rol: usuario.rol }, config.jwtSecreto, { expiresIn: config.jwtExpira });

// Valida el token y carga SIEMPRE el usuario actual: así un cambio de rol o una desactivación surte efecto al instante.
export const autenticar = (cict, config) => async (req, _res, next) => {
  const cabecera = req.headers.authorization ?? '';
  const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : null;
  if (!token) throw noAutenticado('Debes iniciar sesión');
  let carga;
  try {
    carga = jwt.verify(token, config.jwtSecreto);
  } catch {
    throw noAutenticado('Tu sesión ha caducado. Vuelve a iniciar sesión.');
  }
  const usuario = await cict.usuarios.cargar(carga.sub);
  if (!usuario || !usuario.activo) throw noAutenticado('Cuenta no disponible');
  req.usuario = usuario;
  next();
};

// Autorización por función (RNF-02, HU-24): basta con tener alguna de las funciones indicadas.
export const requiere =
  (...funciones) =>
  (req, _res, next) => {
    if (!funciones.some((f) => req.usuario.tienePermiso(f))) throw prohibido();
    next();
  };
