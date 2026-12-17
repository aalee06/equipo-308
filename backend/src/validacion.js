import { invalido } from './errors.js';

// Cada regla recibe el valor crudo y devuelve el valor limpio o lanza Error(mensaje).
export const validar = (entrada, reglas) => {
  const salida = {};
  const errores = {};
  for (const [campo, regla] of Object.entries(reglas)) {
    try {
      salida[campo] = regla(entrada?.[campo]);
    } catch (e) {
      errores[campo] = e.message;
    }
  }
  if (Object.keys(errores).length > 0) throw invalido('Hay datos no válidos', errores);
  return salida;
};

const falta = (v) => v == null || (typeof v === 'string' && v.trim() === '');

export const r = {
  texto:
    ({ min = 1, max = 200, requerido = true } = {}) =>
    (v) => {
      if (falta(v)) {
        if (requerido) throw new Error('Campo obligatorio');
        return null;
      }
      if (typeof v !== 'string') throw new Error('Debe ser texto');
      const t = v.trim();
      if (t.length < min) throw new Error(`Mínimo ${min} caracteres`);
      if (t.length > max) throw new Error(`Máximo ${max} caracteres`);
      return t;
    },

  email:
    ({ requerido = true } = {}) =>
    (v) => {
      if (falta(v)) {
        if (requerido) throw new Error('Campo obligatorio');
        return null;
      }
      const t = String(v).trim().toLowerCase();
      if (t.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) throw new Error('Correo no válido');
      return t;
    },

  entero:
    ({ min = -Infinity, max = Infinity, requerido = true } = {}) =>
    (v) => {
      if (falta(v)) {
        if (requerido) throw new Error('Campo obligatorio');
        return null;
      }
      const n = Number(v);
      if (!Number.isInteger(n)) throw new Error('Debe ser un número entero');
      if (n < min || n > max) throw new Error(`Debe estar entre ${min} y ${max}`);
      return n;
    },

  id: () => r.entero({ min: 1 }),

  booleano:
    ({ defecto = false } = {}) =>
    (v) => {
      if (v == null || v === '') return defecto;
      if (typeof v === 'boolean') return v;
      if (v === 'true' || v === 1 || v === '1') return true;
      if (v === 'false' || v === 0 || v === '0') return false;
      throw new Error('Debe ser verdadero o falso');
    },

  enumerado:
    (valores, { requerido = true } = {}) =>
    (v) => {
      if (falta(v)) {
        if (requerido) throw new Error('Campo obligatorio');
        return null;
      }
      if (!valores.includes(v)) throw new Error(`Valor no permitido (${valores.join(', ')})`);
      return v;
    },

  fecha:
    ({ requerido = true } = {}) =>
    (v) => {
      if (falta(v)) {
        if (requerido) throw new Error('Campo obligatorio');
        return null;
      }
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) throw new Error('Fecha no válida');
      return d;
    },
};
