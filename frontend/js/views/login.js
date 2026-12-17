import { api, ErrorApi } from '../api.js';
import { html, montar, logoSvg, raw } from '../util.js';

const ANILLOS = raw(
  '<svg class="anillos" viewBox="0 0 400 400" aria-hidden="true" fill="none" stroke="#fff"><circle cx="200" cy="200" r="190" stroke-width="1"/><circle cx="200" cy="200" r="150" stroke-width="2"/><circle cx="200" cy="200" r="108" stroke-width="1"/><circle cx="200" cy="200" r="70" stroke-width="3"/><circle cx="200" cy="200" r="34" stroke-width="1"/><circle cx="200" cy="200" r="8" fill="#fff"/></svg>',
);

const DEMO = [
  ['Admin', 'admin@cict.uco.es'],
  ['Investigadora UCO', 'lucia.moreno@uco.es'],
  ['Empresa externa', 'carlos@biolab.example.com'],
  ['Técnico', 'tecnico@cict.uco.es'],
  ['Facturación', 'facturacion@cict.uco.es'],
];

export default async function login({ el, entrar }) {
  let demo = false;
  try {
    demo = (await api.get('/salud')).demo;
  } catch {
    /* sin servidor: el formulario mostrará el error al enviar */
  }
  montar(
    el,
    html`<div class="acceso">
      <section class="acceso-lema">
        <div class="fila">${logoSvg(42)}<b style="font-family:var(--serif);font-size:1.3rem">SG-CICT</b></div>
        <div>
          <h1>Equipos y laboratorios, sin solapamientos.</h1>
          <p>Plataforma del Centro de Instrumentación Científica y Técnica de la Universidad de Córdoba, Campus de Rabanales.</p>
          <ul>
            <li>Consulta la disponibilidad real de cada equipo</li>
            <li>Reserva franjas con prioridad para la comunidad UCO</li>
            <li>Seguimiento de averías, revisiones y facturación mensual</li>
          </ul>
        </div>
        <span class="pequeno" style="color:#e9c5d0">Centro de Instrumentación Científica y Técnica · UCO</span>
        ${ANILLOS}
      </section>
      <section class="acceso-form">
        <div class="caja">
          <h2>Iniciar sesión</h2>
          <p class="suave">Accede con tu cuenta del CICT.</p>
          <form id="form-login" novalidate>
            <div class="aviso-caja error" id="error-login" hidden role="alert"></div>
            <div class="campo"><label for="email">Correo electrónico</label><input id="email" name="email" type="email" autocomplete="username" required /></div>
            <div class="campo"><label for="contrasena">Contraseña</label><input id="contrasena" name="contrasena" type="password" autocomplete="current-password" required /></div>
            <button class="btn primario" style="width:100%" type="submit">Entrar</button>
          </form>
          <p class="pequeno" style="margin-top:16px">¿Aún no tienes cuenta? <a href="#/registro">Solicita acceso</a> (la aprueba el administrador).</p>
          ${demo
            ? html`<div class="demo">
                <span class="etq">Cuentas de demostración · contraseña <span class="mono">Demo1234</span></span>
                <div class="chips">${DEMO.map(([n, e]) => html`<button type="button" data-email="${e}">${n}</button>`)}</div>
              </div>`
            : ''}
        </div>
      </section>
    </div>`,
  );

  const form = el.querySelector('#form-login');
  const caja = el.querySelector('#error-login');
  el.querySelectorAll('[data-email]').forEach((b) =>
    b.addEventListener('click', () => {
      form.email.value = b.dataset.email;
      form.contrasena.value = 'Demo1234';
      form.contrasena.focus();
    }),
  );
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    caja.hidden = true;
    const boton = form.querySelector('button[type=submit]');
    boton.disabled = true;
    try {
      await entrar(await api.post('/auth/login', { email: form.email.value, contrasena: form.contrasena.value }));
    } catch (err) {
      caja.className = `aviso-caja ${err instanceof ErrorApi && err.codigo.startsWith('SOLICITUD') ? 'aviso' : 'error'}`;
      caja.textContent = err.message;
      caja.hidden = false;
    } finally {
      boton.disabled = false;
    }
  });
  form.email.focus();
}
