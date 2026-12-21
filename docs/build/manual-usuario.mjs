import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ENTREGA as E } from './entrega.config.mjs';
import { pend, svg, esc, LOGO } from './lib.mjs';
import { compilar } from './render.mjs';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const NOTAS = JSON.parse(readFileSync(path.join(aqui, 'datos/notas-capturas.json'), 'utf8'));

export const CSS_USUARIO = `
body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11pt; line-height: 1.45; color: #1b1b1f; }
p { margin: 0 0 7pt; }
h1 { font-size: 20pt; color: #7a1f3d; margin: 0 0 10pt; padding-bottom: 5pt; border-bottom: 2.5px solid #7a1f3d; }
h2 { font-size: 15pt; color: #7a1f3d; margin: 16pt 0 7pt; break-after: avoid; }
h3 { font-size: 12.5pt; color: #222; margin: 12pt 0 5pt; break-after: avoid; }
h1 .num, h2 .num, h3 .num { margin-right: 6pt; }
ul, ol { margin: 0 0 7pt; padding-left: 20pt; }
li { margin-bottom: 3pt; }
table { font-size: 9.5pt; line-height: 1.25; }
th { background: #7a1f3d; color: #fff; border: 0.6pt solid #7a1f3d; padding: 3.5pt 5pt; text-align: left; }
td { border: 0.6pt solid #cfc8bd; padding: 3.5pt 5pt; }
tr:nth-child(even) td { background: #faf7f2; }
figcaption { font-size: 10pt; color: #444; }
figure:not(.tabla) img { border: 0.8pt solid #bbb; border-radius: 3pt; box-shadow: 0 1pt 4pt rgba(0,0,0,.15); }
.notas { list-style: none; margin: 6pt 0 0; padding: 0; columns: 2; column-gap: 18pt; font-size: 9.5pt; text-align: left; }
.notas li { display: flex; gap: 6pt; align-items: flex-start; break-inside: avoid; margin-bottom: 3pt; }
.notas b { flex: none; width: 16pt; height: 16pt; border-radius: 50%; background: #d9480f; color: #fff; text-align: center; font-size: 8.5pt; line-height: 16pt; }
.consejo, .importante, .atencion { padding: 6pt 10pt; margin: 8pt 0 10pt; border-left: 4pt solid; border-radius: 3pt; break-inside: avoid; font-size: 10.5pt; }
.consejo { background: #e6f4f1; border-color: #0f766e; }
.importante { background: #fdf0dc; border-color: #b45309; }
.atencion { background: #fbe4e1; border-color: #b42318; }
.consejo b.t, .importante b.t, .atencion b.t { display: block; margin-bottom: 1pt; }
.pasos { counter-reset: paso; list-style: none; padding-left: 0; }
.pasos li { counter-increment: paso; display: flex; gap: 8pt; margin-bottom: 4pt; }
.pasos li::before { content: counter(paso); flex: none; width: 17pt; height: 17pt; border-radius: 50%; background: #7a1f3d; color: #fff; text-align: center; font-weight: bold; font-size: 9pt; line-height: 17pt; margin-top: 1pt; }
.toc { font-size: 11pt; } .toc.n1 { font-weight: 700; margin-top: 4pt; } .toc.n2 { padding-left: 14pt; } .toc.n3 { padding-left: 28pt; font-size: 10pt; }
.idx-tit { font-size: 18pt; font-weight: 700; color: #7a1f3d; border-bottom: 2.5px solid #7a1f3d; margin: 0 0 8pt; padding-bottom: 4pt; }
.faq b.q { display: block; color: #7a1f3d; margin-top: 7pt; }
.faq p { margin-bottom: 2pt; }
code, .mono { font-family: Consolas, 'Courier New', monospace; font-size: 0.9em; background: #f1ede6; padding: 0 2pt; }
`;

// Figura con una captura de pantalla y la lista de sus marcas numeradas
const captura = (d, id, nombre, pie, ancho = 100) => {
  const url = pathToFileURL(path.join(aqui, 'img/capturas', `${nombre}.png`)).href;
  const notas = (NOTAS[nombre] ?? []).map(([n, t]) => `<li><b>${n}</b><span>${esc(t)}</span></li>`).join('');
  return d.figura(id, pie, `<img src="${url}" alt="${esc(pie)}">${notas ? `<ol class="notas">${notas}</ol>` : ''}`, { ancho });
};
const consejo = (t, x) => `<div class="consejo"><b class="t">${t}</b>${x}</div>`;
const importante = (t, x) => `<div class="importante"><b class="t">${t}</b>${x}</div>`;
const atencion = (t, x) => `<div class="atencion"><b class="t">${t}</b>${x}</div>`;
const pasos = (l) => `<ol class="pasos">${l.map((p) => `<li><span>${p}</span></li>`).join('')}</ol>`;

