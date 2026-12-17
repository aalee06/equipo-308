// Utilidades de interfaz. Todo texto dinámico se escapa por defecto (HU-24: protección frente a XSS).
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

class Html {
  constructor(s) {
    this.s = s;
  }
  toString() {
    return this.s;
  }
}
export const raw = (s) => new Html(s);
const pinta = (v) => (v == null || v === false ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(pinta).join('') : esc(v));
export const html = (strings, ...vals) => new Html(strings.reduce((out, s, i) => out + s + (i < vals.length ? pinta(vals[i]) : ''), ''));
export const montar = (el, contenido) => {
  el.innerHTML = contenido instanceof Html ? contenido.s : esc(contenido);
};

// ---- Formatos ---------------------------------------------------------------------------------
const f = (opts) => new Intl.DateTimeFormat('es-ES', opts);
const fFechaHoraI = f({ day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const fFechaI = f({ day: '2-digit', month: 'short', year: 'numeric' });
const fHoraI = f({ hour: '2-digit', minute: '2-digit' });
export const fFecha = (d) => (d ? fFechaI.format(new Date(d)) : '—');
export const fFechaHora = (d) => (d ? fFechaHoraI.format(new Date(d)) : '—');
export const fRango = (ini, fin) => {
  const a = new Date(ini);
  const b = new Date(fin);
  const mismoDia = a.toDateString() === b.toDateString();
  return mismoDia ? `${fFechaI.format(a)} · ${fHoraI.format(a)}–${fHoraI.format(b)}` : `${fFechaHoraI.format(a)} → ${fFechaHoraI.format(b)}`;
};
export const euros = (n) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n ?? 0);
export const horas = (n) => `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(n ?? 0)} h`;
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// Valor para <input type="datetime-local"> en hora local.
export const aInputLocal = (d) => {
  const x = new Date(d);
  const p = (n) => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`;
};
export const aInputFecha = (d) => aInputLocal(d).slice(0, 10);

// ---- Etiquetas de estado ------------------------------------------------------------------------
const DISPONIBILIDAD = {
  DISPONIBLE: ['ok', 'Disponible'],
  EN_MANTENIMIENTO: ['aviso', 'En mantenimiento'],
  AVERIADO: ['error', 'Averiado'],
  ZONA_BLOQUEADA: ['error', 'Zona bloqueada'],
};
export const insigniaDisponibilidad = (equipo) => {
  if (equipo.ocupadoAhora) return html`<span class="insignia info">En uso ahora</span>`;
  const [clase, texto] = DISPONIBILIDAD[equipo.disponibilidad] ?? ['gris', equipo.disponibilidad];
  return html`<span class="insignia ${clase}">${texto}</span>`;
};
export const claseDisponibilidad = (equipo) => (DISPONIBILIDAD[equipo.disponibilidad]?.[0] ?? '');

const ESTADOS = {
  CONFIRMADA: ['ok', 'Confirmada'],
  CANCELADA: ['gris', 'Cancelada'],
  NO_CONCEDIDA: ['error', 'No concedida'],
  PENDIENTE: ['aviso', 'Pendiente'],
  APROBADA: ['ok', 'Aprobada'],
  RECHAZADA: ['error', 'Rechazada'],
  ASIGNADA: ['ok', 'Asignada'],
  ABIERTO: ['error', 'Abierto'],
  RESUELTO: ['ok', 'Resuelto'],
  ENVIADO: ['ok', 'Enviado'],
  ERROR: ['error', 'Error'],
};
export const insignia = (estado) => {
  const [clase, texto] = ESTADOS[estado] ?? ['gris', estado];
  return html`<span class="insignia ${clase}">${texto}</span>`;
};

export const ROLES = {
  ADMINISTRADOR: 'Administrador',
  UCO: 'Investigador UCO',
  EXTERNO_EMPRESA: 'Investigador externo / empresa',
  TECNICO: 'Técnico de laboratorio',
  FACTURACION: 'Responsable de facturación',
  USUARIO_CICT: 'Usuario CICT',
};

// ---- Interacción ------------------------------------------------------------------------------------
export const toast = (mensaje, tipo = '') => {
  const t = document.createElement('div');
  t.className = `toast ${tipo}`;
  t.textContent = mensaje;
  document.getElementById('toasts').append(t);
  setTimeout(() => t.remove(), 4500);
};

// Delegación de eventos: evita manejadores inline (compatibles con la política CSP).
// Registrar de nuevo el mismo (evento, selector) sobre la misma raíz sustituye al manejador anterior,
// de modo que volver a dibujar una vista no duplica los manejadores.
const registrados = new WeakMap();
export const delegar = (raiz, evento, selector, manejador) => {
  const claves = registrados.get(raiz) ?? new Map();
  registrados.set(raiz, claves);
  const clave = `${evento}|${selector}`;
  if (claves.has(clave)) raiz.removeEventListener(evento, claves.get(clave));
  const escucha = (e) => {
    const el = e.target.closest(selector);
    if (el && raiz.contains(el)) manejador(e, el);
  };
  claves.set(clave, escucha);
  raiz.addEventListener(evento, escucha);
};

export const debounce = (fn, ms = 250) => {
  let id;
  return (...a) => {
    clearTimeout(id);
    id = setTimeout(() => fn(...a), ms);
  };
};

// Diálogo modal reutilizable. `cuerpo` es HTML (ya escapado con html``); devuelve los datos del formulario o null.
export const dialogo = ({ titulo, cuerpo, aceptar = 'Aceptar', peligro = false, alAceptar }) =>
  new Promise((resolver) => {
    const d = document.createElement('dialog');
    montar(
      d,
      html`<form method="dialog">
        <h2>${titulo}</h2>
        <div class="cuerpo-dialogo">${cuerpo}</div>
        <p class="aviso-caja error" hidden data-error-dialogo></p>
        <div class="pie">
          <button type="button" class="btn" value="cancelar" data-cancelar>Cancelar</button>
          <button type="submit" class="btn ${peligro ? 'peligro' : 'primario'}">${aceptar}</button>
        </div>
      </form>`,
    );
    document.body.append(d);
    const cerrar = (valor) => {
      d.close();
      d.remove();
      resolver(valor);
    };
    d.querySelector('[data-cancelar]').addEventListener('click', () => cerrar(null));
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      cerrar(null);
    });
    d.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const datos = Object.fromEntries(new FormData(e.target));
      if (!alAceptar) return cerrar(datos);
      const aviso = d.querySelector('[data-error-dialogo]');
      aviso.hidden = true;
      try {
        cerrar(await alAceptar(datos));
      } catch (err) {
        aviso.textContent = err.message;
        aviso.hidden = false;
      }
    });
    d.showModal();
    d.querySelector('input, select, textarea, .btn.primario, .btn.peligro')?.focus();
  });

export const confirmar = (titulo, mensaje, aceptar = 'Confirmar', peligro = false) =>
  dialogo({ titulo, cuerpo: html`<p>${mensaje}</p>`, aceptar, peligro }).then((r) => r !== null);

// Muestra los errores de validación del servidor junto a cada campo.
export const pintarErrores = (formulario, detalles = {}) => {
  formulario.querySelectorAll('.campo').forEach((c) => {
    c.classList.remove('invalido');
    c.querySelector('.error-campo')?.remove();
  });
  for (const [campo, mensaje] of Object.entries(detalles)) {
    const el = formulario.querySelector(`[name="${campo}"]`)?.closest('.campo');
    if (!el) continue;
    el.classList.add('invalido');
    const p = document.createElement('div');
    p.className = 'error-campo';
    p.textContent = mensaje;
    el.append(p);
  }
};

const ICONOS = {
  catalogo: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
  reservas: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  campana: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  llave: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  usuarios: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  solicitudes: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>',
  correo: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
  grafica: '<path d="M3 3v18h18"/><path d="M7 16V9M12 16V5M17 16v-4"/>',
  euro: '<path d="M4 10h12M4 14h9M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/>',
  portapapeles: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
  alerta: '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3z"/><path d="M12 9v4M12 17h.01"/>',
  salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  caja: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
};
export const icono = (nombre) => raw(`<svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[nombre] ?? ''}</svg>`);

export const logoSvg = (tam = 34) =>
  raw(`<svg width="${tam}" height="${tam}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#7a1f3d"/><circle cx="20" cy="20" r="13" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/><circle cx="20" cy="20" r="8" fill="none" stroke="#fff" stroke-width="2"/><circle cx="20" cy="20" r="3" fill="#fff"/></svg>`);
