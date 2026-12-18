import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, pend, svg } from '../lib.mjs';

const IMG = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'img');
const captura = (f, hueco) => existsSync(path.join(IMG, f)) ? `<img src="${pathToFileURL(path.join(IMG, f)).href}" alt="Captura de YouTrack">` : hueco;
import { HU, YT_BASE } from '../datos/hu.mjs';
import { CU, ACTORES } from '../datos/cu.mjs';
import { RF } from '../datos/requisitos.mjs';

// HU → casos de uso (Entregable 3, matriz 6.2)
export const HU_CU = {
  'HU-01': ['CU-02'], 'HU-02': ['CU-03'], 'HU-03': ['CU-04'], 'HU-04': ['CU-01'], 'HU-05': ['CU-01'], 'HU-06': ['CU-05'], 'HU-07': ['CU-06'],
  'HU-08': ['CU-08'], 'HU-09': ['CU-10'], 'HU-10': ['CU-17'], 'HU-11': ['CU-07'], 'HU-12': ['CU-09'], 'HU-13': ['CU-13'], 'HU-14': ['CU-12'],
  'HU-15': ['CU-14'], 'HU-16': ['CU-15'], 'HU-17': ['CU-16'], 'HU-18': ['CU-11'], 'HU-19': ['CU-18'], 'HU-20': ['CU-19'], 'HU-21': ['CU-20'],
};
const rfDe = (hu) => RF.filter((r) => r.hu.split(', ').includes(hu)).map((r) => r.id);
const colPrio = { Crítico: '#b42318', Mayor: '#b45309', Normal: '#1d4f91', Menor: '#5f6b60' };

