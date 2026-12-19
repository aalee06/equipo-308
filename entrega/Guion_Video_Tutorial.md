# Guion del vídeo tutorial · SG-CICT

**Duración objetivo:** 5 min 30 s (límite exigido: entre 3 y 6 minutos).
**Formato exigido por las instrucciones de la entrega:** grabación de pantalla nítida (mínimo 720p, recomendado 1080p), locución clara y estructurada (o subtítulos sincronizados) y **ventana superpuesta (picture-in-picture) con la cámara activa** donde aparezcan los integrantes del equipo presentando y explicando la aplicación.
**Contenido:** un caso práctico completo que recorra las funcionalidades principales y los distintos perfiles de usuario.
**Alojamiento:** YouTube en modo «oculto», OneDrive institucional UCO o Google Drive con permisos de lectura. El enlace debe figurar en el `README.md` de GitHub, en el Manual de Usuario (portada y Anexo) y en la tarea de Moodle.

> El vídeo no puede generarse automáticamente: debe grabarlo el equipo con su cámara. Este guion lo deja preparado minuto a minuto.

## Preparación (antes de grabar)

1. Arranca la aplicación con datos de demostración limpios: `npm start` (con `STORE=memoria` en `.env` para partir siempre del mismo estado, o con Supabase si prefieres mostrar la base real).
2. Abre `http://localhost:3000` en una ventana de Chrome/Edge **a 1920×1080**, zoom 100 %, sin extensiones visibles ni marcadores.
3. Prepara **cinco pestañas con sesión iniciada** (modo incógnito o perfiles distintos) o ten a mano las cuentas (contraseña `Demo1234`):

| Perfil | Cuenta |
| --- | --- |
| Administrador | `admin@cict.uco.es` |
| Investigador UCO | `lucia.moreno@uco.es` |
| Investigador externo / empresa | `carlos@biolab.example.com` |
| Técnico | `tecnico@cict.uco.es` |
| Responsable de facturación | `facturacion@cict.uco.es` |

4. Cámara en una esquina (esquina inferior derecha, ~20 % del ancho) con **OBS Studio** (fuentes: «Captura de ventana» + «Dispositivo de captura de vídeo»). Micrófono de diadema o USB; graba 10 s de silencio para comprobar el ruido.
5. Ensaya una vez con cronómetro. Reparte la locución entre los **tres integrantes** (p. ej. uno abre y cierra, otro conduce el flujo del investigador y otro la parte de técnico y facturación) para que **todos aparezcan en cámara**.

## Escaleta

| Tiempo | Escena | Qué se muestra en pantalla | Locución (guion orientativo) |
| --- | --- | --- | --- |
| 0:00–0:30 | **1. Presentación** | Cámara a pantalla completa 10 s y después PiP; pantalla de inicio de sesión. | «Somos Daniel Bello Cañete, Alejandro Ligero González y Jesús Fernández Bueno, del grupo 308. Presentamos SG-CICT, la plataforma web del Centro de Instrumentación Científica y Técnica de la UCO. Resuelve dos problemas del centro: los solapamientos de reservas y las incidencias de equipos que no quedaban registradas.» |
| 0:30–1:10 | **2. Registro y aprobación** | Pulsar «Solicita acceso» → acceso de empresa → rellenar y enviar. Iniciar sesión como **administrador** → «Solicitudes de acceso» → «Aprobar». | «Una empresa solicita acceso. Hasta que el administrador no la aprueba, la cuenta no se activa. Al aprobarla se crea el usuario y se le envía un correo.» |
| 1:10–2:10 | **3. Catálogo y reserva** | Entrar como **Lucía (UCO)** → Catálogo → buscar «microscopio» → abrir el SEM → fijar franja (≥ 7 días) → marcar «Solicitar técnico» → «Confirmar reserva». | «El catálogo muestra la ubicación y la disponibilidad en tiempo real. Reservamos el microscopio electrónico con siete días de antelación y, como requiere supervisión, pedimos un técnico.» |
| 2:10–2:50 | **4. Prioridad UCO** | Entrar como **Carlos (empresa)** → misma franja del SEM → aparece «Reserva no concedida». Mostrar la notificación. | «Si un usuario externo pide la misma franja que un usuario UCO, gana el usuario UCO. El externo recibe el motivo y puede elegir otra franja.» |
| 2:50–3:20 | **5. Mis reservas y regla de 7 días** | Como Lucía → «Mis reservas» → mostrar «Cancelar» activo y una reserva «No cancelable (< 7 días)». | «Las reservas solo se cancelan con siete días o más de antelación, también para la comunidad UCO.» |
| 3:20–4:20 | **6. Avería y bloqueo de zona** | Entrar como **técnico** → «Averías y partes» → registrar avería en el confocal → Catálogo: la zona aparece bloqueada → intentar reservar (bloqueado) → «Marcar resuelta» → «Correos enviados» (como admin) o notificación. | «Al registrar el parte, el equipo pasa a averiado y se bloquean las reservas de toda su zona. Al resolverlo, se reabre la zona y se avisa por correo a los investigadores.» |
| 4:20–4:45 | **7. Supervisión** | Técnico → «Supervisión» → «Asignarme». | «El técnico ve las reservas que han pedido supervisión y se las asigna; el investigador recibe un aviso.» |
| 4:45–5:20 | **8. Facturación** | Entrar como **facturación** → «Informe de uso» (mes anterior) → «Actividad mensual» → «Facturas» → «Emitir facturas del mes» → abrir una factura. | «Al cierre de mes se genera el informe de uso por departamento o cliente y se emiten las facturas con los cargos. Cada reserva se factura una sola vez.» |
| 5:20–5:45 | **9. Cierre** | Cámara a pantalla completa o PiP grande; mostrar el README/GitHub o el esquema de arquitectura. | «SG-CICT implementa 26 historias de usuario y 20 casos de uso, con 47 pruebas automáticas y base de datos PostgreSQL en Supabase. Toda la documentación está en el Manual Técnico y el Manual de Usuario. Gracias.» |

## Lista de comprobación antes de subir

- [ ] Duración entre 3:00 y 6:00.
- [ ] Resolución mínima 720p (ideal 1080p) y texto legible.
- [ ] La cámara se ve durante todo el vídeo (PiP) y aparecen **todos** los integrantes del equipo.
- [ ] Audio claro, sin ruido; o subtítulos sincronizados.
- [ ] Se muestran los perfiles: administrador, investigador UCO, investigador externo, técnico y facturación.
- [ ] Se ve el flujo básico exigido por HU-26: **registro, consulta del catálogo y reserva de un equipo**.
- [ ] No aparecen contraseñas reales, claves ni datos personales reales (solo cuentas de demostración).
- [ ] Subido a YouTube (oculto) / OneDrive UCO / Drive con permiso de lectura y enlace probado desde una ventana privada.
- [ ] Enlace añadido a: `README.md` de GitHub, portada y Anexo del Manual de Usuario (`docs/build/entrega.config.mjs` → `video`, regenerar con `npm run docs`) y tarea de Moodle.
