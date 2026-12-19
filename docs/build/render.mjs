// Canal de generación: HTML → PDF con numeración de índice real en dos pasadas y portada sin numerar.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { Doc, CSS_BASE } from './lib.mjs';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const tmp = path.join(aqui, 'tmp');
const salidaDir = path.resolve(aqui, '../../entrega');
mkdirSync(tmp, { recursive: true });
mkdirSync(salidaDir, { recursive: true });
import { CHROME, TEMP, PYTHON } from './chrome.mjs';

const sinTags = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');

const python = (...args) => execFileSync(PYTHON, [path.join(aqui, 'paginas.py'), ...args], { encoding: 'utf8' });

export const compilar = async ({ id, titulo, autor, pie, css, cuerpo, portada, inicio = 1, fuentePie = "'Times New Roman',serif", tituloIndice = 'Índice de contenidos' }) => {
  // Pasada 1: numeración de secciones, figuras y tablas
  const d1 = new Doc({ inicio });
  cuerpo(d1);
  const prev = d1.nums;

  const armar = (paginas) => {
    const doc = new Doc({ prev, inicio });
    const html = cuerpo(doc);
    const idx = doc.indice(paginas);
    const pagina = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${sinTags(titulo)}</title><style>${CSS_BASE}${css}</style></head><body>
      <div class="idx-tit">${tituloIndice}</div>${idx.contenido}
      <div class="idx-tit" style="margin-top:22pt">Índice de figuras</div>${idx.figuras}
      <div class="idx-tit" style="margin-top:22pt">Índice de tablas</div>${idx.tablas}
      <div class="marca" style="break-before:page">§§CONTENIDO§§</div>${html}</body></html>`;
    return { doc, pagina };
  };

  const navegador = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: path.join(TEMP, `sgcict-pdf-${id}-${Date.now()}`), args: ['--no-sandbox', '--disable-gpu', '--allow-file-access-from-files'] });
  const imprimir = async (html, archivoHtml, archivoPdf, opciones) => {
    writeFileSync(archivoHtml, html);
    const p = await navegador.newPage();
    await p.goto(pathToFileURL(archivoHtml).href, { waitUntil: 'networkidle0', timeout: 120000 });
    await p.pdf({ path: archivoPdf, format: 'A4', printBackground: true, ...opciones });
    await p.close();
  };
  const opcCuerpo = {
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: `<div style="width:100%;font-size:9px;font-family:${fuentePie};padding:0 2.3cm 0 2.5cm;display:flex;justify-content:space-between;color:#333"><span>${pie}</span><span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`,
    margin: { top: '2.5cm', bottom: '2.4cm', left: '2.5cm', right: '2.3cm' },
  };

  // Pasada 2: PDF provisional con páginas «00» para localizar encabezados, figuras y tablas
  const { doc: d2, pagina: p2 } = armar({});
  const prov = path.join(tmp, `${id}-prov.pdf`);
  await imprimir(p2, path.join(tmp, `${id}-prov.html`), prov, opcCuerpo);
  const claves = {};
  d2.cabeceras.forEach((c) => (claves['h:' + c.id] = `§h:${c.id}§`));
  d2.figuras.forEach((f) => (claves['f:' + f.id] = `Figura ${f.n}. ${sinTags(f.pie)}`));
  d2.tablas.forEach((t) => (claves['t:' + t.id] = `Tabla ${t.n}. ${sinTags(t.pie)}`));
  const kj = path.join(tmp, `${id}-claves.json`);
  const rj = path.join(tmp, `${id}-paginas.json`);
  writeFileSync(kj, JSON.stringify(claves));
  python('buscar', prov, kj, rj);
  const res = JSON.parse(readFileSync(rj, 'utf8'));
  if (res.faltan.length) console.warn(`[${id}] sin localizar en el PDF:`, res.faltan.slice(0, 12));

  // Pasada 3: PDF definitivo con el índice completo
  const { doc: d3, pagina: p3 } = armar(res.paginas);
  const cuerpoPdf = path.join(tmp, `${id}-cuerpo.pdf`);
  await imprimir(p3, path.join(tmp, `${id}-final.html`), cuerpoPdf, opcCuerpo);

  // Portada sin numerar
  const portadaPdf = path.join(tmp, `${id}-portada.pdf`);
  await imprimir(portada(), path.join(tmp, `${id}-portada.html`), portadaPdf, { margin: { top: 0, bottom: 0, left: 0, right: 0 }, preferCSSPageSize: true });
  await navegador.close();

  // Unión + marcadores
  const marcadores = d3.cabeceras.map((c) => ({ nivel: c.nivel, titulo: `${/^[A-Z]$/.test(c.num) ? 'Anexo ' + c.num + '.' : c.num} ${sinTags(c.texto)}`, pagina: res.paginas['h:' + c.id] }));
  const mj = path.join(tmp, `${id}-marcadores.json`);
  writeFileSync(mj, JSON.stringify(marcadores));
  const destino = path.join(salidaDir, `${id}.pdf`);
  console.log(`[${id}]`, python('unir', portadaPdf, cuerpoPdf, destino, mj, sinTags(titulo), autor).trim(), '→', destino);
  return { destino, doc: d3 };
};
