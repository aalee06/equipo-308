// Especificación de las 22 clases del diagrama de clases (Práctica 2, §4.5) + archivo de implementación.
// atributos: [visibilidad, nombre, tipo, descripción]   operaciones: [visibilidad, firma, retorno, descripción]
const A = (n, t, d, v = '-') => [v, n, t, d];
const O = (f, r, d, v = '+') => [v, f, r, d];

export const CLASES = [
  {
    nombre: 'CICT', archivo: 'backend/src/services/cict.js',
    desc: 'Clase de control del sistema. Representa al Centro y coordina las operaciones (identificación, reservas, averías, facturación). Es el punto de entrada de los mensajes de los diagramas de secuencia.',
    atributos: [A('nombre', 'String', 'Nombre del centro.'), A('ubicacion', 'String', 'Campus o edificio principal (Rabanales).')],
    ops: [
      O('identificarUsuario(email, contrasena)', 'Usuario', 'Autentica al usuario y devuelve su perfil según el rol.'),
      O('registrarSolicitud(datos, tipoAcceso)', 'SolicitudRegistro', 'Valida y registra una solicitud de acceso en estado pendiente (CU-01).'),
      O('buscarEquipos(filtro)', 'List<Equipo>', 'Devuelve el catálogo filtrado con ubicación y disponibilidad (CU-05).'),
      O('reservarEquipo(inv, equipo, franja)', 'Reserva', 'Crea la reserva aplicando antelación, bloqueo y prioridad (CU-06, CU-07).'),
      O('registrarAveria(tec, equipo, fecha, desc, zona)', 'ParteAveria', 'Registra el parte, marca el equipo averiado y bloquea la zona (CU-14, CU-15).'),
      O('resolverAveria(parte)', 'void', 'Cierra el parte, desbloquea la zona y avisa por correo (CU-16, CU-17).'),
      O('emitirFacturas(mes, anio)', 'List<Factura>', 'Genera una factura por cliente con sus cargos del mes (CU-19).'),
    ],
  },
  {
    nombre: 'Usuario', abstracta: true, archivo: 'backend/src/domain/usuario.js',
    desc: 'Clase abstracta con los datos comunes de las personas que acceden al sistema. Sus subclases concretan las funciones de cada rol.',
    atributos: [
      A('id', 'int', 'Identificador único del usuario.'), A('nombre', 'String', 'Nombre.'), A('apellidos', 'String', 'Apellidos.'),
      A('email', 'String', 'Correo electrónico, usado también para el acceso.'), A('contrasenaHash', 'String', 'Contraseña almacenada cifrada (AS-01, RGPD).'),
      A('rol', 'Rol', 'Rol asignado por el administrador (CU-03).'), A('activo', 'boolean', 'Indica si la cuenta está activa.'),
    ],
    ops: [
      O('autenticar(contrasena)', 'boolean', 'Comprueba las credenciales.'),
      O('tienePermiso(funcion)', 'boolean', 'Indica si el rol permite la función solicitada.'),
      O('cambiarRol(rol)', 'void', 'Modifica el rol del usuario.'),
    ],
  },
  {
    nombre: 'Administrador', hereda: 'Usuario', archivo: 'backend/src/domain/usuario.js',
    desc: 'Gestiona solicitudes de acceso, roles de usuario y catálogo de equipos.',
    atributos: [],
    ops: [
      O('revisarSolicitud(sol, aprobar)', 'void', 'Aprueba o rechaza una solicitud de registro (CU-02).'),
      O('asignarRol(usuario, rol)', 'void', 'Asigna o modifica el rol de un usuario (CU-03).'),
      O('crearEquipo(datos)', 'Equipo', 'Da de alta un equipo en el catálogo (CU-04).'),
      O('editarEquipo(equipo, datos)', 'void', 'Modifica los datos de un equipo (CU-04).'),
      O('retirarEquipo(equipo)', 'void', 'Retira un equipo del catálogo (CU-04).'),
    ],
  },
  {
    nombre: 'Investigador', abstracta: true, hereda: 'Usuario', archivo: 'backend/src/domain/usuario.js',
    desc: 'Clase abstracta de los usuarios que consultan el catálogo y reservan equipos. Define la prioridad como operación abstracta que concretan UCO y externo.',
    atributos: [A('telefono', 'String', 'Teléfono de contacto.')],
    ops: [
      O('consultarCatalogo(filtro)', 'List<Equipo>', 'Consulta equipos con ubicación y disponibilidad (CU-05).'),
      O('reservarEquipo(equipo, franja)', 'Reserva', 'Solicita una reserva (CU-06).'),
      O('adjuntarSolicitudTecnico(reserva)', 'SolicitudTecnico', 'Adjunta la solicitud de técnico en equipos supervisados (CU-08).'),
      O('cancelarReserva(reserva)', 'void', 'Cancela una reserva propia con 7 días o más (CU-10).'),
      O('consultarMisReservas()', 'List<Reserva>', 'Lista las reservas vigentes del investigador.'),
      O('getPrioridad()', 'int', 'Operación abstracta: prioridad en conflictos (UCO > externo).'),
    ],
  },
  {
    nombre: 'InvestigadorUCO', hereda: 'Investigador', archivo: 'backend/src/domain/usuario.js',
    desc: 'Investigador de la Universidad de Córdoba con acceso institucional. Tiene prioridad superior en los conflictos de reserva.',
    atributos: [A('codigoUCO', 'String', 'Identificador institucional en la UCO.')],
    ops: [O('getPrioridad()', 'int', 'Devuelve la prioridad alta (2).')],
  },
  {
    nombre: 'InvestigadorExterno', hereda: 'Investigador', archivo: 'backend/src/domain/usuario.js',
    desc: 'Persona externa o empresa con acceso solicitado como institución externa o empresa. Cede ante un usuario UCO.',
    atributos: [A('tipoAcceso', 'TipoAcceso', 'Institución externa o empresa.'), A('entidad', 'String', 'Nombre de la institución o empresa.')],
    ops: [
      O('getPrioridad()', 'int', 'Devuelve la prioridad baja (1).'),
      O('elegirOtraFranja(reserva, franja)', 'Reserva', 'Reintenta la reserva en otra franja tras perder un conflicto (CU-09).'),
    ],
  },
  {
    nombre: 'Tecnico', hereda: 'Usuario', archivo: 'backend/src/domain/usuario.js',
    desc: 'Técnico de laboratorio: mantiene los equipos, registra revisiones y averías y consulta las reservas que requieren su supervisión.',
    atributos: [A('especialidad', 'String', 'Ámbito técnico del técnico.')],
    ops: [
      O('cambiarEstadoEquipo(equipo, estado, periodo)', 'void', 'Cambia el estado de un equipo; en mantenimiento exige periodo (CU-12).'),
      O('registrarRevision(equipo, fecha, resultado)', 'Revision', 'Añade una revisión periódica al historial (CU-13).'),
      O('registrarAveria(equipo, fecha, desc, zona)', 'ParteAveria', 'Registra un parte de avería (CU-14).'),
      O('resolverAveria(parte)', 'void', 'Marca el parte como resuelto (CU-16).'),
      O('consultarReservasSupervision()', 'List<Reserva>', 'Lista reservas con solicitud de técnico (CU-11).'),
    ],
  },
  {
    nombre: 'ResponsableFacturacion', hereda: 'Usuario', archivo: 'backend/src/domain/usuario.js',
    desc: 'Rol de contabilidad: genera informes mensuales y emite las facturas.',
    atributos: [A('departamento', 'String', 'Unidad de contabilidad a la que pertenece.')],
    ops: [
      O('generarInformeUso(mes, anio, cliente)', 'InformeUso', 'Genera el informe de uso de un cliente (CU-18).'),
      O('emitirFacturas(mes, anio)', 'List<Factura>', 'Emite las facturas del mes (CU-19).'),
      O('generarInformeActividad(mes, anio)', 'InformeActividad', 'Genera el informe global del mes (CU-20).'),
    ],
  },
  {
    nombre: 'SolicitudRegistro', archivo: 'backend/src/domain/solicitudRegistro.js',
    desc: 'Solicitud de acceso enviada por una persona que aún no tiene cuenta. Permanece pendiente hasta que el administrador la aprueba o rechaza.',
    atributos: [
      A('id', 'int', 'Identificador de la solicitud.'), A('nombre', 'String', 'Nombre del solicitante.'), A('apellidos', 'String', 'Apellidos del solicitante.'),
      A('email', 'String', 'Correo del solicitante.'), A('tipoAcceso', 'TipoAcceso', 'Acceso institucional o de empresa.'),
      A('estado', 'EstadoSolicitud', 'Pendiente, aprobada o rechazada.'), A('fechaSolicitud', 'Date', 'Fecha de presentación.'),
    ],
    ops: [
      O('validarDatos()', 'boolean', 'Comprueba que los datos obligatorios son válidos (CU-01).'),
      O('esDuplicada()', 'boolean', 'Comprueba si ya existe una solicitud o cuenta con los mismos datos.'),
      O('aprobar()', 'Usuario', 'Marca la solicitud como aprobada y crea el usuario activo (CU-02).'),
      O('rechazar()', 'void', 'Marca la solicitud como rechazada (CU-02).'),
    ],
  },
  {
    nombre: 'Cliente', archivo: 'backend/src/domain/facturacion.js',
    desc: 'Departamento de la UCO, institución externa o empresa a la que se imputa el uso de equipos y se factura.',
    atributos: [
      A('id', 'int', 'Identificador del cliente.'), A('nombre', 'String', 'Nombre del departamento, institución o empresa.'),
      A('tipo', 'TipoCliente', 'Departamento UCO, institución externa o empresa.'), A('cif', 'String', 'Identificación fiscal (no aplica a departamentos UCO).'),
    ],
    ops: [
      O('getCargosMes(mes, anio)', 'List<Cargo>', 'Devuelve los cargos del cliente en el mes (CU-19).'),
      O('getReservasMes(mes, anio)', 'List<Reserva>', 'Devuelve las reservas usadas en el mes (CU-18).'),
    ],
  },
  {
    nombre: 'Zona', archivo: 'backend/src/domain/equipo.js',
    desc: 'Área o dispositivo del CICT que se bloquea cuando hay una avería. El alcance exacto (laboratorio, sala o edificio) está pendiente de confirmar con el cliente (Q3).',
    atributos: [A('id', 'int', 'Identificador de la zona.'), A('nombre', 'String', 'Nombre del laboratorio, sala o dispositivo.'), A('bloqueada', 'boolean', 'Verdadero si no admite nuevas reservas.')],
    ops: [
      O('bloquear()', 'void', 'Marca la zona como bloqueada (CU-15).'),
      O('desbloquear()', 'void', 'Levanta el bloqueo (CU-16).'),
      O('estaBloqueada()', 'boolean', 'Consulta si la zona está bloqueada.'),
    ],
  },
  {
    nombre: 'Equipo', archivo: 'backend/src/domain/equipo.js',
    desc: 'Equipo analítico del catálogo (espectrómetro, microscopio electrónico, difractómetro, cromatógrafo, etc.).',
    atributos: [
      A('id', 'int', 'Identificador del equipo.'), A('nombre', 'String', 'Nombre del equipo.'), A('ubicacion', 'String', 'Rabanales o edificio correspondiente.'),
      A('estado', 'EstadoEquipo', 'Disponible, en mantenimiento o averiado.'), A('requiereSupervision', 'boolean', 'Indica si exige supervisión de técnico.'),
      A('mantenimientoDesde', 'Date', 'Inicio del periodo de mantenimiento previsto.'), A('mantenimientoHasta', 'Date', 'Fin del periodo de mantenimiento previsto.'),
      A('retirado', 'boolean', 'Verdadero si se ha retirado del catálogo.'),
    ],
    ops: [
      O('estaDisponible(franja)', 'boolean', 'Disponible en la franja: estado correcto, zona no bloqueada y sin solapamiento.'),
      O('getReservaSolapada(franja)', 'Reserva', 'Devuelve la reserva que se solapa con la franja, si existe.'),
      O('cambiarEstado(estado, periodo)', 'void', 'Cambia el estado del equipo (CU-12).'),
      O('requiereTecnico()', 'boolean', 'Indica si el equipo requiere supervisión.'),
    ],
  },
  {
    nombre: 'Reserva', archivo: 'backend/src/domain/reserva.js',
    desc: 'Reserva de un equipo concreto por un investigador en una franja horaria.',
    atributos: [
      A('id', 'int', 'Identificador de la reserva.'), A('fechaInicio', 'DateTime', 'Inicio de la franja.'), A('fechaFin', 'DateTime', 'Fin de la franja.'),
      A('fechaSolicitud', 'DateTime', 'Momento en que se solicita.'), A('estado', 'EstadoReserva', 'Confirmada, cancelada o no concedida.'),
      A('motivoNoConcedida', 'String', 'Motivo cuando no se concede (prioridad UCO).'),
    ],
    ops: [
      O('cumpleAntelacion()', 'boolean', 'Comprueba que faltan 7 días o más para el inicio (CU-06).'),
      O('solapaCon(otra)', 'boolean', 'Indica si la franja se solapa con otra reserva.'),
      O('tienePrioridadSobre(otra)', 'boolean', 'Compara el tipo de usuario de ambas solicitudes (CU-07).'),
      O('esCancelable()', 'boolean', 'Verdadero si faltan 7 días o más (CU-10).'),
      O('confirmar()', 'void', 'Pasa la reserva a confirmada.'),
      O('cancelar()', 'void', 'Pasa la reserva a cancelada y libera la franja.'),
      O('marcarNoConcedida(motivo)', 'void', 'Deja la solicitud como no concedida (CU-07, CU-09).'),
    ],
  },
  {
    nombre: 'SolicitudTecnico', archivo: 'backend/src/domain/reserva.js',
    desc: 'Petición de apoyo de un técnico adjunta a una reserva de un equipo supervisado.',
    atributos: [A('id', 'int', 'Identificador.'), A('fecha', 'Date', 'Fecha de la solicitud.'), A('estado', 'EstadoSolicitudTecnico', 'Pendiente o asignada.')],
    ops: [O('asignar(tecnico)', 'void', 'Asigna un técnico a la solicitud.')],
  },
  {
    nombre: 'Revision', archivo: 'backend/src/domain/averia.js',
    desc: 'Revisión periódica de mantenimiento de un equipo; forma su historial.',
    atributos: [A('id', 'int', 'Identificador.'), A('fecha', 'Date', 'Fecha de la revisión.'), A('resultado', 'String', 'Resultado de la revisión.')],
    ops: [O('getFecha()', 'Date', 'Devuelve la fecha.'), O('getResultado()', 'String', 'Devuelve el resultado.')],
  },
  {
    nombre: 'ParteAveria', archivo: 'backend/src/domain/averia.js',
    desc: 'Parte de incidencia de una avería; queda registrado en el historial de incidencias del equipo.',
    atributos: [
      A('id', 'int', 'Identificador del parte.'), A('fecha', 'Date', 'Fecha de la avería.'), A('descripcion', 'String', 'Descripción de la avería.'),
      A('estado', 'EstadoParte', 'Abierto o resuelto.'), A('fechaResolucion', 'Date', 'Fecha de resolución.'),
    ],
    ops: [
      O('registrar()', 'void', 'Guarda el parte en el historial de incidencias (CU-14).'),
      O('estaAbierto()', 'boolean', 'Indica si la avería sigue sin resolver.'),
      O('resolver()', 'void', 'Marca el parte como resuelto y anota la fecha (CU-16).'),
    ],
  },
  {
    nombre: 'ServicioCorreo', archivo: 'backend/src/services/servicioCorreo.js',
    desc: 'Servicio de envío de correo (actor secundario). Envía automáticamente el aviso de equipo reparado.',
    atributos: [A('servidor', 'String', 'Servidor de correo utilizado.')],
    ops: [O('enviarAvisoReparacion(equipo, destinatarios)', 'void', 'Envía el aviso indicando el equipo reparado y que puede reservarse (CU-17).')],
  },
  {
    nombre: 'Cargo', archivo: 'backend/src/domain/facturacion.js',
    desc: 'Cargo generado por el uso de un equipo en una reserva. La tarifa está pendiente de definir con el cliente (Q4).',
    atributos: [
      A('id', 'int', 'Identificador.'), A('concepto', 'String', 'Descripción del cargo.'), A('importe', 'float', 'Importe del cargo.'),
      A('mes', 'int', 'Mes de imputación.'), A('anio', 'int', 'Año de imputación.'),
    ],
    ops: [O('calcularImporte(reserva)', 'float', 'Calcula el importe según la tarifa aplicable.')],
  },
  {
    nombre: 'Factura', archivo: 'backend/src/domain/facturacion.js',
    desc: 'Factura mensual emitida a un departamento o empresa con sus cargos del mes.',
    atributos: [
      A('id', 'int', 'Identificador.'), A('numero', 'String', 'Número de factura.'), A('mes', 'int', 'Mes facturado.'), A('anio', 'int', 'Año facturado.'),
      A('fechaEmision', 'Date', 'Fecha de emisión.'), A('total', 'float', 'Importe total.'),
    ],
    ops: [O('anadirCargo(cargo)', 'void', 'Incluye un cargo en la factura.'), O('calcularTotal()', 'float', 'Suma los cargos de la factura.')],
  },
  {
    nombre: 'Informe', abstracta: true, archivo: 'backend/src/domain/facturacion.js',
    desc: 'Clase abstracta con los datos comunes de los informes mensuales.',
    atributos: [A('mes', 'int', 'Mes del informe.'), A('anio', 'int', 'Año del informe.'), A('fechaGeneracion', 'Date', 'Fecha de generación.')],
    ops: [O('mesFinalizado()', 'boolean', 'Comprueba que el mes ha finalizado (CU-18, CU-20).'), O('generar()', 'void', 'Operación abstracta que genera el contenido del informe.')],
  },
  {
    nombre: 'InformeUso', hereda: 'Informe', archivo: 'backend/src/domain/facturacion.js',
    desc: 'Informe mensual de uso por departamento o cliente.',
    atributos: [A('equiposUtilizados', 'List<Equipo>', 'Equipos usados por el cliente en el mes.')],
    ops: [O('generar()', 'void', 'Calcula la lista de equipos utilizados (CU-18).')],
  },
  {
    nombre: 'InformeActividad', hereda: 'Informe', archivo: 'backend/src/domain/facturacion.js',
    desc: 'Informe de actividad mensual con una visión global del mes.',
    atributos: [A('totalReservas', 'int', 'Reservas del mes.'), A('totalIncidencias', 'int', 'Partes de avería del mes.'), A('horasUso', 'float', 'Horas de uso acumuladas.')],
    ops: [O('generar()', 'void', 'Calcula los totales de actividad (CU-20).')],
  },
];

