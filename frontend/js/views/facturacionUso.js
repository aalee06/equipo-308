import { api } from '../api.js';
import { html, montar, horas, MESES } from '../util.js';
import { mesAnterior, selectorPeriodo } from './periodo.js';

// CU-18 / HU-19 / RF-13: informe mensual de uso por departamento o cliente.
export default async function informeUso({ el }) {
  const { clientes } = await api.get('/clientes');
  montar(
    el,
    html`<div class="cabecera"><div><h1>Informe mensual de uso</h1><p>Equipos y laboratorios utilizados por cada departamento o cliente en un mes cerrado.</p></div></div>
      <form class="herramientas" id="form-uso" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
        ${selectorPeriodo(mesAnterior())}
        <div><label for="clienteId">Departamento o cliente</label>
          <select id="clienteId" name="clienteId"><option value="">Todos</option>${clientes.map((c) => html`<option value="${c.id}">${c.nombre}</option>`)}</select></div>
        <button class="btn primario" type="submit">Generar informe</button>
      </form>
      <div id="informe"></div>`,
  );
  const salida = el.querySelector('#informe');
  const form = el.querySelector('#form-uso');

  const generar = async () => {
    const d = Object.fromEntries(new FormData(form));
    try {
      const r = await api.get('/informes/uso', d);
      montar(
        salida,
        r.sinDatos
          ? html`<div class="aviso-caja info">${r.mensaje}.</div>`
          : html`<p class="suave pequeno">Informe de ${MESES[r.mes - 1]} de ${r.anio}</p>${r.informes.map(
              (i) => html`<section class="tarjeta">
                <div class="fila entre"><h2>${i.cliente.nombre}</h2><span class="suave">${i.totalReservas} reserva(s) · ${horas(i.totalHoras)}</span></div>
                <div class="tabla-caja" style="box-shadow:none"><table>
                  <thead><tr><th>Equipo utilizado</th><th class="num">Reservas</th><th class="num">Horas</th></tr></thead>
                  <tbody>${i.equiposUtilizados.map((e) => html`<tr><td>${e.nombre}</td><td class="num">${e.reservas}</td><td class="num">${horas(e.horas)}</td></tr>`)}</tbody>
                </table></div></section>`,
            )}`,
      );
    } catch (err) {
      montar(salida, html`<div class="aviso-caja ${err.codigo === 'MES_NO_FINALIZADO' ? 'aviso' : 'error'}" role="alert">${err.message}${err.codigo === 'MES_NO_FINALIZADO' ? '. Los informes se generan al cierre de mes.' : ''}</div>`);
    }
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    generar();
  });
  generar();
}
