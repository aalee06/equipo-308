// Errores de negocio con código estable, mensaje legible y estado HTTP.
export class ErrorNegocio extends Error {
  constructor(codigo, mensaje, estado = 400, extra = undefined) {
    super(mensaje);
    this.name = 'ErrorNegocio';
    this.codigo = codigo;
    this.estado = estado;
    this.extra = extra;
  }
}

export const noEncontrado = (que) => new ErrorNegocio('NO_ENCONTRADO', `${que} no encontrado`, 404);
export const prohibido = (m = 'No tienes permiso para realizar esta acción') =>
  new ErrorNegocio('PROHIBIDO', m, 403);
export const noAutenticado = (m = 'Credenciales no válidas o sesión caducada') =>
  new ErrorNegocio('NO_AUTENTICADO', m, 401);
export const conflicto = (codigo, mensaje, extra) => new ErrorNegocio(codigo, mensaje, 409, extra);
export const invalido = (mensaje, detalles) =>
  new ErrorNegocio('DATOS_INVALIDOS', mensaje, 422, detalles ? { detalles } : undefined);
