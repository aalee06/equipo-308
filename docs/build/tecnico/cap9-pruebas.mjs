import { esc } from '../lib.mjs';
import { PRUEBAS, RESUMEN, COBERTURA, COMPONENTES_PRUEBAS, rangoSuite } from '../datos/pruebas.mjs';

const cuenta = (f) => PRUEBAS.filter(f).length;

// Resultado esperado de cada prueba (redactado a partir de su aserción principal)
const ESPERADO = {
  'PU-01': 'HTTP 200; token y permisos del rol; respuesta sin contrasenaHash.', 'PU-02': 'HTTP 401 con código NO_AUTENTICADO y mensaje genérico.', 'PU-03': '401 sin token; 403 con rol sin la función (solicitudes, facturación).',
  'PU-04': 'Usuario CICT: catálogo 200; reservas 403.', 'PU-05': '422 con errores de contraseña y correo; alta 201; duplicado 409; login pendiente 403; aprobación crea usuario UCO y permite acceder.',
  'PU-06': 'El administrador no cambia su propio rol (403); pasar a investigador sin cliente (422).', 'PU-07': 'Equipo con zona bloqueada: disponibilidad ZONA_BLOQUEADA y no reservable.',
  'PU-08': 'Búsqueda sin tildes devuelve equipos; filtro solo disponibles; búsqueda sin resultados.', 'PU-09': 'Respuesta en < 2000 ms con 2000 equipos en el catálogo.',
  'PU-10': 'Reserva 201 CONFIRMADA y notificación RESERVA_CONFIRMADA al investigador.', 'PU-11': '6 d 23 h → 422 ANTELACION_INSUFICIENTE; 7 d → 201.', 'PU-12': '409 FRANJA_NO_DISPONIBLE entre usuarios del mismo tipo.',
  'PU-13': '409 RESERVA_NO_CONCEDIDA; reserva NO_CONCEDIDA con motivo; nueva franja → 201.', 'PU-14': '201 con 1 reserva desplazada; el externo recibe notificación.', 'PU-15': 'Solicitud de técnico 201 en equipo supervisado; 422 en equipo no supervisado; el técnico la ve y la asigna una sola vez.',
  'PU-16': '≥ 7 días: 200; segunda cancelación 409; < 7 días: 422 CANCELACION_FUERA_DE_PLAZO; reserva ajena 404.', 'PU-17': '422 con datos incompletos o franja invertida; 404 con equipo inexistente.', 'PU-18': 'Dos peticiones simultáneas: una 201 y otra 409.',
  'PU-19': 'Parte 201 → zona bloqueada → catálogo AVERIADO/ZONA_BLOQUEADA → reserva 409 EQUIPO_BLOQUEADO → resolver 200 con correos → zona DISPONIBLE → historial completo.', 'PU-20': 'Mantenimiento sin periodo 422; con periodo 200; parte sin descripción 422.',
  'PU-21': 'Revisión sin resultado 422; con datos 201; aparece en el historial.', 'PU-22': 'Alta 201, edición 200, validación 422, 403 sin permiso y 409 al retirar con reservas pendientes.', 'PU-23': '409 MES_NO_FINALIZADO en informes y emisión del mes en curso.',
  'PU-24': 'Informe de uso con equipos por cliente; actividad con 6 reservas, 1 cancelada, 1 incidencia y 22 h.', 'PU-25': 'Mes sin uso → sinDatos; mes 13 → 422.', 'PU-26': '4 facturas con los totales esperados (120 €, 120 €, 480 €, 80 €); segunda emisión sin cargos.',
  'PU-27': 'solapaCon verdadero y horas = 2.', 'PU-28': 'Franjas contiguas no se solapan (intervalos semiabiertos).', 'PU-29': 'Error DATOS_INVALIDOS.', 'PU-30': 'cumpleAntelacion y esCancelable verdaderos.',
  'PU-31': '7 días exactos cumple; 7 días menos 1 ms no cumple.', 'PU-32': 'esCancelable falso.', 'PU-33': 'tienePrioridadSobre verdadero.', 'PU-34': 'tienePrioridadSobre falso.', 'PU-35': 'TypeError al instanciar Usuario e Investigador.',
  'PU-36': 'Usuario.desde devuelve Tecnico; rol desconocido lanza error.', 'PU-37': 'motivoNoDisponible nulo.', 'PU-38': 'Motivo ZONA_BLOQUEADA y disponibilidad ZONA_BLOQUEADA; se reabre al desbloquear.',
  'PU-39': 'Bloquea la franja que solapa el periodo (día final inclusive) y no la posterior.', 'PU-40': 'Error DATOS_INVALIDOS para periodo ausente, invertido o estado desconocido.', 'PU-41': 'Segunda resolución lanza PARTE_NO_ABIERTO.',
  'PU-42': 'Cargo 40 €; factura 50,50 €.', 'PU-43': 'Factura vacía 0 €; 20 min a 20 €/h = 6,67 €.', 'PU-44': 'TypeError al instanciar Informe.', 'PU-45': 'Usuario con rol UCO, activo; solicitud APROBADA.',
  'PU-46': 'Error de correo para dominio no UCO.', 'PU-47': 'SOLICITUD_RESUELTA al aprobar una solicitud rechazada; contraseñas débiles rechazadas.',
};

