// Catálogo de requisitos (estructura IEEE 830). Origen: S = solicitado por el cliente; I = inferido / propuesto [P].
// Numeración RF-01..RF-14 = ERS v2.0 (Entregables 1–4). RF-15..RF-17 son propuestas [P] del equipo.
// prio: MoSCoW (M = Must, S = Should, C = Could).

export const RF = [
  { id: 'RF-01', t: 'Registro y acceso', d: 'El investigador se registra solicitando acceso como institucional (UCO) o como empresa/institución externa. La solicitud queda pendiente y solo se activa la cuenta si el administrador la aprueba.', o: 'S', prio: 'M', hu: 'HU-01, HU-04, HU-05', cu: 'CU-01, CU-02', v: 'Prueba de API «registro: validación, duplicado y aprobación»' },
  { id: 'RF-02', t: 'Roles de usuario', d: 'Cada usuario tiene un rol (administrador, investigador UCO, investigador externo/empresa, técnico, facturación, usuario CICT) asignable y modificable por el administrador; cada usuario solo accede a las funciones de su rol.', o: 'S', prio: 'M', hu: 'HU-02, HU-22', cu: 'CU-03', v: 'Pruebas «Acceso y roles» (401/403, rol usuario CICT)' },
  { id: 'RF-03', t: 'Catálogo con ubicación y disponibilidad', d: 'Listado de equipos con su ubicación (Rabanales o edificio) y su disponibilidad en tiempo real. Un equipo con la zona bloqueada no aparece disponible aunque su estado sea «disponible».', o: 'S', prio: 'M', hu: 'HU-06', cu: 'CU-05', v: 'Prueba «muestra ubicación y disponibilidad; zona bloqueada no aparece disponible»' },
  { id: 'RF-04', t: 'Reserva de un equipo en una franja', d: 'El investigador reserva un equipo concreto en una franja horaria, solicitándola con 7 días de antelación como mínimo y sin solapar otra reserva; no se puede reservar un equipo bloqueado.', o: 'S', prio: 'M', hu: 'HU-07', cu: 'CU-06', v: 'Pruebas «Reservas» y «Reserva: antelación de 7 días»' },
  { id: 'RF-05', t: 'Solicitud de técnico en equipos supervisados', d: 'Si el equipo requiere supervisión, la reserva permite adjuntar la solicitud de un técnico de laboratorio; si no la requiere, la opción no existe. El técnico consulta las reservas con supervisión.', o: 'S', prio: 'S', hu: 'HU-08, HU-18', cu: 'CU-08, CU-11', v: 'Prueba «supervisión (CU-08)»' },
  { id: 'RF-06', t: 'Evitar solapamientos y prioridad UCO', d: 'Ante un conflicto de reserva en el mismo equipo y franja se aplica la prioridad: el usuario UCO prevalece sobre el externo, que es informado del motivo y puede elegir otra franja.', o: 'S', prio: 'M', hu: 'HU-07, HU-11, HU-12', cu: 'CU-06, CU-07, CU-09', v: 'Pruebas CU-09, CU-07 y «concurrencia»' },
  { id: 'RF-07', t: 'No cancelar con menos de 7 días', d: 'Una reserva solo se cancela si faltan 7 días o más para su inicio; con menos, el sistema no lo permite ni siquiera a un usuario UCO.', o: 'S', prio: 'M', hu: 'HU-09', cu: 'CU-10', v: 'Prueba «cancelación (CU-10)»' },
  { id: 'RF-08', t: 'Estado del equipo', d: 'Cada equipo tiene estado Disponible, En mantenimiento o Averiado; en mantenimiento se indica el periodo previsto.', o: 'S', prio: 'M', hu: 'HU-14', cu: 'CU-12', v: 'Pruebas «estado en mantenimiento exige periodo» y «Equipo y Zona»' },
  { id: 'RF-09', t: 'Revisiones periódicas', d: 'Los técnicos registran las revisiones periódicas de los equipos (fecha y resultado) y el historial es consultable por equipo.', o: 'S', prio: 'S', hu: 'HU-13', cu: 'CU-13', v: 'Prueba «revisiones periódicas»' },
  { id: 'RF-10', t: 'Parte de incidencia', d: 'Ante una avería, el técnico registra un parte de incidencia asociado al equipo, con fecha y descripción, que queda en el historial de incidencias.', o: 'S', prio: 'M', hu: 'HU-15', cu: 'CU-14', v: 'Prueba «ciclo completo de avería»' },
  { id: 'RF-11', t: 'Bloqueo y reapertura por avería', d: 'Al registrar el parte se bloquean las nuevas reservas de la zona donde está el equipo hasta que se recupere; al resolver el parte se levanta el bloqueo y se reabren las reservas.', o: 'S', prio: 'M', hu: 'HU-16, HU-17', cu: 'CU-14, CU-15, CU-16', v: 'Prueba «ciclo completo de avería»' },
  { id: 'RF-12', t: 'Aviso automático de equipo reparado', d: 'Cuando un instrumento se repara, el sistema lo comunica automáticamente por correo, indicando el equipo y que puede reservarse de nuevo.', o: 'S', prio: 'S', hu: 'HU-10', cu: 'CU-17', v: 'Prueba «ciclo completo de avería» (bandeja de correo)' },
  { id: 'RF-13', t: 'Informes mensuales de uso y facturas', d: 'Al cierre de mes, el responsable de facturación genera el informe de uso por departamento o cliente con los equipos utilizados y emite una factura por departamento o empresa con los cargos del mes.', o: 'S', prio: 'M', hu: 'HU-19, HU-20', cu: 'CU-18, CU-19', v: 'Pruebas «Facturación» (API y dominio)' },
  { id: 'RF-14', t: 'Informe de actividad mensual', d: 'Al finalizar el mes, el responsable de facturación genera un informe de actividad con una visión global del mes (reservas, incidencias y horas de uso).', o: 'I', prio: 'C', hu: 'HU-21', cu: 'CU-20', v: 'Prueba «informe de uso y de actividad del mes cerrado»' },
  { id: 'RF-15', t: 'Gestión del catálogo [P]', d: 'El administrador da de alta, edita y retira equipos indicando nombre, ubicación, área asociada y si requieren supervisión.', o: 'I', prio: 'S', hu: 'HU-03', cu: 'CU-04', v: 'Prueba «Catálogo: gestión por el administrador»' },
  { id: 'RF-16', t: 'Registro histórico por equipo [P]', d: 'El sistema conserva el histórico de reservas, cambios de estado e incidencias de cada equipo.', o: 'I', prio: 'C', hu: '—', cu: 'CU-06, CU-12, CU-14, CU-16', v: 'Prueba «ciclo completo de avería» (historial)' },
  { id: 'RF-17', t: 'Notificaciones al investigador [P]', d: 'El sistema notifica al investigador cuando su reserva se confirma, se rechaza o se ve afectada por una avería o un mantenimiento.', o: 'I', prio: 'S', hu: 'HU-12', cu: 'CU-06, CU-09, CU-14', v: 'Pruebas CU-09, CU-07 y «ciclo completo de avería»' },
];

