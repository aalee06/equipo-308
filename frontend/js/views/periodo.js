import { html, MESES } from '../util.js';

// Selector de mes/año reutilizado por los informes. Por defecto, el último mes completo.
export const mesAnterior = () => {
  const h = new Date();
  const d = new Date(h.getFullYear(), h.getMonth() - 1, 1);
  return { mes: d.getMonth() + 1, anio: d.getFullYear() };
};

export const selectorPeriodo = ({ mes, anio }) => {
  const actual = new Date().getFullYear();
  const anios = [actual - 2, actual - 1, actual];
  return html`<div><label for="mes">Mes</label><select id="mes" name="mes">${MESES.map((m, i) => html`<option value="${i + 1}" ${i + 1 === mes ? 'selected' : ''}>${m[0].toUpperCase() + m.slice(1)}</option>`)}</select></div>
    <div><label for="anio">Año</label><select id="anio" name="anio">${anios.map((a) => html`<option ${a === anio ? 'selected' : ''}>${a}</option>`)}</select></div>`;
};
