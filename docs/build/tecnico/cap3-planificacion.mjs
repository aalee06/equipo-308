import { pend, svg } from '../lib.mjs';
import { HU, YT_BASE } from '../datos/hu.mjs';

export default (d, E) => {
  const A = [];
  const v = (x) => (x == null ? pend('indicar') : x);
  A.push(d.h1('plan', 'Planificación y metodología (Scrum)'));

  A.push(d.h2('plan-metodo', 'Organización iterativa del proyecto'));
  A.push(`<p>El proyecto se ha gestionado con <b>Scrum</b> adaptado a un equipo de tres personas, con iteraciones (<i>sprints</i>) de objetivo cerrado, un <i>product backlog</i> priorizado en YouTrack y una revisión al final de cada sprint. El <i>Product Owner</i> representa los intereses del cliente (Director del CICT) y decide la prioridad del backlog; el <i>Scrum Master</i> vela por el proceso y elimina impedimentos. Por tratarse de un equipo reducido, ambos roles se asignan y rotan entre sprints, y el equipo de desarrollo lo forman las tres personas.</p>`);
  A.push(`<p>Las características del proceso aplicado se resumen a continuación.</p><ul>
    <li><b>Product backlog:</b> 26 historias de usuario (HU-01 a HU-26, identificadas como PC-1 a PC-26 en YouTrack) escritas con la plantilla «Como / Quiero / Para» y criterios de validación.</li>
    <li><b>Priorización:</b> escala de YouTrack (Crítico, Mayor, Normal, Menor): 3 críticas, 13 mayores, 5 normales y 5 menores.</li>
    <li><b>Definición de «hecho»:</b> una historia se considera terminada cuando está implementada, trazada a su caso de uso y a sus clases, cubierta por al menos una prueba automática que verifica sus criterios y documentada.</li>
    <li><b>Seguimiento:</b> estado, responsable y prioridad de cada tarjeta en YouTrack; código y pruebas en el repositorio GitHub.</li>
  </ul>`);

  A.push(d.h2('plan-enlaces', 'Herramientas de seguimiento y enlaces'));
  A.push(`<p>El tablero del proyecto «Proyecto CICT» (clave <b>PC</b>) se aloja en YouTrack Cloud y el código en GitHub. La ${d.ref('tab-enlaces')} recoge los enlaces activos de la entrega.</p>`);
  A.push(d.tabla('tab-enlaces', 'Enlaces del proyecto.', ['Recurso', 'Enlace'], [
    ['Tablero YouTrack «Proyecto CICT» (PC)', `<a href="${E.youtrack}">${E.youtrack}</a>`],
    ['Historia de ejemplo en YouTrack (PC-1)', `<a href="${E.youtrackProyecto}">${E.youtrackProyecto}</a>`],
    ['Repositorio GitHub', E.github ? `<a href="${E.github}">${E.github}</a>` : pend('URL del repositorio GitHub')],
    ['Vídeo tutorial', E.video ? `<a href="${E.video}">${E.video}</a>` : pend('URL del vídeo tutorial')],
  ], { anchos: ['38%', '62%'] }));

  A.push(d.h2('plan-sprints', 'Sprints, Product Owner y Scrum Master'));
  A.push(`<p>El proyecto sigue el calendario de cinco sprints semanales de la asignatura (del 16 de noviembre al 20 de diciembre de 2026, con entrega de la documentación el 21 de diciembre). En YouTrack se han definido los cinco sprints con esas fechas. Las 26 historias figuran en el «Sprint 1»: se crearon entre el 6 y el 13 de octubre y se resolvieron el 10 de noviembre, es decir, el trabajo de análisis es anterior al inicio formal del primer sprint. La implementación consta en el Sprint 3 (esquema aplicado en Supabase el 1 de diciembre) y las pruebas finales, los manuales y la publicación en el Sprint 5. Los sprints 2 y 4 no tienen tarjetas registradas. La ${d.ref('tab-sprints')} indica el objetivo, las fechas, los responsables y el resultado documentado de cada sprint.</p>`);
  A.push(d.tabla('tab-sprints', 'Sprints del proyecto y roles Scrum.', ['Sprint', 'Objetivo', 'Fechas', 'Product Owner', 'Scrum Master', 'Resultado'], E.sprints.map((s) => [
    `Sprint ${s.n}`, s.nombre, `${s.inicio} – ${s.fin}`, v(s.po), v(s.sm), s.resultado,
  ]), { anchos: ['8%', '17%', '14%', '11%', '11%', '39%'] }));

  A.push(d.h2('plan-crono', 'Cronograma temporal'));
  A.push(`<p>La ${d.ref('fig-gantt')} muestra el cronograma con las fechas reales del tablero: las historias se crearon entre el 6 y el 13 de octubre de 2026 y se resolvieron el 10 de noviembre de 2026, fecha del Entregable 4 (diseño del sistema). Los hitos documentados son la creación del repositorio (24 de noviembre), la aplicación del esquema y la conexión a Supabase (1 de diciembre) y la elaboración de los manuales y capturas (17 de diciembre).</p>`);
  A.push(d.figura('fig-gantt', 'Cronograma del proyecto (fechas reales de YouTrack y del repositorio).', svg('gantt'), { ancho: 92 }));

  A.push(d.h2('plan-seguimiento', 'Seguimiento: reparto de carga y evolución'));
  A.push(`<p>La ${d.ref('fig-carga')} muestra el reparto de las historias entre los dos integrantes con tarjetas asignadas en YouTrack (14 para <b>i52becad</b>, Daniel Bello Cañete, y 12 para <b>b42ligoa</b>, Alejandro Ligero González), y la ${d.ref('fig-prioridad')} lo desglosa por prioridad. El reparto es equilibrado tanto en número como en criticidad: cada uno de ellos es responsable de al menos una historia crítica. El tercer integrante, Jesús Fernández Bueno (<b>jesfebu2007pt</b>), no tiene historias de usuario asignadas, pero es responsable de tres de las tareas técnicas de implementación y cierre: la base de datos PostgreSQL en Supabase (PC-28), las pruebas automáticas (PC-30) y este Manual Técnico (PC-31), las tres en estado «Hecho».</p>`);
  A.push(d.figura('fig-carga', 'Reparto de historias de usuario por responsable.', svg('grafica-carga'), { ancho: 70 }));
  A.push(d.figura('fig-prioridad', 'Reparto de historias de usuario por prioridad y responsable.', svg('grafica-prioridad'), { ancho: 78 }));
  A.push(`<p>La ${d.ref('tab-yt')} reproduce la exportación del tablero a fecha de redacción (17 de diciembre de 2026), con enlaces activos a cada tarjeta.</p>`);
  A.push(d.tabla('tab-yt', 'Exportación del tablero YouTrack: prioridad, responsable y estado.', ['HU', 'Tarjeta', 'Título', 'Prioridad', 'Responsable', 'Estado'],
    HU.map((h) => [h.hu, `<a href="${YT_BASE}/issue/${h.pc}">${h.pc}</a>`, h.t, h.prio, h.resp, 'Hecho']), { anchos: ['8%', '9%', '47%', '11%', '14%', '11%'], compacta: true }));
  A.push(`<div class="caja"><b class="t">Limitaciones del seguimiento (auditoría del proceso)</b>
    Los datos exportados de YouTrack no incluyen estimaciones («ideal days» sin estimar) y las 26 tarjetas se resolvieron en un mismo minuto el 10 de noviembre de 2026 (18:25–18:26), por lo que <b>no es posible calcular una velocidad ni un <i>burndown</i> fiables</b> a partir de ese histórico. Por este motivo el seguimiento se presenta mediante reparto de carga, prioridades y cronograma. Como mejora para futuros proyectos se recomienda estimar cada historia, resolver las tarjetas conforme se completan y registrar el trabajo en el tablero semana a semana, también en los sprints 2 y 4, que quedaron sin tarjetas. Las tareas del Sprint 3 y del Sprint 5 (PC-27 a PC-33) se dieron de alta en YouTrack el 18 de diciembre de 2026, de modo que su fecha de creación en el tablero es posterior al trabajo; la fecha del trabajo es la que consta en el repositorio y en Supabase.
  </div>`);

  A.push(d.h2('plan-riesgos', 'Gestión de riesgos'));
  A.push(d.tabla('tab-riesgos', 'Riesgos identificados, probabilidad e impacto, y respuesta adoptada.', ['Riesgo', 'Prob.', 'Impacto', 'Respuesta'], [
    ['Requisitos abiertos con el cliente (Q1, Q3, Q4, Q7, Q8, Q11)', 'Alta', 'Medio', 'Decisiones razonables documentadas (RB) y reglas configurables (<code>UCO_DESPLAZA</code>, tarifas, supervisión) para cambiarlas sin tocar el dominio.'],
    ['Solapamiento de reservas por peticiones simultáneas', 'Media', 'Alto', 'Cerrojo por equipo en el servicio y restricción <code>EXCLUDE</code> en PostgreSQL; prueba de concurrencia (PU-18).'],
    ['Fuga de datos personales (RGPD)', 'Media', 'Alto', 'JWT con relectura de rol, RLS sin políticas públicas, hash bcrypt, CSP sin recursos de terceros, vistas sin datos de otros usuarios.'],
    ['Dependencia del proveedor de base de datos', 'Baja', 'Medio', 'Contrato de almacén con dos implementaciones intercambiables (memoria y PostgreSQL).'],
    ['Desviación entre el diseño UML y el código', 'Media', 'Medio', 'Clases del código con los nombres del diagrama, matrices de trazabilidad y registro de desviaciones (cap. 7).'],
    ['Seguimiento deficiente en YouTrack', 'Media', 'Bajo', 'Limitación reconocida (sección anterior) y plan de mejora.'],
    ['Uso acrítico de herramientas de IA', 'Media', 'Alto', 'Declaración explícita, pruebas automáticas que contrastan la salida y registro de errores detectados (cap. 9 y 10).'],
  ], { anchos: ['34%', '8%', '9%', '49%'] }));

  A.push(d.h2('plan-equipo', 'Trabajo en equipo e historial verificable'));
  A.push(`<p>El equipo lo forman tres personas, identificadas en la portada por su nombre y, cuando lo tienen, su usuario de YouTrack. El historial equilibrado y verificable se encuentra en YouTrack (autoría y asignación de las tarjetas) y en GitHub (<i>commits</i> con mensajes en inglés siguiendo <i>Conventional Commits</i>: <code>feat:</code>, <code>fix:</code>, <code>chore:</code>, <code>docs:</code>). ${E.github ? '' : pend('El equipo debe publicar el repositorio y comprobar que el historial de commits refleja la aportación de ambos miembros')}.</p>`);
  return A.join('\n');
};