export const RNF = [
  { id: 'RNF-01', cat: 'Rendimiento', t: 'Tiempo de búsqueda en catálogo', d: 'La búsqueda en el catálogo responde en 2 segundos como máximo.', m: '≤ 2000 ms con un catálogo de 2000 equipos (medido: < 400 ms)', o: 'S', ref: 'RD-01 / HU-06', v: 'Prueba RNF-01 (api.test.js)' },
  { id: 'RNF-02', cat: 'Seguridad', t: 'Autenticación y autorización por rol', d: 'Todo recurso de la API exige sesión válida y la función correspondiente a su rol; el rol se relee de la base de datos en cada petición.', m: '100 % de las rutas no públicas protegidas; 401 sin token y 403 sin permiso; token con caducidad de 8 h', o: 'S', ref: 'RNF-02 (Especificaciones) / AS-01', v: 'Pruebas «Acceso y roles»' },
  { id: 'RNF-03', cat: 'Protección de datos (RGPD)', t: 'Tratamiento seguro de datos personales', d: 'Las contraseñas se almacenan cifradas, el hash nunca sale del servidor, los investigadores no ven datos personales de otros y el frontend no realiza peticiones a terceros.', m: 'bcrypt con coste 10; 0 campos de contraseña en respuestas; 0 recursos externos; RLS activo en las 14 tablas', o: 'S', ref: 'AS-01 / HU-24', v: 'Pruebas «login correcto … sin hash»; revisión de esquema SQL' },
  { id: 'RNF-04', cat: 'Portabilidad', t: 'Acceso desde navegador web', d: 'La plataforma funciona desde un navegador moderno sin instalar software adicional.', m: 'Verificada en Chrome 159 (Chromium); estándares ES2022 y CSS3 sin prefijos', o: 'S', ref: 'RI-01 / HU-23', v: 'Capturas del manual de usuario (ejecución real)' },
  { id: 'RNF-05', cat: 'Integridad', t: 'Ausencia de solapamientos', d: 'No pueden coexistir dos reservas confirmadas del mismo equipo en franjas que se solapan, ni siquiera ante peticiones simultáneas.', m: '0 solapamientos en la prueba de concurrencia (2 peticiones simultáneas → 1 × 201 y 1 × 409); restricción EXCLUDE en la base de datos', o: 'I', ref: 'RF-06', v: 'Prueba «concurrencia»' },
  { id: 'RNF-06', cat: 'Mantenibilidad', t: 'Arquitectura por capas y trazabilidad', d: 'El código separa presentación, API, servicios, dominio y persistencia; cada caso de uso tiene al menos una prueba automática.', m: '20/20 casos de uso con prueba; 47 pruebas automáticas; 5 servicios + 1 fachada', o: 'I', ref: '—', v: 'Matriz de trazabilidad (§7)' },
  { id: 'RNF-07', cat: 'Portabilidad de datos', t: 'Persistencia desacoplada', d: 'La lógica de negocio solo depende de un contrato de almacén; se dispone de implementaciones en memoria y PostgreSQL (Supabase) intercambiables por configuración.', m: '2 implementaciones; las 47 pruebas pasan con ambas', o: 'I', ref: '—', v: 'Ejecución de la batería con `TEST_PG`' },
  { id: 'RNF-08', cat: 'Documentación', t: 'Manual de usuario', d: 'Se entrega un manual de usuario que explica las funciones principales de cada rol.', m: '1 manual PDF con capturas de las 6 funciones principales por rol', o: 'S', ref: 'OT-01 / HU-25', v: 'Entregable «Manual de Usuario»' },
  { id: 'RNF-09', cat: 'Documentación', t: 'Vídeo guía', d: 'Se entrega un vídeo que muestra el flujo básico: registro, consulta del catálogo y reserva.', m: 'Duración 3–6 min, ≥ 720p, con cámara superpuesta', o: 'S', ref: 'OT-02 / HU-26', v: 'Entregable «Vídeo tutorial»' },
  { id: 'RNF-10', cat: 'Usabilidad y accesibilidad', t: 'Interfaz comprensible y accesible', d: 'Formularios con etiquetas asociadas, foco visible, navegación por teclado, mensajes de error en lenguaje claro y diseño adaptable.', m: 'Todos los campos con `label`; foco visible; mensajes de error con causa y acción', o: 'I', ref: '—', v: 'Inspección de la interfaz (§8.4)' },
];

