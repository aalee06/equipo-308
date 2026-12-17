import { api } from '../api.js';
import { html, montar, euros, horas, fFecha, confirmar, toast, MESES } from '../util.js';
import { mesAnterior, selectorPeriodo } from './periodo.js';

// CU-19 / HU-20 / RF-13: emisión de facturas mensuales por departamento o empresa.
export default async function facturas(ctx) {
  const { el, usuario } = ctx;
  const puedeEmitir = usuario.permisos.includes('facturas.emitir');
  const { facturas: lista } = await api.get('/facturas');

  montar(
    el,
    html`<div class="cabecera"><div><h1>Facturas</h1><p>Una factura por departamento o empresa con los cargos del mes. Tarifa supuesta por hora de uso (pendiente de validar con el cliente).</p></div></div>
      ${puedeEmitir
        ? html`<form class="herramientas" id="form-emitir" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
            ${selectorPeriodo(mesAnterior())}<button class="btn primario" type="submit">Emitir facturas del mes</button></form>
          <div id="resultado"></div>`
        : ''}
      ${lista.length === 0
        ? html`<div class="vacio">Todavía no se ha emitido ninguna factura.</div>`
        : lista.map(
            (f) => html`<details class="tarjeta factura">
              <summary><span>${f.numero} · ${f.cliente}</span><span><span class="suave pequeno">${MESES[f.mes - 1]} ${f.anio} · ${fFecha(f.fechaEmision)}</span> &nbsp; <b>${euros(f.total)}</b></span></summary>
              <div class="tabla-caja" style="box-shadow:none"><table>
                <thead><tr><th>Concepto</th><th class="num">Horas</th><th class="num">€/h</th><th class="num">Importe</th></tr></thead>
                <tbody>${f.cargos.map((c) => html`<tr><td>${c.concepto}</td><td class="num">${horas(c.horas)}</td><td class="num">${euros(c.tarifaHora)}</td><td class="num">${euros(c.importe)}</td></tr>`)}</tbody>
                <tfoot><tr><td colspan="3" class="num">Total</td><td class="num">${euros(f.total)}</td></tr></tfoot>
              </table></div></details>`,
          )}`,
  );

  const form = el.querySelector('#form-emitir');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    if (!(await confirmar('Emitir facturas', `Se emitirá una factura por cada cliente con cargos en ${MESES[d.mes - 1]} de ${d.anio}.`, 'Emitir'))) return;
    try {
      const r = await api.post('/facturas/emitir', d);
      if (r.facturas.length === 0) {
        montar(el.querySelector('#resultado'), html`<div class="aviso-caja info">${r.mensaje}.</div>`);
      } else {
        toast(`${r.facturas.length} factura(s) emitida(s)`, 'ok');
        return facturas(ctx);
      }
    } catch (err) {
      montar(el.querySelector('#resultado'), html`<div class="aviso-caja ${err.codigo === 'MES_NO_FINALIZADO' ? 'aviso' : 'error'}" role="alert">${err.message}</div>`);
    }
  });
}
