import { esc } from '../lib.mjs';
import { RF } from '../datos/requisitos.mjs';
import { CU } from '../datos/cu.mjs';
import { HU } from '../datos/hu.mjs';
import { CLASES, CU_CLASES } from '../datos/clases.mjs';
import { HU_CU } from './cap5-analisis.mjs';
import { rangoSuite } from '../datos/pruebas.mjs';

const cuIds = CU.map((c) => c.id);
const corto = (id) => id.replace('CU-', '');

const matriz = (cabeceras, filas, { id = '', texto = null } = {}) => {
  const th = cabeceras.map((h) => `<th class="v"><div>${esc(h)}</div></th>`).join('');
  const tr = filas
    .map((f) => `<tr><td class="id">${esc(f.id)}</td>${texto ? `<td class="tx">${esc(f.texto)}</td>` : ''}${f.marcas.map((m) => `<td class="${m ? 'x' : ''}">${m ? 'X' : ''}</td>`).join('')}</tr>`)
    .join('');
  return `<table class="matriz"><thead><tr><th style="text-align:left;width:5%">${id}</th>${texto ? '<th style="text-align:left">Descripción</th>' : ''}${th}</tr></thead><tbody>${tr}</tbody></table>`;
};

export const verificarTrazabilidad = () => {
  const errores = [];
  const rfCu = new Map(RF.map((r) => [r.id, r.cu.split(', ').filter((x) => x.startsWith('CU-'))]));
  for (const c of cuIds) if (![...rfCu.values()].some((l) => l.includes(c))) errores.push(`${c} sin RF`);
  for (const [r, l] of rfCu) if (!l.length) errores.push(`${r} sin CU`);
  for (const h of HU) if (!HU_CU[h.hu] && !['HU-22', 'HU-23', 'HU-24', 'HU-25', 'HU-26'].includes(h.hu)) errores.push(`${h.hu} sin CU`);
  for (const c of cuIds) if (!CU_CLASES[c]?.length) errores.push(`${c} sin clases`);
  const usadas = new Set(Object.values(CU_CLASES).flat());
  for (const k of CLASES) if (!usadas.has(k.nombre)) errores.push(`${k.nombre} sin CU`);
  return errores;
};

