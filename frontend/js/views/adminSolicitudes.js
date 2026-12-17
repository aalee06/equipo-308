import { api } from '../api.js';
import { html, montar, insignia, fFechaHora, delegar, dialogo, confirmar, toast } from '../util.js';

// CU-02 / HU-01 / RF-02: el administrador aprueba o rechaza las solicitudes de acceso.
export default async function solicitudes(ctx) {
  const { el } = ctx;
  const { solicitudes: lista } = await api.get('/solicitudes');
  const pendientes = lista.filter((s) => s.estado === 'PENDIENTE');
  const resueltas = lista.filter((s) => s.estado !== 'PENDIENTE');

  const tipo = (s) => (s.tipoAcceso === 'INSTITUCIONAL' ? html`<span class="insignia info">Acceso institucional</span>` : html`<span class="insignia aviso">Acceso de empresa</span>`);

  montar(
    el,
    html`<div class="cabecera"><div><h1>Solicitudes de acceso</h1><p>Una cuenta solo se activa si la solicitud se aprueba.</p></div></div>
      <h2 style="margin-bottom:10px">Pendientes (${pendientes.length})</h2>
      ${pendientes.length === 0
        ? html`<div class="vacio">No hay solicitudes pendientes.</div>`
        : html`<div class="rejilla dos">${pendientes.map(
            (s) => html`<article class="tarjeta">
              <div class="fila entre"><h3>${s.nombre} ${s.apellidos}</h3>${tipo(s)}</div>
              <p class="suave" style="margin:4px 0 10px">${s.email}${s.telefono ? ` · ${s.telefono}` : ''}</p>
              <p class="pequeno" style="margin-bottom:12px">${s.tipoAcceso === 'INSTITUCIONAL'
                ? html`<b>Departamento:</b> ${s.departamento}`
                : html`<b>${s.tipoCliente === 'EMPRESA' ? 'Empresa' : 'Institución'}:</b> ${s.entidad} · CIF ${s.cif}`}<br />
                <span class="suave">Solicitada el ${fFechaHora(s.fechaSolicitud)}</span></p>
              <div class="fila">
                <button class="btn primario chico" data-aprobar="${s.id}" data-nombre="${s.nombre} ${s.apellidos}">Aprobar</button>
                <button class="btn peligro chico" data-rechazar="${s.id}" data-nombre="${s.nombre} ${s.apellidos}">Rechazar</button>
              </div>
            </article>`,
          )}</div>`}
      <h2 style="margin:26px 0 10px">Resueltas</h2>
      ${resueltas.length === 0
        ? html`<div class="vacio">Aún no se ha resuelto ninguna solicitud.</div>`
        : html`<div class="tabla-caja"><table><thead><tr><th>Solicitante</th><th>Tipo</th><th>Resolución</th><th>Fecha</th></tr></thead>
            <tbody>${resueltas.map(
              (s) => html`<tr><td><b>${s.nombre} ${s.apellidos}</b><br /><span class="pequeno suave">${s.email}</span></td><td>${tipo(s)}</td>
              <td>${insignia(s.estado)}${s.motivoRechazo ? html`<br /><span class="pequeno suave">${s.motivoRechazo}</span>` : ''}</td><td class="mono pequeno">${fFechaHora(s.fechaResolucion)}</td></tr>`,
            )}</tbody></table></div>`}`,
  );

  delegar(el, 'click', '[data-aprobar]', async (_e, b) => {
    if (!(await confirmar('Aprobar solicitud', `Se activará la cuenta de ${b.dataset.nombre} y recibirá un correo de confirmación.`, 'Aprobar'))) return;
    try {
      await api.post(`/solicitudes/${b.dataset.aprobar}/aprobar`);
      toast('Solicitud aprobada: usuario activo', 'ok');
      return solicitudes(ctx);
    } catch (err) {
      toast(err.message, 'error');
    }
  });
  delegar(el, 'click', '[data-rechazar]', async (_e, b) => {
    const r = await dialogo({
      titulo: 'Rechazar solicitud',
      cuerpo: html`<p>La solicitud de ${b.dataset.nombre} quedará rechazada y no se activará la cuenta.</p>
        <div class="campo"><label for="motivo">Motivo (opcional, se envía al solicitante)</label><textarea id="motivo" name="motivo"></textarea></div>`,
      aceptar: 'Rechazar',
      peligro: true,
      alAceptar: (d) => api.post(`/solicitudes/${b.dataset.rechazar}/rechazar`, d),
    });
    if (r) {
      toast('Solicitud rechazada', 'ok');
      return solicitudes(ctx);
    }
  });
}
