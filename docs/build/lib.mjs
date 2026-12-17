// Biblioteca de maquetación para los manuales: numeración automática, referencias cruzadas y estilos de impresión.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));

export const esc = (v) =>
  String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Marca visible (amarillo) para datos que solo puede aportar el equipo (nombres, enlaces, capturas de YouTrack…).
export const pend = (t) => `<span class="pendiente">[${esc(t)}]</span>`;

export const svg = (nombre) =>
  readFileSync(path.join(aqui, 'img/diagramas', `${nombre}.svg`), 'utf8')
    .replace(/<\?xml[^>]*>/, '')
    .replace(/style="max-width:[^;"]*;?/, 'style="')
    .replace(/(<svg[^>]*?)\swidth="[^"]*"/, '$1')
    .replace(/(<svg[^>]*?)\sheight="[^"]*"/, '$1');

export const LOGO = (t = 90, claro = false) =>
  `<svg width="${t}" height="${t}" viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="${claro ? '#fff' : '#7a1f3d'}"/><circle cx="20" cy="20" r="13" fill="none" stroke="${claro ? '#7a1f3d' : '#fff'}" stroke-opacity=".55" stroke-width="1.6"/><circle cx="20" cy="20" r="8" fill="none" stroke="${claro ? '#7a1f3d' : '#fff'}" stroke-width="2"/><circle cx="20" cy="20" r="3" fill="${claro ? '#7a1f3d' : '#fff'}"/></svg>`;

export class Doc {
  constructor({ prev = null, inicio = 1 } = {}) {
    this.prev = prev; // numeración calculada en la pasada anterior
    this.contador = [inicio - 1, 0, 0, 0];
    this.cabeceras = [];
    this.figuras = [];
    this.tablas = [];
    this.nums = { sec: {}, fig: {}, tab: {} };
  }

  // ---- Secciones -------------------------------------------------------------------------------
  #titulo(nivel, id, texto, extra = '') {
    this.contador[nivel - 1] += 1;
    for (let i = nivel; i < 4; i++) this.contador[i] = 0;
    const num = this.contador.slice(0, nivel).join('.');
    this.nums.sec[id] = num;
    this.cabeceras.push({ id, nivel, num, texto });
    return `<h${nivel} id="${id}" class="${extra}"><span class="marca">§h:${id}§</span><span class="num">${num}</span> ${texto}</h${nivel}>`;
  }
  h1 = (id, t, saltar = true) => this.#titulo(1, id, t, saltar ? 'salto' : '');
  h2 = (id, t) => this.#titulo(2, id, t);
  h3 = (id, t) => this.#titulo(3, id, t);
  // Apéndices: numeración por letras
  anexo(id, letra, texto) {
    this.nums.sec[id] = letra;
    this.cabeceras.push({ id, nivel: 1, num: letra, texto });
    return `<h1 id="${id}" class="salto anexo"><span class="marca">§h:${id}§</span><span class="num">Anexo ${letra}.</span> ${texto}</h1>`;
  }

  // ---- Referencias cruzadas -------------------------------------------------------------------
  ref(id) {
    const p = this.prev;
    if (!p) return '?';
    if (p.fig[id] != null) return `<a href="#${id}">Figura ${p.fig[id]}</a>`;
    if (p.tab[id] != null) return `<a href="#${id}">Tabla ${p.tab[id]}</a>`;
    if (p.sec[id] != null) return `<a href="#${id}">${/^[A-Z]$/.test(p.sec[id]) ? 'Anexo ' : /^\d+$/.test(p.sec[id]) ? 'capítulo ' : 'sección '}${p.sec[id]}</a>`;
    throw new Error(`Referencia no resuelta: ${id}`);
  }

  // ---- Figuras y tablas (numeradas correlativamente; pie de 11 pt en cursiva) -----------------
  figura(id, pie, contenido, { ancho = 100 } = {}) {
    const n = this.figuras.length + 1;
    this.figuras.push({ id, n, pie });
    this.nums.fig[id] = n;
    return `<figure id="${id}" style="--ancho:${ancho}%"><div class="fig-cuerpo">${contenido}</div><figcaption>Figura ${n}. ${pie}</figcaption></figure>`;
  }

  tabla(id, pie, cabecera, filas, { clase = '', anchos = null, compacta = false } = {}) {
    const n = this.tablas.length + 1;
    this.tablas.push({ id, n, pie });
    this.nums.tab[id] = n;
    const cols = anchos ? `<colgroup>${anchos.map((a) => `<col style="width:${a}">`).join('')}</colgroup>` : '';
    const th = cabecera.map((c) => `<th>${c}</th>`).join('');
    const tr = filas.map((f) => `<tr>${f.map((c) => `<td>${c ?? ''}</td>`).join('')}</tr>`).join('');
    return `<figure class="tabla ${clase} ${compacta ? 'compacta' : ''}" id="${id}"><table>${cols}<thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table><figcaption>Tabla ${n}. ${pie}</figcaption></figure>`;
  }

  // Índice de contenidos, de figuras y de tablas (con números de página si se conocen)
  indice(paginas = {}) {
    const p = (k) => (paginas[k] != null ? paginas[k] : '00');
    const filas = this.cabeceras
      .filter((c) => c.nivel <= 3)
      .map((c) => `<div class="toc n${c.nivel}"><a href="#${c.id}"><span class="t">${/^[A-Z]$/.test(c.num) ? `Anexo ${c.num}.` : c.num} ${c.texto}</span><span class="pt"></span><span class="pg">${p('h:' + c.id)}</span></a></div>`)
      .join('');
    const lista = (arr, pre) =>
      arr.map((f) => `<div class="toc n2"><a href="#${f.id}"><span class="t">${pre} ${f.n}. ${f.pie}</span><span class="pt"></span><span class="pg">${p((pre === 'Figura' ? 'f:' : 't:') + f.id)}</span></a></div>`).join('');
    return { contenido: filas, figuras: lista(this.figuras, 'Figura'), tablas: lista(this.tablas, 'Tabla') };
  }
}

