// Genera los diagramas (img/diagramas/*.svg): Mermaid renderizado en Chrome + SVG propios (casos de uso y gráficas).
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { CLASES, RELACIONES } from './datos/clases.mjs';
import { HU } from './datos/hu.mjs';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const salida = path.join(aqui, 'img/diagramas');
mkdirSync(salida, { recursive: true });
import { CHROME, TEMP } from './chrome.mjs';

// ------------------------------------------------------------------------------------------------
// Diagrama de clases (Mermaid) generado desde los datos de la especificación
const tipo = (t) => t.replace(/</g, '~').replace(/>/g, '~');
const miembros = (c) => [
  ...(c.abstracta ? ['<<abstract>>'] : []),
  ...c.atributos.map(([v, n, t]) => `${v}${tipo(t)} ${n}`),
  ...c.ops.map(([v, f, r]) => `${v}${f} ${tipo(r)}`),
];
const flecha = {
  Herencia: (o, d) => `${d} <|-- ${o}`,
  Agregación: (o, d, l, mo, md) => `${o} "${mo}" o-- "${md}" ${d} : ${l}`,
  Composición: (o, d, l, mo, md) => `${o} "${mo}" *-- "${md}" ${d} : ${l}`,
  Asociación: (o, d, l, mo, md) => `${o} "${mo}" --> "${md}" ${d} : ${l}`,
  Dependencia: (o, d, l) => `${o} ..> ${d} : ${l.replace(/[«»]/g, '')}`,
};
const diagramaClases = (nombres, { sinMiembros = [] } = {}) => {
  const set = new Set(nombres);
  const lineas = ['classDiagram', 'direction TB'];
  for (const n of nombres) {
    const c = CLASES.find((x) => x.nombre === n);
    const m = sinMiembros.includes(n) ? (c.abstracta ? ['<<abstract>>'] : []) : miembros(c);
    lineas.push(`class ${n} {`, ...m.map((x) => `  ${x}`), '}');
  }
  for (const [o, t, d, l, mo, md] of RELACIONES) if (set.has(o) && set.has(d)) lineas.push(flecha[t](o, d, l, mo, md));
  return lineas.join('\n');
};

