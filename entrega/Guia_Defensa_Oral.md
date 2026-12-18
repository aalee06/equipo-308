# Guía de defensa oral · SG-CICT

El profesorado puede convocar una defensa oral (individual o grupal) para verificar la autoría y el dominio técnico. Cada integrante debe poder explicar **cualquier** parte del proyecto, no solo la suya. Esta guía recoge las preguntas más probables y la respuesta corta; las referencias remiten al Manual Técnico (MT).

## 1. Visión general y arquitectura (MT cap. 6 y 8)

| Pregunta | Respuesta clave |
| --- | --- |
| ¿Qué arquitectura tiene el sistema y por qué? | Monolito por capas en Node.js: presentación (SPA) → API REST (Express) → servicios (fachada `CICT`) → dominio (22 clases UML) → persistencia (contrato de almacén) → PostgreSQL. Un monolito basta para el volumen del CICT; la fachada mantiene los límites entre subsistemas. |
| ¿Por qué Node/JavaScript y no C++? | Es una aplicación web: cliente y servidor en el mismo lenguaje, clases ES2022 con herencia y polimorfismo equivalentes al UML, pruebas nativas. Es la alternativa justificada a C++ (MT 2.5). |
| ¿Qué es `CICT` y qué patrón aplica? | La clase de control del diagrama: recibe las peticiones de los actores y coordina servicios. Patrón Fachada. Es la línea de vida del primer mensaje en los diagramas de secuencia. |
| ¿Cómo está desacoplada la persistencia? | Los servicios solo usan seis operaciones (`crear`, `porId`, `buscarUno`, `buscar`, `actualizar`, `eliminar`). Hay dos implementaciones: `MemoryStore` y `PgStore`. Las 47 pruebas pasan con ambas. |
| ¿Dónde está cada clase del diagrama en el código? | `backend/src/domain/*` y servicios; tabla de correspondencia en MT 6.1.5 (cada ficha de clase indica su archivo). |

## 2. Reglas de negocio y dominio (MT 4.5, 6.2)

| Pregunta | Respuesta clave |
| --- | --- |
| ¿Cómo se resuelve la prioridad UCO sin `if (tipo == UCO)`? | Polimorfismo: `Investigador.getPrioridad()` abstracto; `InvestigadorUCO` devuelve 2 y `InvestigadorExterno` 1. `Reserva.tienePrioridadSobre()` compara ambos valores. |
| ¿Qué pasa si una reserva UCO coincide con una externa ya confirmada? | Según el diagrama 6.1 la UCO la desplaza, salvo que la externa empiece en menos de 7 días; la desplazada pasa a «no concedida» y se notifica. Es configurable (`UCO_DESPLAZA=false`) porque la cuestión Q1 sigue abierta. |
| ¿Cómo se aplica la regla de los 7 días? | `Reserva.cumpleAntelacion()` (≥ 7 días, exactamente 7 se admite) y `esCancelable()`. Se interpreta como antelación mínima para reservar y cancelar (Q8 por confirmar). Tiene prueba de límite (PU-31). |
| ¿Qué ocurre cuando hay una avería? | Se crea el parte, el equipo pasa a «averiado», `Zona.bloquear()` y se avisa a quienes tienen reservas en la zona. Al resolver: parte resuelto, equipo disponible, zona desbloqueada (solo si no quedan otros partes abiertos en ella) y correo a los investigadores. |
| ¿Por qué se bloquea toda la zona y no solo el equipo? | Lo pide el cliente (RF-11: «bloquea las reservas de la zona»). El alcance de «zona» (laboratorio, sala, edificio) está pendiente (Q3); por eso `Zona` es genérica. |
| ¿Cómo se calcula una factura? | Cargo = horas de la reserva × tarifa/hora del tipo de cliente (UCO 20 €, institución 40 €, empresa 60 €: supuesto, Q4). Una factura por cliente; una reserva se factura una sola vez (`cargos.reserva_id` único). Solo meses cerrados. |
| ¿Qué decisiones están pendientes con el cliente? | Q1/Q8 prioridad y 7 días, Q2 supervisión, Q3 alcance de zona, Q4 tarifas, Q7 destinatarios y altas, Q10 informes, Q11 rol «usuario CICT», Q13 RGPD (MT 4.7). |

