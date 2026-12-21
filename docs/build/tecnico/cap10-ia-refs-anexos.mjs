import { esc, pend } from '../lib.mjs';

const API = [
  ['GET', '/api/salud', 'Público', '—', 'Estado del servidor y modo demostración.'],
  ['POST', '/api/auth/login', 'Público (10/min)', '—', 'Inicio de sesión: devuelve token y usuario con permisos.'],
  ['POST', '/api/registro', 'Público (10/min)', 'CU-01', 'Solicitud de registro institucional o de empresa.'],
  ['GET', '/api/auth/yo', 'Sesión', '—', 'Usuario autenticado.'],
  ['GET', '/api/solicitudes', 'solicitudes.revisar', 'CU-02', 'Lista de solicitudes (filtro por estado).'],
  ['POST', '/api/solicitudes/:id/aprobar', 'solicitudes.revisar', 'CU-02', 'Aprueba y crea el usuario activo.'],
  ['POST', '/api/solicitudes/:id/rechazar', 'solicitudes.revisar', 'CU-02', 'Rechaza con motivo opcional.'],
  ['GET', '/api/usuarios', 'usuarios.gestionar', 'CU-03', 'Usuarios con su rol y cliente.'],
  ['PATCH', '/api/usuarios/:id/rol', 'usuarios.gestionar', 'CU-03', 'Cambia el rol (y el cliente).'],
  ['GET', '/api/clientes', 'usuarios.gestionar | informes.uso', 'CU-18', 'Departamentos, instituciones y empresas.'],
  ['GET', '/api/correo', 'correo.consultar', 'CU-17', 'Bandeja de correos enviados.'],
  ['GET', '/api/zonas', 'catalogo.consultar', 'CU-04', 'Zonas del CICT.'],
  ['POST', '/api/zonas', 'catalogo.gestionar', 'CU-04', 'Crea una zona.'],
  ['GET', '/api/equipos', 'catalogo.consultar', 'CU-05', 'Catálogo con disponibilidad y filtros (q, ubicacion, zonaId, supervision, soloDisponibles).'],
  ['GET', '/api/equipos/:id', 'catalogo.consultar', 'CU-05', 'Ficha con franjas ocupadas.'],
  ['POST / PUT / DELETE', '/api/equipos[/:id]', 'catalogo.gestionar', 'CU-04', 'Alta, edición y retirada de equipos.'],
  ['PATCH', '/api/equipos/:id/estado', 'equipos.estado', 'CU-12', 'Cambia el estado (mantenimiento exige periodo).'],
  ['GET / POST', '/api/equipos/:id/revisiones', 'averias.consultar / revisiones.registrar', 'CU-13', 'Historial y alta de revisiones.'],
  ['GET', '/api/equipos/:id/historial', 'historial.consultar', 'RF-16', 'Eventos del equipo.'],
  ['GET', '/api/averias', 'averias.consultar', 'CU-14', 'Partes de avería (filtro por estado).'],
  ['POST', '/api/averias', 'averias.registrar', 'CU-14, CU-15', 'Registra el parte y bloquea la zona.'],
  ['POST', '/api/averias/:id/resolver', 'averias.resolver', 'CU-16, CU-17', 'Resuelve, reabre la zona y avisa por correo.'],
  ['POST', '/api/reservas', 'reservas.reservar', 'CU-06 a CU-09', 'Reserva (equipoId, inicio, fin, solicitarTecnico).'],
  ['GET', '/api/reservas/mias', 'reservas.propias', 'CU-10', 'Reservas del investigador.'],
  ['POST', '/api/reservas/:id/cancelar', 'reservas.propias', 'CU-10', 'Cancela con ≥ 7 días.'],
  ['GET', '/api/supervision', 'supervision.consultar', 'CU-11', 'Reservas con solicitud de técnico.'],
  ['POST', '/api/supervision/:id/asignar', 'supervision.consultar', 'CU-11', 'El técnico se asigna la solicitud.'],
  ['GET', '/api/informes/uso', 'informes.uso', 'CU-18', 'Informe mensual de uso (mes, anio, clienteId).'],
  ['GET', '/api/informes/actividad', 'informes.actividad', 'CU-20', 'Informe de actividad mensual.'],
  ['GET', '/api/facturas', 'facturas.consultar', 'CU-19', 'Facturas emitidas con sus cargos.'],
  ['POST', '/api/facturas/emitir', 'facturas.emitir', 'CU-19', 'Emite las facturas de un mes cerrado.'],
  ['GET / POST', '/api/notificaciones[/leer]', 'Sesión', 'RF-17', 'Avisos internos y marca de lectura.'],
];