export default (d) => {
  const A = [];
  const errores = verificarTrazabilidad();
  if (errores.length) throw new Error('Trazabilidad incompleta: ' + errores.join('; '));

  A.push(d.h1('val', 'Validación y trazabilidad del sistema'));
  A.push(`<p>Este capítulo demuestra la alineación extremo a extremo entre requisitos, historias de usuario, casos de uso, clases, código y pruebas. Las matrices se generan a partir de los mismos datos que las tablas de los capítulos anteriores, de modo que no pueden contradecirse, y el proceso de generación del documento <b>falla si queda un requisito sin caso de uso, un caso de uso sin requisito o sin clases, o una clase sin caso de uso</b>.</p>`);

  A.push(d.h2('val-rf-cu', 'Matriz de trazabilidad: requisitos funcionales y casos de uso'));
  A.push(`<p>La ${d.ref('tab-m-rfcu')} comprueba que cada requisito funcional está cubierto por al menos un caso de uso y que todo caso de uso responde a uno o más requisitos. Se cumple para los 17 requisitos (RF-01 a RF-14 de la ERS v2.0 y los propuestos RF-15 a RF-17) y para los 20 casos de uso. Sin caso de uso propio quedan los requisitos no funcionales y de documentación (RNF-01 a RNF-10), que se verifican en el ${d.ref('pru')}.</p>`);
  const filasRF = RF.map((r) => ({ id: r.id, texto: r.t, marcas: cuIds.map((c) => (r.cu.split(', ').includes(c) ? 1 : 0)) }));
  A.push(`<figure class="tabla compacta" id="tab-m-rfcu">${matriz(cuIds.map(corto), filasRF, { id: 'RF', texto: true })}<figcaption>Tabla ${d.tablas.length + 1}. Matriz de trazabilidad requisitos funcionales ↔ casos de uso (columnas: número de CU).</figcaption></figure>`);
  d.tablas.push({ id: 'tab-m-rfcu', n: d.tablas.length + 1, pie: 'Matriz de trazabilidad requisitos funcionales ↔ casos de uso (columnas: número de CU).' });
  d.nums.tab['tab-m-rfcu'] = d.tablas.length;

  A.push(d.h2('val-hu-cu', 'Matriz de trazabilidad: historias de usuario y casos de uso'));
  A.push(`<p>La ${d.ref('tab-m-hucu')} relaciona las 26 historias con los casos de uso. Cada historia funcional está cubierta por al menos un caso de uso; CU-06 se apoya, además, en CU-07, CU-08 y CU-09, que cubren HU-11, HU-08 y HU-12. Las historias sin caso de uso son: HU-22 (pendiente de la respuesta del cliente, Q11), HU-23 y HU-24 (requisitos no funcionales transversales: plataforma web y RGPD) y HU-25 y HU-26 (entregables de documentación).</p>`);
  const filasHU = HU.map((h) => ({ id: h.hu, texto: h.t, marcas: cuIds.map((c) => ((HU_CU[h.hu] ?? []).includes(c) ? 1 : 0)) }));
  const nHU = d.tablas.length + 1;
  A.push(`<figure class="tabla compacta" id="tab-m-hucu">${matriz(cuIds.map(corto), filasHU, { id: 'HU', texto: true })}<figcaption>Tabla ${nHU}. Matriz de trazabilidad historias de usuario ↔ casos de uso (columnas: número de CU).</figcaption></figure>`);
  d.tablas.push({ id: 'tab-m-hucu', n: nHU, pie: 'Matriz de trazabilidad historias de usuario ↔ casos de uso (columnas: número de CU).' });
  d.nums.tab['tab-m-hucu'] = nHU;

  A.push(d.h2('val-cu-clases', 'Matriz de trazabilidad: casos de uso y clases'));
  A.push(`<p>La ${d.ref('tab-m-cuclases')} comprueba que todo caso de uso tiene al menos una clase asociada (la que ejecuta o participa en su escenario) y que cada una de las 22 clases interviene en al menos un caso de uso. Las clases abstractas (<code>Usuario</code>, <code>Investigador</code>, <code>Informe</code>) figuran en los casos donde definen la operación utilizada; el resto se refleja en sus subclases.</p>`);
  const nombresClases = CLASES.map((c) => c.nombre);
  const filasCC = cuIds.map((c) => ({ id: c, marcas: nombresClases.map((k) => (CU_CLASES[c].includes(k) ? 1 : 0)) }));
  const nCC = d.tablas.length + 1;
  A.push(`<figure class="tabla compacta" id="tab-m-cuclases">${matriz(nombresClases, filasCC, { id: 'CU' })}<figcaption>Tabla ${nCC}. Matriz de trazabilidad casos de uso ↔ clases del sistema.</figcaption></figure>`);
  d.tablas.push({ id: 'tab-m-cuclases', n: nCC, pie: 'Matriz de trazabilidad casos de uso ↔ clases del sistema.' });
  d.nums.tab['tab-m-cuclases'] = nCC;

  A.push(d.h2('val-codigo', 'Trazabilidad hasta el código y las pruebas'));
  A.push(`<p>La ${d.ref('tab-codigo')} completa la cadena <i>caso de uso → clases → código → API → pantalla → pruebas</i>. Los identificadores PU remiten a las pruebas del ${d.ref('pru')}.</p>`);
  const R = rangoSuite;
  const pruebaDe = {
    'CU-01': `PU-05, ${R('SolicitudRegistro')}`, 'CU-02': 'PU-05', 'CU-03': 'PU-04, PU-06', 'CU-04': R('Catálogo: gestión'),
    'CU-05': `${R('Catálogo (RF-03')}`, 'CU-06': `${R('Reservas (RF-04')}, ${R('Reserva: antelación')}, ${R('Franja')}`, 'CU-07': 'PU-14, PU-33, PU-34', 'CU-08': 'PU-15',
    'CU-09': 'PU-13', 'CU-10': 'PU-16, PU-30, PU-32', 'CU-11': 'PU-15', 'CU-12': 'PU-20, PU-39, PU-40', 'CU-13': 'PU-21', 'CU-14': 'PU-19, PU-20', 'CU-15': 'PU-19, PU-38',
    'CU-16': 'PU-19, PU-41', 'CU-17': 'PU-19', 'CU-18': 'PU-24, PU-25', 'CU-19': 'PU-26, PU-42, PU-43', 'CU-20': 'PU-24, PU-23',
  };
  const api = {
    'CU-01': 'POST /registro', 'CU-02': 'GET /solicitudes · POST /solicitudes/:id/aprobar|rechazar', 'CU-03': 'GET /usuarios · PATCH /usuarios/:id/rol', 'CU-04': 'POST/PUT/DELETE /equipos · POST /zonas',
    'CU-05': 'GET /equipos · GET /equipos/:id', 'CU-06': 'POST /reservas', 'CU-07': 'POST /reservas (interno)', 'CU-08': 'POST /reservas (solicitarTecnico)', 'CU-09': 'respuesta 409 RESERVA_NO_CONCEDIDA',
    'CU-10': 'POST /reservas/:id/cancelar', 'CU-11': 'GET /supervision · POST /supervision/:id/asignar', 'CU-12': 'PATCH /equipos/:id/estado', 'CU-13': 'GET/POST /equipos/:id/revisiones',
    'CU-14': 'POST /averias', 'CU-15': 'POST /averias (interno)', 'CU-16': 'POST /averias/:id/resolver', 'CU-17': 'POST /averias/:id/resolver (interno) · GET /correo',
    'CU-18': 'GET /informes/uso', 'CU-19': 'POST /facturas/emitir · GET /facturas', 'CU-20': 'GET /informes/actividad',
  };
  const pantalla = {
    'CU-01': 'registro.js', 'CU-02': 'adminSolicitudes.js', 'CU-03': 'adminUsuarios.js', 'CU-04': 'adminEquipos.js', 'CU-05': 'catalogo.js · equipo.js', 'CU-06': 'equipo.js', 'CU-07': 'equipo.js', 'CU-08': 'equipo.js',
    'CU-09': 'equipo.js · misReservas.js', 'CU-10': 'misReservas.js', 'CU-11': 'supervision.js', 'CU-12': 'equipo.js', 'CU-13': 'equipo.js', 'CU-14': 'averias.js', 'CU-15': 'catalogo.js', 'CU-16': 'averias.js',
    'CU-17': 'adminCorreo.js · notificaciones.js', 'CU-18': 'facturacionUso.js', 'CU-19': 'facturacionFacturas.js', 'CU-20': 'facturacionActividad.js',
  };
  const servicio = {
    'CU-01': 'UsuariosService.registrarSolicitud', 'CU-02': 'UsuariosService.revisarSolicitud', 'CU-03': 'UsuariosService.asignarRol', 'CU-04': 'CatalogoService.crear/editar/retirarEquipo',
    'CU-05': 'CatalogoService.buscarEquipos', 'CU-06': 'ReservasService.reservarEquipo', 'CU-07': 'ReservasService (tienePrioridadSobre)', 'CU-08': 'ReservasService (SolicitudTecnico)', 'CU-09': 'ReservasService (marcarNoConcedida)',
    'CU-10': 'ReservasService.cancelarReserva', 'CU-11': 'ReservasService.reservasSupervision', 'CU-12': 'MantenimientoService.cambiarEstadoEquipo', 'CU-13': 'MantenimientoService.registrarRevision',
    'CU-14': 'MantenimientoService.registrarAveria', 'CU-15': 'Zona.bloquear', 'CU-16': 'MantenimientoService.resolverAveria', 'CU-17': 'ServicioCorreo.enviarAvisoReparacion',
    'CU-18': 'FacturacionService.informeUso', 'CU-19': 'FacturacionService.emitirFacturas', 'CU-20': 'FacturacionService.informeActividad',
  };
  A.push(d.tabla('tab-codigo', 'Trazabilidad de cada caso de uso hasta el código, la API, la pantalla y las pruebas.', ['CU', 'Servicio / método', 'Endpoint', 'Pantalla', 'Pruebas'],
    cuIds.map((c) => [`<b style="white-space:nowrap">${c}</b>`, `<code>${esc(servicio[c])}</code>`, `<code>${esc(api[c])}</code>`, `<code>${esc(pantalla[c])}</code>`, esc(pruebaDe[c])]), { anchos: ['8%', '26%', '28%', '19%', '19%'], compacta: true }));

  A.push(d.h2('val-resultado', 'Resultado de la validación y discrepancias resueltas'));
  A.push(`<p>Los 17 requisitos funcionales tienen al menos un caso de uso, los 20 casos de uso responden al menos a un requisito y a una historia, y las 22 clases intervienen en al menos un caso de uso. Durante la revisión de la trazabilidad se detectaron y corrigieron las siguientes discrepancias de nomenclatura, registradas como parte de la auditoría crítica (${d.ref('ia')}):</p><ul>
    <li><b>Doble significado de RF-15 y RF-16.</b> El documento de Especificaciones usa RF-15 (histórico) y RF-16 (notificaciones), mientras que la ERS v2.0 y el Entregable 4 usan RF-15 para la gestión del catálogo. Se unificó con RF-15 (catálogo), RF-16 (histórico) y RF-17 (notificaciones), y se propagó al código, al esquema SQL y a las pruebas.</li>
    <li><b>Facturas asociadas a RF-14.</b> En comentarios del código el caso de uso CU-19 citaba RF-14 (actividad mensual); la matriz de la ERS lo asocia a RF-13. Corregido.</li>
    <li><b>Numeración de apartados.</b> Los capítulos de este manual replican la numeración de las instrucciones de entrega (2 a 11).</li>
  </ul>`);

  A.push(d.h2('val-desviaciones', 'Desviaciones del diseño en la implementación'));
  A.push(`<p>La implementación respeta los nombres, relaciones y responsabilidades del diagrama de clases, con las siguientes ampliaciones y desviaciones justificadas (${d.ref('tab-desv')}).</p>`);
  A.push(d.tabla('tab-desv', 'Desviaciones y ampliaciones respecto al diseño de la Práctica 2.', ['Elemento', 'Desviación o ampliación', 'Justificación'], [
    ['Operaciones de los actores', '<code>Investigador.reservarEquipo()</code>, <code>Tecnico.registrarAveria()</code>… se realizan en <code>CICT</code> y en los servicios, no en las entidades.', 'Las entidades no deben acceder a la persistencia; las reglas de negocio sí residen en ellas.'],
    ['<code>SolicitudRegistro</code>', 'Almacena <code>contrasenaHash</code>.', 'Necesario para crear el <code>Usuario</code> al aprobar la solicitud.'],
    ['Atributos añadidos', '<code>Reserva.clienteId</code>, <code>Equipo.categoria/descripcion</code>, <code>ParteAveria.tecnicoId/zonaId/resueltoPor/notasResolucion</code>, <code>Cargo.facturaId/reservaId/horas/tarifaHora</code>, <code>Factura.clienteId</code>.', 'Imputación de facturación, trazabilidad de partes y cálculo de cargos.'],
    ['Tablas auxiliares', '<code>eventos</code>, <code>notificaciones</code> y <code>correos</code>.', 'RF-16, RF-17 y bandeja del <code>ServicioCorreo</code>.'],
    ['<code>UsuarioCICT</code>', 'Clase vacía que representa el rol pendiente.', 'Decisión de diseño sobre HU-22 (Q11).'],
    ['<code>generar()</code> de los informes', 'Recibe las reservas ya filtradas en lugar de consultarlas.', 'Mantener el dominio libre de acceso a datos.'],
    ['Clase <code>Franja</code>', 'Se implementa como clase con <code>solapaCon()</code> y <code>horas</code>.', 'El diseño la define como tipo estructurado; la clase encapsula su validación.'],
    ['Pasos 3–4 del diagrama 6.1', 'Adjuntar técnico y confirmar se resuelven en una sola petición.', 'Reducir viajes y evitar reservas a medio confirmar.'],
    ['Prioridad (RB-04)', 'Se sigue el diagrama de secuencia 6.1 (UCO desplaza), aunque CU-07 solo describe coincidencias.', 'Q1 abierta; configurable con <code>UCO_DESPLAZA</code>.'],
  ], { anchos: ['22%', '42%', '36%'], compacta: true }));
  return A.join('\n');
};
