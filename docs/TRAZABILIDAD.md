# Trazabilidad SG-CICT

Requisitos (ERS v2.0 + RF-15 a RF-17 propuestos [P]) → historias de usuario → casos de uso → clases → API → pantalla → prueba.
Las pruebas se citan por el bloque `describe` de `backend/test/api.test.js` (**A**) o `dominio.test.js` (**D**).

## Casos de uso

| CU | Caso de uso | HU | RF | Clases (dominio / servicio) | Endpoint | Pantalla | Pruebas |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CU-01 | Solicitar registro | HU-04, HU-05 | RF-01 | `SolicitudRegistro`, `UsuariosService`, `CICT.registrarSolicitud` | `POST /api/registro` | `registro.js` | A «Acceso y roles», D «SolicitudRegistro» |
| CU-02 | Revisar solicitudes | HU-01 | RF-01, RF-02 | `Administrador`, `SolicitudRegistro`, `Cliente` | `GET /solicitudes`, `POST /solicitudes/:id/aprobar\|rechazar` | `adminSolicitudes.js` | A «Acceso y roles» |
| CU-03 | Gestionar roles | HU-02 | RF-02 | `Usuario`, `PERMISOS` | `GET /usuarios`, `PATCH /usuarios/:id/rol` | `adminUsuarios.js` | A «Acceso y roles» |
| CU-04 | Gestionar catálogo | HU-03 | RF-15[P] | `Equipo`, `Zona`, `CatalogoService` | `POST/PUT/DELETE /equipos`, `/zonas` | `adminEquipos.js` | A «Catálogo: gestión» |
| CU-05 | Consultar catálogo | HU-06 | RF-03, RD-01 | `Equipo.disponibilidadActual`, `Zona` | `GET /equipos`, `GET /equipos/:id` | `catalogo.js`, `equipo.js` | A «Catálogo», D «Equipo y Zona» |
| CU-06 | Reservar equipo | HU-07 | RF-04 | `Reserva`, `Franja`, `ReservasService`, `CICT.reservarEquipo` | `POST /reservas` | `equipo.js` | A «Reservas», D «Reserva», D «Franja» |
| CU-07 | Resolver conflicto por prioridad | HU-11 | RF-06 | `Investigador.getPrioridad`, `Reserva.tienePrioridadSobre` | (dentro de `POST /reservas`) | `equipo.js` | A «Reservas», D «Prioridad UCO > externo» |
| CU-08 | Solicitar técnico | HU-08 | RF-05 | `SolicitudTecnico`, `Equipo.requiereTecnico` | `POST /reservas` (`solicitarTecnico`) | `equipo.js` | A «Reservas» (supervisión) |
| CU-09 | Informar de reserva no concedida | HU-12 | RF-06 | `Reserva.marcarNoConcedida`, `Bitacora.notificar` | respuesta `409 RESERVA_NO_CONCEDIDA` | `equipo.js`, `misReservas.js` | A «Reservas» |
| CU-10 | Cancelar reserva | HU-09 | RF-07 | `Reserva.esCancelable` | `POST /reservas/:id/cancelar` | `misReservas.js` | A «Reservas», D «Reserva» |
| CU-11 | Consultar reservas con supervisión | HU-18 | RF-05 | `SolicitudTecnico.asignar` | `GET /supervision`, `POST /supervision/:id/asignar` | `supervision.js` | A «Reservas» (supervisión) |
| CU-12 | Cambiar estado de equipo | HU-14 | RF-08 | `Equipo.cambiarEstado`, `MantenimientoService` | `PATCH /equipos/:id/estado` | `equipo.js` | A «Averías», D «Equipo y Zona» |
| CU-13 | Registrar revisión | HU-13 | RF-09 | `Revision` | `POST/GET /equipos/:id/revisiones` | `equipo.js` | A «Averías» |
| CU-14 | Registrar avería | HU-15 | RF-10, RF-11 | `ParteAveria`, `CICT.registrarAveria` | `POST /averias` | `averias.js` | A «Averías» |
| CU-15 | Bloquear zona | HU-16 | RF-11 | `Zona.bloquear` | (dentro de `POST /averias`) | `catalogo.js` | A «Averías», D «Equipo y Zona» |
| CU-16 | Resolver avería | HU-17 | RF-11, RF-12 | `ParteAveria.resolver`, `Zona.desbloquear`, `CICT.resolverAveria` | `POST /averias/:id/resolver` | `averias.js` | A «Averías», D «Equipo y Zona» |
| CU-17 | Notificar equipo reparado | HU-10 | RF-12 | `ServicioCorreo.enviarAvisoReparacion` | (dentro de resolver) · `GET /correo` | `adminCorreo.js` | A «Averías» |
| CU-18 | Informe mensual de uso | HU-19 | RF-13 | `InformeUso`, `Cliente`, `FacturacionService` | `GET /informes/uso` | `facturacionUso.js` | A «Facturación» |
| CU-19 | Emitir facturas | HU-20 | RF-13 | `Factura`, `Cargo`, `CICT.emitirFacturas` | `POST /facturas/emitir`, `GET /facturas` | `facturacionFacturas.js` | A «Facturación», D «Facturación» |
| CU-20 | Informe de actividad | HU-21 | RF-14 | `InformeActividad` | `GET /informes/actividad` | `facturacionActividad.js` | A «Facturación» |