const PERMISOS = [
  ['Administrador', 'catalogo.consultar, catalogo.gestionar, solicitudes.revisar, usuarios.gestionar, historial.consultar, averias.consultar, informes.uso, informes.actividad, facturas.consultar, correo.consultar'],
  ['Investigador UCO / externo', 'catalogo.consultar, reservas.reservar, reservas.propias'],
  ['Técnico', 'catalogo.consultar, equipos.estado, revisiones.registrar, averias.consultar, averias.registrar, averias.resolver, supervision.consultar, historial.consultar'],
  ['Responsable de facturación', 'catalogo.consultar, informes.uso, informes.actividad, facturas.emitir, facturas.consultar'],
  ['Usuario CICT', 'catalogo.consultar (funciones pendientes, Q11)'],
];

const TABLAS = [
  ['clientes', 'Departamentos UCO, instituciones y empresas facturables.', 'PK id · único parcial sobre CIF · CHECK CIF según tipo', 'nombre, tipo, cif'],
  ['usuarios', 'Cuentas con rol y datos de cada perfil.', 'PK id · único email (minúsculas) · FK cliente_id · CHECK investigador con cliente', 'nombre, apellidos, email, contrasena_hash, rol, activo, cliente_id'],
  ['solicitudes_registro', 'Solicitudes de acceso pendientes de resolución.', 'PK id · único parcial de solicitud viva por correo · FK resuelta_por', 'email, tipo_acceso, departamento/entidad, cif, estado, fecha_solicitud'],
  ['zonas', 'Áreas bloqueables por avería.', 'PK id', 'nombre, bloqueada'],
  ['equipos', 'Catálogo de equipos.', 'PK id · FK zona_id · CHECK periodo de mantenimiento · índice GIN de búsqueda', 'nombre, categoria, ubicacion, zona_id, estado, requiere_supervision, mantenimiento_desde/hasta, retirado'],
  ['reservas', 'Reservas de equipos por franja.', 'PK id · FK equipo, investigador, cliente · CHECK franja · EXCLUDE sin_solapamiento (CONFIRMADA)', 'equipo_id, investigador_id, cliente_id, fecha_inicio, fecha_fin, estado, motivo_no_concedida'],
  ['solicitudes_tecnico', 'Solicitud de técnico de una reserva (composición).', 'PK id · reserva_id único con borrado en cascada · FK tecnico_id', 'reserva_id, estado, tecnico_id'],
  ['revisiones', 'Revisiones periódicas.', 'PK id · FK equipo, técnico', 'equipo_id, fecha, resultado'],
  ['partes_averia', 'Partes de incidencia.', 'PK id · FK equipo, zona, técnico · único parcial de parte abierto por equipo', 'equipo_id, zona_id, descripcion, estado, fecha, fecha_resolucion, notas_resolucion'],
  ['facturas', 'Facturas mensuales por cliente.', 'PK id · número único · FK cliente_id · CHECK mes', 'numero, cliente_id, mes, anio, fecha_emision, total'],
  ['cargos', 'Cargos que componen una factura.', 'PK id · FK factura (cascada) · reserva_id único', 'factura_id, reserva_id, concepto, horas, tarifa_hora, importe'],
  ['eventos', 'Historial por equipo (RF-16).', 'PK id · FK equipo, usuario · índice por equipo y fecha', 'tipo, equipo_id, usuario_id, descripcion, datos (jsonb), fecha'],
  ['notificaciones', 'Avisos internos al usuario (RF-17).', 'PK id · FK usuario (cascada)', 'usuario_id, tipo, titulo, mensaje, leida, fecha'],
  ['correos', 'Bandeja de salida del servicio de correo.', 'PK id', 'para, asunto, cuerpo, estado, servidor, fecha'],
];