const cuerpo = (d) => {
  const A = [];

  // ================================================================================== 1
  A.push(d.h1('u-pres', 'Presentación del sistema y del manual', false));
  A.push(d.h2('u-objeto', 'Objeto y perfil de usuario destinatario'));
  A.push(`<p><b>SG-CICT</b> es la plataforma web del Centro de Instrumentación Científica y Técnica (CICT) de la Universidad de Córdoba. Permite consultar los equipos y laboratorios del centro, comprobar su disponibilidad en tiempo real, reservarlos sin solapamientos, registrar el mantenimiento y las averías, y gestionar la facturación mensual del uso.</p>`);
  A.push(`<p>Este manual explica, con lenguaje sencillo y capturas de pantalla reales, cómo usar el sistema en el día a día. Está dirigido a todas las personas que trabajan con la plataforma (${d.ref('u-tab-perfiles')}); no hace falta ningún conocimiento técnico ni de programación.</p>`);
  A.push(d.tabla('u-tab-perfiles', 'Perfiles de usuario del sistema y partes del manual que les interesan.', ['Perfil', 'Quién es', 'Dónde leer'], [
    ['Investigador UCO', 'Personal investigador de la Universidad de Córdoba con acceso institucional. Tiene prioridad al reservar.', 'Secciones 3.1, 3.2 y 3.3'],
    ['Investigador externo / empresa', 'Personas, instituciones o empresas externas con acceso de empresa.', 'Secciones 3.1, 3.2 y 3.3'],
    ['Técnico de laboratorio', 'Mantiene los equipos: estado, revisiones, averías y supervisión.', 'Secciones 3.2 y 3.4'],
    ['Administrador', 'Aprueba altas, asigna roles y gestiona el catálogo de equipos.', 'Sección 3.5'],
    ['Responsable de facturación', 'Genera los informes mensuales y emite las facturas.', 'Sección 3.6'],
  ], { anchos: ['22%', '53%', '25%'] }));

  A.push(d.h2('u-alcance', 'Alcance funcional y requisitos previos'));
  A.push(`<p><b>Qué puedes hacer con SG-CICT:</b></p><ul>
    <li>Solicitar una cuenta y acceder con tu correo y contraseña.</li>
    <li>Buscar equipos y ver si están disponibles, en mantenimiento, averiados o en una zona bloqueada.</li>
    <li>Reservar un equipo en una franja horaria (con 7 días de antelación) y, si hace falta, pedir un técnico.</li>
    <li>Cancelar tus reservas con antelación y recibir avisos sobre ellas.</li>
    <li>(Técnicos) Cambiar el estado de los equipos, registrar revisiones y averías y resolverlas.</li>
    <li>(Administración) Aprobar solicitudes, asignar roles y mantener el catálogo.</li>
    <li>(Facturación) Consultar el uso del mes, ver la actividad global y emitir las facturas.</li>
  </ul>`);
  A.push(`<p><b>Qué no hace:</b> no gestiona compras ni inventario, no genera facturas fiscales oficiales (son facturas internas) y no se integra todavía con el acceso único de la UCO.</p>`);
  A.push(`<p><b>Requisitos previos:</b></p><ul>
    <li>Un navegador web actual (Google Chrome, Microsoft Edge, Firefox o Safari). <b>No hay que instalar nada.</b></li>
    <li>Conexión a Internet y, para ver bien todas las columnas, una pantalla de al menos 1024 píxeles de ancho (también funciona en pantallas más pequeñas).</li>
    <li>Una cuenta <b>activada</b> por el administrador del CICT (ver la ${d.ref('u-registro')}).</li>
  </ul>`);

  A.push(d.h2('u-resumen', 'Resumen general de funcionalidades por perfil'));
  A.push(`<p>La ${d.ref('u-tab-func')} resume qué puede hacer cada perfil. El menú lateral de la aplicación solo muestra las opciones de tu perfil.</p>`);
  A.push(d.tabla('u-tab-func', 'Funcionalidades por perfil de usuario.', ['Funcionalidad', 'Investigador', 'Técnico', 'Administrador', 'Facturación'], [
    ['Iniciar sesión y consultar el catálogo', '✔', '✔', '✔', '✔'],
    ['Solicitar acceso (sin cuenta)', '✔', '—', '—', '—'],
    ['Reservar equipos y pedir técnico', '✔', '—', '—', '—'],
    ['Ver y cancelar mis reservas; recibir avisos', '✔', '✔ (avisos)', '✔ (avisos)', '✔ (avisos)'],
    ['Cambiar estado de equipos y registrar revisiones', '—', '✔', '—', '—'],
    ['Registrar y resolver averías', '—', '✔', 'Consulta', '—'],
    ['Ver y asignarse reservas con supervisión', '—', '✔', '—', '—'],
    ['Aprobar solicitudes y asignar roles', '—', '—', '✔', '—'],
    ['Gestionar el catálogo de equipos y zonas', '—', '—', '✔', '—'],
    ['Consultar correos enviados por el sistema', '—', '—', '✔', '—'],
    ['Informes de uso y de actividad mensual', '—', '—', 'Consulta', '✔'],
    ['Emitir y consultar facturas', '—', '—', 'Consulta', '✔'],
  ], { anchos: ['44%', '14%', '14%', '16%', '12%'] }));

  A.push(d.h2('u-convenciones', 'Cómo usar este manual'));
  A.push(`<p>Las capturas de pantalla llevan <b>marcas numeradas</b> de color naranja que se explican debajo de cada imagen. Además, el manual utiliza tres tipos de recuadro: ${'<b style="color:#0f766e">Consejo</b>'} (algo que te ahorra tiempo), ${'<b style="color:#b45309">Importante</b>'} (una regla que debes conocer) y ${'<b style="color:#b42318">Atención</b>'} (una acción que no se puede deshacer).</p>`);
  A.push(`<p>Los nombres de botones y menús aparecen entre comillas, por ejemplo «Confirmar reserva». Si prefieres aprender viendo un ejemplo, dispones de un <b>vídeo tutorial</b>: ${E.video ? `<a href="${E.video}">${E.video}</a>` : pend('URL del vídeo tutorial')}.</p>`);

  // ================================================================================== 2
  A.push(d.h1('u-mapa', 'Mapa y navegación del sistema'));
  A.push(d.h2('u-modelo', 'Modelo lógico del sistema'));
  A.push(`<p>La ${d.ref('u-fig-contexto')} muestra el sistema en su contexto: las personas que lo usan, el servicio de correo que envía los avisos y la base de datos donde se guarda la información. Tú solo interactúas con la plataforma desde el navegador.</p>`);
  A.push(d.figura('u-fig-contexto', 'Contexto del sistema: quién lo usa y con qué se relaciona.', svg('contexto'), { ancho: 90 }));
  A.push(`<p>La ${d.ref('u-fig-modulos')} descompone SG-CICT en siete módulos funcionales, de lo general a lo concreto. Cada módulo se explica en una sección de la guía operativa (${d.ref('u-guia').replace(/<[^>]+>/g, '').replace('capítulo ', '')}).</p>`);
  A.push(d.figura('u-fig-modulos', 'Descomposición del sistema en módulos funcionales.', svg('modulos'), { ancho: 100 }));

  A.push(d.h2('u-nav', 'Mapa de navegación entre pantallas'));
  A.push(`<p>La ${d.ref('u-fig-nav')} muestra cómo se pasa de una pantalla a otra. Tras iniciar sesión llegas a la pantalla principal de tu perfil (el catálogo para investigadores, «Averías y partes» para técnicos, «Solicitudes de acceso» para administradores y «Facturas» para facturación) y desde el menú lateral puedes ir a cualquier otra opción de tu perfil. Las líneas discontinuas indican que el icono de notificaciones es accesible desde todas las pantallas.</p>`);
  A.push(d.figura('u-fig-nav', 'Mapa de navegación entre pantallas y flujos principales.', svg('navegacion'), { ancho: 88 }));
  A.push(d.tabla('u-tab-menu', 'Opciones del menú lateral según el perfil.', ['Opción de menú', 'Investigador', 'Técnico', 'Administrador', 'Facturación'], [
    ['Catálogo', '✔', '✔', '✔', '✔'], ['Mis reservas', '✔', '—', '—', '—'], ['Averías y partes', '—', '✔', '—', '—'], ['Supervisión', '—', '✔', '—', '—'],
    ['Solicitudes de acceso', '—', '—', '✔', '—'], ['Usuarios y roles', '—', '—', '✔', '—'], ['Gestión del catálogo', '—', '—', '✔', '—'], ['Correos enviados', '—', '—', '✔', '—'],
    ['Informe de uso · Actividad mensual · Facturas', '—', '—', 'Consulta', '✔'], ['Notificaciones', '✔', '✔', '✔', '✔'],
  ], { anchos: ['40%', '15%', '15%', '17%', '13%'] }));

  // ================================================================================== 3
  A.push(d.h1('u-guia', 'Guía operativa por subsistemas e interfaz'));
  A.push(`<p>Este capítulo recorre cada módulo del sistema siguiendo los flujos reales de uso. Para cada pantalla se incluye una captura comentada, los pasos a seguir, las ayudas disponibles y los mensajes que pueden aparecer. Al final (${d.ref('u-errores')}) se reúne el catálogo completo de mensajes de error con su solución.</p>`);

  // ---- 3.1 Acceso
  A.push(d.h2('u-acceso', 'Acceso al sistema'));
  A.push(d.h3('u-login', 'Iniciar sesión'));
  A.push(`<p>La pantalla de entrada (${d.ref('u-f-login')}) es lo primero que ves al abrir la dirección de SG-CICT.</p>`);
  A.push(captura(d, 'u-f-login', '01-login', 'Pantalla de inicio de sesión.', 88));
  A.push(pasos(['Escribe el <b>correo electrónico</b> de tu cuenta (1).', 'Escribe tu <b>contraseña</b> (2).', 'Pulsa «Entrar» (3). Llegarás a la pantalla principal de tu perfil.']));
  A.push(`<p><b>Ayuda contextual.</b> Si aún no tienes cuenta, pulsa «Solicita acceso» (4). En el entorno de pruebas aparecen botones con cuentas de demostración (5) que rellenan el formulario por ti.</p>`);
  A.push(importante('Seguridad', 'Tras 10 intentos fallidos en un minuto el sistema te pide esperar un minuto. Tu sesión se cierra automáticamente a las 8 horas y siempre puedes pulsar «Cerrar sesión» en la parte inferior del menú lateral.'));

  A.push(d.h3('u-registro', 'Solicitar acceso (registro)'));
  A.push(`<p>Para usar SG-CICT necesitas una cuenta, que <b>aprueba el administrador</b> del CICT. Hay dos tipos de acceso: <b>institucional</b>, para el personal investigador de la UCO, y <b>de empresa</b>, para empresas e instituciones externas. La ${d.ref('u-f-reg1')} muestra el formulario institucional y la ${d.ref('u-f-reg2')} el de empresa.</p>`);
  A.push(captura(d, 'u-f-reg1', '02-registro-institucional', 'Formulario de solicitud de acceso institucional.', 82));
  A.push(captura(d, 'u-f-reg2', '03-registro-empresa', 'Formulario de solicitud de acceso de empresa.', 82));
  A.push(pasos(['En la pantalla de inicio de sesión pulsa «Solicita acceso».', 'Elige el <b>tipo de acceso</b>: institucional (UCO) o de empresa.', 'Rellena tus datos. En el acceso institucional el correo debe acabar en <b>@uco.es</b> y debes indicar tu departamento; en el de empresa, la empresa o institución, su CIF y si es empresa o institución externa.', 'Elige una contraseña de al menos 8 caracteres con letras y números.', 'Pulsa «Enviar solicitud». Verás una confirmación y recibirás un correo cuando el administrador resuelva tu solicitud.']));
  A.push(`<p>Si algún dato no es válido, el formulario marca los campos con el problema y te explica qué corregir (${d.ref('u-f-regerr')}).</p>`);
  A.push(captura(d, 'u-f-regerr', '04-registro-errores', 'Errores de validación en el formulario de registro.', 82));

  A.push(d.h3('u-estados', 'Estados de tu solicitud'));
  A.push(d.tabla('u-tab-estados', 'Qué ocurre según el estado de la solicitud de acceso.', ['Estado', 'Qué verás al intentar entrar', 'Qué hacer'], [
    ['Pendiente', 'Mensaje: «Tu solicitud de acceso está pendiente de aprobación».', 'Esperar la resolución del administrador.'],
    ['Aprobada', 'Puedes iniciar sesión con tu correo y contraseña.', 'Entrar y empezar a usar el sistema.'],
    ['Rechazada', 'Mensaje: «Tu solicitud de acceso fue rechazada».', 'Contactar con el CICT para conocer el motivo o enviar una nueva solicitud con datos correctos.'],
  ], { anchos: ['16%', '46%', '38%'] }));

  // ---- 3.2 Catálogo
  A.push(d.h2('u-catalogo', 'Catálogo de equipos'));
  A.push(d.h3('u-buscar', 'Buscar y filtrar equipos'));
  A.push(`<p>El catálogo (${d.ref('u-f-cat')}) lista los equipos del CICT con su ubicación y su disponibilidad en tiempo real. La búsqueda responde en menos de dos segundos y no distingue tildes ni mayúsculas.</p>`);
  A.push(captura(d, 'u-f-cat', '05-catalogo', 'Catálogo de equipos con buscador y filtros.', 100));
  A.push(pasos(['Escribe en el <b>buscador</b> (1) parte del nombre, el tipo de equipo o el laboratorio.', 'Si lo necesitas, filtra por <b>laboratorio o zona</b> (2), por ubicación o por supervisión, o marca «Solo disponibles» (3).', 'Comprueba el contador (4): indica cuántos equipos cumplen el filtro y cuánto tardó la consulta.', 'Pulsa sobre una <b>tarjeta</b> (5) para abrir la ficha del equipo.']));
  A.push(`<p>El color y el texto de la <b>etiqueta de disponibilidad</b> (6) te indican la situación del equipo (${d.ref('u-tab-disp')}). La ${d.ref('u-f-catfil')} muestra un ejemplo con el filtro «microscopio».</p>`);
  A.push(captura(d, 'u-f-catfil', '06-catalogo-filtrado', 'Resultado de una búsqueda por texto.', 90));
  A.push(d.tabla('u-tab-disp', 'Significado de las etiquetas de disponibilidad.', ['Etiqueta', 'Significado', '¿Puedo reservar?'], [
    ['<b style="color:#0f766e">Disponible</b>', 'El equipo funciona y su zona está operativa.', 'Sí, en una franja libre con 7 días de antelación.'],
    ['<b style="color:#1d4f91">En uso ahora</b>', 'Hay una reserva en curso en este momento.', 'Sí, en otras franjas.'],
    ['<b style="color:#b45309">En mantenimiento</b>', 'Está en mantenimiento durante el periodo indicado en la tarjeta.', 'Solo en franjas fuera del periodo de mantenimiento.'],
    ['<b style="color:#b42318">Averiado</b>', 'Tiene un parte de avería abierto.', 'No, hasta que se repare.'],
    ['<b style="color:#b42318">Zona bloqueada</b>', 'Otro equipo de su laboratorio está averiado y la zona completa está bloqueada.', 'No, hasta que se repare la avería.'],
  ], { anchos: ['22%', '45%', '33%'] }));

  A.push(d.h3('u-ficha', 'Ficha del equipo'));
  A.push(`<p>Al abrir un equipo (${d.ref('u-f-ficha')}) ves su descripción, sus características, las franjas que ya están reservadas (sin datos de quién las reservó) y, si eres investigador, el panel para reservar.</p>`);
  A.push(captura(d, 'u-f-ficha', '07-equipo-detalle', 'Ficha de un equipo con el panel de reserva.', 100));
  A.push(`<p>Las marcas indican: (1) la disponibilidad actual; (2) las características, como «Requiere supervisión de técnico»; (3) el panel de reserva; (4) los campos de inicio y fin de la franja; (5) la casilla para solicitar técnico; y (6) el botón para confirmar. La reserva se explica en la ${d.ref('u-reservas')}.</p>`);

  A.push(d.h3('u-nodisp', 'Equipos que no se pueden reservar'));
  A.push(`<p>Si el equipo está averiado o su zona bloqueada, la ficha muestra el motivo y el botón de reserva aparece desactivado (${d.ref('u-f-bloq')}). También recibirás una notificación cuando el equipo se repare.</p>`);
  A.push(captura(d, 'u-f-bloq', '08-equipo-zona-bloqueada', 'Ficha de un equipo cuya zona está bloqueada por una avería.', 90));
  A.push(captura(d, 'u-f-catav', '19-catalogo-averia', 'Catálogo tras registrar una avería: todos los equipos de la zona figuran como no disponibles.', 90));

  // ---- 3.3 Reservas
  A.push(d.h2('u-reservas', 'Reservas (investigadores)'));
  A.push(d.h3('u-reservar', 'Reservar un equipo'));
  A.push(importante('Regla de los 7 días', 'Las reservas deben solicitarse con <b>al menos 7 días de antelación</b>. El formulario te indica la primera fecha posible. Con menos antelación el sistema rechaza la solicitud.'));
  A.push(captura(d, 'u-f-reserva', '12-reserva-formulario', 'Formulario de reserva con solicitud de técnico.', 100));
  A.push(pasos(['Abre la ficha del equipo desde el catálogo.', 'Indica el <b>inicio</b> (1) y el <b>fin</b> (2) de la franja. Se admiten tramos de 15 minutos.', 'Si el equipo requiere supervisión, marca «Solicitar técnico de laboratorio» (3) cuando necesites que un técnico te acompañe (es opcional).', 'Pulsa «Confirmar reserva» (4).', 'Si todo es correcto, verás el mensaje «Reserva confirmada» y se abrirá «Mis reservas».']));
  A.push(consejo('Consejo', 'Mira primero la lista «Franjas ya reservadas» de la ficha para elegir un tramo libre; así evitas el aviso de franja ocupada.'));

  A.push(d.h3('u-prioridad', 'Si tu reserva no se concede (prioridad UCO)'));
  A.push(`<p>Cuando dos personas piden el mismo equipo en la misma franja, <b>el usuario UCO tiene prioridad sobre el externo</b>. Si eres usuario externo y pierdes la franja, el sistema te informa del motivo y te ofrece elegir otra (${d.ref('u-f-noconc')}). Tu solicitud queda registrada como «No concedida» y recibes una notificación. A un usuario UCO puede afectarle lo contrario: si pide una franja ocupada por una reserva externa que empieza dentro de más de 7 días, su reserva se concede y la externa pasa a «No concedida».</p>`);
  A.push(captura(d, 'u-f-noconc', '09-reserva-no-concedida', 'Aviso de reserva no concedida por prioridad de un usuario UCO.', 100));
  A.push(pasos(['Lee el motivo en el recuadro (1).', 'Cambia las horas de inicio y fin (2) a otra franja libre.', 'Pulsa de nuevo «Confirmar reserva» (3).']));
  A.push(importante('Entre usuarios del mismo tipo', 'Si dos usuarios UCO (o dos externos) piden la misma franja, se conserva la reserva que se hizo antes y la segunda se rechaza con el mensaje «La franja solicitada ya está ocupada».'));

  A.push(d.h3('u-mis', 'Mis reservas y cancelación'));
  A.push(`<p>En «Mis reservas» (${d.ref('u-f-mis')}) ves tus reservas próximas y tu historial, con el estado de cada una (Confirmada, Cancelada o No concedida).</p>`);
  A.push(captura(d, 'u-f-mis', '13-mis-reservas', 'Pantalla «Mis reservas».', 100));
  A.push(pasos(['Localiza la reserva que quieres cancelar en «Próximas».', 'Pulsa «Cancelar» (4). Solo aparece activo si faltan 7 días o más para el inicio; si no, verás «No cancelable (< 7 días)».', 'Confirma en la ventana emergente (' + 'ver ' + d.ref('u-f-cancel') + ').']));
  A.push(captura(d, 'u-f-cancel', '14-cancelar-confirmacion', 'Ventana de confirmación de la cancelación.', 70));
  A.push(atencion('Atención', 'La cancelación libera la franja para otras personas y <b>no se puede deshacer</b>. La regla de los 7 días se aplica a todos los usuarios, también a los de la UCO.'));
  A.push(`<p>Para las reservas «No concedidas» aparece el botón «Elegir otra franja», que te lleva a la ficha del equipo. Si se ha solicitado un técnico, verás la etiqueta (2) «Técnico solicitado» y, cuando un técnico se la asigne, «Técnico asignado».</p>`);

  A.push(d.h3('u-notif', 'Notificaciones'));
  A.push(`<p>El sistema te avisa dentro de la aplicación cuando tu reserva se confirma, se rechaza, es desplazada, se ve afectada por una avería o mantenimiento, o cuando se asigna un técnico o se repara un equipo. Un círculo con un número junto a «Notificaciones» indica cuántas tienes sin leer. Al abrir la pantalla (${d.ref('u-f-notif')}) se marcan como leídas. Los avisos de reparación se envían también por correo electrónico.</p>`);
  A.push(captura(d, 'u-f-notif', '11-notificaciones', 'Pantalla de notificaciones.', 90));
  A.push(captura(d, 'u-f-misext', '10-mis-reservas-externo', 'Reservas de un usuario externo tras una reserva correcta.', 90));

  // ---- 3.4 Mantenimiento
  A.push(d.h2('u-mant', 'Mantenimiento y averías (técnicos)'));
  A.push(d.h3('u-estado', 'Cambiar el estado de un equipo y registrar revisiones'));
  A.push(`<p>En la ficha de cada equipo, los técnicos disponen de los paneles de la ${d.ref('u-f-tec')}.</p>`);
  A.push(captura(d, 'u-f-tec', '15-tecnico-equipo', 'Ficha de un equipo con las herramientas del técnico.', 100));
  A.push(pasos(['En «Estado del equipo» (1) elige <b>Disponible</b>, <b>En mantenimiento</b> o <b>Averiado</b> (2).', 'Si eliges «En mantenimiento», indica el periodo previsto (desde y hasta, ambos días incluidos). Es obligatorio.', 'Pulsa «Guardar estado». Si hay reservas que coinciden con el mantenimiento, sus titulares reciben un aviso.', 'Para registrar una <b>revisión periódica</b> (4) indica la fecha y el resultado y pulsa «Registrar revisión»; aparecerá en el historial (5).']));
  A.push(importante('Un equipo con avería abierta', 'No se puede volver a poner «Disponible» a mano mientras tenga un parte de avería abierto: primero hay que resolver el parte (' + d.ref('u-resolver').replace(/<[^>]+>/g, '').replace('sección ', '') + ').'));

  A.push(d.h3('u-averia', 'Registrar una avería'));
  A.push(`<p>Cuando un equipo se avería, registra el parte inmediatamente en «Averías y partes» (${d.ref('u-f-ave')}). El equipo pasa a «Averiado» y se <b>bloquean las nuevas reservas de toda su zona</b> hasta que se repare. Las personas con reservas ya confirmadas en esa zona reciben un aviso.</p>`);
  A.push(captura(d, 'u-f-ave', '17-averias', 'Registro y consulta de partes de avería.', 100));
  A.push(pasos(['Selecciona el <b>equipo averiado</b> (1).', 'Si el problema afecta a otra zona, elígela en «Zona afectada» (2); por defecto es la del equipo.', 'Describe la avería (3): qué ha fallado y en qué condiciones.', 'Pulsa «Registrar parte y bloquear zona» (4).', 'El parte aparece en «Abiertos» (5).']));

  A.push(d.h3('u-resolver', 'Resolver una avería'));
  A.push(`<p>Cuando el equipo se repara, pulsa «Marcar resuelta» (6) en el parte. Se abre una ventana (${d.ref('u-f-resol')}) donde puedes anotar cómo se resolvió. Al confirmar, el sistema reabre la zona (si no quedan otras averías abiertas en ella), vuelve a dejar el equipo disponible y <b>avisa por correo</b> a los investigadores.</p>`);
  A.push(captura(d, 'u-f-resol', '18-resolver-averia', 'Ventana para marcar una avería como resuelta.', 72));

  A.push(d.h3('u-superv', 'Reservas con supervisión'));
  A.push(`<p>La pantalla «Supervisión» (${d.ref('u-f-sup')}) lista las reservas próximas en las que el investigador ha pedido un técnico, con el equipo, la franja y el estado de la solicitud.</p>`);
  A.push(captura(d, 'u-f-sup', '16-supervision', 'Reservas con solicitud de técnico.', 100));
  A.push(`<p>Pulsa «Asignarme» (2) para hacerte cargo de una solicitud pendiente; el investigador recibe un aviso. Una solicitud ya asignada no puede asignarse de nuevo.</p>`);

  // ---- 3.5 Administración
  A.push(d.h2('u-admin', 'Administración'));
  A.push(d.h3('u-solic', 'Solicitudes de acceso'));
  A.push(`<p>En «Solicitudes de acceso» (${d.ref('u-f-sol')}) el administrador revisa las solicitudes pendientes. Cada tarjeta indica si piden acceso institucional o de empresa y sus datos.</p>`);
  A.push(captura(d, 'u-f-sol', '20-admin-solicitudes', 'Solicitudes de acceso pendientes.', 100));
  A.push(pasos(['Revisa los datos de la solicitud (el tipo de acceso aparece en 1).', 'Pulsa «Aprobar» (2) para activar la cuenta: se crea el usuario con su rol y se le envía un correo. Si es un departamento o una empresa nueva, se da de alta como cliente para la facturación.', 'O pulsa «Rechazar» (3) e indica opcionalmente el motivo, que se envía al solicitante.']));

  A.push(d.h3('u-usuarios', 'Usuarios y roles'));
  A.push(`<p>En «Usuarios y roles» (${d.ref('u-f-usu')}) se asigna el rol de cada persona. El cambio se aplica de inmediato: la persona solo verá las opciones de su nuevo rol.</p>`);
  A.push(captura(d, 'u-f-usu', '21-admin-usuarios', 'Gestión de usuarios y roles.', 100));
  A.push(pasos(['Elige el rol en el selector (1): administrador, investigador UCO, investigador externo/empresa, técnico, facturación o usuario CICT.', 'Si el rol es de investigador, indica el departamento o empresa al que se imputará su uso (2).', 'Pulsa «Guardar» (3).']));
  A.push(importante('Limitaciones', 'No puedes cambiar tu propio rol. El rol «usuario CICT» solo permite consultar el catálogo hasta que se definan sus funciones.'));

  A.push(d.h3('u-gcat', 'Gestión del catálogo'));
  A.push(`<p>«Gestión del catálogo» (${d.ref('u-f-gcat')}) permite dar de alta, editar y retirar equipos, y crear zonas.</p>`);
  A.push(captura(d, 'u-f-gcat', '22-admin-equipos', 'Gestión del catálogo de equipos.', 100));
  A.push(pasos(['Pulsa «Nuevo equipo» (2). Se abre el formulario de la ' + d.ref('u-f-nuevo') + '.', 'Indica el nombre, el tipo, la <b>zona</b> (área asociada), la ubicación (Rabanales o edificio), la descripción y si <b>requiere supervisión de técnico</b>.', 'Pulsa «Crear equipo». Con «Editar» (3) modificas un equipo existente y con «Retirar» (4) lo quitas del catálogo.', 'Si necesitas un laboratorio o dispositivo nuevo, pulsa antes «Nueva zona» (1).']));
  A.push(captura(d, 'u-f-nuevo', '23-admin-nuevo-equipo', 'Formulario de alta de un equipo.', 70));
  A.push(atencion('Retirar un equipo', 'No se puede retirar un equipo que tenga reservas confirmadas pendientes: el sistema lo impide y te indica cuántas hay.'));

  A.push(d.h3('u-correo', 'Correos enviados'));
  A.push(`<p>La pantalla «Correos enviados» (${d.ref('u-f-correo')}) muestra los mensajes automáticos del sistema (cuenta aprobada o rechazada, equipo reparado) con su destinatario, fecha y contenido.</p>`);
  A.push(captura(d, 'u-f-correo', '24-admin-correo', 'Bandeja de correos enviados.', 100));

  // ---- 3.6 Facturación
  A.push(d.h2('u-fact', 'Facturación e informes'));
  A.push(importante('Solo meses cerrados', 'Los informes y las facturas se generan únicamente para <b>meses ya terminados</b>. Si eliges el mes en curso, el sistema te avisará de que aún no ha finalizado.'));
  A.push(d.h3('u-uso', 'Informe mensual de uso'));
  A.push(`<p>En «Informe de uso» (${d.ref('u-f-uso')}) consultas qué equipos ha utilizado cada departamento o cliente en un mes.</p>`);
  A.push(captura(d, 'u-f-uso', '25-informe-uso', 'Informe mensual de uso por cliente.', 100));
  A.push(pasos(['Elige el <b>mes</b> y el <b>año</b> (1).', 'Selecciona un departamento o cliente (2), o «Todos».', 'Pulsa «Generar informe» (3). Verás, por cliente, los equipos utilizados con el número de reservas y las horas (4).']));
  A.push(`<p>Si no hay uso en el periodo, el sistema lo indica con el mensaje «No hay uso de equipos en el periodo elegido».</p>`);

  A.push(d.h3('u-act', 'Informe de actividad mensual'));
  A.push(`<p>«Actividad mensual» (${d.ref('u-f-act')}) ofrece una visión global del mes: reservas, horas de uso, partes de avería, reservas canceladas y no concedidas, y el reparto por equipo y por cliente.</p>`);
  A.push(captura(d, 'u-f-act', '26-informe-actividad', 'Informe de actividad mensual.', 100));

  A.push(d.h3('u-facturas', 'Emitir y consultar facturas'));
  A.push(`<p>En «Facturas» se emite una factura por cada departamento o empresa con uso en el mes. La ${d.ref('u-f-fvacio')} muestra la pantalla antes de emitir y la ${d.ref('u-f-fact')} después.</p>`);
  A.push(captura(d, 'u-f-fvacio', '27-facturas-vacio', 'Pantalla de facturas antes de emitir.', 90));
  A.push(captura(d, 'u-f-fact', '28-facturas', 'Facturas emitidas con el detalle de una de ellas.', 100));
  A.push(pasos(['Elige el mes y el año y pulsa «Emitir facturas del mes» (1).', 'Confirma en la ventana emergente.', 'El sistema crea una factura por cliente con sus cargos. Pulsa sobre una factura (2) para ver su detalle (3): cada reserva, sus horas, la tarifa por hora y el importe.']));
  A.push(importante('Qué debes saber sobre los importes', 'El importe de cada cargo es <b>horas de uso × tarifa por hora</b> del tipo de cliente. Las tarifas actuales (departamento UCO 20 €/h, institución externa 40 €/h, empresa 60 €/h) son provisionales hasta que el CICT confirme el modelo definitivo. Cada reserva se factura una sola vez: si vuelves a emitir el mismo mes, el sistema informa de que no quedan cargos pendientes.'));

  // ---- 3.7 Errores
  A.push(d.h2('u-errores', 'Catálogo de mensajes de error y su solución'));
  A.push(`<p>Los mensajes aparecen en recuadros de color o en una notificación emergente. Los errores de un formulario se marcan junto al campo afectado. La ${d.ref('u-tab-err')} los reúne por pantalla.</p>`);
  const ERR = [
    ['Acceso', 'Credenciales no válidas o sesión caducada', 'Correo o contraseña incorrectos, o sesión de más de 8 horas.', 'Comprueba los datos y vuelve a entrar.'],
    ['Acceso', 'Tu solicitud de acceso está pendiente de aprobación.', 'El administrador aún no ha resuelto tu solicitud.', 'Espera su respuesta por correo.'],
    ['Acceso', 'Tu solicitud de acceso fue rechazada.', 'El administrador no aprobó tu solicitud.', 'Contacta con el CICT o envía una nueva solicitud.'],
    ['Acceso', 'Tu cuenta está desactivada. Contacta con el CICT.', 'Tu cuenta fue dada de baja.', 'Contacta con el CICT.'],
    ['Acceso', 'Demasiados intentos. Espera un minuto.', 'Más de 10 intentos en un minuto.', 'Espera un minuto antes de reintentar.'],
    ['Acceso', 'Tu sesión ha caducado. Vuelve a iniciar sesión.', 'La sesión superó las 8 horas.', 'Inicia sesión de nuevo.'],
    ['Acceso', 'No se pudo conectar con el servidor. Comprueba tu conexión.', 'Sin conexión o servidor no disponible.', 'Revisa tu conexión y recarga la página.'],
    ['Registro', 'Ya existe una solicitud o una cuenta con este correo', 'Ese correo ya se usó.', 'Inicia sesión o usa otro correo.'],
    ['Registro', 'El acceso institucional requiere un correo @uco.es', 'Correo de otro dominio en el acceso institucional.', 'Usa tu correo @uco.es o solicita acceso de empresa.'],
    ['Registro', 'Mínimo 8 caracteres · Debe incluir letras y números', 'Contraseña demasiado simple.', 'Elige una contraseña más larga con letras y números.'],
    ['Registro', 'Indica tu departamento · Indica la empresa o institución · Identificación fiscal no válida', 'Faltan datos obligatorios o el CIF no es válido.', 'Completa o corrige los campos marcados.'],
    ['Reservas', 'Las reservas deben solicitarse con al menos 7 días de antelación', 'La franja empieza antes de 7 días.', 'Elige una fecha posterior a la indicada en el formulario.'],
    ['Reservas', 'La hora de fin debe ser posterior a la de inicio', 'Franja invertida o de duración cero.', 'Corrige las horas.'],
    ['Reservas', 'La zona «…» está bloqueada por una avería. No admite reservas hasta que se repare.', 'Hay una avería abierta en la zona del equipo.', 'Espera al aviso de reparación o elige otro equipo.'],
    ['Reservas', 'El equipo está averiado · El equipo estará en mantenimiento en esa franja · El equipo ya no está en el catálogo', 'El equipo no está operativo en esa franja.', 'Elige otra franja u otro equipo.'],
    ['Reservas', 'La franja solicitada ya está ocupada', 'Otra reserva ocupa esa franja y no se puede desplazar.', 'Elige un tramo libre (consulta «Franjas ya reservadas»).'],
    ['Reservas', 'Tu solicitud no se ha concedido por la prioridad de un usuario UCO en esa franja. Elige otra franja.', 'Un usuario UCO tiene prioridad en esa franja.', 'Elige otra franja y reserva de nuevo.'],
    ['Reservas', 'Este equipo no requiere supervisión de técnico', 'Pediste técnico en un equipo de uso autónomo.', 'Desmarca la casilla.'],
    ['Reservas', 'Tu cuenta no está asociada a un departamento o empresa. Contacta con el CICT.', 'Falta el cliente al que imputar el uso.', 'Pide al administrador que lo asigne.'],
    ['Reservas', 'No se puede cancelar: faltan menos de 7 días para el inicio', 'Cancelación fuera de plazo (también para usuarios UCO).', 'Contacta con el CICT si es imprescindible.'],
    ['Reservas', 'Solo se pueden cancelar reservas confirmadas', 'La reserva ya está cancelada o no concedida.', 'Actualiza la pantalla.'],
    ['Mantenimiento', 'Debes indicar el periodo previsto de mantenimiento', 'Faltan las fechas del mantenimiento.', 'Indica desde y hasta.'],
    ['Mantenimiento', 'El equipo tiene un parte de avería abierto: resuélvelo para volver a ponerlo disponible', 'Intentas poner «Disponible» un equipo averiado.', 'Resuelve el parte en «Averías y partes».'],
    ['Mantenimiento', 'Este equipo ya tiene un parte de avería abierto', 'Parte duplicado.', 'Resuelve el parte existente.'],
    ['Mantenimiento', 'La fecha de la avería no puede ser futura', 'Fecha posterior a hoy.', 'Usa la fecha real.'],
    ['Mantenimiento', 'El parte de avería ya está resuelto · Esta solicitud ya tiene un técnico asignado', 'Otra persona lo hizo antes.', 'Actualiza la pantalla.'],
    ['Administración', 'No puedes cambiar tu propio rol', 'Intentas cambiar tu rol.', 'Pídeselo a otro administrador.'],
    ['Administración', 'Un investigador debe estar asociado a un departamento o empresa', 'Asignas rol de investigador sin cliente.', 'Selecciona el cliente.'],
    ['Administración', 'La solicitud ya fue resuelta', 'Otra persona la resolvió.', 'Actualiza la pantalla.'],
    ['Administración', 'No se puede retirar: tiene N reserva(s) confirmada(s) pendientes', 'El equipo tiene reservas futuras.', 'Espera a que terminen o cancélalas antes.'],
    ['Facturación', 'El mes seleccionado aún no ha finalizado', 'Informe o factura del mes en curso.', 'Elige un mes ya cerrado.'],
    ['Facturación', 'No hay uso de equipos en el periodo elegido · No existen cargos pendientes de facturar en el mes', 'No hay datos o ya se facturó.', 'No es un error: no hay nada que generar.'],
    ['General', 'No tienes permiso para realizar esta acción · No tienes permiso para acceder a esa sección', 'Tu rol no incluye esa función.', 'Si la necesitas, pide el cambio de rol.'],
  ];
  A.push(d.tabla('u-tab-err', 'Mensajes de error, causa y solución.', ['Pantalla', 'Mensaje', 'Cuándo aparece', 'Qué hacer'], ERR.map((r) => r.map(esc)), { anchos: ['12%', '33%', '27%', '28%'], compacta: true }));

  // ================================================================================== 4
  A.push(d.h1('u-faq', 'Preguntas frecuentes (FAQ)'));
  const FAQ = [
    ['No puedo iniciar sesión, ¿qué hago?', 'Comprueba que tu correo y contraseña son correctos. Si el mensaje dice que tu solicitud está pendiente, debes esperar la aprobación del administrador. Si olvidaste la contraseña, contacta con el CICT: por ahora el cambio de contraseña lo gestiona el centro.'],
    ['¿Cuánto tarda en aprobarse mi solicitud de acceso?', 'La resuelve el administrador del CICT y recibirás un correo con el resultado. Si pasan varios días, contacta con el centro.'],
    ['¿Por qué mi correo no es válido en el acceso institucional?', 'El acceso institucional exige un correo @uco.es. Si trabajas para una empresa o institución externa, solicita el acceso de empresa.'],
    ['¿Por qué no puedo reservar para mañana?', 'Las reservas requieren al menos 7 días de antelación. El formulario te indica la primera fecha posible.'],
    ['Un equipo está «Disponible» pero otro de su laboratorio aparece como «Zona bloqueada». ¿Por qué?', 'Cuando un equipo se avería se bloquean las nuevas reservas de toda su zona para evitar usos inadecuados. Se reabren al resolver la avería, y recibirás un aviso.'],
    ['¿Qué significa «En uso ahora»?', 'Hay una reserva en curso en este momento. Puedes reservar el equipo en otras franjas.'],
    ['¿Por qué no puedo cancelar mi reserva?', 'Solo se cancela con 7 días o más de antelación al inicio, también si eres usuario UCO. Si es imprescindible, contacta con el CICT.'],
    ['Una persona de la UCO ha pedido la misma franja que yo. ¿Qué pasa?', 'La prioridad es del usuario UCO. Si eres externo, tu solicitud se marca como «No concedida», se te explica el motivo y puedes elegir otra franja.'],
    ['¿Cuándo debo pedir un técnico?', 'En los equipos que requieren supervisión aparece la casilla «Solicitar técnico». Márcala si necesitas que un técnico te acompañe; es opcional.'],
    ['¿Cómo sé si una avería afecta a mi reserva?', 'Recibes una notificación («Tu reserva puede verse afectada por una avería») y el CICT se pondrá en contacto contigo. Las reservas ya confirmadas no se cancelan automáticamente.'],
    ['¿Puedo reservar varios equipos a la vez?', 'Cada reserva es de un equipo. Repite el proceso para cada equipo que necesites.'],
    ['No veo ciertas opciones del menú. ¿Es un error?', 'No: el menú muestra solo las funciones de tu perfil. Si necesitas otra, pide al administrador que cambie tu rol.'],
    ['Soy técnico y no puedo poner un equipo como «Disponible».', 'Tiene un parte de avería abierto. Resuelve primero el parte en «Averías y partes».'],
    ['Soy de facturación y no puedo generar el informe de este mes.', 'Solo se generan informes y facturas de meses terminados. Inténtalo cuando el mes haya finalizado.'],
    ['Soy administrador y no puedo retirar un equipo.', 'Tiene reservas confirmadas pendientes. Retíralo cuando terminen o tras gestionar esas reservas con sus titulares.'],
    ['¿Cómo se calcula el importe de una factura?', 'Horas de uso × tarifa por hora según el tipo de cliente. Las tarifas son provisionales hasta que el CICT las confirme.'],
    ['¿Qué datos míos guarda el sistema?', 'Tus datos de contacto, tu rol y tus reservas. Tu contraseña se guarda cifrada y nadie puede verla. Consulta el Anexo C.'],
    ['¿Qué navegador debo usar?', 'Cualquier navegador actual: Chrome, Edge, Firefox o Safari. No necesitas instalar nada.'],
  ];
  A.push(`<div class="faq">${FAQ.map(([q, r]) => `<b class="q">${esc(q)}</b><p>${esc(r)}</p>`).join('')}</div>`);

  // ================================================================================== 5
  A.push(d.h1('u-glosario', 'Glosario de términos'));
  const G = [
    ['Antelación', 'Tiempo que debe haber entre el momento de reservar (o cancelar) y el inicio de la reserva: 7 días como mínimo.'],
    ['Averiado', 'Estado de un equipo que tiene un parte de avería abierto y no se puede reservar.'],
    ['Cargo', 'Importe que genera una reserva finalizada: horas de uso por tarifa por hora.'],
    ['Catálogo', 'Lista de los equipos del CICT con su ubicación y disponibilidad.'],
    ['Cliente', 'Departamento de la UCO, institución externa o empresa a la que se atribuye el uso de los equipos y se factura.'],
    ['Disponibilidad', 'Situación actual de un equipo: disponible, en uso, en mantenimiento, averiado o en zona bloqueada.'],
    ['En mantenimiento', 'Estado de un equipo con un periodo previsto de mantenimiento; no se reserva dentro de ese periodo.'],
    ['Factura', 'Documento interno mensual con los cargos de un cliente.'],
    ['Franja', 'Intervalo de tiempo reservado, con hora de inicio y de fin.'],
    ['Informe de actividad', 'Resumen global del mes: reservas, horas, incidencias y reparto por equipo y cliente.'],
    ['Informe de uso', 'Lista de los equipos que ha utilizado un cliente en un mes.'],
    ['Investigador UCO / externo', 'Perfiles que reservan equipos. El primero tiene prioridad en los conflictos.'],
    ['No concedida', 'Estado de una solicitud de reserva que perdió ante un usuario UCO.'],
    ['Notificación', 'Aviso dentro de la aplicación sobre tus reservas o equipos.'],
    ['Parte de avería', 'Registro de una incidencia de un equipo. Mientras está abierto bloquea su zona.'],
    ['Prioridad UCO', 'Regla por la que, en un conflicto de franja, se concede la reserva del usuario UCO.'],
    ['Reserva', 'Petición confirmada para usar un equipo en una franja.'],
    ['Revisión', 'Comprobación periódica de un equipo registrada por un técnico.'],
    ['Rol', 'Perfil que determina las funciones que puedes usar.'],
    ['Solicitud de acceso', 'Petición de cuenta que debe aprobar el administrador.'],
    ['Solicitud de técnico', 'Petición adjunta a una reserva para que un técnico supervise el uso del equipo.'],
    ['Supervisión', 'Acompañamiento de un técnico durante el uso de un equipo que lo requiere.'],
    ['Zona', 'Laboratorio, sala o área del CICT que agrupa equipos y que se bloquea en caso de avería.'],
    ['Zona bloqueada', 'Zona que no admite nuevas reservas porque tiene una avería abierta.'],
  ];
  A.push(d.tabla('u-tab-glos', 'Glosario de términos por orden alfabético.', ['Término', 'Definición'], G.map(([t, x]) => [`<b>${esc(t)}</b>`, esc(x)]), { anchos: ['24%', '76%'] }));

  // ================================================================================== 6
  A.push(d.h1('u-anexos', 'Anexos y referencias'));
  A.push(d.h2('u-anx-rapida', 'Guías rápidas por perfil'));
  A.push(d.tabla('u-tab-rapida', 'Guía rápida de las tareas más habituales de cada perfil.', ['Perfil', 'Tarea habitual', 'Pasos resumidos'], [
    ['Investigador', 'Reservar un equipo', 'Catálogo → elegir equipo → indicar franja (≥ 7 días) → (opcional) solicitar técnico → «Confirmar reserva».'],
    ['Investigador', 'Cancelar una reserva', 'Mis reservas → «Cancelar» (≥ 7 días) → confirmar.'],
    ['Técnico', 'Registrar una avería', 'Averías y partes → equipo → descripción → «Registrar parte y bloquear zona».'],
    ['Técnico', 'Resolver una avería', 'Averías y partes → «Marcar resuelta» → notas → «Resolver y avisar».'],
    ['Técnico', 'Poner un equipo en mantenimiento', 'Ficha del equipo → Estado «En mantenimiento» → desde/hasta → «Guardar estado».'],
    ['Administrador', 'Aprobar un alta', 'Solicitudes de acceso → «Aprobar».'],
    ['Administrador', 'Cambiar un rol', 'Usuarios y roles → elegir rol (y cliente) → «Guardar».'],
    ['Facturación', 'Emitir las facturas', 'Facturas → mes y año → «Emitir facturas del mes» → confirmar.'],
  ], { anchos: ['16%', '28%', '56%'] }));

  A.push(d.h2('u-anx-reglas', 'Reglas importantes en una página'));
  A.push(`<ul>
    <li><b>7 días:</b> reservar y cancelar exige al menos 7 días de antelación (también para usuarios UCO).</li>
    <li><b>Prioridad UCO:</b> en un conflicto de franja se concede la solicitud del usuario UCO; la persona externa es informada y puede elegir otra franja.</li>
    <li><b>Avería = zona bloqueada:</b> un parte de avería bloquea las nuevas reservas de toda la zona hasta que se resuelve.</li>
    <li><b>Técnico:</b> solo se puede pedir en equipos que requieren supervisión.</li>
    <li><b>Facturación:</b> solo de meses cerrados, una vez por reserva.</li>
  </ul>`);

  A.push(d.h2('u-anx-datos', 'Protección de datos personales'));
  A.push(`<p>SG-CICT trata tus datos conforme al Reglamento General de Protección de Datos (RGPD). El sistema guarda únicamente la información necesaria para gestionar tu acceso y tus reservas: nombre, correo, teléfono (opcional), departamento o empresa, rol y el historial de tus reservas. Tu contraseña se almacena cifrada y no puede ser vista por nadie. Otras personas no ven tus datos personales: en la ficha de un equipo solo se muestran las franjas ocupadas, no quién las reservó. Cada rol accede únicamente a la información que necesita. Para ejercer tus derechos de acceso, rectificación o supresión, contacta con el CICT. Como propuesta del equipo de desarrollo, que el CICT puede ajustar: los datos se conservan durante 5 años desde la baja del usuario y, para ejercer tus derechos, basta con escribir al contacto de soporte del CICT, que responderá en el plazo máximo de un mes establecido por el RGPD.</p>`);

  A.push(d.h2('u-anx-soporte', 'Soporte, vídeo y enlaces'));
  A.push(d.tabla('u-tab-soporte', 'Recursos de ayuda.', ['Recurso', 'Dónde'], [
    ['Soporte del CICT', E.soporte || pend('correo o teléfono de soporte del CICT')],
    ['Vídeo tutorial (3–6 minutos)', E.video ? `<a href="${E.video}">${E.video}</a>` : pend('URL del vídeo tutorial')],
    ['Repositorio del proyecto', E.github ? `<a href="${E.github}">${E.github}</a>` : pend('URL del repositorio GitHub')],
    ['Manual Técnico', 'Documento «Manual_Tecnico.pdf» de esta misma entrega.'],
  ], { anchos: ['35%', '65%'] }));

  A.push(d.h2('u-anx-refs', 'Referencias'));
  A.push(`<p style="margin-left:22pt;text-indent:-22pt">[1]&nbsp;&nbsp;Junta de Andalucía, <i>MADEJA: Marco de Desarrollo de la Junta de Andalucía</i>, plantillas de documentación de usuario. [En línea]. Disponible: https://www.juntadeandalucia.es/servicios/madeja/</p>
  <p style="margin-left:22pt;text-indent:-22pt">[2]&nbsp;&nbsp;Parlamento Europeo y Consejo de la Unión Europea, «Reglamento (UE) 2016/679 (RGPD)», <i>Diario Oficial de la Unión Europea</i>, L 119, 4 may. 2016.</p>
  <p style="margin-left:22pt;text-indent:-22pt">[3]&nbsp;&nbsp;SG-CICT, <i>Manual Técnico</i>, v${E.version}, ${E.fecha}.</p>`);
  return A.join('\n');
};

