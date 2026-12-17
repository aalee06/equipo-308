import { api } from '../api.js';
import { html, montar, insignia, fFechaHora, delegar, dialogo, pintarErrores, toast } from '../util.js';

// CU-14 / CU-15 (registrar avería y bloquear zona) y CU-16 / CU-17 (resolver y avisar por correo).
export default async function averias(ctx) {
  const { el, query, usuario } = ctx;
  const puede = (p) => usuario.permisos.includes(p);
  const [{ partes }, equipos, zonas] = await Promise.all([
    api.get('/averias'),
    puede('averias.registrar') ? api.get('/equipos') : { equipos: [] },
    puede('averias.registrar') ? api.get('/zonas') : { zonas: [] },
  ]);
  const abiertos = partes.filter((p) => p.estado === 'ABIERTO');
  const resueltos = partes.filter((p) => p.estado === 'RESUELTO');
  let pestana = 'abiertos';

  const tabla = (lista) =>
    lista.length === 0
      ? html`<div class="vacio">No hay partes en esta lista.</div>`
      : html`<div class="tabla-caja"><table>
          <thead><tr><th>Equipo / zona</th><th>Descripción</th><th>Fecha</th><th>Estado</th><th></th></tr></thead>
          <tbody>${lista.map(
            (p) => html`<tr>
              <td><a href="#/equipos/${p.equipoId}"><b>${p.equipo}</b></a><br /><span class="pequeno suave">${p.zona}</span></td>
              <td>${p.descripcion}${p.notasResolucion ? html`<br /><span class="pequeno suave">Resolución: ${p.notasResolucion}</span>` : ''}</td>
              <td class="mono pequeno">${fFechaHora(p.fecha)}${p.fechaResolucion ? html`<br />→ ${fFechaHora(p.fechaResolucion)}` : ''}</td>
              <td>${insignia(p.estado)}</td>
              <td class="num">${p.estado === 'ABIERTO' && puede('averias.resolver') ? html`<button class="btn chico primario" data-resolver="${p.id}" data-equipo="${p.equipo}">Marcar resuelta</button>` : ''}</td>
            </tr>`,
          )}</tbody></table></div>`;

  const pintarLista = () => {
    montar(el.querySelector('#lista-partes'), tabla(pestana === 'abiertos' ? abiertos : resueltos));
    el.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === pestana)));
  };

  montar(
    el,
    html`<div class="cabecera"><div><h1>Averías y partes de incidencia</h1><p>Al registrar un parte, el equipo pasa a «averiado» y se bloquean las reservas de su zona hasta que se repare.</p></div></div>
      ${puede('averias.registrar')
        ? html`<section class="tarjeta"><h2>Registrar parte de avería</h2>
            <form id="form-averia" novalidate>
              <div class="cols2">
                <div class="campo"><label for="equipoId">Equipo averiado</label>
                  <select id="equipoId" name="equipoId" required>
                    <option value="">Selecciona…</option>
                    ${equipos.equipos.map((e) => html`<option value="${e.id}" data-zona="${e.zona?.id}" ${String(e.id) === query.equipo ? 'selected' : ''}>${e.nombre}</option>`)}
                  </select></div>
                <div class="campo"><label for="zonaId">Zona afectada</label>
                  <select id="zonaId" name="zonaId"><option value="">La zona del equipo</option>${zonas.zonas.map((z) => html`<option value="${z.id}">${z.nombre}</option>`)}</select>
                  <div class="ayuda">Se bloquearán las reservas de esta zona.</div></div>
              </div>
              <div class="campo"><label for="descripcion">Descripción de la avería</label><textarea id="descripcion" name="descripcion" required placeholder="Qué ha fallado y en qué condiciones"></textarea></div>
              <button class="btn primario" type="submit">Registrar parte y bloquear zona</button>
            </form></section>`
        : ''}
      <div style="margin-top:22px">
        <div class="tabs" role="tablist">
          <button role="tab" data-tab="abiertos">Abiertos (${abiertos.length})</button>
          <button role="tab" data-tab="resueltos">Resueltos (${resueltos.length})</button>
        </div>
        <div id="lista-partes"></div>
      </div>`,
  );
  pintarLista();
  delegar(el, 'click', '.tabs button', (_e, b) => {
    pestana = b.dataset.tab;
    pintarLista();
  });

  const form = el.querySelector('#form-averia');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    pintarErrores(form);
    const d = Object.fromEntries(new FormData(form));
    try {
      const r = await api.post('/averias', { equipoId: d.equipoId, descripcion: d.descripcion, zonaId: d.zonaId || undefined });
      toast(`Parte registrado. Zona «${r.zona.nombre}» bloqueada${r.reservasAfectadas ? ` · ${r.reservasAfectadas} reserva(s) avisadas` : ''}.`, 'ok');
      return averias({ ...ctx, query: {} });
    } catch (err) {
      pintarErrores(form, err.detalles ?? {});
      toast(err.message, 'error');
    }
  });

  delegar(el, 'click', '[data-resolver]', async (_e, b) => {
    const r = await dialogo({
      titulo: 'Marcar avería como resuelta',
      cuerpo: html`<p>Se levantará el bloqueo de la zona, el equipo «${b.dataset.equipo}» volverá a estar disponible y se avisará por correo a los investigadores.</p>
        <div class="campo"><label for="notas">Notas de la reparación (opcional)</label><textarea id="notas" name="notas"></textarea></div>`,
      aceptar: 'Resolver y avisar',
      alAceptar: (datos) => api.post(`/averias/${b.dataset.resolver}/resolver`, datos),
    });
    if (r) {
      toast(`Avería resuelta. ${r.correosEnviados} aviso(s) por correo enviados; reservas reabiertas.`, 'ok');
      return averias({ ...ctx, query: {} });
    }
  });
}