export const referencias = [
  'IEEE, <i>IEEE Recommended Practice for Software Requirements Specifications</i>, IEEE Std 830-1998, Nueva York, NY, EE. UU., 1998.',
  'Object Management Group, <i>OMG Unified Modeling Language (OMG UML), Version 2.5.1</i>, formal/17-12-05, 2017.',
  'K. Schwaber y J. Sutherland, <i>The Scrum Guide</i>, 2020. [En línea]. Disponible: https://scrumguides.org',
  'I. Sommerville, <i>Software Engineering</i>, 10.ª ed. Harlow, Reino Unido: Pearson, 2016.',
  'C. Larman, <i>Applying UML and Patterns: An Introduction to Object-Oriented Analysis and Design and Iterative Development</i>, 3.ª ed. Upper Saddle River, NJ, EE. UU.: Prentice Hall, 2004.',
  'A. Cockburn, <i>Writing Effective Use Cases</i>. Boston, MA, EE. UU.: Addison-Wesley, 2001.',
  'M. Fowler, <i>Patterns of Enterprise Application Architecture</i>. Boston, MA, EE. UU.: Addison-Wesley, 2002.',
  'E. Gamma, R. Helm, R. Johnson y J. Vlissides, <i>Design Patterns: Elements of Reusable Object-Oriented Software</i>. Reading, MA, EE. UU.: Addison-Wesley, 1994.',
  'Parlamento Europeo y Consejo de la Unión Europea, «Reglamento (UE) 2016/679 relativo a la protección de las personas físicas en lo que respecta al tratamiento de datos personales (RGPD)», <i>Diario Oficial de la Unión Europea</i>, L 119, 4 may. 2016.',
  'OWASP Foundation, <i>Application Security Verification Standard (ASVS) 4.0.3</i>, 2021. [En línea]. Disponible: https://owasp.org/www-project-application-security-verification-standard/',
  'The PostgreSQL Global Development Group, <i>PostgreSQL 17 Documentation</i>, 2024. [En línea]. Disponible: https://www.postgresql.org/docs/17/',
  'Supabase Inc., «Row Level Security», <i>Supabase Docs</i>. [En línea]. Disponible: https://supabase.com/docs/guides/database/postgres/row-level-security',
  'OpenJS Foundation, <i>Node.js v22 Documentation</i>, 2024. [En línea]. Disponible: https://nodejs.org/docs/latest-v22.x/api/',
  'The Express team, <i>Express 5.x API Reference</i>. [En línea]. Disponible: https://expressjs.com/en/5x/api.html',
  'M. Cohn, <i>User Stories Applied: For Agile Software Development</i>. Boston, MA, EE. UU.: Addison-Wesley, 2004.',
  'Junta de Andalucía, <i>MADEJA: Marco de Desarrollo de la Junta de Andalucía</i>, plantillas de documentación de usuario. [En línea]. Disponible: https://www.juntadeandalucia.es/servicios/madeja/',
  'Conventional Commits, «Conventional Commits 1.0.0», 2019. [En línea]. Disponible: https://www.conventionalcommits.org/es/v1.0.0/',
  'M. Jones, J. Bradley y N. Sakimura, «JSON Web Token (JWT)», IETF, RFC 7519, 2015.',
  'N. Provos y D. Mazières, «A Future-Adaptable Password Scheme», en <i>Proc. USENIX Annual Technical Conf.</i>, Monterey, CA, EE. UU., 1999, pp. 81–91.',
  'W3C, <i>Content Security Policy Level 3</i>, W3C Working Draft, 2023. [En línea]. Disponible: https://www.w3.org/TR/CSP3/',
  'Mermaid contributors, <i>Mermaid Documentation</i>. [En línea]. Disponible: https://mermaid.js.org',
];

