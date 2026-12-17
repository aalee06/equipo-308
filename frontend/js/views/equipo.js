import { api } from '../api.js';
import {
  html, montar, insigniaDisponibilidad, fFecha, fFechaHora, fRango, aInputLocal, aInputFecha,
  pintarErrores, toast,
} from '../util.js';

const DIAS_ANTELACION = 7;

// Detalle de equipo: reserva (CU-06/07/08/09) para investigadores; estado y revisiones (CU-12/13) para técnicos.
export default async function equipo(ctx) {
  const { el, params, usuario, ir } = ctx;
  const id = params[0];
  const puede = (p) => usuario.permisos.includes(p);
  const [{ equipo: e }, zonas] = await Promise.all([api.get(`/equipos/${id}`), puede('averias.registrar') ? api.get('/zonas') : { zonas: [] }]);
  const [revisiones, historial] = await Promise.all([
    puede('averias.consultar') || puede('revisiones.registrar') ? api.get(`/equipos/${id}/revisiones`) : { revisiones: [] },
    puede('historial.consultar') ? api.get(`/equipos/${id}/historial`) : { eventos: [] },
  ]);

  const primera = new Date(Date.now() + DIAS_ANTELACION * 86_400_000);
  primera.setMinutes(0, 0, 0);
  primera.setHours(primera.getHours() + 1);
  const inicioSugerido = new Date(primera);
  const finSugerido = new Date(primera.getTime() + 2 * 3_600_000);

  const bloqueo =
    e.disponibilidad === 'ZONA_BLOQUEADA' || e.disponibilidad === 'AVERIADO'
      ? html`<div class="aviso-caja error"><div><b>${e.disponibilidad === 'AVERIADO' ? 'Equipo averiado.' : `La zona «${e.zona?.nombre}» está bloqueada por una avería.`}</b> No admite reservas hasta que se repare. Te avisaremos por correo.</div></div>`
      : e.disponibilidad === 'EN_MANTENIMIENTO'
        ? html`<div class="aviso-caja aviso"><div><b>En mantenimiento</b> del ${fFecha(e.mantenimientoDesde)} al ${fFecha(e.mantenimientoHasta)}. Puedes reservar franjas fuera de ese periodo.</div></div>`
        : '';

  const panelReserva = puede('reservas.reservar')
    ? html`<section class="tarjeta" id="panel-reserva">
        <h2>Reservar este equipo</h2>
        <div id="resultado-reserva"></div>
        <form id="form-reserva" novalidate>
          <div class="cols2">
            <div class="campo"><label for="inicio">Inicio</label><input id="inicio" name="inicio" type="datetime-local" step="900" min="${aInputLocal(primera)}" value="${aInputLocal(inicioSugerido)}" required /></div>
            <div class="campo"><label for="fin">Fin</label><input id="fin" name="fin" type="datetime-local" step="900" min="${aInputLocal(primera)}" value="${aInputLocal(finSugerido)}" required /></div>
          </div>
          <p class="pequeno suave">Las reservas se solicitan con al menos ${DIAS_ANTELACION} días de antelación (desde el ${fFechaHora(primera)}).</p>
          ${e.requiereSupervision
            ? html`<label class="en-linea campo"><input type="checkbox" name="solicitarTecnico" /> Solicitar técnico de laboratorio (este equipo requiere supervisión)</label>`
            : ''}
          <button class="btn primario" type="submit" ${e.reservable || e.disponibilidad === 'EN_MANTENIMIENTO' ? '' : 'disabled'}>Confirmar reserva</button>
        </form>
      </section>`
    : '';

  const panelTecnico = puede('equipos.estado')
    ? html`<section class="tarjeta">
          <h2>Estado del equipo</h2>
          <form id="form-estado" novalidate>
            <div class="campo"><label for="estado">Estado</label>
              <select id="estado" name="estado">
                ${[['DISPONIBLE', 'Disponible'], ['EN_MANTENIMIENTO', 'En mantenimiento'], ['AVERIADO', 'Averiado']].map(([v, t]) => html`<option value="${v}" ${e.estado === v ? 'selected' : ''}>${t}</option>`)}
              </select></div>
            <div class="cols2" id="periodo" ${e.estado === 'EN_MANTENIMIENTO' ? '' : 'hidden'}>
              <div class="campo"><label for="desde">Mantenimiento desde</label><input id="desde" name="desde" type="date" value="${e.mantenimientoDesde ?? aInputFecha(new Date())}" /></div>
              <div class="campo"><label for="hasta">Hasta (inclusive)</label><input id="hasta" name="hasta" type="date" value="${e.mantenimientoHasta ?? ''}" /></div>
            </div>
            <div class="fila"><button class="btn primario" type="submit">Guardar estado</button>
            <a class="btn" href="#/averias?equipo=${e.id}">Registrar avería…</a></div>
          </form>
        </section>
        <section class="tarjeta">
          <h2>Revisiones periódicas</h2>
          <form id="form-revision" novalidate>
            <div class="cols2">
              <div class="campo"><label for="fecha">Fecha</label><input id="fecha" name="fecha" type="date" value="${aInputFecha(new Date())}" required /></div>
              <div class="campo"><label for="resultado">Resultado</label><input id="resultado" name="resultado" placeholder="Correcta, sin incidencias" required /></div>
            </div>
            <button class="btn" type="submit">Registrar revisión</button>
          </form>
          <ul class="lista-simple" style="margin-top:12px" id="lista-revisiones">
            ${revisiones.revisiones.length ? revisiones.revisiones.map((r) => html`<li><b class="mono">${fFecha(r.fecha)}</b> · ${r.resultado}<br /><span class="pequeno suave">${r.tecnico ?? ''}</span></li>`) : html`<li class="suave">Sin revisiones registradas.</li>`}
          </ul>
        </section>`
    : '';

  montar(
    el,
    html`<div class="migas"><a href="#/catalogo">← Catálogo</a></div>
      <div class="cabecera">
        <div><h1>${e.nombre}</h1><p>${e.ubicacion} · ${e.zona?.nombre ?? ''}</p></div>
        ${insigniaDisponibilidad(e)}
      </div>
      ${bloqueo}
      <div class="detalle-cols">
        <div>
          <section class="tarjeta">
            <h2>Ficha</h2>
            <p>${e.descripcion ?? 'Sin descripción.'}</p>
            <div class="fila">
              ${e.categoria ? html`<span class="etiqueta">${e.categoria}</span>` : ''}
              <span class="etiqueta">${e.requiereSupervision ? 'Requiere supervisión de técnico' : 'Uso autónomo'}</span>
            </div>
          </section>
          <section class="tarjeta">
            <h2>Franjas ya reservadas</h2>
            ${e.franjasOcupadas.length
              ? html`<ul class="lista-simple">${e.franjasOcupadas.map((f) => html`<li class="mono">${fRango(f.inicio, f.fin)}</li>`)}</ul>`
              : html`<p class="suave">No hay reservas próximas: todas las franjas están libres.</p>`}
          </section>
          ${panelTecnico}
        </div>
        <div>
          ${panelReserva}
          ${puede('historial.consultar')
            ? html`<section class="tarjeta"><h2>Historial del equipo</h2>
                ${historial.eventos.length
                  ? html`<ul class="lista-simple linea-tiempo">${historial.eventos.slice(0, 25).map((ev) => html`<li><span class="mono suave">${fFechaHora(ev.fecha)}</span><span>${ev.descripcion}</span></li>`)}</ul>`
                  : html`<p class="suave">Aún no hay eventos.</p>`}</section>`
            : ''}
        </div>
      </div>`,
  );

  // --- Reserva ---------------------------------------------------------------------------------------
  const formReserva = el.querySelector('#form-reserva');
  formReserva?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const salida = el.querySelector('#resultado-reserva');
    salida.innerHTML = '';
    pintarErrores(formReserva);
    const boton = formReserva.querySelector('button[type=submit]');
    boton.disabled = true;
    try {
      const d = new FormData(formReserva);
      const r = await api.post('/reservas', {
        equipoId: e.id,
        inicio: new Date(d.get('inicio')).toISOString(),
        fin: new Date(d.get('fin')).toISOString(),
        solicitarTecnico: d.get('solicitarTecnico') === 'on',
      });
      toast(r.desplazadas ? 'Reserva confirmada (prevalece tu prioridad UCO)' : 'Reserva confirmada', 'ok');
      ir('/reservas');
    } catch (err) {
      if (err.detalles) pintarErrores(formReserva, err.detalles);
      const noConcedida = err.codigo === 'RESERVA_NO_CONCEDIDA';
      montar(
        salida,
        html`<div class="aviso-caja ${noConcedida ? 'aviso' : 'error'}" role="alert"><div><b>${noConcedida ? 'Reserva no concedida.' : 'No se ha podido reservar.'}</b> ${err.message}
          ${noConcedida ? html`<br /><span class="pequeno">Elige otra franja y vuelve a intentarlo (formulario inferior).</span>` : ''}
          ${err.datos?.ocupadas ? html`<ul class="pequeno">${err.datos.ocupadas.map((o) => html`<li class="mono">${fRango(o.inicio, o.fin)}</li>`)}</ul>` : ''}</div></div>`,
      );
      boton.disabled = false;
      if (noConcedida) formReserva.inicio.focus();
    }
  });
  // El fin sigue al inicio mientras el usuario no lo toque
  formReserva?.inicio.addEventListener('change', (ev) => {
    const ini = new Date(ev.target.value);
    if (!Number.isNaN(ini.getTime()) && new Date(formReserva.fin.value) <= ini) formReserva.fin.value = aInputLocal(new Date(ini.getTime() + 2 * 3_600_000));
  });

  // --- Técnico -----------------------------------------------------------------------------------------
  const formEstado = el.querySelector('#form-estado');
  formEstado?.estado.addEventListener('change', (ev) => (el.querySelector('#periodo').hidden = ev.target.value !== 'EN_MANTENIMIENTO'));
  formEstado?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    pintarErrores(formEstado);
    const d = Object.fromEntries(new FormData(formEstado));
    try {
      const r = await api.patch(`/equipos/${e.id}/estado`, d.estado === 'EN_MANTENIMIENTO' ? d : { estado: d.estado });
      toast(r.reservasAfectadas ? `Estado guardado. ${r.reservasAfectadas} reserva(s) afectadas han sido avisadas.` : 'Estado guardado', 'ok');
      return equipo(ctx);
    } catch (err) {
      pintarErrores(formEstado, err.detalles ?? {});
      toast(err.message, 'error');
    }
  });
  const formRevision = el.querySelector('#form-revision');
  formRevision?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    pintarErrores(formRevision);
    try {
      await api.post(`/equipos/${e.id}/revisiones`, Object.fromEntries(new FormData(formRevision)));
      toast('Revisión registrada', 'ok');
      return equipo(ctx);
    } catch (err) {
      pintarErrores(formRevision, err.detalles ?? {});
      toast(err.message, 'error');
    }
  });
}
