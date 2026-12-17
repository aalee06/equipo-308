import { esc, svg } from '../lib.mjs';
import { CLASES, ENUMS, RELACIONES } from '../datos/clases.mjs';

const visTxt = (v) => v;

export default (d) => {
  const A = [];
  A.push(d.h1('dis', 'Diseño del sistema'));
  A.push(`<p>El diseño parte de los casos de uso y de los requisitos y se organiza en dos vistas: la <b>estructural</b> (clases, relaciones y persistencia) y la del <b>comportamiento</b> (diagramas de secuencia). Se ha seguido el orden recomendado en la asignatura: validación de requisitos frente a casos de uso, identificación de conceptos y relaciones, definición de atributos y operaciones, validación de casos de uso frente a clases y, por último, secuencias a partir de los escenarios.</p>`);

  // ------------------------------------------------------------------------------------------ 6.1
  A.push(d.h2('dis-estructural', 'Diseño estructural'));
  A.push(d.h3('dis-criterios', 'Criterios de diseño'));
  A.push(`<p>Las decisiones principales del modelo de clases son las siguientes.</p><ul>
    <li><b>Clase de control <code>CICT</code>.</b> Representa al centro y recibe las peticiones de los actores, coordinando al resto de clases. Es la línea de vida que recibe el primer mensaje en los diagramas de secuencia (patrón Fachada [8]).</li>
    <li><b>Jerarquía de usuarios.</b> <code>Usuario</code> es abstracta y se especializa en <code>Administrador</code>, <code>Investigador</code> (abstracta), <code>Tecnico</code> y <code>ResponsableFacturacion</code>. <code>Investigador</code> se especializa en <code>InvestigadorUCO</code> e <code>InvestigadorExterno</code>, que implementan <code>getPrioridad()</code> con valores distintos (2 y 1): la regla «UCO prevalece sobre externo» (RF-06) no depende de condicionales sobre el tipo de usuario (polimorfismo).</li>
    <li><b><code>SolicitudRegistro</code> separada de <code>Usuario</code>.</b> Una persona sin cuenta no es un usuario hasta que el administrador aprueba su solicitud; al aprobarla se crea el usuario.</li>
    <li><b><code>Zona</code>.</b> Modela el área o dispositivo cuyo bloqueo impide nuevas reservas (RF-11). Un equipo pertenece a una zona y el parte de avería afecta a una zona.</li>
    <li><b><code>Reserva</code> y <code>SolicitudTecnico</code>.</b> La solicitud de técnico es parte de la reserva (composición) y puede asignarse a un técnico, lo que habilita CU-11.</li>
    <li><b>Facturación.</b> El uso genera <code>Cargo</code>; una <code>Factura</code> agrupa los cargos de un <code>Cliente</code> en un mes. Los informes (<code>Informe</code>, abstracta) se especializan en uso y actividad (método plantilla <code>generar()</code>).</li>
    <li><b>Tipos enumerados.</b> Los estados y tipos se definen como enumeraciones porque no tienen comportamiento propio.</li>
  </ul>`);

  A.push(d.h3('dis-arq', 'Arquitectura lógica'));
  A.push(`<p>La ${d.ref('fig-arq')} muestra la arquitectura en seis capas del sistema implementado. Cada capa solo depende de la inmediatamente inferior; el dominio (las 22 clases UML) no conoce la persistencia ni el protocolo HTTP.</p>`);
  A.push(d.figura('fig-arq', 'Arquitectura en capas de SG-CICT.', svg('arquitectura'), { ancho: 96 }));

  A.push(d.h3('dis-clases', 'Diagrama de clases'));
  A.push(`<p>La ${d.ref('fig-clases-general')} presenta la vista general del diagrama de clases con sus 22 clases, relaciones y cardinalidades; las figuras siguientes muestran el detalle, con visibilidades (<code>+</code> público, <code>-</code> privado), tipos y operaciones, por bloques funcionales: usuarios y registro (${d.ref('fig-clases-usuarios')}), equipos, reservas y averías (${d.ref('fig-clases-equipos')}) y facturación e informes (${d.ref('fig-clases-fact')}). Los nombres se escriben sin tildes ni eñes para trasladarse directamente al código.</p>`);
  A.push(d.figura('fig-clases-general', 'Diagrama de clases UML de SG-CICT (vista general).', svg('clases-general'), { ancho: 100 }));
  A.push(d.figura('fig-clases-usuarios', 'Diagrama de clases: usuarios, solicitudes de registro y clientes.', svg('clases-usuarios'), { ancho: 100 }));
  A.push(d.figura('fig-clases-equipos', 'Diagrama de clases: equipos, reservas, revisiones y averías.', svg('clases-equipos'), { ancho: 86 }));
  A.push(d.figura('fig-clases-fact', 'Diagrama de clases: facturación e informes.', svg('clases-facturacion'), { ancho: 100 }));

  A.push(d.h3('dis-relaciones', 'Relaciones entre clases y tipos enumerados'));
  A.push(`<p>La ${d.ref('tab-rel')} recoge todas las relaciones con su tipo, etiqueta y cardinalidades (en herencia, el origen es la subclase; en composición y agregación, el origen es el «todo»; la dependencia indica que el origen usa o crea al destino). La ${d.ref('tab-enum')} define los tipos enumerados.</p>`);
  A.push(d.tabla('tab-rel', 'Relaciones entre clases.', ['Origen', 'Relación', 'Destino', 'Etiqueta', 'Mult. origen', 'Mult. destino'],
    RELACIONES.map(([o, t, de, l, mo, md]) => [o, t, de, l ?? '—', mo ?? '—', md ?? '—']), { anchos: ['22%', '13%', '22%', '15%', '14%', '14%'], compacta: true }));
  A.push(d.tabla('tab-enum', 'Tipos enumerados.', ['Tipo', 'Valores'], ENUMS.map(([t, v]) => [`<b>${esc(t)}</b>`, esc(v)]), { anchos: ['26%', '74%'], compacta: true }));

  A.push(d.h3('dis-espec', 'Especificación tabular de las clases'));
  A.push(`<p>Las tablas siguientes especifican cada clase con la plantilla de la asignatura: nombre, descripción, atributos (visibilidad, nombre, tipo y descripción) y operaciones (visibilidad, firma, tipo devuelto y descripción). La última columna del encabezado indica el archivo del código donde la clase está implementada.</p>`);
  for (const c of CLASES) {
    A.push(`<div class="cl"><table>
      <tr><th style="width:12%">Clase</th><th colspan="3">${esc(c.nombre)}${c.abstracta ? ' (clase abstracta)' : ''}${c.hereda ? ` — hereda de ${esc(c.hereda)}` : ''} <span style="float:right;font-weight:normal" class="mono">${esc(c.archivo)}</span></th></tr>
      <tr><td colspan="4" class="desc">${esc(c.desc)}</td></tr>
      <tr><th colspan="4">Atributos</th></tr>
      ${c.atributos.length ? c.atributos.map(([v, n, t, de]) => `<tr><td class="c">${visTxt(v)}</td><td>${esc(n)}</td><td>${esc(t)}</td><td>${esc(de)}</td></tr>`).join('') : '<tr><td colspan="4">Sin atributos propios.</td></tr>'}
      <tr><th colspan="4">Operaciones</th></tr>
      ${c.ops.map(([v, f, r, de]) => `<tr><td class="c">${visTxt(v)}</td><td>${esc(f)}</td><td>${esc(r)}</td><td>${esc(de)}</td></tr>`).join('')}
    </table></div>`);
  }

  A.push(d.h3('dis-estados', 'Diagramas de estados'));
  A.push(`<p>Los estados de las tres entidades con ciclo de vida relevante se modelan en la ${d.ref('fig-est-equipo')}, la ${d.ref('fig-est-reserva')} y la ${d.ref('fig-est-sol')}.</p>`);
  A.push(d.figura('fig-est-equipo', 'Diagrama de estados de Equipo (RF-08, RF-11).', svg('estados-equipo'), { ancho: 82 }));
  A.push(d.figura('fig-est-reserva', 'Diagrama de estados de Reserva.', svg('estados-reserva'), { ancho: 72 }));
  A.push(d.figura('fig-est-sol', 'Diagrama de estados de SolicitudRegistro.', svg('estados-solicitud'), { ancho: 66 }));

  A.push(d.h3('dis-persistencia', 'Diseño de la persistencia'));
  A.push(`<p>El modelo de clases se transforma en un esquema relacional en PostgreSQL (Supabase) de 14 tablas, representado en la ${d.ref('fig-er')}. Las jerarquías de usuarios se aplanan en una única tabla <code>usuarios</code> con la columna <code>rol</code> (decisión de diseño admitida: el rol decide los permisos y la subclase, el comportamiento; la fábrica <code>Usuario.desde()</code> reconstruye la subclase adecuada). Los tipos enumerados se convierten en tipos <code>ENUM</code> de PostgreSQL y las composiciones en claves ajenas únicas (<code>solicitudes_tecnico.reserva_id</code>) o con borrado en cascada.</p>`);
  A.push(d.figura('fig-er', 'Modelo entidad–relación de la base de datos (14 tablas).', svg('er'), { ancho: 100 }));
  A.push(`<p>La integridad del dominio se refuerza en la propia base de datos (${d.ref('tab-restr')}).</p>`);
  A.push(d.tabla('tab-restr', 'Restricciones de integridad definidas en el esquema SQL.', ['Restricción', 'Tabla', 'Regla de negocio que garantiza'], [
    ['<code>sin_solapamiento</code> (EXCLUDE gist)', 'reservas', 'RB-03 / RNF-05: no pueden coexistir dos reservas CONFIRMADAS del mismo equipo en franjas que se solapan, aunque lleguen peticiones simultáneas.'],
    ['<code>franja_valida</code> (CHECK)', 'reservas', 'La hora de fin es posterior a la de inicio.'],
    ['<code>periodo_mantenimiento</code> (CHECK)', 'equipos', 'RB-08: un equipo en mantenimiento tiene periodo con fin ≥ inicio.'],
    ['<code>parte_abierto_equipo_uq</code> (índice único parcial)', 'partes_averia', 'RB-07: un solo parte ABIERTO por equipo.'],
    ['<code>solicitudes_email_viva_uq</code> (índice único parcial)', 'solicitudes_registro', 'CU-01 ext. 3b: una sola solicitud pendiente o aprobada por correo.'],
    ['<code>investigador_con_cliente</code> (CHECK)', 'usuarios', 'RB-14: un investigador está asociado a un cliente.'],
    ['<code>cargos.reserva_id</code> UNIQUE', 'cargos', 'RB-12: una reserva se factura una sola vez.'],
    ['<code>cif_segun_tipo</code> (CHECK)', 'clientes', 'Las instituciones externas y empresas tienen identificación fiscal; los departamentos UCO, no.'],
    ['RLS activado sin políticas públicas', '14 tablas', 'RNF-03: la API pública de Supabase (<code>anon</code>, <code>authenticated</code>) no puede leer ni escribir; el único cliente es el backend.'],
  ], { anchos: ['30%', '15%', '55%'], compacta: true }));

  // ------------------------------------------------------------------------------------------ 6.2
  A.push(d.h2('dis-comportamiento', 'Diseño del comportamiento'));
  A.push(`<p>Se han elaborado cuatro diagramas de secuencia UML de diseño, uno por cada flujo clave del cliente (reserva, avería, reparación y fin de mes), más uno de implementación, por encima del mínimo exigido (un diagrama por componente del grupo, es decir, tres) y alineados con las clases reales del modelo. Siguen los pasos de la asignatura: se identifican los participantes (el actor inicia la secuencia y las clases responsables realizan las acciones), se extraen los mensajes del escenario principal, se estudian los escenarios alternativos con bloques <i>alt</i>, <i>opt</i> y <i>loop</i> y se añaden los parámetros principales. Los mensajes van numerados con la notación decimal de la asignatura. La ${d.ref('tab-secuencias')} resume su alcance.</p>`);
  A.push(d.tabla('tab-secuencias', 'Diagramas de secuencia, casos de uso y requisitos que cubren.', ['Diagrama', 'Flujo', 'Casos de uso', 'Requisitos'], [
    [d.ref('fig-sec-reserva'), 'Reservar un equipo', 'CU-06, CU-07, CU-08, CU-09', 'RF-04, RF-05, RF-06'],
    [d.ref('fig-sec-averia'), 'Registrar una avería', 'CU-14, CU-15', 'RF-10, RF-11'],
    [d.ref('fig-sec-repar'), 'Resolver una avería y avisar por correo', 'CU-16, CU-17', 'RF-11, RF-12'],
    [d.ref('fig-sec-fact'), 'Emitir las facturas del mes', 'CU-19', 'RF-13'],
    [d.ref('fig-sec-http'), 'Reservar: recorrido real por las capas del código', 'CU-06', 'RF-04, RNF-02, RNF-05'],
  ], { anchos: ['16%', '40%', '26%', '18%'] }));

  A.push(d.h3('dis-sec-reserva', 'Reservar un equipo'));
  A.push(`<p>El investigador solicita una reserva a <code>CICT</code>, que crea la reserva y comprueba, por este orden, la antelación de 7 días, que el equipo no esté bloqueado y si la franja se solapa con otra reserva. Si hay solapamiento se compara la prioridad de ambos usuarios (CU-07). Si prevalece la reserva ya existente, la solicitud queda «no concedida» y se informa al usuario externo (CU-09); si prevalece la nueva, la existente pasa a «no concedida». Si el equipo requiere supervisión, el investigador puede adjuntar la solicitud de técnico, que es opcional (CU-08). La ${d.ref('fig-sec-reserva')} muestra el diagrama.</p>`);
  A.push(d.figura('fig-sec-reserva', 'Diagrama de secuencia: reservar un equipo (CU-06, CU-07, CU-08, CU-09).', svg('secuencia-reserva'), { ancho: 100 }));
  A.push(`<p><b>Correspondencia con el código.</b> Los mensajes 1.1–1.2 se implementan en <code>Reserva.cumpleAntelacion()</code>; el 1.3 en <code>Equipo.motivoNoDisponible()</code> y <code>Zona.estaBloqueada()</code>; el 1.4 en <code>Equipo.getReservaSolapada()</code>; los 1.5–1.7 en <code>Reserva.tienePrioridadSobre()</code> y <code>marcarNoConcedida()</code>; y los pasos 3–4 se agrupan en una sola petición (<code>solicitarTecnico</code>) para reducir viajes al servidor. Todo ello se ejecuta bajo un cerrojo por equipo en <code>ReservasService.reservarEquipo()</code>.</p>`);

  A.push(d.h3('dis-sec-averia', 'Registrar una avería'));
  A.push(`<p>El técnico registra el parte de incidencia. El sistema lo crea, deja constancia en el historial de incidencias, marca el equipo como averiado (flujo «Avería» del cliente) y bloquea la zona afectada para que no admita nuevas reservas (CU-15, <i>include</i>). Si faltan datos obligatorios, el sistema informa del error y no registra el parte (extensión 3a). La ${d.ref('fig-sec-averia')} recoge el escenario.</p>`);
  A.push(d.figura('fig-sec-averia', 'Diagrama de secuencia: registrar una avería (CU-14, CU-15).', svg('secuencia-averia'), { ancho: 90 }));

  A.push(d.h3('dis-sec-repar', 'Resolver una avería y avisar por correo'));
  A.push(`<p>El técnico marca el parte como resuelto. El sistema registra la resolución, levanta el bloqueo de la zona, devuelve el equipo a disponible y dispara el aviso automático por correo (CU-17, <i>include</i>), que el servicio de correo envía a cada destinatario. La ${d.ref('fig-sec-repar')} muestra el diagrama. En la implementación, la zona solo se reabre si no queda otro parte abierto sobre ella (RB-07).</p>`);
  A.push(d.figura('fig-sec-repar', 'Diagrama de secuencia: resolver una avería y notificar (CU-16, CU-17).', svg('secuencia-reparacion'), { ancho: 96 }));

  A.push(d.h3('dis-sec-fact', 'Emitir las facturas del mes'));
  A.push(`<p>El responsable de facturación elige el mes. El sistema obtiene los clientes con cargos, genera una factura por cada uno con sus cargos del mes y muestra las facturas emitidas. Si no hay cargos se informa y termina el caso de uso (extensión 3b); un departamento o empresa sin cargos no genera factura (extensión 3a). La ${d.ref('fig-sec-fact')} lo representa.</p>`);
  A.push(d.figura('fig-sec-fact', 'Diagrama de secuencia: emitir las facturas del mes (CU-19).', svg('secuencia-facturas'), { ancho: 88 }));

  A.push(d.h3('dis-sec-http', 'Recorrido real de una petición por las capas'));
  A.push(`<p>Para garantizar que los diagramas de diseño se corresponden con el sistema construido, la ${d.ref('fig-sec-http')} muestra el recorrido de una reserva desde el navegador hasta PostgreSQL, indicando los módulos del código que intervienen en cada paso.</p>`);
  A.push(d.figura('fig-sec-http', 'Diagrama de secuencia de implementación: POST /api/reservas a través de las capas.', svg('secuencia-http'), { ancho: 100 }));
  return A.join('\n');
};