export const ENUMS = [
  ['Rol', 'ADMINISTRADOR, UCO, EXTERNO_EMPRESA, TECNICO, FACTURACION, USUARIO_CICT (funciones pendientes, Q11)'],
  ['TipoAcceso', 'INSTITUCIONAL, EMPRESA'],
  ['EstadoSolicitud', 'PENDIENTE, APROBADA, RECHAZADA'],
  ['EstadoEquipo', 'DISPONIBLE, EN_MANTENIMIENTO, AVERIADO'],
  ['EstadoReserva', 'CONFIRMADA, CANCELADA, NO_CONCEDIDA'],
  ['EstadoSolicitudTecnico', 'PENDIENTE, ASIGNADA'],
  ['EstadoParte', 'ABIERTO, RESUELTO'],
  ['TipoCliente', 'DEPARTAMENTO_UCO, INSTITUCION_EXTERNA, EMPRESA'],
  ['Franja (tipo estructurado)', 'Par (fechaInicio, fechaFin) de tipo DateTime; se pasa como parámetro y se guarda en Reserva'],
];

// Relaciones: [origen, tipo, destino, etiqueta, multOrigen, multDestino]
export const RELACIONES = [
  ['Administrador', 'Herencia', 'Usuario'], ['Investigador', 'Herencia', 'Usuario'], ['Tecnico', 'Herencia', 'Usuario'],
  ['ResponsableFacturacion', 'Herencia', 'Usuario'], ['InvestigadorUCO', 'Herencia', 'Investigador'], ['InvestigadorExterno', 'Herencia', 'Investigador'],
  ['InformeUso', 'Herencia', 'Informe'], ['InformeActividad', 'Herencia', 'Informe'],
  ['CICT', 'Agregación', 'Usuario', 'gestiona', '1', '0..*'], ['CICT', 'Agregación', 'Equipo', 'gestiona', '1', '0..*'],
  ['Administrador', 'Asociación', 'SolicitudRegistro', 'revisa', '1', '0..*'], ['SolicitudRegistro', 'Dependencia', 'Usuario', '«create»'],
  ['Cliente', 'Asociación', 'Investigador', 'agrupa', '1', '1..*'], ['Zona', 'Agregación', 'Equipo', 'contiene', '1', '1..*'],
  ['Investigador', 'Asociación', 'Reserva', 'realiza', '1', '0..*'], ['Reserva', 'Asociación', 'Equipo', 'sobre', '0..*', '1'],
  ['Reserva', 'Composición', 'SolicitudTecnico', 'incluye', '1', '0..1'], ['Tecnico', 'Asociación', 'SolicitudTecnico', 'atiende', '0..1', '0..*'],
  ['Equipo', 'Composición', 'Revision', 'historial', '1', '0..*'], ['Tecnico', 'Asociación', 'Revision', 'registra', '1', '0..*'],
  ['Equipo', 'Asociación', 'ParteAveria', 'tiene', '1', '0..*'], ['ParteAveria', 'Asociación', 'Zona', 'afecta a', '0..*', '1'],
  ['Tecnico', 'Asociación', 'ParteAveria', 'registra', '1', '0..*'], ['ParteAveria', 'Dependencia', 'ServicioCorreo', '«avisa»'],
  ['Reserva', 'Asociación', 'Cargo', 'genera', '1', '0..1'], ['Factura', 'Composición', 'Cargo', 'detalla', '1', '1..*'],
  ['Cliente', 'Asociación', 'Factura', 'recibe', '1', '0..*'], ['ResponsableFacturacion', 'Asociación', 'Factura', 'emite', '1', '0..*'],
  ['InformeUso', 'Asociación', 'Cliente', 'de', '0..*', '1'], ['Informe', 'Dependencia', 'Reserva', '«consulta»'],
];

