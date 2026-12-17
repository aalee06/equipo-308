import { esc, pend } from '../lib.mjs';
import { HU } from '../datos/hu.mjs';
import { HU_CU } from './cap5-analisis.mjs';

const ORDEN = { Crítico: 0, Mayor: 1, Normal: 2, Menor: 3 };

export default (d, E) => {
  const A = [];
  A.push(d.h1('imp', 'Implementación del sistema'));
  A.push(`<p>Este capítulo describe cómo se ha construido SG-CICT: qué historias se implementaron y en qué orden, las decisiones técnicas de arquitectura, persistencia, gestión de errores, interfaz y seguridad, el entorno de desarrollo y la organización del repositorio.</p>`);

  A.push(d.h2('imp-hu', 'Historias de usuario seleccionadas y priorizadas por sprint'));
  A.push(`<p>El Sprint 1 produjo el backlog y el diseño; en el Sprint 2 se implementaron las 26 historias aplicando el orden de prioridad de YouTrack: primero las <b>críticas</b> (reserva sin solapamientos, bloqueo por avería y protección de datos), después las mayores, las normales y las menores. Dentro de cada prioridad se respetó la dependencia entre casos de uso (por ejemplo, CU-01 antes que CU-02, y CU-14 antes que CU-16). La ${d.ref('tab-orden')} muestra el orden aplicado y el resultado.</p>`);
  const ord = [...HU].sort((a, b) => ORDEN[a.prio] - ORDEN[b.prio] || a.hu.localeCompare(b.hu));
  A.push(d.tabla('tab-orden', 'Orden de implementación por prioridad en el Sprint 2 y estado de cada historia.', ['Orden', 'HU', 'Título', 'Prioridad', 'Resp.', 'CU', 'Estado de implementación'],
    ord.map((h, i) => [i + 1, h.hu, esc(h.t), h.prio, h.resp, (HU_CU[h.hu] ?? []).join(', ') || '—', esc(h.impl)]), { anchos: ['6%', '8%', '30%', '9%', '10%', '9%', '28%'], compacta: true }));

  A.push(d.h2('imp-decisiones', 'Decisiones técnicas de diseño'));
  A.push(d.h3('imp-arq', 'Arquitectura'));
  A.push(`<p>SG-CICT es un <b>monolito por capas</b> (${d.ref('fig-arq')}) en Node.js: un único servidor Express sirve la API REST y los ficheros estáticos de la SPA. El dominio se implementa con <b>programación orientada a objetos</b> (clases ES2022 con herencia, polimorfismo y clases abstractas verificadas con <code>new.target</code>) y reproduce los nombres, atributos y operaciones del diagrama de clases. La ${d.ref('tab-patrones')} resume los patrones aplicados [7], [8].</p>`);
  A.push(d.tabla('tab-patrones', 'Patrones y mecanismos de diseño aplicados.', ['Patrón / mecanismo', 'Dónde', 'Finalidad'], [
    ['Fachada', '<code>CICT</code> (<code>services/cict.js</code>)', 'Punto de entrada único que recibe las peticiones de los actores y coordina los cinco servicios de subsistema.'],
    ['Polimorfismo (estrategia)', '<code>Investigador.getPrioridad()</code> en <code>InvestigadorUCO</code> (2) e <code>InvestigadorExterno</code> (1)', 'Resolver RF-06 sin condicionales por tipo de usuario: <code>Reserva.tienePrioridadSobre()</code> compara prioridades.'],
    ['Fábrica', '<code>Usuario.desde(fila)</code>', 'Reconstruir la subclase adecuada a partir del rol almacenado.'],
    ['Método plantilla', '<code>Informe.generar()</code> y <code>mesFinalizado()</code>', 'Estructura común de los informes con contenido específico en cada subclase.'],
    ['Repositorio / almacén', 'Contrato de <code>MemoryStore</code> y <code>PgStore</code>', 'Aislar la lógica de negocio de la persistencia (RNF-07).'],
    ['Inyección de dependencias', 'Constructores con <code>{store, reloj, config, bitacora, correo}</code>', 'Pruebas deterministas y sustitución de componentes.'],
    ['Reloj inyectable', 'Parámetro <code>reloj</code> en servicios y entidades', 'Probar reglas dependientes del tiempo (antelación de 7 días, mes cerrado).'],
    ['Exclusión mutua por equipo', '<code>ReservasService.#conCerrojo()</code>', 'Evitar que dos solicitudes simultáneas se salten la comprobación de solapamiento (RNF-05).'],
    ['Objeto de error de negocio', '<code>ErrorNegocio</code> con código, mensaje y estado HTTP', 'Gestión de errores uniforme entre capas.'],
  ], { anchos: ['24%', '34%', '42%'], compacta: true }));

  A.push(d.h3('imp-persistencia', 'Persistencia de datos'));
  A.push(`<p>La persistencia se realiza en <b>PostgreSQL 17 alojado en Supabase</b> (proyecto <code>sg-cict</code>, región <i>eu-west-1</i>). Los servicios solo conocen un contrato de seis operaciones (<code>crear</code>, <code>porId</code>, <code>buscarUno</code>, <code>buscar</code>, <code>actualizar</code>, <code>eliminar</code>) con filtros de igualdad (un array equivale a <code>IN</code> y <code>null</code> a <code>IS NULL</code>). Existen dos implementaciones intercambiables por configuración (<code>STORE=memoria|supabase</code>):</p><ul>
    <li><code>MemoryStore</code>: almacén en memoria para desarrollo y pruebas, con datos de demostración generados con fechas relativas.</li>
    <li><code>PgStore</code>: implementación sobre PostgreSQL con el controlador <code>pg</code>. Todas las consultas están <b>parametrizadas</b>, los identificadores se validan con una lista blanca, convierte <i>camelCase</i> ↔ <i>snake_case</i>, interpreta <code>date</code>, <code>timestamptz</code> y <code>numeric</code> como en el almacén en memoria y traduce el error <code>23P01</code> (violación de la restricción de exclusión) a <code>FRANJA_NO_DISPONIBLE</code>.</li>
  </ul>
  <p>El backend es el único cliente de la base de datos (conexión directa desde el servidor). El esquema (<code>supabase/schema.sql</code>) se aplicó como migración y activa <i>Row Level Security</i> en las 14 tablas sin políticas públicas, de modo que la API pública de Supabase no puede leer ni escribir datos (RNF-03). Las credenciales se leen de variables de entorno (<code>DATABASE_URL</code>) y nunca se versionan. La misma batería de 47 pruebas se ejecuta contra ambos almacenes.</p>`);

  A.push(d.h3('imp-errores', 'Gestión de errores'));
  A.push(`<p>Los errores esperables del dominio se representan con <code>ErrorNegocio</code>, que lleva un <b>código estable</b>, un mensaje legible en español y el estado HTTP. Un manejador global los convierte en respuestas JSON <code>{"error": {"codigo", "mensaje", ...}}</code>; cualquier otra excepción se registra en el servidor y se devuelve como un error 500 genérico sin detalles internos. Las validaciones de entrada acumulan los errores por campo (estado 422) para que el formulario los muestre junto al campo afectado. La ${d.ref('tab-errores')} lista los códigos definidos.</p>`);
  const E_ = [
    ['DATOS_INVALIDOS', '422', 'Datos de entrada no válidos (con el detalle por campo).'], ['ANTELACION_INSUFICIENTE', '422', 'Reserva con menos de 7 días de antelación.'], ['CANCELACION_FUERA_DE_PLAZO', '422', 'Cancelación con menos de 7 días.'],
    ['NO_AUTENTICADO', '401', 'Credenciales incorrectas, sin token o sesión caducada.'], ['PROHIBIDO', '403', 'El rol no tiene la función solicitada.'], ['SOLICITUD_PENDIENTE / SOLICITUD_RECHAZADA / CUENTA_DESACTIVADA', '403', 'Estado de la cuenta (solo si la contraseña es correcta).'],
    ['NO_ENCONTRADO', '404', 'Recurso inexistente (o ajeno, para no revelar su existencia).'], ['EQUIPO_BLOQUEADO / EQUIPO_NO_DISPONIBLE', '409', 'Zona bloqueada, equipo averiado, en mantenimiento o retirado.'],
    ['FRANJA_NO_DISPONIBLE', '409', 'Franja ocupada sin prioridad en juego (también desde la restricción de la BD).'], ['RESERVA_NO_CONCEDIDA', '409', 'Pierde ante un usuario UCO; la reserva queda registrada como no concedida.'],
    ['RESERVA_NO_CANCELABLE / YA_ASIGNADA / SIN_CLIENTE', '409', 'Estado de la reserva o de la cuenta incompatible con la operación.'], ['PARTE_ABIERTO / PARTE_ABIERTO_EXISTENTE / PARTE_NO_ABIERTO', '409', 'Reglas RB-07 de partes de avería.'],
    ['EQUIPO_CON_RESERVAS', '409', 'No se retira un equipo con reservas pendientes.'], ['MES_NO_FINALIZADO', '409', 'Informe o factura de un mes que no ha terminado.'], ['SOLICITUD_DUPLICADA / SOLICITUD_RESUELTA', '409', 'Registro duplicado o solicitud ya resuelta.'],
    ['JSON_INVALIDO / CUERPO_DEMASIADO_GRANDE', '400 / 413', 'Cuerpo de la petición mal formado o superior a 100 kB.'], ['DEMASIADOS_INTENTOS', '429', 'Más de 10 intentos de acceso por minuto.'], ['ERROR_INTERNO', '500', 'Error inesperado (detalle solo en el registro del servidor).'],
  ];
  A.push(d.tabla('tab-errores', 'Códigos de error de la API.', ['Código', 'HTTP', 'Causa'], E_.map(([c, h, t]) => [`<code>${esc(c)}</code>`, h, esc(t)]), { anchos: ['40%', '9%', '51%'], compacta: true }));

  A.push(d.h3('imp-interfaz', 'Interfaz de usuario'));
  A.push(`<p>La interfaz es una <b>aplicación de página única</b> con módulos ES nativos (sin <i>build</i> ni dependencias en el navegador), enrutamiento por <i>hash</i> y carga diferida de las 15 vistas. La navegación se construye a partir de los permisos del rol que devuelve el servidor, por lo que cada usuario solo ve las secciones de su rol (el servidor vuelve a comprobarlos). Las decisiones principales son:</p><ul>
    <li><b>Escape de HTML por defecto</b> mediante una función de plantillas (<code>html\`\`</code>) que escapa toda interpolación; solo los fragmentos construidos con ella se insertan como HTML (protección frente a XSS, HU-24).</li>
    <li><b>Sin recursos de terceros</b> (fuentes del sistema, iconos SVG propios): ninguna petición sale a otros dominios (RGPD).</li>
    <li><b>Política CSP estricta</b>: sin <i>scripts</i> en línea ni manejadores <code>on…=</code>; los eventos se registran por delegación.</li>
    <li><b>Mensajes de error comprensibles</b> con causa y acción, errores de validación junto a cada campo y avisos con <code>role="alert"</code>.</li>
    <li><b>Accesibilidad básica</b>: etiquetas asociadas a todos los campos, foco visible, navegación por teclado, contraste suficiente, <code>prefers-reduced-motion</code> y diseño adaptable.</li>
    <li><b>Diseño visual</b> sobrio e institucional (color burdeos de la UCO, tipografía serif para títulos y del sistema para el texto) con estados de disponibilidad codificados por color <i>y</i> texto.</li>
  </ul>`);

  A.push(d.h3('imp-seguridad', 'Seguridad'));
  A.push(`<p>Las medidas de seguridad se alinean con las categorías de riesgo del estándar OWASP ASVS [10] (${d.ref('tab-seg')}).</p>`);
  A.push(d.tabla('tab-seg', 'Medidas de seguridad implementadas.', ['Riesgo', 'Medida'], [
    ['Control de acceso roto', 'Permiso por función en cada ruta (<code>requiere()</code>); el rol se relee de la base en cada petición, de modo que un cambio de rol o una baja surte efecto al instante; un investigador solo accede a sus reservas (404 para las ajenas).'],
    ['Inyección', 'Consultas SQL parametrizadas y nombres de tabla/columna validados con lista blanca; validación de tipos y longitudes de todas las entradas.'],
    ['XSS', 'Escape de HTML por defecto en la interfaz y CSP que prohíbe <i>scripts</i> en línea y de terceros (<code>helmet</code>).'],
    ['Fallos de autenticación', 'Contraseñas con <code>bcrypt</code> (coste 10), política mínima (8 caracteres con letras y números), JWT firmado de 8 h, limitación de 10 intentos por minuto y mensajes de acceso que no revelan si el correo existe.'],
    ['Exposición de datos sensibles', 'El hash de la contraseña nunca sale del servidor; las franjas ocupadas se muestran sin identificar a quien reservó; RLS sin políticas públicas en la base de datos.'],
    ['Configuración insegura', 'Cabeceras de seguridad con <code>helmet</code>, <code>x-powered-by</code> desactivado, límite de 100 kB en el cuerpo, <code>JWT_SECRET</code> obligatorio en producción y secretos solo en variables de entorno.'],
    ['Integridad de los datos', 'Restricciones en la base de datos (exclusión de solapamientos, índices únicos parciales) además de las comprobaciones del dominio.'],
  ], { anchos: ['24%', '76%'], compacta: true }));

  A.push(d.h2('imp-entorno', 'Entorno y herramientas'));
  A.push(d.tabla('tab-entorno', 'Entorno de desarrollo y herramientas empleadas.', ['Categoría', 'Herramienta', 'Uso'], [
    ['Sistema operativo', 'Windows 11', 'Desarrollo y ejecución de pruebas.'],
    ['IDE y terminal', 'Visual Studio Code con terminal integrada', 'Edición, depuración y ejecución.'],
    ['Lenguaje y entorno de ejecución', 'JavaScript (ES2023) sobre Node.js 22 LTS o superior (verificado con v24.13.1)', 'Backend y herramientas de documentación. Alternativa justificada a C++ (sección ' + '⁠' + d.ref('intro-antecedentes') + ').'],
    ['Gestor de paquetes', 'npm', 'Dependencias y <i>scripts</i> (<code>npm start</code>, <code>npm test</code>).'],
    ['Servidor web', 'Express 5.3.0, helmet 8.3.0, express-rate-limit 8.7.5', 'API REST, cabeceras de seguridad y limitación de acceso.'],
    ['Seguridad', 'bcryptjs 3.0.3, jsonwebtoken 9.0.3', 'Hash de contraseñas y sesiones.'],
    ['Base de datos', 'PostgreSQL 17 en Supabase; controlador pg 8.23.1', 'Persistencia, RLS y restricciones.'],
    ['Pruebas', 'Ejecutor nativo <code>node:test</code> y <code>fetch</code>', 'Pruebas unitarias y de integración; cobertura con <code>--experimental-test-coverage</code>.'],
    ['Navegador', 'Google Chrome 159 (Chromium)', 'Verificación manual de la interfaz y capturas de pantalla.'],
    ['Documentación', 'Mermaid, SVG propios y Chrome sin cabeza', 'Diagramas UML y generación de los PDF a partir de los mismos datos.'],
    ['Control de versiones y gestión', 'Git y GitHub; YouTrack Cloud', 'Repositorio, historial y tablero Scrum.'],
  ], { anchos: ['20%', '38%', '42%'], compacta: true }));

  A.push(d.h2('imp-repo', 'Repositorio y estructura del código'));
  A.push(`<p>El código fuente, las pruebas y esta documentación se alojan en GitHub: ${E.github ? `<a href="${E.github}">${E.github}</a>` : pend('URL del repositorio GitHub')}. No se incluye el código impreso. Los mensajes de <i>commit</i> siguen <i>Conventional Commits</i> [17] y están escritos en inglés. La ${d.ref('fig-arbol')} muestra la organización del repositorio.</p>`);
  A.push(d.figura('fig-arbol', 'Estructura del repositorio.', `<pre style="text-align:left">ISFINAL/
├── README.md                      guía de uso y enlaces de la entrega
├── package.json                   scripts: start, dev, test
├── backend/
│   ├── src/
│   │   ├── server.js · app.js · routes.js · config.js · errors.js
│   │   ├── middleware/auth.js     JWT y permisos por función
│   │   ├── domain/                22 clases UML (usuario, equipo, reserva, averia,
│   │   │                          facturacion, solicitudRegistro, franja, enums)
│   │   ├── services/              CICT + 5 servicios + Bitacora + ServicioCorreo
│   │   └── store/                 contrato, MemoryStore, PgStore, seed
│   └── test/                      dominio.test.js · api.test.js · ayudas.js
├── frontend/                      SPA: index.html, css/app.css, js/ (api, util, app, views/)
├── supabase/schema.sql            esquema PostgreSQL (migración aplicada)
├── docs/                          TRAZABILIDAD.md y generador de manuales (build/)
└── entrega/                       Manual Técnico, Manual de Usuario y guion del vídeo</pre>`, { ancho: 92 }));
  A.push(d.tabla('tab-loc', 'Tamaño del código (líneas, incluidos comentarios y líneas en blanco).', ['Componente', 'Líneas'], [
    ['Backend (<code>backend/src</code>)', '≈ 2 500'], ['Pruebas (<code>backend/test</code>)', '≈ 510'], ['Frontend: JavaScript', '≈ 1 450'], ['Frontend: CSS', '≈ 840'], ['Esquema SQL', '≈ 230'],
  ], { anchos: ['70%', '30%'] }));

  A.push(d.h2('imp-puesta', 'Puesta en marcha'));
  A.push(`<p>Requisitos: Node.js 22 o superior. Los pasos de instalación, las variables de entorno y los comandos se detallan en el ${d.ref('anx-puesta')}. En resumen, <code>npm install</code> instala las dependencias, <code>npm start</code> arranca el servidor en <code>http://localhost:3000</code> y <code>npm test</code> ejecuta las 47 pruebas.</p>`);
  return A.join('\n');
};