export default (d, E) => {
  const A = [];
  // ---------------------------------------------------------------------------------------- 10
  A.push(d.h1('ia', 'Declaración de uso de Inteligencia Artificial'));
  A.push(`<p>De conformidad con la normativa de la asignatura y los criterios de ética académica de la Universidad de Córdoba, se declara de forma explícita y transparente el uso de herramientas de Inteligencia Artificial Generativa en el proyecto. La IA se ha utilizado exclusivamente como <b>asistente</b>; el equipo actúa como Director de Proyecto y Auditor Crítico y es responsable de dirigirla, revisar sus resultados y validar cada decisión.</p>`);

  A.push(d.h2('ia-registro', 'Registro de herramientas, fases y propósito'));
  A.push(d.tabla('tab-ia', 'Uso de herramientas de IA por fase del proyecto.', ['Fase', 'Herramienta', 'Tipo de apoyo obtenido', 'Artefactos afectados'], [
    ['Análisis de requisitos (Práctica 1.2)', 'Claude (Anthropic)', 'Borrador de los casos de uso, del diagrama de casos de uso y de la matriz de trazabilidad a partir de las historias de usuario de YouTrack.', 'Entregable 3 (casos de uso).'],
    ['Diseño (Práctica 2)', 'Claude (Anthropic)', 'Borrador de las matrices de trazabilidad, del diagrama de clases con sus tablas de especificación y de los diagramas de secuencia.', 'Entregable 4 (diseño del sistema).'],
    ['Codificación', 'Claude Code (modelo Claude Sonnet 5.5, Anthropic)', 'Generación del código del backend (dominio, servicios, API), del frontend, del almacén PostgreSQL y de los <i>scripts</i> de datos de demostración a partir de los entregables anteriores.', '<code>backend/</code>, <code>frontend/</code>.'],
    ['Base de datos', 'Claude Code con el conector de Supabase', 'Redacción y aplicación de la migración del esquema, verificación de tablas y de los avisos de seguridad.', '<code>supabase/schema.sql</code>.'],
    ['Pruebas', 'Claude Code', 'Redacción de la batería de 47 pruebas, ejecución, diagnóstico de fallos y medición de cobertura.', '<code>backend/test/</code>.'],
    ['Redacción y documentación', 'Claude Code', 'Redacción de este Manual Técnico, del Manual de Usuario y del guion del vídeo; generación de diagramas y capturas mediante <i>scripts</i> reproducibles a partir de los datos del proyecto.', '<code>docs/</code>, <code>entrega/</code>.'],
  ], { anchos: ['19%', '20%', '40%', '21%'], compacta: true }));
  A.push(`<p>El sistema SG-CICT <b>no incorpora IA en su funcionamiento</b>: ninguna de sus funciones depende de un modelo de lenguaje ni envía datos a servicios de IA.</p>`);

  A.push(d.h2('ia-auditoria', 'Auditoría crítica de las salidas de la IA'));
  A.push(`<p>Cada salida de la IA se trató como un borrador que debía contrastarse con los requisitos, con los artefactos previos y con la ejecución real. La ${d.ref('tab-auditoria')} recoge las evidencias concretas de revisión: errores, inconsistencias de dominio y riesgos detectados, junto con la corrección aplicada.</p>`);
  A.push(d.tabla('tab-auditoria', 'Evidencias de auditoría crítica de las salidas de la IA.', ['ID', 'Hallazgo (error, inconsistencia o riesgo)', 'Cómo se detectó', 'Decisión / corrección'], [
    ['A-01', '<b>Inconsistencia de dominio.</b> El diagrama de secuencia 6.1 hace que una reserva UCO desplace a una externa confirmada, pero CU-07 solo cubre solicitudes coincidentes (Q1 abierta).', 'Contraste entre diagrama de secuencia y ficha del caso de uso al implementar PU-13 y PU-14.', 'Se implementa el diagrama, pero se hace configurable (<code>UCO_DESPLAZA</code>) y se documenta en RB-04 y en la tabla de cuestiones abiertas.'],
    ['A-02', '<b>Referencias de requisitos incorrectas.</b> El código y los comentarios generados citaban RF-14 para las facturas y reutilizaban RF-15/RF-16 con dos significados.', 'Revisión de la matriz RF↔CU frente al código (capítulo 7).', 'Numeración unificada y corregida en todo el repositorio (D-09).'],
    ['A-03', '<b>Errores funcionales no evidentes en la generación.</b> Periodo de mantenimiento <code>null</code> aceptado como 1970; validación del registro que ocultaba errores; conversión de nombres de columna incorrecta en PostgreSQL.', 'Las pruebas automáticas y la ejecución contra la base de datos real.', 'Corregidos y blindados con pruebas (D-01 a D-03).'],
    ['A-04', '<b>Pruebas defectuosas generadas por la IA.</b> Pruebas dependientes de la fecha y suposiciones sobre datos de ejemplo (zona libre).', 'Ejecución en distintas condiciones de fecha y análisis del fallo.', 'Pruebas reescritas para ser deterministas (D-04, D-05).'],
    ['A-05', '<b>Verificación cruzada de la matriz CU↔clases.</b> Se contrastó el número de clases asociadas a cada caso de uso con el recuento de la matriz del Entregable 4.', 'Comparación fila a fila (20 de 20 coinciden).', 'Matriz aceptada; el generador impide casos de uso o clases huérfanos.'],
    ['A-06', '<b>Riesgo de seguridad de proceso.</b> Una contraseña de la base de datos se compartió en texto claro durante la sesión de trabajo con la herramienta.', 'Revisión de credenciales antes de la entrega.', 'Las credenciales viven solo en <code>.env</code> (ignorado por git); se recomienda <b>rotar la contraseña</b> de la base de datos antes de publicar el repositorio.'],
    ['A-07', '<b>Límites del conocimiento de la IA.</b> La IA no puede validar reglas con el cliente (tarifas, destinatarios, alcance de la zona).', 'Revisión de las cuestiones Q abiertas.', 'Decisiones marcadas como supuestos, configurables y listadas para su validación (' + d.ref('req-pendientes') + ').'],
  ], { anchos: ['6%', '38%', '24%', '32%'], compacta: true }));
  A.push(`<div class="caja"><b class="t">Aportación propia del equipo</b>La herramienta de IA se utilizó como apoyo en todo el proyecto y el equipo revisó y aceptó sus resultados. Su aportación fue triple: (1) <b>pulir el resultado</b>, dejando el código y la documentación más cuidados y homogéneos; (2) <b>eliminar tareas repetitivas</b> que podían automatizarse, como la generación de los manuales y sus diagramas a partir de los mismos datos que el código; y (3) <b>detectar errores</b> en un proyecto extenso donde los fallos pequeños son difíciles de ver a mano, como los recogidos en A-02 a A-04. Además, la herramienta propuso la <b>elección de las tecnologías</b> (Node.js, Express, PostgreSQL en Supabase) por considerarlas las más adecuadas para este proyecto, y el equipo la aceptó. Las decisiones que dependen del cliente no las tomó la IA: se dejaron como supuestos configurables (A-01 y A-07).</div>`);

  A.push(d.h2('ia-autoria', 'Garantía de autoría y defensa oral'));
  A.push(`<p>El equipo asume la autoría y la responsabilidad de los artefactos entregados y declara comprender el diseño, el código y las pruebas del sistema. Para facilitar la defensa oral individual o grupal se acompaña la entrega de una guía de preguntas técnicas por componente (<code>entrega/Guia_Defensa_Oral.md</code>), que enumera los puntos clave que cada miembro debe poder explicar: reglas de prioridad y antelación, bloqueo por zona, restricción de exclusión, modelo de seguridad, trazabilidad y decisiones pendientes con el cliente.</p>`);

  // ---------------------------------------------------------------------------------------- 11
  A.push(d.h1('refs', 'Referencias y bibliografía'));
  A.push(`<p>Las fuentes se citan en el texto con numeración entre corchetes y se listan en formato IEEE por orden de aparición.</p>`);
  A.push(`<div style="text-align:left">${referencias.map((r, i) => `<p style="margin-left:26pt;text-indent:-26pt;text-align:left">[${i + 1}]&nbsp;&nbsp;${r}</p>`).join('')}</div>`);

  // ---------------------------------------------------------------------------------------- Anexos
  A.push(d.anexo('anx-api', 'A', 'Referencia de la API REST'));
  A.push(`<p>Todas las rutas cuelgan de <code>/api</code>, intercambian JSON y, salvo las públicas, exigen la cabecera <code>Authorization: Bearer &lt;token&gt;</code>. La ${d.ref('tab-api')} lista los endpoints con la función exigida y el caso de uso al que sirven; la ${d.ref('tab-permisos')} relaciona las funciones con los roles.</p>`);
  A.push(d.tabla('tab-api', 'Endpoints de la API REST.', ['Método', 'Ruta', 'Permiso requerido', 'CU / RF', 'Descripción'], API.map((r) => r.map((c, i) => (i === 1 || i === 2 ? `<code>${esc(c)}</code>` : esc(c)))), { anchos: ['9%', '27%', '19%', '10%', '35%'], compacta: true }));
  A.push(d.tabla('tab-permisos', 'Funciones permitidas por rol.', ['Rol', 'Funciones'], PERMISOS.map(([r, f]) => [`<b>${esc(r)}</b>`, `<span class="mono">${esc(f)}</span>`]), { anchos: ['24%', '76%'], compacta: true }));

  A.push(d.anexo('anx-datos', 'B', 'Diccionario de datos'));
  A.push(`<p>La ${d.ref('tab-diccionario')} describe las 14 tablas del esquema; el modelo entidad–relación completo se muestra en la ${d.ref('fig-er')}.</p>`);
  A.push(d.tabla('tab-diccionario', 'Diccionario de datos de la base de datos.', ['Tabla', 'Descripción', 'Claves y restricciones', 'Columnas principales'], TABLAS.map(([t, ...r]) => [`<code>${t}</code>`, ...r.map(esc)]), { anchos: ['14%', '21%', '34%', '31%'], compacta: true }));

  A.push(d.anexo('anx-puesta', 'C', 'Puesta en marcha y configuración'));
  A.push(`<p><b>Requisitos.</b> Node.js 22 o superior y, opcionalmente, un proyecto de Supabase.</p>
  <pre>cd ISFINAL
npm install
npm start          # http://localhost:3000   (servidor + interfaz)
npm test           # 47 pruebas
TEST_PG=&lt;DATABASE_URL&gt; npm test   # misma batería contra PostgreSQL (vacía las tablas)</pre>
  <p>La ${d.ref('tab-env')} lista las variables de entorno (fichero <code>.env</code>, plantilla en <code>.env.example</code>).</p>`);
  A.push(d.tabla('tab-env', 'Variables de entorno.', ['Variable', 'Valor por defecto', 'Descripción'], [
    ['<code>PORT</code>', '3000', 'Puerto del servidor.'], ['<code>NODE_ENV</code>', 'development', 'En <code>production</code> se exige <code>JWT_SECRET</code> y se desactivan los datos de demostración.'],
    ['<code>JWT_SECRET</code>', '(valor de desarrollo)', 'Secreto de firma de los tokens. <b>Obligatorio en producción.</b>'], ['<code>DEMO</code>', 'true', 'Carga datos de demostración si el almacén está vacío.'],
    ['<code>STORE</code>', 'memoria', '<code>memoria</code> o <code>supabase</code>.'], ['<code>DATABASE_URL</code>', '—', 'Cadena de conexión PostgreSQL (solo con <code>STORE=supabase</code>). No se versiona.'],
    ['<code>UCO_DESPLAZA</code>', 'true', '<code>false</code>: una reserva UCO no desplaza a una externa ya confirmada (Q1/Q8).'],
  ], { anchos: ['22%', '20%', '58%'], compacta: true }));
  A.push(`<p><b>Cuentas de demostración</b> (solo desarrollo; contraseña común <code>Demo1234</code>): <code>admin@cict.uco.es</code>, <code>lucia.moreno@uco.es</code> (UCO), <code>carlos@biolab.example.com</code> (empresa), <code>tecnico@cict.uco.es</code> y <code>facturacion@cict.uco.es</code>. Antes de cualquier uso real deben desactivarse (<code>DEMO=false</code>).</p>`);

  A.push(d.anexo('anx-glosario', 'D', 'Glosario técnico'));
  A.push(d.tabla('tab-glosario', 'Glosario de términos técnicos.', ['Término', 'Definición'], [
    ['API REST', 'Interfaz de programación basada en HTTP y JSON para acceder a las funciones del servidor.'], ['bcrypt', 'Función de derivación de claves con coste ajustable usada para almacenar contraseñas [19].'],
    ['CSP', 'Content Security Policy: cabecera que restringe de dónde puede cargar recursos y ejecutar código una página [21].'], ['EXCLUDE', 'Restricción de PostgreSQL que impide que dos filas cumplan simultáneamente un operador (aquí, solape de franjas del mismo equipo).'],
    ['Fachada', 'Patrón que ofrece una interfaz única a un conjunto de subsistemas.'], ['JWT', 'Token firmado que transporta la identidad y el rol de la sesión [18].'],
    ['RLS', 'Seguridad a nivel de fila de PostgreSQL; sin políticas, deniega todo acceso a los roles públicos.'], ['SPA', 'Aplicación de página única que cambia de pantalla sin recargar el navegador.'],
    ['XSS', 'Inyección de código en una página mediante datos no escapados.'],
  ], { anchos: ['20%', '80%'] }));
  return A.join('\n');
};
