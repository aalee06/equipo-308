// Tipos enumerados del diagrama de clases (sección 4.4 del diseño).
const e = (...valores) => Object.freeze(Object.fromEntries(valores.map((v) => [v, v])));

export const Rol = e('ADMINISTRADOR', 'UCO', 'EXTERNO_EMPRESA', 'TECNICO', 'FACTURACION', 'USUARIO_CICT');
export const TipoAcceso = e('INSTITUCIONAL', 'EMPRESA');
export const EstadoSolicitud = e('PENDIENTE', 'APROBADA', 'RECHAZADA');
export const EstadoEquipo = e('DISPONIBLE', 'EN_MANTENIMIENTO', 'AVERIADO');
export const EstadoReserva = e('CONFIRMADA', 'CANCELADA', 'NO_CONCEDIDA');
export const EstadoSolicitudTecnico = e('PENDIENTE', 'ASIGNADA');
export const EstadoParte = e('ABIERTO', 'RESUELTO');
export const TipoCliente = e('DEPARTAMENTO_UCO', 'INSTITUCION_EXTERNA', 'EMPRESA');

export const valores = (enumeracion) => Object.values(enumeracion);
