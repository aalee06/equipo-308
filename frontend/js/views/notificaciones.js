import { api } from '../api.js';
import { html, montar, fFechaHora } from '../util.js';

// RF-17: avisos de reserva confirmada, rechazada o afectada por una avería.
export default async function notificaciones({ el, refrescarAvisos }) {
  const { notificaciones: lista } = await api.get('/notificaciones');
  montar(
    el,
    html`<div class="cabecera"><div><h1>Notificaciones</h1><p>Avisos sobre tus reservas y los equipos.</p></div></div>
      ${lista.length === 0
        ? html`<div class="vacio">No tienes notificaciones.</div>`
        : html`<div class="tarjeta"><ul class="lista-simple">${lista.map(
            (n) => html`<li>
              <div class="fila entre"><b>${n.titulo}</b><span class="mono suave pequeno">${fFechaHora(n.fecha)}</span></div>
              <div>${n.mensaje}</div>
              ${n.leida ? '' : html`<span class="insignia info">Nueva</span>`}
            </li>`,
          )}</ul></div>`}`,
  );
  if (lista.some((n) => !n.leida)) {
    await api.post('/notificaciones/leer');
    refrescarAvisos();
  }
}