const MERMAID = {
  'clases-general': diagramaClases(CLASES.map((c) => c.nombre), { sinMiembros: CLASES.map((c) => c.nombre) }),
  'clases-usuarios': diagramaClases(['CICT', 'Usuario', 'Administrador', 'Investigador', 'InvestigadorUCO', 'InvestigadorExterno', 'Tecnico', 'ResponsableFacturacion', 'SolicitudRegistro', 'Cliente'],
    { sinMiembros: ['CICT', 'Tecnico', 'ResponsableFacturacion', 'Cliente'] }),
  'clases-equipos': diagramaClases(['CICT', 'Investigador', 'Tecnico', 'Zona', 'Equipo', 'Reserva', 'SolicitudTecnico', 'Revision', 'ParteAveria', 'ServicioCorreo'],
    { sinMiembros: ['CICT', 'Investigador', 'Tecnico'] }),
  'clases-facturacion': diagramaClases(['ResponsableFacturacion', 'Cliente', 'Reserva', 'Factura', 'Cargo', 'Informe', 'InformeUso', 'InformeActividad'],
    { sinMiembros: ['ResponsableFacturacion', 'Reserva'] }),

  'secuencia-reserva': `sequenceDiagram
  actor Inv as Investigador
  participant C as :CICT
  participant R as r : Reserva
  participant E as :Equipo
  participant Z as :Zona
  participant X as x : Reserva (solapada)
  participant T as :SolicitudTecnico
  Inv->>C: 1: reservarEquipo(idEquipo, franja)
  C->>R: 1.1: «create» Reserva(inv, equipo, franja)
  C->>R: 1.2: cumpleAntelacion()
  R-->>C: boolean
  alt antelación < 7 días
    C-->>Inv: 2a: informarError(sin antelación)
  else antelación correcta
    C->>E: 1.3: estaDisponible(franja)
    E->>Z: 1.3.1: estaBloqueada()
    Z-->>E: boolean
    E-->>C: boolean
    alt equipo bloqueado o no disponible
      C-->>Inv: 2b: informarError(no disponible)
    else equipo disponible
      C->>E: 1.4: getReservaSolapada(franja)
      E-->>C: x | null
      opt existe reserva solapada x
        C->>R: 1.5: tienePrioridadSobre(x)
        R->>X: 1.5.1: comparar tipo de usuario
        R-->>C: boolean
        alt prevalece x (usuario UCO)
          C->>R: 1.6: marcarNoConcedida("prioridad UCO")
          C-->>Inv: 2c: informarNoConcedida(motivo) [CU-09]
        else prevalece la nueva
          C->>X: 1.7: marcarNoConcedida("prioridad UCO")
        end
      end
      opt la reserva no ha sido denegada
        opt el equipo requiere supervisión [CU-08]
          Inv->>C: 3: adjuntarSolicitudTecnico()
          C->>T: 3.1: «create» SolicitudTecnico(r)
        end
        Inv->>C: 4: confirmarReserva()
        C->>R: 4.1: confirmar()
        C-->>Inv: 5: confirmación de la reserva
      end
    end
  end`,

  'secuencia-averia': `sequenceDiagram
  actor Tec as Técnico
  participant C as :CICT
  participant P as :ParteAveria
  participant E as :Equipo
  participant Z as :Zona
  Tec->>C: 1: registrarAveria(idEquipo, fecha, descripcion, idZona)
  alt faltan datos obligatorios
    C-->>Tec: 2a: informarError(datos incompletos)
  else datos completos
    C->>P: 1.1: «create» ParteAveria(fecha, descripcion, equipo, zona)
    C->>P: 1.2: registrar()
    C->>E: 1.3: cambiarEstado(AVERIADO)
    rect rgb(244,230,234)
      Note over C,Z: «include» CU-15 · Bloquear reservas de la zona afectada
      C->>Z: 1.4: bloquear()
    end
    Note right of Z: Desde ahora la zona no admite reservas<br/>y el catálogo la muestra como no disponible
    C-->>Tec: 2: confirmación del parte registrado
  end`,

  'secuencia-reparacion': `sequenceDiagram
  actor Tec as Técnico
  participant C as :CICT
  participant P as p : ParteAveria
  participant Z as :Zona
  participant E as :Equipo
  participant S as :ServicioCorreo
  Tec->>C: 1: resolverAveria(idParte)
  C->>P: 1.1: estaAbierto()
  P-->>C: boolean
  alt el parte no está abierto
    C-->>Tec: 2a: informarError(sin avería abierta)
  else el parte está abierto
    C->>P: 1.2: resolver()
    C->>Z: 1.3: desbloquear()
    C->>E: 1.4: cambiarEstado(DISPONIBLE)
    rect rgb(244,230,234)
      Note over C,S: «include» CU-17 · Notificar equipo reparado
      C->>C: 1.5: determinarDestinatarios(equipo)
      C->>S: 1.6: enviarAvisoReparacion(equipo, destinatarios)
      loop por cada destinatario
        S->>S: 1.6.1: enviarCorreo(destinatario)
      end
    end
    C-->>Tec: 2: confirmación de avería resuelta
  end`,

  'secuencia-facturas': `sequenceDiagram
  actor Resp as Responsable de facturación
  participant C as :CICT
  participant Cl as cl : Cliente
  participant F as f : Factura
  Resp->>C: 1: emitirFacturas(mes, anio)
  C->>C: 1.1: obtenerClientesConUso(mes, anio)
  alt no existen cargos en el mes
    C-->>Resp: 2a: informar(sin cargos en el mes)
  else existen cargos
    loop por cada cliente con cargos
      C->>Cl: 1.2: getCargosMes(mes, anio)
      Cl-->>C: List<Cargo>
      C->>F: 1.3: «create» Factura(cl, mes, anio)
      loop por cada cargo
        C->>F: 1.4: anadirCargo(cargo)
      end
      C->>F: 1.5: calcularTotal()
      F-->>C: total
    end
    C-->>Resp: 2: mostrarFacturas(facturas)
  end`,

  'secuencia-http': `sequenceDiagram
  participant N as Navegador (equipo.js)
  participant H as Express + helmet
  participant A as auth.js
  participant R as routes.js
  participant C as CICT
  participant S as ReservasService
  participant D as Dominio (Reserva, Equipo, Zona)
  participant B as Almacén (PgStore)
  participant DB as PostgreSQL
  N->>H: POST /api/reservas {equipoId, inicio, fin} + Bearer JWT
  H->>A: autenticar()
  A->>B: porId(usuarios, sub)
  B->>DB: SELECT ... WHERE id = $1
  A-->>R: req.usuario (rol vigente)
  R->>R: requiere('reservas.reservar')
  R->>C: reservarEquipo(usuario, cuerpo)
  C->>S: reservarEquipo(usuario, cuerpo)
  S->>D: new Franja · new Reserva · cumpleAntelacion()
  Note over S: cerrojo por equipo (exclusión mutua)
  S->>D: motivoNoDisponible(franja, zona)
  S->>B: buscar(reservas, {equipoId, CONFIRMADA})
  S->>D: tienePrioridadSobre(x) · esCancelable()
  S->>B: crear(reservas, fila)
  B->>DB: INSERT (restricción EXCLUDE sin_solapamiento)
  S-->>C: {reserva, solicitudTecnico, desplazadas}
  C-->>R: resultado
  R-->>N: 201 Created {reserva}`,

  'er': `erDiagram
  clientes ||--o{ usuarios : agrupa
  clientes ||--o{ reservas : imputa
  clientes ||--o{ facturas : recibe
  usuarios ||--o{ reservas : realiza
  usuarios ||--o{ solicitudes_registro : "resuelve"
  zonas ||--|{ equipos : contiene
  zonas ||--o{ partes_averia : "afecta a"
  equipos ||--o{ reservas : "sobre"
  equipos ||--o{ revisiones : historial
  equipos ||--o{ partes_averia : tiene
  equipos ||--o{ eventos : registra
  reservas ||--o| solicitudes_tecnico : incluye
  reservas ||--o| cargos : genera
  facturas ||--|{ cargos : detalla
  usuarios ||--o{ notificaciones : recibe
  usuarios ||--o{ revisiones : registra
  usuarios ||--o{ partes_averia : abre
  usuarios ||--o{ solicitudes_tecnico : atiende
  clientes { bigint id PK
    text nombre
    tipo_cliente tipo
    text cif }
  usuarios { bigint id PK
    text email UK
    text contrasena_hash
    rol rol
    boolean activo
    bigint cliente_id FK }
  solicitudes_registro { bigint id PK
    text email
    tipo_acceso tipo_acceso
    estado_solicitud estado
    timestamptz fecha_solicitud }
  zonas { bigint id PK
    text nombre
    boolean bloqueada }
  equipos { bigint id PK
    text nombre
    text ubicacion
    bigint zona_id FK
    estado_equipo estado
    boolean requiere_supervision
    date mantenimiento_desde
    date mantenimiento_hasta
    boolean retirado }
  reservas { bigint id PK
    bigint equipo_id FK
    bigint investigador_id FK
    bigint cliente_id FK
    timestamptz fecha_inicio
    timestamptz fecha_fin
    estado_reserva estado }
  solicitudes_tecnico { bigint id PK
    bigint reserva_id FK
    estado_sol_tecnico estado
    bigint tecnico_id FK }
  revisiones { bigint id PK
    bigint equipo_id FK
    date fecha
    text resultado }
  partes_averia { bigint id PK
    bigint equipo_id FK
    bigint zona_id FK
    estado_parte estado
    timestamptz fecha }
  facturas { bigint id PK
    text numero UK
    bigint cliente_id FK
    int mes
    int anio
    numeric total }
  cargos { bigint id PK
    bigint factura_id FK
    bigint reserva_id FK
    numeric horas
    numeric importe }
  eventos { bigint id PK
    text tipo
    bigint equipo_id FK
    timestamptz fecha }
  notificaciones { bigint id PK
    bigint usuario_id FK
    text titulo
    boolean leida }
  correos { bigint id PK
    text para
    text asunto
    text estado }`,

  'estados-equipo': `stateDiagram-v2
  [*] --> DISPONIBLE: alta en el catálogo
  DISPONIBLE --> EN_MANTENIMIENTO: técnico indica periodo previsto
  EN_MANTENIMIENTO --> DISPONIBLE: técnico (sin parte abierto)
  DISPONIBLE --> AVERIADO: parte de avería (zona bloqueada)
  EN_MANTENIMIENTO --> AVERIADO: parte de avería
  AVERIADO --> DISPONIBLE: parte resuelto (zona desbloqueada)
  AVERIADO --> EN_MANTENIMIENTO: técnico (sin parte abierto)
  DISPONIBLE --> [*]: retirado`,

  'estados-reserva': `stateDiagram-v2
  [*] --> CONFIRMADA: reserva válida y franja libre
  [*] --> NO_CONCEDIDA: pierde ante usuario UCO
  CONFIRMADA --> CANCELADA: investigador (≥ 7 días)
  CONFIRMADA --> NO_CONCEDIDA: desplazada por prioridad UCO
  CANCELADA --> [*]
  NO_CONCEDIDA --> [*]
  CONFIRMADA --> [*]: franja finalizada (facturable)`,

  'estados-solicitud': `stateDiagram-v2
  [*] --> PENDIENTE: solicitud válida (CU-01)
  PENDIENTE --> APROBADA: administrador aprueba (crea usuario activo)
  PENDIENTE --> RECHAZADA: administrador rechaza
  APROBADA --> [*]
  RECHAZADA --> [*]`,

  contexto: `flowchart LR
  ADM(["Administrador"]) --> SYS
  INV(["Investigador UCO"]) --> SYS
  EXT(["Investigador externo / empresa"]) --> SYS
  TEC(["Técnico de laboratorio"]) --> SYS
  FAC(["Responsable de facturación"]) --> SYS
  SYS[["SG-CICT<br/>Plataforma web de gestión de equipos y laboratorios"]]
  SYS --> COR(["Servicio de correo"])
  SYS <--> BD[("Base de datos<br/>PostgreSQL · Supabase")]`,

  modulos: `flowchart TB
  SYS["SG-CICT"] --> M1["1 · Acceso y cuentas"]
  SYS --> M2["2 · Catálogo de equipos"]
  SYS --> M3["3 · Reservas"]
  SYS --> M4["4 · Mantenimiento y averías"]
  SYS --> M5["5 · Administración"]
  SYS --> M6["6 · Facturación e informes"]
  SYS --> M7["7 · Avisos y notificaciones"]
  M1 --> M11["Iniciar sesión"] & M12["Solicitar registro"]
  M2 --> M21["Buscar y filtrar"] & M22["Ficha del equipo"]
  M3 --> M31["Reservar (con técnico opcional)"] & M32["Mis reservas / cancelar"] & M33["Reserva no concedida"]
  M4 --> M41["Estado del equipo"] & M42["Revisiones"] & M43["Partes de avería"] & M44["Supervisión"]
  M5 --> M51["Solicitudes de acceso"] & M52["Usuarios y roles"] & M53["Gestión del catálogo"] & M54["Correos enviados"]
  M6 --> M61["Informe de uso"] & M62["Actividad mensual"] & M63["Facturas"]
  M7 --> M71["Notificaciones internas"] & M72["Correo electrónico"]`,

  navegacion: `flowchart TB
  L["Iniciar sesión"] -->|"¿no tienes cuenta?"| RG["Solicitar acceso"]
  RG -->|"enviar solicitud"| L
  L -->|"investigador"| CAT["Catálogo"]
  L -->|"técnico"| AVE["Averías y partes"]
  L -->|"administrador"| SOL["Solicitudes de acceso"]
  L -->|"facturación"| FAC["Facturas"]
  CAT --> FICHA["Ficha del equipo"]
  FICHA -->|"reservar"| MR["Mis reservas"]
  CAT --- MR
  MR -->|"cancelar"| MR
  MR -->|"no concedida"| FICHA
  AVE --- SUP["Supervisión"]
  AVE --- CAT
  CAT -->|"técnico"| FICHA
  FICHA -->|"técnico: estado y revisiones"| FICHA
  FICHA -->|"técnico: registrar avería"| AVE
  SOL --- USU["Usuarios y roles"]
  SOL --- GC["Gestión del catálogo"]
  SOL --- COR["Correos enviados"]
  FAC --- IU["Informe de uso"]
  FAC --- IA["Actividad mensual"]
  NOT["Notificaciones"]
  CAT -.-> NOT
  MR -.-> NOT`,

};

