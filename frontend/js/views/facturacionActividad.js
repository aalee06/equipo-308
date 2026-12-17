import { api } from '../api.js';
import { html, montar, horas, MESES } from '../util.js';
import { mesAnterior, selectorPeriodo } from './periodo.js';

// CU-20 / HU-21 / RF-14: informe de actividad mensual (visión global del mes).
export default async function actividad({ el }) {
  montar(
    el,
    html`<div class="cabecera"><div><h1>Actividad mensual</h1><p>Visión global del mes: reservas, incidencias y horas de uso.</p></div></div>
      <form class="herramientas" id="form-act" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
        ${selectorPeriodo(mesAnterior())}<button class="btn primario" type="submit">Generar informe</button>
      </form>
      <div id="informe"></div>`,
  );
  const salida = el.querySelector('#informe');
  const form = el.querySelector('#form-act');

  const tabla = (titulo, filas) => html`<section class="tarjeta"><h2>${titulo}</h2>${filas.length
    ? html`<div class="tabla-caja" style="box-shadow:none"><table><thead><tr><th>Nombre</th><th class="num">Reservas</th><th class="num">Horas</th></tr></thead>
        <tbody>${filas.map((f) => html`<tr><td>${f.nombre}</td><td class="num">${f.reservas}</td><td class="num">${horas(f.horas)}</td></tr>`)}</tbody></table></div>`
    : html`<p class="suave">Sin actividad.</p>`}</section>`;

  const generar = async () => {
    try {
      const { informe: i } = await api.get('/informes/actividad', Object.fromEntries(new FormData(form)));
      montar(
        salida,
        html`<p class="suave pequeno">Actividad de ${MESES[i.mes - 1]} de ${i.anio}</p>
          <div class="rejilla kpis" style="margin-bottom:16px">
            <div class="kpi"><b>${i.totalReservas}</b><span>Reservas del mes</span></div>
            <div class="kpi"><b>${horas(i.horasUso)}</b><span>Horas de uso</span></div>
            <div class="kpi"><b>${i.totalIncidencias}</b><span>Partes de avería</span></div>
            <div class="kpi"><b>${i.canceladas}</b><span>Canceladas</span></div>
            <div class="kpi"><b>${i.noConcedidas}</b><span>No concedidas</span></div>
          </div>
          <div class="rejilla dos">${tabla('Uso por equipo', i.porEquipo)}${tabla('Uso por departamento / cliente', i.porCliente)}</div>`,
      );
    } catch (err) {
      montar(salida, html`<div class="aviso-caja ${err.codigo === 'MES_NO_FINALIZADO' ? 'aviso' : 'error'}" role="alert">${err.message}${err.codigo === 'MES_NO_FINALIZADO' ? '. El informe se genera al cierre de mes.' : ''}</div>`);
    }
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    generar();
  });
  generar();
}