// ---- Estilos de impresión ------------------------------------------------------------------------
export const CSS_BASE = `
@page { size: A4; margin: 2.5cm 2.3cm 2.4cm 2.5cm; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
a { color: #0b3d91; text-decoration: none; }
.pendiente { background: #fff2a8; border: 1px dashed #b58900; padding: 0 3px; font-weight: 600; font-family: inherit; }
figure { margin: 0; }
figure.tabla { margin: 12px 0 16px; }
figure:not(.tabla) { margin: 14px 0 18px; text-align: center; break-inside: avoid; }
figure:not(.tabla) .fig-cuerpo { width: var(--ancho, 100%); margin: 0 auto; }
figure:not(.tabla) svg, figure:not(.tabla) img { width: 100%; height: auto; max-width: 100%; display: block; }
figcaption { text-align: center; font-style: italic; margin-top: 6px; }
table { border-collapse: collapse; width: 100%; page-break-inside: auto; }
thead { display: table-header-group; }
tr { page-break-inside: avoid; }
td, th { vertical-align: top; }
.toc a { display: flex; align-items: baseline; color: inherit; }
.toc .pt { flex: 1; border-bottom: 1px dotted #777; margin: 0 4px; transform: translateY(-3px); }
.toc .t { max-width: 88%; }
.marca { color: #fff; font-size: 1px; }
.salto { break-before: page; }
`;

