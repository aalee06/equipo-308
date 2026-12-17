import { api, sesion, alSesionCaducada } from './api.js';
import { html, montar, icono, logoSvg, toast, ROLES } from './util.js';

// Navegación por rol: cada entrada exige alguna de las funciones indicadas (las mismas que valida el servidor).
const NAV = [
  { grupo: 'Equipos', items: [
    { ruta: '/catalogo', texto: 'Catálogo', icono: 'catalogo', permisos: ['catalogo.consultar'] },
    { ruta: '/reservas', texto: 'Mis reservas', icono: 'reservas', permisos: ['reservas.propias'] },
  ] },
  { grupo: 'Laboratorio', items: [
    { ruta: '/averias', texto: 'Averías y partes', icono: 'alerta', permisos: ['averias.consultar'] },
    { ruta: '/supervision', texto: 'Supervisión', icono: 'portapapeles', permisos: ['supervision.consultar'] },
  ] },
  { grupo: 'Administración', items: [
    { ruta: '/admin/solicitudes', texto: 'Solicitudes de acceso', icono: 'solicitudes', permisos: ['solicitudes.revisar'] },
    { ruta: '/admin/usuarios', texto: 'Usuarios y roles', icono: 'usuarios', permisos: ['usuarios.gestionar'] },
    { ruta: '/admin/equipos', texto: 'Gestión del catálogo', icono: 'caja', permisos: ['catalogo.gestionar'] },
    { ruta: '/admin/correo', texto: 'Correos enviados', icono: 'correo', permisos: ['correo.consultar'] },
  ] },
  { grupo: 'Facturación', items: [
    { ruta: '/facturacion/uso', texto: 'Informe de uso', icono: 'doc', permisos: ['informes.uso'] },
    { ruta: '/facturacion/actividad', texto: 'Actividad mensual', icono: 'grafica', permisos: ['informes.actividad'] },
    { ruta: '/facturacion/facturas', texto: 'Facturas', icono: 'euro', permisos: ['facturas.consultar'] },
  ] },
  { grupo: 'Cuenta', items: [{ ruta: '/notificaciones', texto: 'Notificaciones', icono: 'campana', permisos: [], aviso: true }] },
];

// Tabla de rutas: patrón → módulo de vista. Las rutas públicas no requieren sesión.
const RUTAS = [
  { patron: /^\/login$/, vista: './views/login.js', publica: true },
  { patron: /^\/registro$/, vista: './views/registro.js', publica: true },
  { patron: /^\/catalogo$/, vista: './views/catalogo.js', permisos: ['catalogo.consultar'] },
  { patron: /^\/equipos\/(\d+)$/, vista: './views/equipo.js', permisos: ['catalogo.consultar'] },
  { patron: /^\/reservas$/, vista: './views/misReservas.js', permisos: ['reservas.propias'] },
  { patron: /^\/notificaciones$/, vista: './views/notificaciones.js', permisos: [] },
  { patron: /^\/supervision$/, vista: './views/supervision.js', permisos: ['supervision.consultar'] },
  { patron: /^\/averias$/, vista: './views/averias.js', permisos: ['averias.consultar'] },
  { patron: /^\/admin\/solicitudes$/, vista: './views/adminSolicitudes.js', permisos: ['solicitudes.revisar'] },
  { patron: /^\/admin\/usuarios$/, vista: './views/adminUsuarios.js', permisos: ['usuarios.gestionar'] },
  { patron: /^\/admin\/equipos$/, vista: './views/adminEquipos.js', permisos: ['catalogo.gestionar'] },
  { patron: /^\/admin\/correo$/, vista: './views/adminCorreo.js', permisos: ['correo.consultar'] },
  { patron: /^\/facturacion\/uso$/, vista: './views/facturacionUso.js', permisos: ['informes.uso'] },
  { patron: /^\/facturacion\/actividad$/, vista: './views/facturacionActividad.js', permisos: ['informes.actividad'] },
  { patron: /^\/facturacion\/facturas$/, vista: './views/facturacionFacturas.js', permisos: ['facturas.consultar'] },
];

const raiz = document.getElementById('app');
const estado = { usuario: null, sinLeer: 0 };

const tiene = (permisos) => permisos.length === 0 || permisos.some((p) => estado.usuario.permisos.includes(p));
const primeraRuta = () => NAV.flatMap((g) => g.items).find((i) => i.permisos.length && tiene(i.permisos))?.ruta ?? '/notificaciones';