## Historias sin caso de uso

| HU | Requisito | Cobertura en la implementación |
| --- | --- | --- |
| HU-22 Rol «usuario CICT» | RF-02 | Rol existente y asignable; funciones mínimas (catálogo). Pendiente Q11. Prueba A «Acceso y roles». |
| HU-23 Acceso desde navegador | RI-01, RNF-02 | SPA servida por el propio backend; sin instalación. |
| HU-24 RGPD | AS-01 | Ver «Seguridad y RGPD» del README; pruebas A «Acceso y roles» (401/403, sin hash en respuestas). |
| HU-25 Manual de usuario, HU-26 Vídeo | OT-01, OT-02 | Entregables documentales fuera del código. |

## Requisitos transversales

| Requisito | Dónde se verifica |
| --- | --- |
| RF-16 [P] historial por equipo | `Bitacora.evento`, `GET /equipos/:id/historial`; A «Averías» |
| RF-17 [P] notificaciones | `Bitacora.notificar`, `GET /notificaciones`; A «Reservas» |
| RNF-01 búsqueda ≤ 2 s | A «Catálogo» (2000 equipos); la respuesta incluye `ms` |
| RNF-02 permisos por rol | `middleware/auth.js`, `PERMISOS`; A «Acceso y roles» |

## Desviaciones y ampliaciones respecto al diseño (Práctica 2)

1. **Operaciones de actor**: `Investigador.reservarEquipo()`, `Tecnico.registrarAveria()`… se realizan en `CICT` y los servicios, no en las entidades, porque estas no deben acceder a la persistencia. Las reglas sí viven en las entidades.
2. **`SolicitudRegistro.contrasenaHash`**: se guarda para poder crear el `Usuario` al aprobar la solicitud.
3. **Atributos añadidos**: `Reserva.clienteId` (imputación de facturación), `Equipo.categoria/descripcion`, `ParteAveria.tecnicoId/zonaId/resueltoPor/notasResolucion`, `Cargo.facturaId/reservaId/horas/tarifaHora`, `Factura.clienteId`.
4. **Tablas auxiliares**: `eventos` (RF-16), `notificaciones` (RF-17) y `correos` (bandeja de `ServicioCorreo`).
5. **`UsuarioCICT`**: clase vacía como marcador del rol pendiente (decisión de diseño 7).
6. **Firma de `generar()`** en los informes: reciben las reservas ya filtradas en lugar de consultarlas, para mantener el dominio libre de acceso a datos.
7. **Prioridad**: se sigue el diagrama de secuencia 6.1 (la reserva UCO desplaza a la externa); la decisión Q1 sigue abierta y es configurable.