export default (d) => {
  const A = [];
  A.push(d.h1('ana', 'Análisis de requisitos'));
  A.push(`<p>El análisis traduce los requisitos de la ERS a dos modelos complementarios: las <b>historias de usuario</b> (visión ágil, orientada al valor para cada rol) y los <b>casos de uso</b> (comportamiento detallado del sistema). Ambos se mantienen trazados entre sí y con los requisitos (${d.ref('val')}).</p>`);

  // ------------------------------------------------------------------------------------------ 5.1
  A.push(d.h2('ana-hu', 'Historias de usuario'));
  A.push(d.h3('ana-hu-plantilla', 'Plantilla y criterios de aceptación'));
  A.push(`<p>Cada historia sigue la plantilla ágil <i>«Como [rol], quiero [objetivo], para [beneficio]»</i> [15] y se acompaña de criterios de aceptación verificables en formato <i>Dado / Cuando / Entonces</i>, derivados de los criterios de validación registrados en la tarjeta de YouTrack. Cada tarjeta incluye, además, prioridad, responsable y el sprint. El backlog completo (HU-01 a HU-26) está publicado en el tablero del proyecto: ${d.ref('tab-yt')} (${d.ref('plan')}) y <a href="${YT_BASE}">${YT_BASE}</a>.</p>`);
  A.push(`<p>La ${d.ref('fig-yt')}, la ${d.ref('fig-yt3')} y la ${d.ref('fig-yt5')} recogen las capturas del tablero YouTrack exigidas en las instrucciones de entrega; la información equivalente en forma de tabla se encuentra en la ${d.ref('tab-yt')}.</p>`);
  const hueco = (t) => `<div style="border:1.5px dashed #b58900;background:#fffbe0;padding:36pt 10pt;text-align:center">${pend(t)}</div>`;
  A.push(d.figura('fig-yt', 'Captura del tablero YouTrack «Proyecto CICT», Sprint 1 (16–22 nov 2026), con las 26 historias de usuario.', captura('youtrack-sprint1.png', hueco('Insertar captura del tablero del Sprint 1 como docs/build/img/youtrack-sprint1.png')), { ancho: 92 }));
  A.push(d.figura('fig-yt3', 'Captura del tablero YouTrack «Proyecto CICT», Sprint 3 (30 nov – 6 dic 2026), con las tareas de backend, base de datos y frontend.', captura('youtrack-sprint3.png', hueco('Insertar captura del tablero del Sprint 3 como docs/build/img/youtrack-sprint3.png')), { ancho: 92 }));
  A.push(d.figura('fig-yt5', 'Captura del tablero YouTrack «Proyecto CICT», Sprint 5 (14–20 dic 2026), con las tareas de implementación, pruebas y documentación.', captura('youtrack-sprint5.png', hueco('Insertar captura del tablero del Sprint 5 como docs/build/img/youtrack-sprint5.png')), { ancho: 92 }));

  A.push(d.h3('ana-hu-fichas', 'Fichas de las historias de usuario'));
  A.push(`<p>A continuación se presentan las 26 historias con sus criterios de aceptación y su trazabilidad a requisitos funcionales y casos de uso. El estado de implementación se detalla en la ${d.ref('imp-hu')}.</p>`);
  for (const h of HU) {
    const cus = HU_CU[h.hu] ?? [];
    const rfs = rfDe(h.hu);
    A.push(`<div class="hu">
      <div class="cab"><span>${h.hu} · ${esc(h.t)}</span><span style="color:${colPrio[h.prio]}">${h.prio}</span></div>
      <div class="cuerpo">
        <p style="margin:0 0 3pt;text-align:left">Como <b>${esc(h.rol)}</b>, quiero ${esc(h.q)}, para ${esc(h.p)}.</p>
        <ul>${h.ac.map(([dado, cuando, ent]) => `<li><b>Dado</b> ${esc(dado)}, <b>cuando</b> ${esc(cuando)}, <b>entonces</b> ${esc(ent)}.</li>`).join('')}</ul>
      </div>
      <div class="meta"><b>YouTrack:</b> <a href="${YT_BASE}/issue/${h.pc}">${h.pc}</a> · <b>Responsable:</b> ${h.resp} · <b>Sprint:</b> 1 · <b>RF:</b> ${rfs.join(', ') || '—'} · <b>CU:</b> ${cus.join(', ') || '—'}</div>
    </div>`);
  }

  // ------------------------------------------------------------------------------------------ 5.2
  A.push(d.h2('ana-cu', 'Casos de uso'));
  A.push(d.h3('ana-cu-actores', 'Actores'));
  A.push(`<p>Se han identificado siete actores (${d.ref('tab-actores')}). «Investigador» es un actor general que se especializa en Investigador UCO e Investigador externo / empresa; el rol «usuario CICT» no aparece todavía en el diagrama porque sus funciones están pendientes (HU-22, Q11).</p>`);
  A.push(d.tabla('tab-actores', 'Actores del sistema y historias que los originan.', ['Actor', 'Descripción', 'Historias'], ACTORES.map((a) => a.map(esc)), { anchos: ['24%', '58%', '18%'] }));

  A.push(d.h3('ana-cu-diagrama', 'Diagrama global de casos de uso'));
  A.push(`<p>La ${d.ref('fig-cu')} muestra el diagrama UML de casos de uso del sistema [2]: 20 casos de uso, siete actores y las relaciones entre ellos. CU-07, CU-15 y CU-17 son casos de uso <i>incluidos</i> (forman siempre parte del caso base: CU-06, CU-14 y CU-16 respectivamente); CU-08 y CU-09 son <i>extensiones</i> opcionales de CU-06.</p>`);
  A.push(d.figura('fig-cu', 'Diagrama de casos de uso de SG-CICT.', svg('casos-de-uso'), { ancho: 100 }));

  A.push(d.h3('ana-cu-lista', 'Lista de casos de uso'));
  A.push(d.tabla('tab-cu', 'Lista de casos de uso con actor principal, historias y requisitos.', ['ID', 'Caso de uso', 'Actor principal', 'Historias', 'Requisitos'],
    CU.map((c) => [`<b>${c.id}</b>`, esc(c.n), esc(c.actor), esc(c.hu), esc(c.rf)]), { anchos: ['8%', '33%', '27%', '16%', '16%'], compacta: true }));

  A.push(d.h3('ana-cu-fichas', 'Fichas detalladas de los casos de uso'));
  A.push(`<p>Cada caso de uso se describe con la plantilla de la asignatura [6]: objetivo, actor, precondiciones, flujo principal, flujos alternativos (extensiones) y poscondiciones. Los flujos alternativos se numeran con el paso al que extienden (por ejemplo, «3a»).</p>`);
  for (const c of CU) {
    A.push(`<div class="cu"><table>
      <tr><td>Caso de uso</td><td><b>${c.id} · ${esc(c.n)}</b></td></tr>
      <tr><td>Actor principal</td><td>${esc(c.actor)}</td></tr>
      <tr><td>Objetivo</td><td>${esc(c.obj)}</td></tr>
      <tr><td>Precondiciones</td><td>${esc(c.pre)}</td></tr>
      <tr><td>Flujo principal</td><td><ol>${c.main.map((p) => `<li>${esc(p)}</li>`).join('')}</ol></td></tr>
      <tr><td>Flujos alternativos</td><td><ul style="list-style:none;padding-left:0">${c.alt.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></td></tr>
      <tr><td>Poscondiciones</td><td>${esc(c.post)}</td></tr>
      <tr><td>Trazabilidad</td><td>Historias: ${esc(c.hu)} · Requisitos: ${esc(c.rf)}</td></tr>
    </table></div>`);
  }

  A.push(d.h3('ana-debiles', 'Aplicación de métodos débiles de análisis'));
  A.push(`<p>Antes de modelar formalmente se aplicaron técnicas de análisis «débiles» [4], [5], basadas en la lectura crítica del texto de los requisitos y en el juicio del analista, que sirvieron de puente entre el lenguaje del cliente y el diagrama de clases.</p>`);
  A.push(`<p><b>(a) Análisis textual (sustantivos y verbos).</b> Se subrayaron los sustantivos y verbos del documento de Especificaciones y de las historias de usuario. Los sustantivos se clasificaron como clases candidatas, atributos o conceptos descartados, y los verbos como operaciones candidatas (${d.ref('tab-textual')}).</p>`);
  A.push(d.tabla('tab-textual', 'Resultado del análisis textual de las especificaciones.', ['Elemento del texto', 'Decisión', 'Resultado en el modelo'], [
    ['investigador, técnico, administrador, responsable de facturación', 'Clase (rol)', '<code>Investigador</code> (abstracta) con <code>InvestigadorUCO</code> e <code>InvestigadorExterno</code>; <code>Tecnico</code>; <code>Administrador</code>; <code>ResponsableFacturacion</code>; generalización en <code>Usuario</code>.'],
    ['solicitud de acceso / registro', 'Clase', '<code>SolicitudRegistro</code>: una persona sin cuenta no es un usuario hasta que se aprueba.'],
    ['equipo, instrumento', 'Clase', '<code>Equipo</code>.'],
    ['zona, laboratorio, área', 'Clase', '<code>Zona</code>: unidad que se bloquea por avería (RF-11).'],
    ['reserva, franja horaria', 'Clase / tipo', '<code>Reserva</code>; la franja es un tipo estructurado (inicio, fin).'],
    ['solicitud de técnico', 'Clase (composición)', '<code>SolicitudTecnico</code>, parte de la reserva.'],
    ['revisión, parte de incidencia', 'Clases', '<code>Revision</code> y <code>ParteAveria</code>.'],
    ['departamento, cliente, empresa', 'Clase', '<code>Cliente</code>: unidad a la que se imputa y factura el uso.'],
    ['informe, factura, cargo', 'Clases', '<code>Informe</code> (abstracta) con <code>InformeUso</code> e <code>InformeActividad</code>; <code>Factura</code>; <code>Cargo</code>.'],
    ['correo', 'Actor / clase', '<code>ServicioCorreo</code>.'],
    ['estado (disponible, en mantenimiento, averiado), tipo de acceso, rol', 'Enumeración', 'Tipos enumerados: no tienen comportamiento propio.'],
    ['Rabanales, edificio', 'Atributo', '<code>Equipo.ubicacion</code>.'],
    ['catálogo, sistema, centro', 'Control', '<code>CICT</code> (clase de control que recibe las peticiones).'],
    ['prioridad, antelación, bloqueo', 'Regla / operación', '<code>getPrioridad()</code>, <code>cumpleAntelacion()</code>, <code>Zona.bloquear()</code>.'],
    ['rgbd, «apunte»', 'Descartado', 'Término no interpretable; se plantea al cliente.'],
  ], { anchos: ['32%', '16%', '52%'], compacta: true }));
  A.push(`<p><b>(b) Tarjetas CRC (Clase–Responsabilidad–Colaboración).</b> Para las clases centrales se elaboraron tarjetas CRC que dieron lugar a las operaciones del diagrama de clases (${d.ref('tab-crc')}).</p>`);
  A.push(d.tabla('tab-crc', 'Tarjetas CRC de las clases centrales.', ['Clase', 'Responsabilidades', 'Colaboradores'], [
    ['CICT', 'Recibir las peticiones de los actores; coordinar identificación, reservas, averías y facturación.', 'Usuario, Reserva, Equipo, ParteAveria, Factura, ServicioCorreo'],
    ['Reserva', 'Comprobar antelación; detectar solapamiento; comparar prioridad; confirmar, cancelar o marcar como no concedida.', 'Investigador, Equipo, SolicitudTecnico, Cargo'],
    ['Equipo', 'Conocer su estado y periodo de mantenimiento; decidir si está disponible en una franja.', 'Zona, Reserva, ParteAveria, Revision'],
    ['Zona', 'Bloquearse y desbloquearse; indicar si admite reservas.', 'Equipo, ParteAveria'],
    ['ParteAveria', 'Registrar la incidencia, saber si está abierta y resolverse.', 'Equipo, Zona, Tecnico, ServicioCorreo'],
    ['Investigador', 'Aportar su prioridad en los conflictos (polimorfismo UCO / externo).', 'Reserva, Cliente'],
  ], { anchos: ['16%', '52%', '32%'], compacta: true }));
  A.push(`<p><b>(c) Lista de cuestiones al cliente y prototipado.</b> Las ambigüedades detectadas se recogieron como cuestiones numeradas (Q1…Q13, ${d.ref('tab-q')}) y las decisiones provisionales pueden contrastarse con el cliente sobre el sistema en funcionamiento (las pantallas del Manual de Usuario), de modo que las valide sobre el comportamiento real y no solo sobre el texto.</p>`);
  return A.join('\n');
};
