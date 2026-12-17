import { api } from '../api.js';
import { html, montar, logoSvg, pintarErrores } from '../util.js';

// CU-01 / HU-04 / HU-05: solicitud de registro institucional (UCO) o de empresa / institución externa.
export default async function registro({ el }) {
  montar(
    el,
    html`<div class="acceso" style="grid-template-columns:1fr">
      <section class="acceso-form">
        <div class="caja" style="width:min(560px,100%)">
          <div class="fila" style="margin-bottom:14px">${logoSvg(34)}<b style="font-family:var(--serif);font-size:1.15rem">SG-CICT</b></div>
          <h2>Solicitar acceso</h2>
          <p class="suave">Tu solicitud será revisada por el administrador del CICT antes de activar la cuenta.</p>
          <form id="form-registro" novalidate>
            <div class="aviso-caja error" id="error-reg" hidden role="alert"></div>
            <div class="opcion-tipo">
              <label><input type="radio" name="tipoAcceso" value="INSTITUCIONAL" checked /> Acceso institucional<small>Personal investigador de la UCO</small></label>
              <label><input type="radio" name="tipoAcceso" value="EMPRESA" /> Acceso de empresa<small>Empresa o institución externa</small></label>
            </div>
            <div class="cols2">
              <div class="campo"><label for="nombre">Nombre</label><input id="nombre" name="nombre" autocomplete="given-name" required /></div>
              <div class="campo"><label for="apellidos">Apellidos</label><input id="apellidos" name="apellidos" autocomplete="family-name" required /></div>
            </div>
            <div class="campo"><label for="email">Correo electrónico</label><input id="email" name="email" type="email" autocomplete="email" required /><div class="ayuda" id="ayuda-email">Debe ser una cuenta @uco.es.</div></div>
            <div class="cols2">
              <div class="campo"><label for="telefono">Teléfono (opcional)</label><input id="telefono" name="telefono" type="tel" autocomplete="tel" /></div>
              <div class="campo"><label for="contrasena">Contraseña</label><input id="contrasena" name="contrasena" type="password" autocomplete="new-password" required /><div class="ayuda">Mínimo 8 caracteres, con letras y números.</div></div>
            </div>
            <div id="bloque-uco"><div class="campo"><label for="departamento">Departamento</label><input id="departamento" name="departamento" placeholder="Dpto. de Química Analítica" /></div></div>
            <div id="bloque-empresa" hidden>
              <div class="cols2">
                <div class="campo"><label for="entidad">Empresa o institución</label><input id="entidad" name="entidad" /></div>
                <div class="campo"><label for="cif">CIF / identificación fiscal</label><input id="cif" name="cif" maxlength="12" /></div>
              </div>
              <div class="campo"><label for="tipoCliente">Tipo de entidad</label>
                <select id="tipoCliente" name="tipoCliente"><option value="EMPRESA">Empresa</option><option value="INSTITUCION_EXTERNA">Institución externa</option></select>
              </div>
            </div>
            <div class="fila entre"><a href="#/login">← Volver</a><button class="btn primario" type="submit">Enviar solicitud</button></div>
          </form>
        </div>
      </section>
    </div>`,
  );
  const form = el.querySelector('#form-registro');
  const alternar = () => {
    const uco = form.tipoAcceso.value === 'INSTITUCIONAL';
    el.querySelector('#bloque-uco').hidden = !uco;
    el.querySelector('#bloque-empresa').hidden = uco;
    el.querySelector('#ayuda-email').hidden = !uco;
  };
  form.querySelectorAll('[name=tipoAcceso]').forEach((r) => r.addEventListener('change', alternar));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const caja = el.querySelector('#error-reg');
    caja.hidden = true;
    pintarErrores(form);
    const datos = Object.fromEntries(new FormData(form));
    if (datos.tipoAcceso === 'INSTITUCIONAL') Object.assign(datos, { entidad: '', cif: '', tipoCliente: '' });
    else datos.departamento = '';
    try {
      await api.post('/registro', datos);
      montar(
        el,
        html`<div class="acceso" style="grid-template-columns:1fr"><section class="acceso-form"><div class="caja">
          <div class="aviso-caja ok" role="status"><b>Solicitud enviada.</b></div>
          <h2>Gracias, ${datos.nombre}</h2>
          <p>Hemos registrado tu solicitud de acceso <b>${datos.tipoAcceso === 'INSTITUCIONAL' ? 'institucional' : 'de empresa'}</b>. El administrador la revisará y recibirás un correo cuando se active tu cuenta.</p>
          <a class="btn primario" href="#/login">Ir a iniciar sesión</a>
        </div></section></div>`,
      );
    } catch (err) {
      if (err.detalles) pintarErrores(form, err.detalles);
      caja.textContent = err.detalles ? 'Revisa los campos marcados.' : err.message;
      caja.hidden = false;
    }
  });
}