// Matriz casos de uso → clases (coincide con el recuento por fila de la matriz de la Práctica 2, §5).
export const CU_CLASES = {
  'CU-01': ['CICT', 'InvestigadorUCO', 'InvestigadorExterno', 'SolicitudRegistro'],
  'CU-02': ['CICT', 'Usuario', 'Administrador', 'SolicitudRegistro'],
  'CU-03': ['Usuario', 'Administrador'],
  'CU-04': ['CICT', 'Administrador', 'Zona', 'Equipo'],
  'CU-05': ['CICT', 'Investigador', 'Zona', 'Equipo'],
  'CU-06': ['CICT', 'Investigador', 'InvestigadorUCO', 'InvestigadorExterno', 'Zona', 'Equipo', 'Reserva'],
  'CU-07': ['CICT', 'Investigador', 'InvestigadorUCO', 'InvestigadorExterno', 'Equipo', 'Reserva'],
  'CU-08': ['Investigador', 'Equipo', 'Reserva', 'SolicitudTecnico'],
  'CU-09': ['CICT', 'InvestigadorExterno', 'Reserva'],
  'CU-10': ['CICT', 'Investigador', 'Reserva'],
  'CU-11': ['Tecnico', 'Equipo', 'Reserva', 'SolicitudTecnico'],
  'CU-12': ['Tecnico', 'Equipo'],
  'CU-13': ['Tecnico', 'Equipo', 'Revision'],
  'CU-14': ['CICT', 'Tecnico', 'Zona', 'Equipo', 'ParteAveria'],
  'CU-15': ['Zona', 'Equipo', 'ParteAveria'],
  'CU-16': ['CICT', 'Tecnico', 'Zona', 'Equipo', 'ParteAveria'],
  'CU-17': ['CICT', 'Investigador', 'Equipo', 'ParteAveria', 'ServicioCorreo'],
  'CU-18': ['ResponsableFacturacion', 'Cliente', 'Equipo', 'Reserva', 'Informe', 'InformeUso'],
  'CU-19': ['CICT', 'ResponsableFacturacion', 'Cliente', 'Reserva', 'Cargo', 'Factura'],
  'CU-20': ['ResponsableFacturacion', 'Reserva', 'ParteAveria', 'Informe', 'InformeActividad'],
};