export const RI = [
  { id: 'RI-01', e: 'Usuario', d: 'Identificador, nombre, apellidos, correo (único), contraseña cifrada, rol, estado activo, teléfono, cliente asociado.', o: 'S' },
  { id: 'RI-02', e: 'Solicitud de registro', d: 'Datos del solicitante, tipo de acceso (institucional/empresa), departamento o entidad, CIF, estado (pendiente, aprobada, rechazada), fecha y resolución.', o: 'S' },
  { id: 'RI-03', e: 'Cliente', d: 'Departamento UCO, institución externa o empresa a la que se imputa y factura el uso: nombre, tipo, CIF.', o: 'S' },
  { id: 'RI-04', e: 'Zona', d: 'Laboratorio, sala o dispositivo bloqueable: nombre y estado de bloqueo.', o: 'S' },
  { id: 'RI-05', e: 'Equipo', d: 'Nombre, categoría, descripción, ubicación, zona, estado, requiere supervisión, periodo de mantenimiento, retirado.', o: 'S' },
  { id: 'RI-06', e: 'Reserva', d: 'Equipo, investigador, cliente imputado, franja (inicio y fin), fecha de solicitud, estado (confirmada, cancelada, no concedida) y motivo.', o: 'S' },
  { id: 'RI-07', e: 'Solicitud de técnico', d: 'Reserva a la que pertenece, fecha, estado (pendiente, asignada) y técnico asignado.', o: 'S' },
  { id: 'RI-08', e: 'Revisión', d: 'Equipo, técnico, fecha y resultado de la revisión periódica.', o: 'S' },
  { id: 'RI-09', e: 'Parte de avería', d: 'Equipo, zona afectada, técnico, fecha, descripción, estado, fecha y notas de resolución.', o: 'S' },
  { id: 'RI-10', e: 'Cargo y factura', d: 'Cargo: reserva, concepto, horas, tarifa/hora, importe y periodo. Factura: número, cliente, mes, año, fecha de emisión y total.', o: 'S' },
  { id: 'RI-11', e: 'Evento, notificación y correo', d: 'Histórico por equipo (RF-16), avisos internos al investigador (RF-17) y bandeja de salida de correo (RF-12).', o: 'I' },
];