// ------------------------------------------------------------------------------------------------
// Diagrama de casos de uso (SVG propio, notación UML)
const casosDeUso = () => {
  const W = 1040, H = 1010;
  const out = [];
  const t = (x, y, s, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a ?? 'middle'}" font-size="${o.s ?? 12}" ${o.b ? 'font-weight="bold"' : ''} ${o.i ? 'font-style="italic"' : ''} fill="#111">${s}</text>`;
  const actor = (x, y, nombre, extra = '') => {
    out.push(`<g stroke="#111" stroke-width="1.6" fill="none"><circle cx="${x}" cy="${y - 34}" r="9"/><path d="M${x} ${y - 25}v26M${x - 15} ${y - 17}h30M${x} ${y + 1}l-13 22M${x} ${y + 1}l13 22"/></g>`);
    nombre.split('|').forEach((l, i) => out.push(t(x, y + 40 + i * 14, l, { b: true, s: 11.5 })));
    if (extra) out.push(t(x, y + 40 + nombre.split('|').length * 14, extra, { i: true, s: 11 }));
    return { x, y: y - 6 };
  };
  const UC = {};
  const cu = (id, x, y, texto) => {
    UC[id] = { x, y };
    out.push(`<ellipse cx="${x}" cy="${y}" rx="118" ry="24" fill="#a8d8cb" stroke="#0f5a50" stroke-width="1.4"/>`);
    const ls = texto.split('|');
    ls.forEach((l, i) => out.push(t(x, y + 4 - (ls.length - 1) * 6 + i * 12.5, l, { s: 11 })));
  };
  const linea = (a, b, o = {}) => out.push(`<path d="${o.d ?? `M${a.x} ${a.y}L${b.x} ${b.y}`}" stroke="#111" stroke-width="1.2" fill="none" ${o.dash ? 'stroke-dasharray="6 4"' : ''} ${o.fin ? 'marker-end="url(#fl)"' : ''}/>`);

  out.push(`<defs><marker id="fl" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto"><path d="M0 0L10 4L0 8" fill="none" stroke="#111" stroke-width="1.3"/></marker>
  <marker id="tri" markerWidth="14" markerHeight="12" refX="13" refY="6" orient="auto"><path d="M0 0L13 6L0 12z" fill="#fff" stroke="#111" stroke-width="1.3"/></marker></defs>`);
  out.push(`<rect x="250" y="20" width="540" height="${H - 50}" fill="#fff" stroke="#0f5a50" stroke-width="2"/>`);
  out.push(t(520, 46, 'SG-CICT', { b: true, s: 17 }));

  // Casos de uso
  cu('CU-02', 375, 100, 'CU-02 Revisar solicitudes|de acceso');
  cu('CU-03', 375, 165, 'CU-03 Gestionar roles|de usuario');
  cu('CU-04', 375, 230, 'CU-04 Gestionar catálogo|de equipos');
  cu('CU-05', 375, 330, 'CU-05 Consultar catálogo|de equipos');
  cu('CU-06', 375, 405, 'CU-06 Reservar equipo');
  cu('CU-09', 375, 470, 'CU-09 Informar de reserva|no concedida');
  cu('CU-10', 375, 535, 'CU-10 Cancelar reserva');
  cu('CU-01', 375, 600, 'CU-01 Solicitar registro');
  cu('CU-11', 375, 690, 'CU-11 Consultar reservas|con supervisión');
  cu('CU-12', 375, 755, 'CU-12 Cambiar estado|de un equipo');
  cu('CU-13', 375, 820, 'CU-13 Registrar revisión|periódica');
  cu('CU-14', 375, 885, 'CU-14 Registrar avería');
  cu('CU-16', 375, 950, 'CU-16 Resolver avería');
  cu('CU-18', 655, 100, 'CU-18 Generar informe|mensual de uso');
  cu('CU-19', 655, 165, 'CU-19 Emitir facturas');
  cu('CU-20', 655, 230, 'CU-20 Generar informe de|actividad mensual');
  cu('CU-07', 655, 360, 'CU-07 Resolver conflicto|por prioridad');
  cu('CU-08', 655, 450, 'CU-08 Solicitar técnico');
  cu('CU-15', 655, 885, 'CU-15 Bloquear reservas|de zona afectada');
  cu('CU-17', 655, 950, 'CU-17 Notificar equipo|reparado');

  // Actores
  const adm = actor(110, 160, 'Administrador');
  const inv = actor(170, 430, 'Investigador');
  const ext = actor(60, 570, 'Investigador|externo / empresa');
  const uco = actor(60, 700, 'Investigador|UCO');
  const tec = actor(110, 830, 'Técnico');
  const fac = actor(930, 160, 'Responsable|de facturación');
  const cor = actor(930, 930, 'Servicio de correo', '«system»');

  const izq = (c) => ({ x: UC[c].x - 118, y: UC[c].y });
  const der = (c) => ({ x: UC[c].x + 118, y: UC[c].y });
  for (const c of ['CU-02', 'CU-03', 'CU-04']) linea(adm, izq(c));
  for (const c of ['CU-05', 'CU-06', 'CU-10']) linea(inv, izq(c));
  linea(ext, izq('CU-09')); linea(ext, izq('CU-01')); linea(uco, izq('CU-01'));
  for (const c of ['CU-11', 'CU-12', 'CU-13', 'CU-14', 'CU-16']) linea(tec, izq(c));
  for (const c of ['CU-18', 'CU-19', 'CU-20']) linea(fac, der(c));
  linea(cor, der('CU-17'));
  // Generalización
  out.push(`<path d="M${ext.x + 10} ${ext.y - 25}L${inv.x - 13} ${inv.y - 8}" stroke="#111" stroke-width="1.2" marker-end="url(#tri)"/>`);
  out.push(`<path d="M${uco.x + 10} ${uco.y - 25}L${inv.x - 9} ${inv.y + 2}" stroke="#111" stroke-width="1.2" marker-end="url(#tri)"/>`);
  // include / extend
  const rel = (a, b, et, o = {}) => {
    const A = o.desde ?? { x: UC[a].x + 118, y: UC[a].y };
    const B = o.hasta ?? { x: UC[b].x - 118, y: UC[b].y };
    linea(A, B, { dash: true, fin: true });
    out.push(t((A.x + B.x) / 2 + (o.dx ?? 0), (A.y + B.y) / 2 - 6, et, { i: true, s: 10.5 }));
  };
  rel('CU-06', 'CU-07', '«include»');
  rel('CU-08', 'CU-06', '«extend»', { desde: { x: UC['CU-08'].x - 100, y: UC['CU-08'].y - 16 }, hasta: { x: UC['CU-06'].x + 100, y: UC['CU-06'].y + 16 } });
  rel('CU-09', 'CU-06', '«extend»', { desde: { x: 375, y: UC['CU-09'].y - 24 }, hasta: { x: 375, y: UC['CU-06'].y + 24 }, dx: 30 });
  rel('CU-14', 'CU-15', '«include»');
  rel('CU-16', 'CU-17', '«include»');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Arial, Helvetica, sans-serif">${out.join('')}</svg>`;
};