const portada = () => `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
@page { size: A4; margin: 0 } * { box-sizing: border-box; } html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: 'Segoe UI', Calibri, Arial, sans-serif; color: #1b1b1f; }
.p { width: 210mm; height: 297mm; display: flex; flex-direction: column; }
.top { background: linear-gradient(135deg, #9a2a50 0%, #7a1f3d 45%, #5b1530 100%); color: #fff; padding: 26mm 22mm 22mm; position: relative; overflow: hidden; height: 150mm; }
.top svg.anillos { position: absolute; right: -40mm; bottom: -50mm; width: 150mm; opacity: .18; }
.marca { display: flex; align-items: center; gap: 12px; } .marca b { font-size: 20pt; display: block; line-height: 1.1; } .marca span { font-size: 10.5pt; opacity: .85; font-style: italic; }
.t { margin-top: 34mm; } .t .doc { font-size: 12pt; letter-spacing: .24em; text-transform: uppercase; opacity: .9; font-weight: 600; }
.t h1 { font-size: 44pt; margin: 4mm 0 3mm; line-height: 1.05; } .t h2 { font-size: 15pt; font-weight: 400; margin: 0; max-width: 135mm; line-height: 1.35; opacity: .95; }
.bot { padding: 14mm 22mm; flex: 1; display: flex; flex-direction: column; }
table.d { border-collapse: collapse; font-size: 12pt; } table.d td { padding: 3pt 16pt 3pt 0; vertical-align: top; } table.d td:first-child { color: #666; width: 36mm; }
.int { margin-top: 9mm; } .int h3 { font-size: 11pt; text-transform: uppercase; letter-spacing: .14em; color: #7a1f3d; margin: 0 0 3mm; } .int td { border-bottom: .6pt solid #bbb; padding: 4pt; font-size: 12pt; }
.pendiente { background: #fff2a8; border: 1px dashed #b58900; padding: 0 3px; font-weight: 600; }
.pie { margin-top: auto; font-size: 10.5pt; color: #444; border-top: .8pt solid #bbb; padding-top: 4mm; line-height: 1.5; } .pie a { color: #0b3d91; text-decoration: none; }
</style></head><body><div class="p">
<div class="top"><svg class="anillos" viewBox="0 0 400 400" fill="none" stroke="#fff"><circle cx="200" cy="200" r="190" stroke-width="1"/><circle cx="200" cy="200" r="150" stroke-width="2"/><circle cx="200" cy="200" r="108" stroke-width="1"/><circle cx="200" cy="200" r="70" stroke-width="3"/><circle cx="200" cy="200" r="34" stroke-width="1"/><circle cx="200" cy="200" r="8" fill="#fff"/></svg>
  <div class="marca">${LOGO(64, true)}<div><b>${esc(E.empresa)}</b><span>${esc(E.lema)}</span></div></div>
  <div class="t"><div class="doc">Manual de Usuario</div><h1>${esc(E.proyecto)}</h1><h2>${esc(E.titulo)}</h2></div></div>
<div class="bot">
  <table class="d"><tr><td>Versión</td><td><b>${esc(E.version)}</b></td></tr><tr><td>Fecha</td><td>${esc(E.fecha)}</td></tr><tr><td>Grupo</td><td><b>${E.grupo ? esc(E.grupo) : pend('Nº de grupo')}</b></td></tr><tr><td>Destinatarios</td><td>Personas usuarias del sistema: investigadores, técnicos, administración y facturación</td></tr></table>
  <div class="int"><h3>Equipo de desarrollo</h3><table style="width:100%;border-collapse:collapse">${E.integrantes.map((i) => `<tr><td>${i.nombre ? esc(i.nombre) : pend('Nombre y apellidos completos')}</td><td style="text-align:right;color:#666">${i.usuario ? 'usuario YouTrack: ' + esc(i.usuario) : 'sin usuario en YouTrack'}</td></tr>`).join('')}</table></div>
  <div class="pie">${esc(E.asignatura)} · ${esc(E.curso)}<br>${esc(E.centro)}<br>Vídeo tutorial: ${E.video ? `<a href="${E.video}">${E.video}</a>` : pend('URL del vídeo tutorial')} · GitHub: ${E.github ? `<a href="${E.github}">${E.github}</a>` : pend('URL del repositorio')}</div>
</div></div></body></html>`;

await compilar({
  id: 'Manual_Usuario',
  titulo: `Manual de Usuario · ${E.proyecto}`,
  autor: `${E.empresa} · Grupo ${E.grupo ?? ''}`,
  pie: `${E.proyecto} · Manual de Usuario · v${E.version}`,
  css: CSS_USUARIO,
  cuerpo,
  portada,
  inicio: 1,
  fuentePie: "'Segoe UI',Arial,sans-serif",
});
