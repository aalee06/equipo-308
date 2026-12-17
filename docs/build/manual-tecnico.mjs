import { ENTREGA as E } from './entrega.config.mjs';
import { CSS_TECNICO, LOGO, pend, esc } from './lib.mjs';
import { compilar } from './render.mjs';
import cap2 from './tecnico/cap2-introduccion.mjs';
import cap3 from './tecnico/cap3-planificacion.mjs';
import cap4 from './tecnico/cap4-requisitos.mjs';
import cap5 from './tecnico/cap5-analisis.mjs';
import cap6 from './tecnico/cap6-diseno.mjs';
import cap7 from './tecnico/cap7-trazabilidad.mjs';
import cap8 from './tecnico/cap8-implementacion.mjs';
import cap9 from './tecnico/cap9-pruebas.mjs';
import cap10 from './tecnico/cap10-ia-refs-anexos.mjs';

const cuerpo = (d) => [cap2, cap3, cap4, cap5, cap6, cap7, cap8, cap9, cap10].map((c) => c(d, E)).join('\n');

const portada = () => `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
@page { size: A4; margin: 0 }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: 'Times New Roman', 'Liberation Serif', serif; color: #111; }
.pagina { width: 210mm; height: 297mm; position: relative; padding: 0 22mm; display: flex; flex-direction: column; }
.banda { height: 14mm; background: #7a1f3d; margin: 0 -22mm; }
.marca { display: flex; align-items: center; gap: 14px; margin-top: 22mm; }
.marca b { font-size: 24pt; letter-spacing: .02em; display: block; line-height: 1.05; }
.marca span { font-size: 11pt; color: #555; font-style: italic; }
.titulo { margin-top: 34mm; }
.titulo .doc { font-size: 13pt; letter-spacing: .22em; text-transform: uppercase; color: #7a1f3d; font-weight: bold; }
.titulo h1 { font-size: 40pt; margin: 6mm 0 3mm; line-height: 1.05; font-weight: bold; }
.titulo h2 { font-size: 16pt; font-weight: normal; margin: 0; color: #333; max-width: 140mm; line-height: 1.3; }
.regla { border: 0; border-top: 2.5px solid #111; margin: 14mm 0 8mm; width: 60mm; }
table.datos { border-collapse: collapse; font-size: 12.5pt; }
table.datos td { padding: 3pt 16pt 3pt 0; vertical-align: top; }
table.datos td:first-child { color: #555; width: 38mm; }
.integrantes { margin-top: 10mm; }
.integrantes h3 { font-size: 12pt; text-transform: uppercase; letter-spacing: .14em; color: #7a1f3d; margin: 0 0 3mm; }
.integrantes table { border-collapse: collapse; font-size: 12pt; width: 100%; }
.integrantes td { border-bottom: 0.6pt solid #999; padding: 4pt 4pt; }
.pendiente { background: #fff2a8; border: 1px dashed #b58900; padding: 0 3px; font-weight: 600; }
.pie { margin-top: auto; padding-bottom: 16mm; font-size: 10.5pt; color: #333; border-top: 0.8pt solid #999; padding-top: 5mm; line-height: 1.5; }
.pie a { color: #0b3d91; text-decoration: none; }
</style></head><body><div class="pagina">
  <div class="banda"></div>
  <div class="marca">${LOGO(78)}<div><b>${esc(E.empresa)}</b><span>${esc(E.lema)}</span></div></div>
  <div class="titulo">
    <div class="doc">Manual Técnico</div>
    <h1>${esc(E.proyecto)}</h1>
    <h2>${esc(E.titulo)}</h2>
  </div>
  <hr class="regla">
  <table class="datos">
    <tr><td>Versión</td><td><b>${esc(E.version)}</b></td></tr>
    <tr><td>Fecha</td><td>${esc(E.fecha)}</td></tr>
    <tr><td>Grupo</td><td><b>${E.grupo ? esc(E.grupo) : pend('Nº de grupo')}</b></td></tr>
    <tr><td>Cliente</td><td>Director del CICT · Universidad de Córdoba</td></tr>
  </table>
  <div class="integrantes"><h3>Integrantes del equipo</h3><table>
    ${E.integrantes.map((i) => `<tr><td>${i.nombre ? esc(i.nombre) : pend('Nombre y apellidos completos')}</td><td style="text-align:right;color:#555">${i.usuario ? 'usuario YouTrack: ' + esc(i.usuario) : 'sin usuario en YouTrack'}</td></tr>`).join('')}
  </table></div>
  <div class="pie">
    ${esc(E.asignatura)} · ${esc(E.curso)}<br>${esc(E.centro)}<br>
    YouTrack: <a href="${E.youtrack}">${E.youtrack}</a><br>
    GitHub: ${E.github ? `<a href="${E.github}">${E.github}</a>` : pend('URL del repositorio')} · Vídeo: ${E.video ? `<a href="${E.video}">${E.video}</a>` : pend('URL del vídeo')}
  </div>
</div></body></html>`;

await compilar({
  id: 'Manual_Tecnico',
  titulo: `Manual Técnico · ${E.proyecto}`,
  autor: `${E.empresa} · Grupo ${E.grupo ?? ''}`,
  pie: `${E.proyecto} · Manual Técnico · v${E.version}`,
  css: CSS_TECNICO,
  cuerpo,
  portada,
  inicio: 2,
});
