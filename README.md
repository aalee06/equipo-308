# SG-CICT · Plataforma de gestión de equipos y laboratorios del CICT

Aplicación web del **Centro de Instrumentación Científica y Técnica (CICT)** de la Universidad de Córdoba
(Campus de Rabanales). Proyecto de Ingeniería del Software (101393, curso 2026-27).
Implementa el diseño de las prácticas 1.2 y 2: 26 historias de usuario, 20 casos de uso, 22 clases y 4 diagramas de secuencia.

| Entregable | Enlace |
| --- | --- |
| Repositorio GitHub | https://github.com/aalee06/equipo-308 |
| Tablero YouTrack «Proyecto CICT» | https://b42ligoa.youtrack.cloud (proyecto PC: https://b42ligoa.youtrack.cloud/issue/PC-1) |
| Vídeo tutorial (README + Moodle) | _pendiente: añadir URL (3–6 min, con cámara en PiP)_ |

## Puesta en marcha

Requisitos: Node.js 22 LTS.

```powershell
npm install
npm start          # http://localhost:3000  (backend + frontend en el mismo servidor)
npm test           # 47 pruebas (dominio + API)
```

Con `DEMO=true` (por defecto fuera de producción) se cargan datos de ejemplo. **Todas las cuentas demo usan la contraseña `Demo1234`**
(solo desarrollo; la pantalla de acceso muestra atajos):

| Rol | Correo |
| --- | --- |
| Administrador | `admin@cict.uco.es` |
| Investigador UCO | `lucia.moreno@uco.es`, `daniel.cabrera@uco.es` |
| Investigador externo / empresa | `carlos@biolab.example.com`, `elena.serrano@ujaen.example.es` |
| Técnico | `tecnico@cict.uco.es`, `tecnico2@cict.uco.es` |
| Responsable de facturación | `facturacion@cict.uco.es` |
| Usuario CICT (funciones pendientes, Q11) | `usuario.cict@cict.uco.es` |

Variables de entorno: `PORT`, `JWT_SECRET` (obligatoria con `NODE_ENV=production`), `DEMO`, `STORE` (`memoria` | `supabase`),
`UCO_DESPLAZA=false` (desactiva que una reserva UCO desplace a una externa ya confirmada).

## Arquitectura

```
Navegador (SPA, JS sin build)  ──HTTP/JSON──▶  Express  ──▶  CICT (clase de control)
 frontend/                       routes.js        │             ├─ UsuariosService       CU-01 · 02 · 03
 · vistas por rol                middleware/      │             ├─ CatalogoService       CU-04 · 05
 · escape de HTML (XSS)          auth (JWT+rol)   │             ├─ ReservasService       CU-06 … 11
                                                  │             ├─ MantenimientoService  CU-12 … 17
                                                  │             └─ FacturacionService    CU-18 … 20
                                                  ▼
                              Dominio (backend/src/domain): clases del diagrama UML con sus reglas
                                                  ▼
                              Almacén (contrato `MemoryStore`) ──▶ Supabase / PostgreSQL (`pgStore.js`)
```

- **Dominio orientado a objetos**: jerarquías `Usuario ▸ {Administrador, Investigador ▸ {InvestigadorUCO, InvestigadorExterno}, Tecnico, ResponsableFacturacion, UsuarioCICT}`
  e `Informe ▸ {InformeUso, InformeActividad}`; `getPrioridad()` polimórfico (UCO = 2, externo = 1) implementa RF-06 sin condicionales por tipo.
  Reglas de negocio en las entidades: `Reserva.cumpleAntelacion/esCancelable/tienePrioridadSobre`, `Equipo.motivoNoDisponible/cambiarEstado`,
  `Zona.bloquear`, `ParteAveria.resolver`, `Cargo.calcularImporte`, `Factura.calcularTotal`.
- **`CICT`** (`services/cict.js`) es la línea de vida que recibe los mensajes de los diagramas de secuencia (`reservarEquipo`, `registrarAveria`, `resolverAveria`, `emitirFacturas`…).
- **Persistencia desacoplada**: los servicios solo usan el contrato de `store/memoryStore.js`
  (`crear · porId · buscarUno · buscar · actualizar · eliminar`). Cambiar a Supabase = implementar ese contrato.
- **Lenguaje**: Node.js/JavaScript (ES2023, clases) en lugar de C++, por tratarse de una aplicación web con cliente y servidor en el mismo lenguaje.

### Seguridad y RGPD (HU-24, AS-01)
Contraseñas con bcrypt · JWT de 8 h · el rol se relee de la base en cada petición (un cambio de rol o una baja surte efecto al instante) ·
autorización por función en cada ruta · el hash nunca sale del servidor · cabeceras `helmet` con CSP estricta (sin scripts inline ni terceros) ·
límite de intentos de acceso · mensajes de login que no revelan si el correo existe · los investigadores solo ven franjas ocupadas, nunca quién las reservó.

## Reglas de negocio y decisiones pendientes con el cliente

