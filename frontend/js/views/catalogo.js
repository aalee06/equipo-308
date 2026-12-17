import { api } from '../api.js';
import { html, montar, insigniaDisponibilidad, claseDisponibilidad, debounce, fFecha } from '../util.js';

// CU-05 / HU-06 / RF-03 / RF-04: catálogo con ubicación y disponibilidad en tiempo real (RNF-01: < 2 s).
export default async function catalogo({ el, query }) {
  const zonas = (await api.get('/zonas')).zonas;
  const estado = { q: query.q ?? '', ubicacion: '', zonaId: '', supervision: '', soloDisponibles: false };

  montar(
    el,
    html`<div class="cabecera">
        <div><h1>Catálogo de equipos</h1><p>Consulta la ubicación y la disponibilidad de cada equipo del CICT.</p></div>
        <span class="suave pequeno" id="resumen" role="status"></span>
      </div>
      <form class="herramientas" id="filtros" role="search">
        <div><label for="q">Buscar</label><input id="q" type="search" placeholder="Microscopio, espectrómetro, laboratorio…" value="${estado.q}" autocomplete="off" /></div>
        <div><label for="zonaId">Laboratorio / zona</label>
          <select id="zonaId"><option value="">Todas</option>${zonas.map((z) => html`<option value="${z.id}">${z.nombre}</option>`)}</select></div>
        <div><label for="ubicacion">Ubicación</label><select id="ubicacion"><option value="">Todas</option></select></div>
        <div><label for="supervision">Supervisión</label>
          <select id="supervision"><option value="">Indiferente</option><option value="true">Requiere técnico</option><option value="false">Uso autónomo</option></select></div>
        <label class="en-linea" style="margin-bottom:9px"><input id="soloDisponibles" type="checkbox" /> Solo disponibles</label>
      </form>
      <div id="resultado" aria-live="polite"></div>`,
  );

  const caja = el.querySelector('#resultado');
  const resumen = el.querySelector('#resumen');
  const selUbicacion = el.querySelector('#ubicacion');
  let primera = true;

  const cargar = async () => {
    const r = await api.get('/equipos', {
      q: estado.q,
      ubicacion: estado.ubicacion,
      zonaId: estado.zonaId,
      supervision: estado.supervision,
      soloDisponibles: estado.soloDisponibles || '',
    });
    if (primera) {
      primera = false;
      montar(selUbicacion, html`<option value="">Todas</option>${r.ubicaciones.map((u) => html`<option>${u}</option>`)}`);
    }
    resumen.textContent = `${r.total} equipo${r.total === 1 ? '' : 's'} · ${r.ms} ms`;
    montar(
      caja,
      r.equipos.length === 0
        ? html`<div class="vacio">No hay equipos que cumplan la búsqueda. Prueba con otros filtros.</div>`
        : html`<div class="rejilla cat">${r.equipos.map(
            (e) => html`<a class="tarjeta equipo-tarjeta estado-borde ${claseDisponibilidad(e)}" href="#/equipos/${e.id}">
              <div class="cat-cab"><h3>${e.nombre}</h3>${insigniaDisponibilidad(e)}</div>
              <div class="ubic">${e.ubicacion}<br />${e.zona?.nombre ?? ''}</div>
              <div class="meta">
                ${e.categoria ? html`<span class="etiqueta">${e.categoria}</span>` : ''}
                ${e.requiereSupervision ? html`<span class="etiqueta">Requiere técnico</span>` : ''}
                ${e.disponibilidad === 'EN_MANTENIMIENTO' && e.mantenimientoHasta ? html`<span class="etiqueta">Hasta ${fFecha(e.mantenimientoHasta)}</span>` : ''}
              </div>
            </a>`,
          )}</div>`,
    );
  };

  el.querySelector('#filtros').addEventListener('submit', (e) => e.preventDefault());
  const recargar = debounce(() => cargar().catch((e) => montar(caja, html`<div class="aviso-caja error">${e.message}</div>`)), 200);
  el.querySelector('#q').addEventListener('input', (e) => {
    estado.q = e.target.value;
    recargar();
  });
  for (const id of ['zonaId', 'ubicacion', 'supervision']) {
    el.querySelector(`#${id}`).addEventListener('change', (e) => {
      estado[id] = e.target.value;
      recargar();
    });
  }
  el.querySelector('#soloDisponibles').addEventListener('change', (e) => {
    estado.soloDisponibles = e.target.checked;
    recargar();
  });
  await cargar();
}