// ------------------------------------------------------------------------------------------------
// Gráficas de barras simples (SVG) para el seguimiento del proyecto
const barras = ({ titulo, series, w = 640, h = 260, max }) => {
  const m = max ?? Math.max(...series.flatMap((s) => s.valores.map((v) => v[1])));
  const cats = series[0].valores.map((v) => v[0]);
  const x0 = 60, y0 = h - 40, ancho = w - 90, alto = h - 80;
  const grupo = ancho / cats.length;
  const colores = ['#7a1f3d', '#0f766e', '#b45309', '#1d4f91'];
  const o = [`<text x="${w / 2}" y="20" text-anchor="middle" font-size="14" font-weight="bold">${titulo}</text>`];
  for (let i = 0; i <= m; i += Math.max(1, Math.ceil(m / 5))) {
    const y = y0 - (i / m) * alto;
    o.push(`<line x1="${x0}" x2="${w - 20}" y1="${y}" y2="${y}" stroke="#ddd"/><text x="${x0 - 8}" y="${y + 4}" text-anchor="end" font-size="11">${i}</text>`);
  }
  const bw = (grupo * 0.7) / series.length;
  cats.forEach((c, ci) => {
    series.forEach((s, si) => {
      const v = s.valores[ci][1];
      const x = x0 + ci * grupo + grupo * 0.15 + si * bw;
      const bh = (v / m) * alto;
      o.push(`<rect x="${x}" y="${y0 - bh}" width="${bw - 2}" height="${bh}" fill="${colores[si % 4]}"/><text x="${x + (bw - 2) / 2}" y="${y0 - bh - 4}" text-anchor="middle" font-size="11">${v}</text>`);
    });
    o.push(`<text x="${x0 + ci * grupo + grupo / 2}" y="${y0 + 16}" text-anchor="middle" font-size="12">${c}</text>`);
  });
  o.push(`<line x1="${x0}" x2="${w - 20}" y1="${y0}" y2="${y0}" stroke="#111"/>`);
  if (series.length > 1 || series[0].nombre) {
    series.forEach((s, i) => o.push(`<rect x="${x0 + i * 150}" y="${h - 14}" width="10" height="10" fill="${colores[i % 4]}"/><text x="${x0 + i * 150 + 14}" y="${h - 5}" font-size="11">${s.nombre}</text>`));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family="Arial, Helvetica, sans-serif">${o.join('')}</svg>`;
};


const arquitectura = () => {
  const W = 900, H = 660;
  const o = [];
  const capa = (y, h, titulo, color, cajas) => {
    o.push(`<rect x="20" y="${y}" width="860" height="${h}" rx="8" fill="${color}" stroke="#555" stroke-width="1.2"/>`);
    o.push(`<text x="34" y="${y + 20}" font-size="13" font-weight="bold">${titulo}</text>`);
    const n = cajas.length, ancho = (824 - (n - 1) * 10) / n;
    cajas.forEach((c, i) => {
      const x = 38 + i * (ancho + 10);
      o.push(`<rect x="${x}" y="${y + 30}" width="${ancho}" height="${h - 42}" rx="5" fill="#fff" stroke="#7a1f3d" stroke-width="1.1"/>`);
      c.split('|').forEach((l, j, a) => o.push(`<text x="${x + ancho / 2}" y="${y + 30 + (h - 42) / 2 + 4 - (a.length - 1) * 7 + j * 14}" text-anchor="middle" font-size="11.5" ${j === 0 ? 'font-weight="bold"' : ''}>${l}</text>`));
    });
  };
  const flecha = (y, txt) => {
    o.push(`<path d="M450 ${y}v22" stroke="#111" stroke-width="1.6" marker-end="url(#a)"/><text x="462" y="${y + 15}" font-size="11" font-style="italic">${txt}</text>`);
  };
  o.push('<defs><marker id="a" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto"><path d="M0 0L10 4L0 8z" fill="#111"/></marker></defs>');
  capa(10, 84, '1 · Presentación (navegador)', '#e3edfa', ['SPA JavaScript|ES modules, sin build', 'Vistas por rol|15 pantallas', 'api.js|JWT en sessionStorage', 'util.js|escape de HTML (XSS)']);
  flecha(94, 'HTTPS · JSON · Authorization: Bearer');
  capa(116, 84, '2 · API REST (Express 5)', '#f4e6ea', ['helmet|CSP estricta', 'express.json|límite 100 kB', 'rate-limit|10 intentos/min', 'auth.js|JWT + permisos', 'routes.js|/api/*']);
  flecha(200, 'llamadas a la fachada');
  capa(222, 104, '3 · Aplicación (servicios)', '#fdf0dc', ['CICT|clase de control', 'UsuariosService|CatalogoService', 'ReservasService|MantenimientoService', 'FacturacionService|Bitacora', 'ServicioCorreo|(correo)']);
  flecha(326, 'reglas de negocio');
  capa(348, 94, '4 · Dominio (22 clases UML)', '#dff3ef', ['Usuario ▸ 6 roles|Investigador (abstracta)', 'Equipo · Zona|disponibilidad', 'Reserva · Franja|SolicitudTecnico', 'ParteAveria · Revision|averías', 'Cliente · Cargo · Factura|Informe ▸ Uso, Actividad']);
  flecha(442, 'contrato crear · porId · buscar · actualizar');
  capa(464, 84, '5 · Persistencia (contrato de almacén)', '#efeae1', ['Contrato de almacén|camelCase + ISO-8601', 'MemoryStore|desarrollo y pruebas', 'PgStore (pg)|consultas parametrizadas']);
  flecha(548, 'SQL sobre TLS');
  capa(570, 76, '6 · Datos', '#e8e8e8', ['Supabase · PostgreSQL 17|14 tablas · RLS sin políticas públicas · EXCLUDE anti-solape']);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Arial, Helvetica, sans-serif">${o.join('')}</svg>`;
};


// Cronograma (SVG propio): solo fechas verificables (YouTrack, fecha del Entregable 4 y del repositorio)
const gantt = () => {
  const W = 920, H = 320, x0 = 215, x1 = 895, y0 = 56;
  const ini = new Date('2026-10-01'), fin = new Date('2027-01-12');
  const X = (f) => x0 + ((new Date(f) - ini) / (fin - ini)) * (x1 - x0);
  const o = [];
  for (const [f, t] of [['2026-10-01', 'octubre 2026'], ['2026-11-01', 'noviembre 2026'], ['2026-12-01', 'diciembre 2026'], ['2027-01-01', 'enero 2027']]) {
    o.push(`<line x1="${X(f)}" x2="${X(f)}" y1="${y0 - 14}" y2="${H - 30}" stroke="#bbb" stroke-dasharray="3 3"/><text x="${X(f) + 6}" y="${y0 - 20}" font-size="13" font-weight="bold">${t}</text>`);
  }
  const fila = (y, etiqueta, a, b, color, txt, negrita = false) => {
    o.push(`<text x="${x0 - 10}" y="${y + 15}" text-anchor="end" font-size="12" ${negrita ? 'font-weight="bold"' : ''}>${etiqueta}</text>`);
    o.push(`<rect x="${X(a)}" y="${y}" width="${Math.max(X(b) - X(a), 4)}" height="22" rx="3" fill="${color}" stroke="#333" stroke-width=".8"/>`);
    if (txt) o.push(`<text x="${X(b) + 6}" y="${y + 15}" font-size="11">${txt}</text>`);
  };
  const SP = [['Sprint 1', '2026-11-16', '2026-11-22', '16–22 nov', '26 HU (PC-1…26)', '#9a2a50'], ['Sprint 2', '2026-11-23', '2026-11-29', '23–29 nov', 'sin tarjetas', '#bbbbbb'], ['Sprint 3', '2026-11-30', '2026-12-06', '30 nov–6 dic', 'backend, BD, frontend', '#0f766e'], ['Sprint 4', '2026-12-07', '2026-12-13', '7–13 dic', 'sin tarjetas', '#bbbbbb'], ['Sprint 5', '2026-12-14', '2026-12-20', '14–20 dic', 'pruebas, manuales, entrega', '#0f766e']];
  o.push(`<rect x="10" y="${y0}" width="${W - 20}" height="22" fill="#f4e6ea" opacity=".6"/><text x="16" y="${y0 + 15}" font-size="12.5" font-weight="bold">Backlog previo (YouTrack)</text>`);
  fila(y0 + 28, 'Backlog de 26 HU', '2026-10-06', '2026-11-10', '#d9b3c0', 'creadas 6–13 oct · resueltas 10 nov');
  SP.forEach(([n, a, b, f, t, c], i) => { fila(y0 + 64 + i * 34, n, a, b, c, '', true); o.push(`<text x="${X(a) - 6}" y="${y0 + 64 + i * 34 + 15}" text-anchor="end" font-size="11">${f} · ${t}</text>`); });
  o.push(`<path d="M${X('2026-11-24')} ${y0 + 56}v${H - y0 - 86}" stroke="#555" stroke-width="1" stroke-dasharray="2 3"/><text x="${X('2026-11-24') - 4}" y="${H - 14}" text-anchor="end" font-size="11">24 nov · repositorio</text>`);
  o.push(`<circle cx="${X('2026-12-01')}" cy="${y0 + 64 + 2 * 34 + 11}" r="4" fill="#fff" stroke="#000"/>`);
  o.push(`<path d="M${X('2026-12-21')} ${y0 - 12}v${H - y0 - 20}" stroke="#b42318" stroke-width="1.5" stroke-dasharray="5 3"/><text x="${X('2026-12-21') - 4}" y="${H - 14}" text-anchor="end" font-size="11" fill="#b42318">21 dic · entrega</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Arial, Helvetica, sans-serif">${o.join('')}</svg>`;
};

const SVG = {
  gantt: gantt(),
  arquitectura: arquitectura(),
  'casos-de-uso': casosDeUso(),
  'grafica-carga': barras({ titulo: 'Historias de usuario por responsable (YouTrack)', series: [{ nombre: 'Historias', valores: ['i52becad', 'b42ligoa'].map((r) => [r, HU.filter((h) => h.resp === r).length]) }], max: 16 }),
  'grafica-prioridad': barras({
    titulo: 'Historias de usuario por prioridad y responsable',
    series: ['i52becad', 'b42ligoa'].map((r) => ({ nombre: r, valores: ['Crítico', 'Mayor', 'Normal', 'Menor'].map((p) => [p, HU.filter((h) => h.resp === r && h.prio === p).length]) })),
    max: 8,
  }),
};
for (const [n, s] of Object.entries(SVG)) writeFileSync(path.join(salida, `${n}.svg`), s);

// ------------------------------------------------------------------------------------------------
const navegador = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: path.join(TEMP, 'sgcict-mermaid-' + Date.now()), args: ['--no-sandbox', '--disable-gpu'] });
const pagina = await navegador.newPage();
await pagina.setContent('<html><body></body></html>');
await pagina.addScriptTag({ path: path.join(aqui, 'node_modules/mermaid/dist/mermaid.min.js') });
await pagina.evaluate(() => {
  mermaid.initialize({
    startOnLoad: false, securityLevel: 'loose', theme: 'base',
    themeVariables: { fontFamily: 'Arial, Helvetica, sans-serif', primaryColor: '#f4e6ea', primaryBorderColor: '#7a1f3d', primaryTextColor: '#111', lineColor: '#333', secondaryColor: '#e3edfa', tertiaryColor: '#fff', actorBkg: '#f4e6ea', actorBorder: '#7a1f3d', noteBkgColor: '#fdf0dc', noteBorderColor: '#b45309' },
    flowchart: { htmlLabels: true, curve: 'basis' },
    sequence: { mirrorActors: false, showSequenceNumbers: false, actorMargin: 28, messageFontSize: 13, noteFontSize: 12 },
    class: { htmlLabels: false },
    er: { useMaxWidth: true },
  });
});
let n = 0;
for (const [id, def] of Object.entries(MERMAID)) {
  const r = await pagina.evaluate(async (d, i) => {
    try { return { svg: (await mermaid.render('m' + i, d)).svg }; } catch (e) { return { error: String(e.message ?? e) }; }
  }, def, n++);
  if (r.error) { console.error('ERROR en', id, r.error.slice(0, 300)); continue; }
  writeFileSync(path.join(salida, `${id}.svg`), r.svg);
  console.log('ok', id, (r.svg.length / 1024).toFixed(0) + ' KB');
}
await navegador.close();