export const RB = [
  { id: 'RB-01', d: 'Una reserva se solicita con una antelación mínima de 7 días respecto a su inicio (exactamente 7 días se admite).', o: 'S', ref: 'HU-07, RF-04', q: 'Interpretación a confirmar (Q8)' },
  { id: 'RB-02', d: 'Una reserva solo puede cancelarse si faltan 7 días o más para su inicio; la prioridad UCO no exime de esta regla.', o: 'S', ref: 'HU-09, HU-11, RF-07', q: '—' },
  { id: 'RB-03', d: 'En un conflicto de franja, el usuario UCO (prioridad 2) prevalece sobre el externo (prioridad 1); entre usuarios del mismo tipo prevalece quien reservó antes.', o: 'S', ref: 'HU-11, RF-06', q: 'Q1' },
  { id: 'RB-04', d: 'Una solicitud UCO desplaza a una reserva externa confirmada que se solape, salvo que esta empiece en menos de 7 días; la reserva desplazada queda «no concedida» y su titular es notificado.', o: 'I', ref: 'Diagrama de secuencia 6.1', q: 'Q1/Q8 — configurable (`UCO_DESPLAZA`)' },
  { id: 'RB-05', d: 'No se admite reservar un equipo averiado, en mantenimiento durante la franja, retirado o cuya zona esté bloqueada.', o: 'S', ref: 'HU-07, HU-16', q: '—' },
  { id: 'RB-06', d: 'Registrar un parte de avería pone el equipo en «averiado» y bloquea las nuevas reservas de la zona afectada; las reservas ya confirmadas no se cancelan, pero se avisa a sus titulares.', o: 'S', ref: 'HU-15, HU-16, RF-11', q: 'Alcance de la zona y reservas existentes (Q3)' },
  { id: 'RB-07', d: 'Un equipo solo puede tener un parte de avería abierto y no puede volver a «disponible» mientras lo tenga; la zona se desbloquea solo si no quedan partes abiertos sobre ella.', o: 'I', ref: 'HU-17', q: 'Poner «averiado» desde CU-12 sin parte: abierto' },
  { id: 'RB-08', d: 'Poner un equipo «en mantenimiento» exige un periodo previsto (inicio y fin, ambos inclusive); solo se bloquean las franjas que lo solapan.', o: 'S', ref: 'HU-14, RF-08', q: '—' },
  { id: 'RB-09', d: 'La opción de solicitar técnico solo existe en equipos que requieren supervisión; es voluntaria.', o: 'S', ref: 'HU-08', q: 'Qué equipos requieren supervisión (Q2)' },
  { id: 'RB-10', d: 'El aviso de equipo reparado se envía automáticamente por correo a todos los investigadores activos.', o: 'I', ref: 'HU-10, HU-17', q: 'Destinatarios (Q7)' },
  { id: 'RB-11', d: 'Los informes de uso, el informe de actividad y las facturas solo se generan para meses ya finalizados.', o: 'S', ref: 'HU-19, HU-20, HU-21', q: '—' },
  { id: 'RB-12', d: 'Una reserva confirmada y finalizada se factura una sola vez; el importe es horas × tarifa/hora del tipo de cliente (UCO 20 €, institución externa 40 €, empresa 60 €).', o: 'I', ref: 'HU-20, RF-13', q: 'Tarifas (Q4)' },
  { id: 'RB-13', d: 'Una cuenta solo se activa si el administrador aprueba la solicitud; el acceso institucional exige correo del dominio uco.es.', o: 'S', ref: 'HU-01, HU-04, HU-05', q: 'Criterios de aprobación (Q7)' },
  { id: 'RB-14', d: 'Un investigador debe estar asociado a un departamento o empresa (cliente) para poder reservar y ser facturado.', o: 'I', ref: 'RF-13', q: '—' },
  { id: 'RB-15', d: 'El administrador no puede modificar su propio rol; un equipo con reservas confirmadas pendientes no puede retirarse del catálogo.', o: 'I', ref: 'HU-02, HU-03', q: '—' },
  { id: 'RB-16', d: 'El rol «usuario CICT» solo puede consultar el catálogo hasta que se definan sus funciones.', o: 'I', ref: 'HU-22', q: 'Q11' },
];

