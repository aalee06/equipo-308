import { api } from '../api.js';
import { html, montar, insignia, fRango, delegar, toast } from '../util.js';

// CU-11 / HU-18: reservas con solicitud de técnico; el técnico puede asignársela.
export default async function supervision(ctx) {
  const { el, usuario } = ctx;
  const { reservas } = await api.get('/supervision');
  montar(
    el,
    html`<div class="cabecera"><div><h1>Reservas con supervisión</h1><p>Reservas próximas que incluyen solicitud de técnico de laboratorio.</p></div></div>
      ${reservas.length === 0
        ? html`<div class="vacio">No hay reservas con solicitud de técnico.</div>`
        : html`<div class="tabla-caja"><table>
            <thead><tr><th>Equipo</th><th>Franja</th><th>Investigador</th><th>Estado</th><th></th></tr></thead>
            <tbody>${reservas.map(
              (r) => html`<tr>
                <td><a href="#/equipos/${r.equipoId}"><b>${r.equipo}</b></a></td>
                <td class="mono">${fRango(r.inicio, r.fin)}</td>
                <td>${r.investigador}</td>
                <td>${insignia(r.estado)}${r.tecnico ? html`<br /><span class="pequeno suave">${r.tecnico}</span>` : ''}</td>
                <td class="num">${r.estado === 'PENDIENTE' ? html`<button class="btn chico primario" data-asignar="${r.solicitudId}">Asignarme</button>` : r.tecnicoId === usuario.id ? html`<span class="pequeno suave">Asignada a ti</span>` : ''}</td>
              </tr>`,
            )}</tbody></table></div>`}`,
  );
  delegar(el, 'click', '[data-asignar]', async (_e, b) => {
    try {
      await api.post(`/supervision/${b.dataset.asignar}/asignar`);
      toast('Solicitud asignada. El investigador ha sido avisado.', 'ok');
      return supervision(ctx);
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}