## 3. Concurrencia, datos y seguridad (MT 6.1.7, 8.2)

| Pregunta | Respuesta clave |
| --- | --- |
| ¿Cómo se evitan dos reservas simultáneas en la misma franja? | Doble garantía: cerrojo por equipo en `ReservasService` y restricción `EXCLUDE USING gist` en PostgreSQL (`sin_solapamiento`) para reservas confirmadas. Prueba de concurrencia PU-18: una petición 201 y otra 409. |
| ¿Cómo se protege el acceso (RGPD)? | JWT de 8 h; el rol se relee de la BD en cada petición; permisos por función en cada ruta; bcrypt; el hash nunca sale del servidor; RLS activado sin políticas públicas; CSP estricta y sin recursos de terceros; límite de 10 intentos/min. |
| ¿Qué es RLS y por qué sin políticas? | Row Level Security de PostgreSQL. Sin políticas, `anon` y `authenticated` no pueden leer ni escribir; el único cliente es el backend. |
| ¿Cómo se previene XSS e inyección SQL? | Escape de HTML por defecto en la interfaz (`html\`\``) y CSP sin scripts en línea; consultas SQL parametrizadas y nombres validados con lista blanca. |
| ¿Por qué un usuario ve 404 al consultar la reserva de otro? | Para no revelar la existencia de recursos ajenos. |

## 4. Pruebas y calidad (MT cap. 9)

| Pregunta | Respuesta clave |
| --- | --- |
| ¿Qué pruebas hay y qué cubren? | 47 pruebas (19 nominales, 11 límite, 17 excepción) en 5 componentes: usuarios y acceso, catálogo, reservas, mantenimiento y facturación; unitarias de dominio e integración por HTTP. Cobertura de líneas 92,6 %. |
| ¿Qué errores encontrasteis? | Tabla D-01…D-09 (MT 9.5): periodo `null` interpretado como 1970, validación que ocultaba errores, alias `codigoUCO`, pruebas dependientes de la fecha, CSS `hidden`, manejadores duplicados, numeración de RF… |
| ¿Cómo sabéis que funciona con la base real? | La misma batería se ejecuta con `TEST_PG` contra Supabase (47/47). |
| ¿Qué NO está probado? | La interfaz del navegador no tiene pruebas automáticas (se verificó manualmente) ni hay pruebas de carga. Está reconocido en MT 9.6. |

## 5. Trazabilidad, proceso e IA (MT cap. 3, 7 y 10)

| Pregunta | Respuesta clave |
| --- | --- |
| ¿Cómo se traza un requisito hasta el código? | Matrices RF↔CU, HU↔CU y CU↔clases (MT cap. 7) y tabla CU → servicio → endpoint → pantalla → prueba. El generador falla si falta un vínculo. |
| ¿Qué desviaciones hay entre diseño e implementación? | MT 7.6: operaciones en la fachada, atributos añadidos (`clienteId`…), tablas auxiliares, clase `Franja`, pasos 3–4 del diagrama 6.1 unificados. |
| ¿Qué papel ha tenido la IA y cómo la auditasteis? | Declaración en MT cap. 10: asistente en análisis, diseño, código, pruebas y documentación. Evidencias de auditoría A-01…A-07: inconsistencias de dominio, referencias RF erróneas, errores funcionales cazados por pruebas, credencial expuesta en el chat (rotarla). |
| ¿Cómo gestionasteis el proyecto con Scrum? | Product backlog de 26 HU en YouTrack, calendario oficial de 5 sprints semanales (16 nov–20 dic; historias en el 1, implementación en el 3 y 5, sprints 2 y 4 sin tarjetas), reparto 14/12 entre los dos integrantes con tarjetas en YouTrack (el tercer integrante debe poder explicar su aportación). Limitación reconocida: sin estimaciones ni histórico para velocidad/burndown (MT 3.5). |

## Consejos

- Ten abierto el repositorio y la ficha de la clase/caso de uso por la que te pregunten.
- Si una decisión depende del cliente, dilo: «es la cuestión Q… y la dejamos configurable».
- Reconoce las limitaciones conocidas antes de que las pregunten: demuestra comprensión real.
