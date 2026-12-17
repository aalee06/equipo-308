import { api } from '../api.js';
import { html, montar, insignia, fFechaHora } from '../util.js';

// Bandeja de salida: avisos de equipo reparado (CU-17) y de alta de cuenta (CU-02).
export default async function correo({ el }) {
  const { correos } = await api.get('/correo');
  montar(
    el,
    html`<div class="cabecera"><div><h1>Correos enviados</h1><p>Avisos automáticos del sistema (equipo reparado, cuenta aprobada…).</p></div></div>
      ${correos.length === 0
        ? html`<div class="vacio">Todavía no se ha enviado ningún correo.</div>`
        : html`<div class="tarjeta"><ul class="lista-simple">${correos.map(
            (c) => html`<li>
              <div class="fila entre"><b>${c.asunto}</b>${insignia(c.estado)}</div>
              <div class="pequeno suave">Para ${c.para} · <span class="mono">${fFechaHora(c.fecha)}</span> · ${c.servidor}</div>
              <details><summary class="pequeno">Ver mensaje</summary><pre class="pequeno" style="white-space:pre-wrap;font-family:inherit">${c.cuerpo}</pre></details>
            </li>`,
          )}</ul></div>`}`,
  );
}