export const CSS_TECNICO = `
body { font-family: 'Times New Roman', 'Liberation Serif', Times, serif; font-size: 12pt; line-height: 1.35; color: #000; text-align: justify; hyphens: auto; }
p { margin: 0 0 8pt; text-align: justify; }
h1 { font-size: 16pt; font-weight: bold; margin: 0 0 12pt; padding-bottom: 4pt; border-bottom: 1.5px solid #000; text-align: left; }
h2 { font-size: 14pt; font-weight: bold; margin: 18pt 0 8pt; text-align: left; break-after: avoid; }
h3 { font-size: 14pt; font-weight: bold; margin: 14pt 0 6pt; text-align: left; break-after: avoid; }
h1 .num, h2 .num, h3 .num { margin-right: 6pt; }
h1.anexo { font-size: 16pt; }
ul, ol { margin: 0 0 8pt; padding-left: 20pt; text-align: justify; }
li { margin-bottom: 3pt; }
figcaption { font-size: 11pt; }
table { font-size: 9.5pt; line-height: 1.2; text-align: left; }
.compacta table { font-size: 8.5pt; }
th { background: #e7e7e7; border: 0.6pt solid #555; padding: 3pt 4pt; text-align: left; }
td { border: 0.6pt solid #777; padding: 3pt 4pt; }
tr:nth-child(even) td { background: #fafafa; }
td.c, th.c { text-align: center; }
code, .mono { font-family: 'Consolas', 'Courier New', monospace; font-size: 0.88em; overflow-wrap: anywhere; }
pre { font-family: 'Consolas', 'Courier New', monospace; font-size: 8.5pt; line-height: 1.25; background: #f4f4f4; border: 0.6pt solid #aaa; padding: 6pt 8pt; white-space: pre-wrap; text-align: left; break-inside: avoid; }
.caja { border: 0.8pt solid #555; background: #f6f6f6; padding: 6pt 9pt; margin: 8pt 0 12pt; break-inside: avoid; }
.caja b.t { display: block; margin-bottom: 2pt; }
.nota { font-size: 10.5pt; }
.hu { border: 0.8pt solid #555; margin: 0 0 9pt; break-inside: avoid; font-size: 10pt; line-height: 1.25; text-align: left; }
.hu .cab { background: #e7e7e7; padding: 3pt 6pt; display: flex; justify-content: space-between; font-weight: bold; }
.hu .cuerpo { padding: 4pt 6pt; }
.hu .meta { font-size: 9pt; color: #333; border-top: 0.6pt solid #999; padding: 2pt 6pt; background: #fafafa; }
.hu ul { margin: 2pt 0 2pt; padding-left: 14pt; }
.hu li { margin-bottom: 2pt; text-align: left; }
.cu { margin: 0 0 12pt; break-inside: avoid; font-size: 9.5pt; line-height: 1.22; }
.cu table td:first-child { width: 22%; font-weight: bold; background: #efefef; }
.cu ol, .cu ul { margin: 0; padding-left: 14pt; }
.cu li { text-align: left; margin-bottom: 1pt; }
.cl { margin: 0 0 10pt; break-inside: avoid; font-size: 9pt; line-height: 1.2; }
.cl table td, .cl table th { padding: 2pt 4pt; }
.cl .desc { font-size: 9.5pt; background: #f1f1f1; border: 0.6pt solid #777; padding: 3pt 5pt; }
.matriz { font-size: 7pt; }
.matriz th.v { height: 78pt; padding: 0; vertical-align: bottom; }
.matriz th.v div { writing-mode: vertical-rl; transform: rotate(180deg); white-space: nowrap; margin: 0 auto; font-size: 7.2pt; padding: 2pt 0; }
.matriz td { padding: 1.5pt 1pt; text-align: center; }
.matriz td.x { background: #cfe7df; font-weight: bold; }
.matriz td.id { text-align: left; white-space: nowrap; font-weight: bold; padding: 1.5pt 3pt; }
.matriz td.tx { text-align: left; }
.toc { font-size: 11.5pt; line-height: 1.3; text-align: left; }
.toc.n1 { font-weight: bold; margin-top: 5pt; }
.toc.n2 { padding-left: 16pt; }
.toc.n3 { padding-left: 32pt; font-size: 10.5pt; }
.idx-tit { font-size: 16pt; font-weight: bold; border-bottom: 1.5px solid #000; margin: 0 0 10pt; padding-bottom: 4pt; text-align: left; }
`;
