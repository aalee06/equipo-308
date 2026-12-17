import { api } from '../api.js';
import { html, montar, ROLES, delegar, toast } from '../util.js';

const ROLES_INVESTIGADOR = ['UCO', 'EXTERNO_EMPRESA'];

// CU-03 / HU-02 / RF-02: asignar y modificar roles.
export default async function usuarios(ctx) {
  const { el, usuario } = ctx;
  const [{ usuarios: lista }, { clientes }] = await Promise.all([api.get('/usuarios'), api.get('/clientes')]);

  montar(
    el,
    html`<div class="cabecera"><div><h1>Usuarios y roles</h1><p>Cada usuario solo ve las funciones de su rol. El cambio es inmediato.</p></div></div>
      <div class="tabla-caja"><table>
        <thead><tr><th>Usuario</th><th>Rol</th><th>Departamento / empresa</th><th>Cuenta</th><th></th></tr></thead>
        <tbody>${lista.map(
          (u) => html`<tr data-fila="${u.id}">
            <td><b>${u.nombre} ${u.apellidos}</b><br /><span class="pequeno suave">${u.email}</span></td>
            <td><select data-rol aria-label="Rol de ${u.nombre}" ${u.id === usuario.id ? 'disabled' : ''}>
              ${Object.entries(ROLES).map(([v, t]) => html`<option value="${v}" ${u.rol === v ? 'selected' : ''}>${t}</option>`)}</select></td>
            <td><select data-cliente aria-label="Cliente de ${u.nombre}" ${ROLES_INVESTIGADOR.includes(u.rol) ? '' : 'hidden'}>
              <option value="">— Selecciona —</option>${clientes.map((c) => html`<option value="${c.id}" ${u.clienteId === c.id ? 'selected' : ''}>${c.nombre}</option>`)}</select>
              ${ROLES_INVESTIGADOR.includes(u.rol) ? '' : html`<span class="suave" data-sin-cliente>—</span>`}</td>
            <td>${u.activo ? html`<span class="insignia ok">Activa</span>` : html`<span class="insignia gris">Inactiva</span>`}</td>
            <td class="num">${u.id === usuario.id ? html`<span class="pequeno suave">Tu cuenta</span>` : html`<button class="btn chico primario" data-guardar="${u.id}">Guardar</button>`}</td>
          </tr>`,
        )}</tbody></table></div>`,
  );
  // El selector de cliente solo se muestra para roles de investigador (la facturación se imputa al cliente)
  delegar(el, 'change', '[data-rol]', (_e, sel) => {
    const fila = sel.closest('tr');
    const inv = ROLES_INVESTIGADOR.includes(sel.value);
    fila.querySelector('[data-cliente]').hidden = !inv;
    const guion = fila.querySelector('[data-sin-cliente]');
    if (guion) guion.hidden = inv;
  });
  delegar(el, 'click', '[data-guardar]', async (_e, b) => {
    const fila = b.closest('tr');
    try {
      await api.patch(`/usuarios/${b.dataset.guardar}/rol`, {
        rol: fila.querySelector('[data-rol]').value,
        clienteId: fila.querySelector('[data-cliente]').value || null,
      });
      toast('Rol actualizado', 'ok');
      return usuarios(ctx);
    } catch (err) {
      toast(err.detalles?.clienteId ?? err.message, 'error');
    }
  });
}
