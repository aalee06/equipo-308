// Cliente de la API REST. El token JWT vive en sessionStorage (se borra al cerrar la pestaña).
const CLAVE = 'sgcict.token';

export const sesion = {
  get token() {
    return sessionStorage.getItem(CLAVE);
  },
  set token(v) {
    if (v) sessionStorage.setItem(CLAVE, v);
    else sessionStorage.removeItem(CLAVE);
  },
};

export class ErrorApi extends Error {
  constructor(estado, error = {}) {
    super(error.mensaje ?? 'No se pudo conectar con el servidor');
    this.estado = estado;
    this.codigo = error.codigo ?? 'RED';
    this.detalles = error.detalles ?? null;
    this.datos = error;
  }
}

let alCaducar = () => {};
export const alSesionCaducada = (fn) => (alCaducar = fn);

const pedir = async (metodo, ruta, cuerpo) => {
  let resp;
  try {
    resp = await fetch(`/api${ruta}`, {
      method: metodo,
      headers: { 'content-type': 'application/json', ...(sesion.token ? { authorization: `Bearer ${sesion.token}` } : {}) },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi(0, { mensaje: 'No se pudo conectar con el servidor. Comprueba tu conexión.' });
  }
  const texto = await resp.text();
  const datos = texto ? JSON.parse(texto) : null;
  if (!resp.ok) {
    if (resp.status === 401 && sesion.token && !ruta.startsWith('/auth/login')) alCaducar();
    throw new ErrorApi(resp.status, datos?.error);
  }
  return datos;
};

export const api = {
  get: (ruta, params) => {
    const q = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString() : '';
    return pedir('GET', q ? `${ruta}?${q}` : ruta);
  },
  post: (ruta, cuerpo = {}) => pedir('POST', ruta, cuerpo),
  put: (ruta, cuerpo) => pedir('PUT', ruta, cuerpo),
  patch: (ruta, cuerpo) => pedir('PATCH', ruta, cuerpo),
  borrar: (ruta) => pedir('DELETE', ruta),
};