export default (d) => {
  const A = [];
  const fallos = PRUEBAS.filter((p) => !p.ok).length;
  A.push(d.h1('pru', 'Pruebas del sistema'));

  A.push(d.h2('pru-estrategia', 'Estrategia de pruebas'));
  A.push(`<p>Las pruebas verifican los requisitos, los criterios de aceptación de las historias y las reglas de negocio. Se aplican dos niveles: <b>unitarias de dominio</b> (clases del modelo aisladas, con reloj controlado) y <b>de integración</b> (la aplicación completa levantada en un puerto efímero y consultada por HTTP con roles reales). Cada batería incluye casos <b>nominales</b>, <b>límite</b> y de <b>excepción</b>, como exige la asignatura [4]. Se utiliza el ejecutor nativo <code>node:test</code>; el código de pruebas se encuentra en <code>backend/test</code> (GitHub) y no depende de ninguna herramienta externa. Las pruebas de integración se ejecutan indistintamente contra el almacén en memoria y contra PostgreSQL de Supabase (<code>TEST_PG</code>), lo que valida también la persistencia y las restricciones de la base de datos.</p>`);

  A.push(d.h2('pru-componentes', 'Componentes y baterías de pruebas'));
  A.push(`<p>El sistema se ha dividido en cinco componentes de prueba y cada uno cuenta con al menos dos baterías (${d.ref('tab-comp')}), por encima del mínimo exigido (al menos dos baterías por cada componente).</p>`);
  A.push(d.tabla('tab-comp', 'Componentes de prueba, baterías y número de casos.', ['Componente', 'Ámbito', 'Baterías (describe)', 'Casos'],
    COMPONENTES_PRUEBAS.map((c) => [`<b>${c.id} · ${esc(c.nombre)}</b>`, esc(c.desc), [...new Set(PRUEBAS.filter((p) => p.comp === c.id).map((p) => p.suite))].map((s) => `${esc(s)} <span class="mono">(${rangoSuite(s)})</span>`).join('<br>'), cuenta((p) => p.comp === c.id)]),
    { anchos: ['17%', '30%', '45%', '8%'], compacta: true }));
  A.push(`<p>La distribución por tipo de caso es: <b>${cuenta((p) => p.tipo === 'Nominal')} nominales</b>, <b>${cuenta((p) => p.tipo === 'Límite')} límite</b> y <b>${cuenta((p) => p.tipo === 'Excepción')} de excepción</b>, sobre un total de ${PRUEBAS.length} pruebas.</p>`);

  A.push(d.h2('pru-diseno', 'Diseño tabular de las pruebas'));
  A.push(`<p>La ${d.ref('tab-pruebas')} recoge el diseño de las ${PRUEBAS.length} pruebas con la plantilla de la asignatura: identificador, componente y batería, tipo de caso, descripción de la prueba (entrada y condiciones), resultado esperado y resultado obtenido en la ejecución.</p>`);
  A.push(d.tabla('tab-pruebas', 'Diseño y resultado de las pruebas unitarias y de integración.', ['ID', 'Comp. / batería', 'Tipo', 'Prueba (entrada y condiciones)', 'Resultado esperado', 'Obtenido'],
    PRUEBAS.map((p) => [`<b>${p.id}</b>`, `${p.comp}<br><span class="mono" style="font-size:7pt">${esc(p.suite.replace(/ \(.*$/, ''))}</span>`, p.tipo, esc(p.nombre.replace(/^(nominal|límite|excepción): /i, '')), esc(ESPERADO[p.id] ?? ''), p.ok ? 'Correcto' : '<b>FALLO</b>']),
    { anchos: ['6%', '14%', '8%', '32%', '32%', '8%'], compacta: true }));

  A.push(d.h2('pru-resultados', 'Resultados de la ejecución'));
  A.push(`<p>La última ejecución completa (<code>npm test</code>, Node.js v24.13.1, 17 de diciembre de 2026) arrojó el resultado de la ${d.ref('tab-resumen')}: <b>${RESUMEN.pass} de ${RESUMEN.tests} pruebas superadas, ${fallos} fallos</b>, en ${Math.round(RESUMEN.duration_ms)} ms. Las mismas pruebas de integración se ejecutaron el 1 de diciembre de 2026 contra PostgreSQL de Supabase con idéntico resultado (47 de 47), incluida la prueba de concurrencia y la de rendimiento con 2000 equipos.</p>`);
  A.push(d.tabla('tab-resumen', 'Resumen de la ejecución de las pruebas.', ['Concepto', 'Valor'], [
    ['Pruebas ejecutadas', RESUMEN.tests], ['Baterías (suites)', RESUMEN.suites], ['Superadas', RESUMEN.pass], ['Fallidas', RESUMEN.fail], ['Duración (almacén en memoria)', `${(RESUMEN.duration_ms / 1000).toFixed(2)} s`],
    ['Ejecución contra PostgreSQL (Supabase)', '47 / 47 superadas (1 dic 2026)'], ['Cobertura de líneas', `${COBERTURA.at(-1).lineas} %`], ['Cobertura de ramas', `${COBERTURA.at(-1).ramas} %`], ['Cobertura de funciones', `${COBERTURA.at(-1).funciones} %`],
  ], { anchos: ['55%', '45%'] }));
  A.push(`<p>La ${d.ref('tab-cobertura')} detalla la cobertura por fichero medida con el instrumentador nativo de Node.js. La cobertura de líneas global es del ${COBERTURA.at(-1).lineas} % y supera el 90 % en todo el dominio y en los servicios de negocio. El valor bajo de <code>pgStore.js</code> se debe a que esta medición se ejecuta contra el almacén en memoria: ese fichero se ejercita en la ejecución contra PostgreSQL.</p>`);
  A.push(d.tabla('tab-cobertura', 'Cobertura de código por fichero (ejecución con almacén en memoria).', ['Fichero', 'Líneas %', 'Ramas %', 'Funciones %'],
    COBERTURA.map((c) => [`<span class="mono">${esc(c.archivo)}</span>`, c.lineas.toFixed(2), c.ramas.toFixed(2), c.funciones.toFixed(2)]), { anchos: ['52%', '16%', '16%', '16%'], compacta: true }));

  A.push(d.h2('pru-errores', 'Errores detectados y soluciones aplicadas'));
  A.push(`<p>Las pruebas automáticas y la revisión visual detectaron los defectos de la ${d.ref('tab-defectos')} durante el desarrollo. Todos fueron corregidos y las pruebas correspondientes los vigilan desde entonces. Este registro constituye también evidencia de auditoría crítica (${d.ref('ia')}).</p>`);
  A.push(d.tabla('tab-defectos', 'Defectos detectados, causa y solución.', ['ID', 'Detectado por', 'Defecto y causa', 'Solución'], [
    ['D-01', 'PU-20 (API)', 'Poner un equipo «en mantenimiento» sin periodo se aceptaba: un periodo <code>null</code> se interpretaba como el 1 de enero de 1970 (<code>new Date(null)</code>).', 'Tratar los valores ausentes como fecha inválida antes de construir la fecha (<code>?? NaN</code>).'],
    ['D-02', 'PU-05 (API)', 'El registro solo informaba de un error de validación cada vez: el error de contraseña impedía mostrar el de correo no institucional.', 'Acumular los errores del dominio y de la contraseña y devolverlos juntos.'],
    ['D-03', 'Ejecución contra PostgreSQL', 'Todas las pruebas fallaban: la conversión automática <i>camelCase</i> → <i>snake_case</i> convertía <code>codigoUCO</code> en <code>codigo_u_c_o</code>.', 'Tabla de alias para las siglas (<code>codigoUCO ↔ codigo_uco</code>) en <code>PgStore</code>.'],
    ['D-04', 'PU-24 (API)', 'El informe de actividad del mes pasado contaba una incidencia de más: la avería sembrada «hace 2 días» caía en el mes anterior cuando la prueba se ejecutaba a principios de mes (prueba dependiente de la fecha).', 'Fechar la avería sembrada con un desplazamiento en horas y calcular el mes anterior con <code>new Date(año, mes − 1, 1)</code>.'],
    ['D-05', 'PU-22 (API)', 'La prueba de alta de equipos usaba «la primera zona», que estaba bloqueada por la avería sembrada, y la reserva fallaba (suposición incorrecta de la prueba).', 'Seleccionar explícitamente una zona no bloqueada.'],
    ['D-06', 'Revisión de la interfaz', 'Las cajas de error ocultas con el atributo <code>hidden</code> seguían visibles porque <code>display:flex</code> lo anulaba.', 'Regla global <code>[hidden]{display:none !important}</code>.'],
    ['D-07', 'Revisión de la interfaz', 'Los campos de fecha y hora desbordaban su columna y aparecía desplazamiento horizontal.', '<code>min-width:0</code> en los elementos de cuadrícula y en los campos de fecha.'],
    ['D-08', 'Revisión del código', 'Un manejador <code>onsubmit</code> en línea habría sido bloqueado por la política CSP; y volver a dibujar una vista duplicaba los manejadores de eventos.', 'Registro de eventos con <code>addEventListener</code> y delegación idempotente (<code>delegar()</code> sustituye el manejador previo).'],
    ['D-09', 'Auditoría de trazabilidad', 'Doble significado de RF-15/RF-16 entre documentos y atribución de las facturas a RF-14 en comentarios del código.', 'Numeración unificada RF-15/16/17 y corrección de referencias en código, SQL, pruebas y documentación.'],
  ], { anchos: ['6%', '17%', '47%', '30%'], compacta: true }));

  A.push(d.h2('pru-cobertura-req', 'Cobertura de requisitos y limitaciones'));
  A.push(`<p><b>Cobertura de requisitos.</b> Los 17 requisitos funcionales y los 20 casos de uso están cubiertos por al menos una prueba automática (${d.ref('val')}), así como los requisitos no funcionales medibles: RNF-01 (PU-09), RNF-02 (PU-02 y PU-03), RNF-03 (PU-01 y revisión del esquema), RNF-05 (PU-18) y RNF-07 (ejecución con los dos almacenes).</p>
  <p><b>Limitaciones.</b> No existen pruebas automáticas del código del navegador: la interfaz se ha verificado manualmente, recorriendo todos los flujos de cada rol, y las capturas del Manual de Usuario proceden de esa ejecución real. Tampoco se han realizado pruebas de carga con usuarios concurrentes más allá de la prueba de concurrencia sobre una misma franja, ni pruebas de accesibilidad con tecnologías de apoyo. Se recomienda como trabajo futuro incorporar pruebas de extremo a extremo de la interfaz.</p>`);
  return A.join('\n');
};