// Equivalencia entre la numeración del documento de Especificaciones del cliente y la ERS v2.0.
export const EQUIV_RF = [
  ['RF-01', 'RF-01', 'Registro y acceso'], ['RF-02 [P]', 'RF-01 (CU-02)', 'Validación de las solicitudes de acceso'],
  ['RF-03, RF-04', 'RF-03', 'Catálogo, ubicación y disponibilidad'], ['RF-05', 'RF-04', 'Reserva en franja horaria'],
  ['RF-06', 'RF-05', 'Supervisión / solicitud de técnico'], ['RF-07', 'RF-06', 'Conflictos y prioridad UCO'],
  ['—', 'RF-07', 'Cancelación con 7 días (surge de HU-09)'], ['RF-08', 'RF-08', 'Estado del equipo'],
  ['RF-09', 'RF-09', 'Revisiones'], ['RF-10', 'RF-10', 'Parte de incidencia'], ['RF-11, RF-12', 'RF-11, RF-12', 'Bloqueo y reapertura; aviso de reparación'],
  ['RF-13, RF-14', 'RF-13', 'Informe mensual y facturas'], ['—', 'RF-14', 'Informe de actividad mensual (surge de HU-21)'],
  ['—', 'RF-02', 'Roles de usuario (sección 2 de las especificaciones)'], ['—', 'RF-15 [P]', 'Gestión del catálogo (HU-03)'],
  ['RF-15 [P]', 'RF-16 [P]', 'Registro histórico por equipo'], ['RF-16 [P]', 'RF-17 [P]', 'Notificaciones al investigador'],
];

export const EQUIV_OTROS = [
  ['RI-01 (plataforma web)', 'RNF-04'], ['RD-01 (búsqueda < 2 s)', 'RNF-01'], ['AS-01 (RGPD y seguridad)', 'RNF-02, RNF-03'],
  ['OT-01 (manual de usuario)', 'RNF-08'], ['OT-02 (vídeo guía)', 'RNF-09'],
];