| Regla | Origen | Estado |
| --- | --- | --- |
| Reservar y cancelar con ≥ 7 días de antelación (exacto 7 días permitido), también para UCO | HU-07, HU-09, RF-04, RF-07 | Interpretación pendiente (Q8) |
| UCO prevalece sobre externo; una solicitud UCO **desplaza** a una reserva externa solapada (diagrama 6.1) | HU-11, RF-06, CU-07 | Pendiente (Q1/Q8). Configurable con `UCO_DESPLAZA` |
| No se desplazan reservas que ya están dentro de la ventana de 7 días | Decisión propia (coherente con HU-09) | A validar |
| Mismo tipo de usuario → gana quien reservó primero (`FRANJA_NO_DISPONIBLE`) | CU-07 ext. 2a | — |
| Avería: equipo → *Averiado*, se bloquea **toda la zona**; solo bloquea reservas **nuevas** (las existentes se avisan, no se cancelan) | RF-10, RF-11, CU-15 | Alcance de la zona: Q3 |
| Un parte resuelto reabre la zona solo si no quedan otros partes abiertos sobre ella | Decisión propia | — |
| Aviso de reparación: correo + notificación a **todos los investigadores activos** | RF-12, CU-17 | Destinatarios: Q7 |
| Equipo en mantenimiento: solo se bloquean las franjas que solapan el periodo previsto | RF-08 | — |
| Tarifa supuesta por hora: departamento UCO 20 €, institución externa 40 €, empresa 60 € | RF-13 | **Supuesto**, Q4 |
| Informes y facturas solo de meses cerrados; una reserva se factura una única vez | CU-18, CU-19, CU-20 | — |
| Acceso institucional exige correo `@uco.es`; el alta la aprueba el administrador | RF-01, RF-02 | Criterios: Q7 |
| Rol «usuario CICT»: solo consulta del catálogo hasta definir sus funciones | HU-22 | Q11 |
| Técnico en equipos supervisados: voluntario (`config.supervisionObligatoria`) | CU-08 | Q2 |

## Pruebas

`npm test` (`node --test`): 47 pruebas con casos **nominal, límite y excepción**.
- `backend/test/dominio.test.js` — franja, antelación de 7 días (límite exacto), prioridad, equipo/zona, facturación, solicitudes.
- `backend/test/api.test.js` — acceso y roles, catálogo (incl. RNF-01 con 2000 equipos), ciclo de reservas (prioridad, supervisión, cancelación, concurrencia),
  ciclo de avería completo con correo, gestión del catálogo y facturación mensual.

Trazabilidad completa RF ↔ HU ↔ CU ↔ clases ↔ API ↔ pantallas ↔ pruebas: [`docs/TRAZABILIDAD.md`](docs/TRAZABILIDAD.md).

## Base de datos (Supabase) — conectada

Proyecto Supabase `sg-cict` (eu-west-1). El esquema [`supabase/schema.sql`](supabase/schema.sql) ya está aplicado como migración
(14 tablas, restricciones, índices y RLS sin políticas públicas). Una restricción `EXCLUDE` impide a nivel de base de datos solapar dos reservas confirmadas del mismo equipo.

- `backend/src/store/pgStore.js` implementa el contrato de `MemoryStore` sobre PostgreSQL (consultas parametrizadas; el error `23P01` se traduce a `FRANJA_NO_DISPONIBLE`).
- Configuración en `.env` (ignorado por git; plantilla en `.env.example`): `STORE=supabase` y `DATABASE_URL` (solo servidor). Con `DEMO=true` se cargan los datos demo solo si la base está vacía.
- Las 47 pruebas también pasan contra Postgres: `TEST_PG=<DATABASE_URL> npm test` (**vacía las tablas** antes de ejecutar).
- Antes de producción: cambiar la contraseña de la base de datos (se compartió en un chat), poner `DEMO=false` y definir `JWT_SECRET`.

## Documentación de la entrega final

| Entregable | Archivo |
| --- | --- |
| Manual Técnico (PDF, 89 págs.) | [`entrega/Manual_Tecnico.pdf`](entrega/Manual_Tecnico.pdf) |
| Manual de Usuario (PDF, 39 págs.) | [`entrega/Manual_Usuario.pdf`](entrega/Manual_Usuario.pdf) |
| Guion del vídeo tutorial | [`entrega/Guion_Video_Tutorial.md`](entrega/Guion_Video_Tutorial.md) |
| Guía de defensa oral | [`entrega/Guia_Defensa_Oral.md`](entrega/Guia_Defensa_Oral.md) |

Los PDF se generan desde `docs/build` a partir de los mismos datos que el código. Para completar nombres, grupo, enlaces (GitHub, vídeo) y roles Scrum,
edita `docs/build/entrega.config.mjs` (los campos pendientes salen resaltados en amarillo) y ejecuta `cd docs/build && npm install && npm run docs`
(`npm run todo` regenera además las capturas de pantalla). Requiere Google Chrome y Python con PyMuPDF.

## Declaración de uso de Inteligencia Artificial (borrador para el Manual Técnico)

Herramienta: Claude Code (Anthropic). Fase: implementación (codificación de backend y frontend, pruebas unitarias y de integración, esquema SQL y documentación)
a partir de los entregables 1–4 del equipo. El equipo debe **auditar y completar** este apartado con las correcciones concretas que detecte
(las normas exigen evidencia de revisión crítica): por ejemplo, durante el desarrollo las pruebas detectaron que un periodo de mantenimiento `null`
se interpretaba como 1970, y que el registro solo informaba de un error de validación a la vez; ambos se corrigieron.
