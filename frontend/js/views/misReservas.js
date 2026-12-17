import { api } from '../api.js';
import { html, montar, insignia, fRango, delegar, confirmar, toast } from '../util.js';

// CU-10 / HU-09 / RF-07: mis reservas y cancelación (solo con 7 días o más de antelación).
export default async function misReservas(ctx) {
  const { el } = ctx;
  const { reservas } = await api.get('/reservas/mias');
  const vigentes = reservas.filter((r) => r.estado === 'CONFIRMADA' && new Date(r.fechaFin) > new Date());
  const resto = reservas.filter((r) => !vigentes.includes(r));

  const tabla = (lista, vacio) =>
    lista.length === 0
      ? html`<div class="vacio">${vacio}</div>`
      : html`<div class="tabla-caja"><table>
          <thead><tr><th>Equipo</th><th>Franja</th><th>Estado</th><th></th></tr></thead>
          <tbody>${lista.map(
            (r) => html`<tr>
              <td><a href="#/equipos/${r.equipoId}"><b>${r.equipo}</b></a>
                ${r.solicitudTecnico ? html`<br /><span class="etiqueta">Técnico ${r.solicitudTecnico.estado === 'ASIGNADA' ? 'asignado' : 'solicitado'}</span>` : ''}</td>
              <td class="mono">${fRango(r.fechaInicio, r.fechaFin)}</td>
              <td>${insignia(r.estado)}${r.motivoNoConcedida ? html`<br /><span class="pequeno suave">${r.motivoNoConcedida}</span>` : ''}</td>
              <td class="num">
                ${r.estado === 'CONFIRMADA' && new Date(r.fechaFin) > new Date()
                  ? r.cancelable
                    ? html`<button class="btn chico peligro" data-cancelar="${r.id}" data-equipo="${r.equipo}">Cancelar</button>`
                    : html`<span class="pequeno suave" title="Con menos de 7 días de antelación no se puede cancelar">No cancelable (&lt; 7 días)</span>`
                  : r.estado === 'NO_CONCEDIDA'
                    ? html`<a class="btn chico" href="#/equipos/${r.equipoId}">Elegir otra franja</a>`
                    : ''}
              </td>
            </tr>`,
          )}</tbody></table></div>`;

  montar(
    el,
    html`<div class="cabecera"><div><h1>Mis reservas</h1><p>Las reservas solo pueden cancelarse con 7 días o más de antelación.</p></div>
        <a class="btn primario" href="#/catalogo">Reservar un equipo</a></div>
      <h2 style="margin-bottom:10px">Próximas</h2>${tabla(vigentes, 'No tienes reservas próximas.')}
      <h2 style="margin:24px 0 10px">Historial</h2>${tabla(resto, 'Todavía no hay historial.')}`,
  );

  delegar(el, 'click', '[data-cancelar]', async (_e, boton) => {
    if (!(await confirmar('Cancelar reserva', `¿Seguro que quieres cancelar tu reserva de «${boton.dataset.equipo}»? Esta acción libera la franja.`, 'Cancelar reserva', true))) return;
    try {
      await api.post(`/reservas/${boton.dataset.cancelar}/cancelar`);
      toast('Reserva cancelada', 'ok');
      return misReservas(ctx);
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}
