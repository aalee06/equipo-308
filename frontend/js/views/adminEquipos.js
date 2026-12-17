import { api } from '../api.js';
import { html, montar, insigniaDisponibilidad, delegar, dialogo, confirmar, toast } from '../util.js';

// CU-04 / HU-03 / RF-15[P]: alta, edición y retirada de equipos del catálogo.
export default async function adminEquipos(ctx) {
  const { el } = ctx;
  const [{ equipos }, { zonas }] = await Promise.all([api.get('/equipos'), api.get('/zonas')]);

  const formulario = (e = {}) => html`
    <div class="campo"><label for="nombre">Nombre</label><input id="nombre" name="nombre" value="${e.nombre ?? ''}" required /></div>
    <div class="cols2">
      <div class="campo"><label for="categoria">Tipo de equipo</label><input id="categoria" name="categoria" value="${e.categoria ?? ''}" placeholder="Microscopio, espectrómetro…" /></div>
      <div class="campo"><label for="zonaId">Área / zona asociada</label>
        <select id="zonaId" name="zonaId" required>${zonas.map((z) => html`<option value="${z.id}" ${e.zona?.id === z.id ? 'selected' : ''}>${z.nombre}</option>`)}</select></div>
    </div>
    <div class="campo"><label for="ubicacion">Ubicación (Rabanales o edificio)</label><input id="ubicacion" name="ubicacion" value="${e.ubicacion ?? 'Rabanales · '}" required /></div>
    <div class="campo"><label for="descripcion">Descripción</label><textarea id="descripcion" name="descripcion">${e.descripcion ?? ''}</textarea></div>
    <label class="en-linea"><input type="checkbox" name="requiereSupervision" value="true" ${e.requiereSupervision ? 'checked' : ''} /> Requiere supervisión de técnico</label>`;

  const guardar = (id) => async (d) => {
    const cuerpo = { ...d, requiereSupervision: d.requiereSupervision === 'true', zonaId: Number(d.zonaId) };
    return id ? api.put(`/equipos/${id}`, cuerpo) : api.post('/equipos', cuerpo);
  };

  montar(
    el,
    html`<div class="cabecera"><div><h1>Gestión del catálogo</h1><p>Da de alta, edita o retira equipos. Cada equipo tiene ubicación, área y si requiere supervisión.</p></div>
        <div class="fila"><button class="btn" data-zona>Nueva zona</button><button class="btn primario" data-nuevo>Nuevo equipo</button></div></div>
      <div class="tabla-caja"><table>
        <thead><tr><th>Equipo</th><th>Ubicación / zona</th><th>Supervisión</th><th>Estado</th><th></th></tr></thead>
        <tbody>${equipos.map(
          (e) => html`<tr>
            <td><a href="#/equipos/${e.id}"><b>${e.nombre}</b></a><br /><span class="pequeno suave">${e.categoria ?? ''}</span></td>
            <td>${e.ubicacion}<br /><span class="pequeno suave">${e.zona?.nombre}</span></td>
            <td>${e.requiereSupervision ? 'Sí' : 'No'}</td>
            <td>${insigniaDisponibilidad(e)}</td>
            <td class="num"><button class="btn chico" data-editar="${e.id}">Editar</button> <button class="btn chico peligro" data-retirar="${e.id}" data-nombre="${e.nombre}">Retirar</button></td>
          </tr>`,
        )}</tbody></table></div>`,
  );

  delegar(el, 'click', '[data-nuevo]', async () => {
    const r = await dialogo({ titulo: 'Nuevo equipo', cuerpo: formulario(), aceptar: 'Crear equipo', alAceptar: guardar(null) });
    if (r) {
      toast('Equipo creado', 'ok');
      return adminEquipos(ctx);
    }
  });
  delegar(el, 'click', '[data-editar]', async (_e, b) => {
    const e = equipos.find((x) => String(x.id) === b.dataset.editar);
    const r = await dialogo({ titulo: 'Editar equipo', cuerpo: formulario(e), aceptar: 'Guardar cambios', alAceptar: guardar(e.id) });
    if (r) {
      toast('Equipo actualizado', 'ok');
      return adminEquipos(ctx);
    }
  });
  delegar(el, 'click', '[data-retirar]', async (_e, b) => {
    if (!(await confirmar('Retirar equipo', `«${b.dataset.nombre}» dejará de aparecer en el catálogo. No se puede retirar si tiene reservas pendientes.`, 'Retirar equipo', true))) return;
    try {
      await api.borrar(`/equipos/${b.dataset.retirar}`);
      toast('Equipo retirado del catálogo', 'ok');
      return adminEquipos(ctx);
    } catch (err) {
      toast(err.message, 'error');
    }
  });
  delegar(el, 'click', '[data-zona]', async () => {
    const r = await dialogo({
      titulo: 'Nueva zona',
      cuerpo: html`<div class="campo"><label for="nombre">Nombre del laboratorio, sala o dispositivo</label><input id="nombre" name="nombre" required /></div>`,
      aceptar: 'Crear zona',
      alAceptar: (d) => api.post('/zonas', d),
    });
    if (r) {
      toast('Zona creada', 'ok');
      return adminEquipos(ctx);
    }
  });
}