export const ir = (ruta) => {
  location.hash = `#${ruta}`;
};
export const refrescarAvisos = async () => {
  if (!estado.usuario) return;
  try {
    const { notificaciones } = await api.get('/notificaciones');
    estado.sinLeer = notificaciones.filter((n) => !n.leida).length;
    const c = document.querySelector('[data-contador-avisos]');
    if (c) {
      c.textContent = estado.sinLeer;
      c.hidden = estado.sinLeer === 0;
    }
  } catch {
    /* el aviso es accesorio: no interrumpe la navegación */
  }
};

const cerrarSesion = () => {
  sesion.token = null;
  estado.usuario = null;
  ir('/login');
};
alSesionCaducada(() => {
  toast('Tu sesión ha caducado. Vuelve a iniciar sesión.', 'error');
  cerrarSesion();
});

const analizarHash = () => {
  const [ruta, consulta = ''] = (location.hash.slice(1) || '/').split('?');
  return { ruta, query: Object.fromEntries(new URLSearchParams(consulta)) };
};

const dibujarShell = (rutaActual) => {
  const u = estado.usuario;
  const grupos = NAV.map((g) => ({ ...g, items: g.items.filter((i) => i.permisos.length === 0 || tiene(i.permisos)) })).filter((g) => g.items.length);
  montar(
    raiz,
    html`<div class="shell">
      <aside class="lateral">
        <a class="marca" href="#/">
          ${logoSvg(36)}
          <span><b>SG-CICT</b><small>Universidad de Córdoba</small></span>
        </a>
        <nav class="nav" aria-label="Navegación principal">
          ${grupos.map(
            (g) => html`<h4>${g.grupo}</h4>${g.items.map(
              (i) => html`<a href="#${i.ruta}" ${rutaActual === i.ruta ? html`aria-current="page"` : ''}>
                ${icono(i.icono)} ${i.texto}
                ${i.aviso ? html`<span class="contador" data-contador-avisos ${estado.sinLeer ? '' : 'hidden'}>${estado.sinLeer}</span>` : ''}
              </a>`,
            )}`,
          )}
        </nav>
        <div class="usuario-caja">
          <b>${u.nombre} ${u.apellidos}</b>
          <span class="rol">${ROLES[u.rol] ?? u.rol}</span><br />
          <button class="btn fantasma chico" data-salir>${icono('salir')} Cerrar sesión</button>
        </div>
      </aside>
      <main class="principal" id="contenido" tabindex="-1"></main>
    </div>`,
  );
  raiz.querySelector('[data-salir]').addEventListener('click', cerrarSesion);
  return raiz.querySelector('#contenido');
};

let versionRender = 0;
const pintar = async () => {
  const mia = ++versionRender;
  const { ruta, query } = analizarHash();

  if (sesion.token && !estado.usuario) {
    try {
      estado.usuario = (await api.get('/auth/yo')).usuario;
    } catch {
      sesion.token = null;
    }
  }
  const definicion = RUTAS.find((r) => r.patron.test(ruta));

  if (!estado.usuario) {
    if (definicion?.publica) return cargarVista(definicion, ruta, query, raiz, mia);
    return ir('/login');
  }
  if (!definicion || definicion.publica) return ir(primeraRuta());
  if (!tiene(definicion.permisos)) {
    toast('No tienes permiso para acceder a esa sección', 'error');
    return ir(primeraRuta());
  }
  // Se reutiliza el shell si ya está dibujado para no parpadear al navegar.
  const existente = raiz.querySelector('.shell');
  const contenido = existente ? raiz.querySelector('#contenido') : dibujarShell(ruta);
  if (existente) {
    raiz.querySelectorAll('.nav a').forEach((a) => (a.getAttribute('href') === `#${ruta}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  }
  montar(contenido, html`<div class="cargando">Cargando…</div>`);
  await cargarVista(definicion, ruta, query, contenido, mia);
  if (ruta !== '/notificaciones') refrescarAvisos();
};

const cargarVista = async (definicion, ruta, query, el, version) => {
  const params = definicion.patron.exec(ruta).slice(1);
  try {
    const modulo = await import(definicion.vista);
    if (version !== versionRender) return;
    el.focus?.({ preventScroll: true });
    await modulo.default({ el, params, query, usuario: estado.usuario, ir, refrescarAvisos, entrar });
  } catch (err) {
    if (version !== versionRender) return;
    montar(el, html`<div class="aviso-caja error">${err.message || 'Se ha producido un error inesperado'}</div>`);
    if (err.estado === undefined) console.error(err);
  }
};

const entrar = async ({ token, usuario }) => {
  sesion.token = token;
  estado.usuario = usuario;
  raiz.innerHTML = '';
  ir(primeraRuta());
};

window.addEventListener('hashchange', pintar);
pintar();
