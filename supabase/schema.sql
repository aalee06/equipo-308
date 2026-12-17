-- SG-CICT · Esquema PostgreSQL para Supabase
-- Se corresponde con el diagrama de clases (Práctica 2) y con el contrato de MemoryStore.
-- Aplicar con la migración inicial (MCP de Supabase: apply_migration) o desde el SQL Editor.
--
-- Seguridad (HU-24, AS-01): el backend es el único cliente de la base de datos y usa la clave
-- `service_role` (nunca expuesta al navegador). Se activa RLS en todas las tablas SIN políticas
-- para los roles `anon` y `authenticated`: la API pública de Supabase no puede leer ni escribir nada.

create extension if not exists btree_gist;

-- ---------------------------------------------------------------- Tipos enumerados
create type rol               as enum ('ADMINISTRADOR','UCO','EXTERNO_EMPRESA','TECNICO','FACTURACION','USUARIO_CICT');
create type tipo_acceso       as enum ('INSTITUCIONAL','EMPRESA');
create type estado_solicitud  as enum ('PENDIENTE','APROBADA','RECHAZADA');
create type estado_equipo     as enum ('DISPONIBLE','EN_MANTENIMIENTO','AVERIADO');
create type estado_reserva    as enum ('CONFIRMADA','CANCELADA','NO_CONCEDIDA');
create type estado_sol_tecnico as enum ('PENDIENTE','ASIGNADA');
create type estado_parte      as enum ('ABIERTO','RESUELTO');
create type tipo_cliente      as enum ('DEPARTAMENTO_UCO','INSTITUCION_EXTERNA','EMPRESA');

-- ---------------------------------------------------------------- Clientes y usuarios
create table clientes (
  id         bigint generated always as identity primary key,
  nombre     text         not null,
  tipo       tipo_cliente not null,
  cif        text,
  creado_en  timestamptz  not null default now(),
  constraint cif_segun_tipo check (tipo = 'DEPARTAMENTO_UCO' or cif is not null)
);
create unique index clientes_cif_uq on clientes (upper(cif)) where cif is not null;

create table usuarios (
  id               bigint generated always as identity primary key,
  nombre           text    not null,
  apellidos        text    not null,
  email            text    not null,
  contrasena_hash  text    not null,            -- bcrypt (AS-01)
  rol              rol     not null,
  activo           boolean not null default true,
  telefono         text,
  cliente_id       bigint references clientes(id),
  codigo_uco       text,
  tipo_acceso      tipo_acceso,
  entidad          text,
  especialidad     text,
  departamento     text,
  creado_en        timestamptz not null default now(),
  constraint email_minusculas check (email = lower(email)),
  constraint investigador_con_cliente check (rol not in ('UCO','EXTERNO_EMPRESA') or cliente_id is not null)
);
create unique index usuarios_email_uq on usuarios (email);

create table solicitudes_registro (
  id               bigint generated always as identity primary key,
  nombre           text not null,
  apellidos        text not null,
  email            text not null,
  contrasena_hash  text not null,
  telefono         text,
  tipo_acceso      tipo_acceso      not null,
  departamento     text,
  entidad          text,
  tipo_cliente     tipo_cliente,
  cif              text,
  estado           estado_solicitud not null default 'PENDIENTE',
  fecha_solicitud  timestamptz      not null default now(),
  motivo_rechazo   text,
  resuelta_por     bigint references usuarios(id),
  fecha_resolucion timestamptz
);
-- Una sola solicitud viva (pendiente o aprobada) por correo (CU-01, ext. 3b)
create unique index solicitudes_email_viva_uq on solicitudes_registro (email) where estado in ('PENDIENTE','APROBADA');

-- ---------------------------------------------------------------- Catálogo
create table zonas (
  id         bigint generated always as identity primary key,
  nombre     text    not null,
  bloqueada  boolean not null default false
);

create table equipos (
  id                    bigint generated always as identity primary key,
  nombre                text    not null,
  categoria             text,
  descripcion           text,
  ubicacion             text    not null,
  zona_id               bigint  not null references zonas(id),
  estado                estado_equipo not null default 'DISPONIBLE',
  requiere_supervision  boolean not null default false,
  mantenimiento_desde   date,
  mantenimiento_hasta   date,
  retirado              boolean not null default false,
  constraint periodo_mantenimiento check (
    (estado = 'EN_MANTENIMIENTO' and mantenimiento_desde is not null and mantenimiento_hasta >= mantenimiento_desde)
    or (estado <> 'EN_MANTENIMIENTO')
  )
);
create index equipos_zona_idx   on equipos (zona_id);
create index equipos_nombre_idx on equipos using gin (to_tsvector('spanish', nombre || ' ' || coalesce(categoria, '')));  -- RNF-01

-- ---------------------------------------------------------------- Reservas
create table reservas (
  id                 bigint generated always as identity primary key,
  equipo_id          bigint not null references equipos(id),
  investigador_id    bigint not null references usuarios(id),
  cliente_id         bigint references clientes(id),   -- cliente al que se imputa el uso (facturación)
  fecha_inicio       timestamptz not null,
  fecha_fin          timestamptz not null,
  fecha_solicitud    timestamptz not null default now(),
  estado             estado_reserva not null default 'CONFIRMADA',
  motivo_no_concedida text,
  constraint franja_valida check (fecha_fin > fecha_inicio),
  -- RF-06: imposible solapar dos reservas CONFIRMADAS del mismo equipo, aunque dos peticiones lleguen a la vez.
  constraint sin_solapamiento exclude using gist (
    equipo_id with =, tstzrange(fecha_inicio, fecha_fin) with &&
  ) where (estado = 'CONFIRMADA')
);
create index reservas_investigador_idx on reservas (investigador_id, fecha_inicio desc);
create index reservas_cliente_mes_idx  on reservas (cliente_id, fecha_inicio) where estado = 'CONFIRMADA';

create table solicitudes_tecnico (
  id          bigint generated always as identity primary key,
  reserva_id  bigint not null unique references reservas(id) on delete cascade,  -- composición 1 — 0..1
  fecha       timestamptz not null default now(),
  estado      estado_sol_tecnico not null default 'PENDIENTE',
  tecnico_id  bigint references usuarios(id)
);

-- ---------------------------------------------------------------- Mantenimiento
create table revisiones (
  id          bigint generated always as identity primary key,
  equipo_id   bigint not null references equipos(id),
  tecnico_id  bigint not null references usuarios(id),
  fecha       date   not null,
  resultado   text   not null
);
create index revisiones_equipo_idx on revisiones (equipo_id, fecha desc);

create table partes_averia (
  id                 bigint generated always as identity primary key,
  equipo_id          bigint not null references equipos(id),
  zona_id            bigint not null references zonas(id),
  tecnico_id         bigint not null references usuarios(id),
  fecha              timestamptz not null default now(),
  descripcion        text   not null,
  estado             estado_parte not null default 'ABIERTO',
  fecha_resolucion   timestamptz,
  resuelto_por       bigint references usuarios(id),
  notas_resolucion   text
);
-- Un solo parte abierto por equipo
create unique index parte_abierto_equipo_uq on partes_averia (equipo_id) where estado = 'ABIERTO';

-- ---------------------------------------------------------------- Facturación
create table facturas (
  id             bigint generated always as identity primary key,
  numero         text   not null unique,
  cliente_id     bigint not null references clientes(id),
  mes            int    not null check (mes between 1 and 12),
  anio           int    not null,
  fecha_emision  timestamptz not null default now(),
  total          numeric(12,2) not null default 0,
  emitida_por    bigint references usuarios(id)
);

create table cargos (
  id           bigint generated always as identity primary key,
  factura_id   bigint references facturas(id) on delete cascade,
  reserva_id   bigint not null unique references reservas(id),   -- una reserva se factura una sola vez
  concepto     text not null,
  horas        numeric(8,2)  not null,
  tarifa_hora  numeric(10,2) not null,
  importe      numeric(12,2) not null,
  mes          int not null,
  anio         int not null
);

-- ---------------------------------------------------------------- Historial, avisos y correo
create table eventos (            -- RF-16: histórico de reservas, estados e incidencias por equipo
  id           bigint generated always as identity primary key,
  tipo         text not null,
  equipo_id    bigint references equipos(id),
  usuario_id   bigint references usuarios(id),
  descripcion  text not null,
  datos        jsonb,
  fecha        timestamptz not null default now()
);
create index eventos_equipo_idx on eventos (equipo_id, fecha desc);

create table notificaciones (     -- RF-17
  id          bigint generated always as identity primary key,
  usuario_id  bigint not null references usuarios(id) on delete cascade,
  tipo        text not null,
  titulo      text not null,
  mensaje     text not null,
  datos       jsonb,
  leida       boolean not null default false,
  fecha       timestamptz not null default now()
);
create index notificaciones_usuario_idx on notificaciones (usuario_id, fecha desc);

create table correos (            -- bandeja de salida del ServicioCorreo (CU-17)
  id        bigint generated always as identity primary key,
  para      text not null,
  asunto    text not null,
  cuerpo    text not null,
  estado    text not null default 'ENVIADO',
  servidor  text,
  fecha     timestamptz not null default now()
);

-- ---------------------------------------------------------------- Seguridad: RLS sin políticas públicas
alter table clientes             enable row level security;
alter table usuarios             enable row level security;
alter table solicitudes_registro enable row level security;
alter table zonas                enable row level security;
alter table equipos              enable row level security;
alter table reservas             enable row level security;
alter table solicitudes_tecnico  enable row level security;
alter table revisiones           enable row level security;
alter table partes_averia        enable row level security;
alter table facturas             enable row level security;
alter table cargos               enable row level security;
alter table eventos              enable row level security;
alter table notificaciones       enable row level security;
alter table correos              enable row level security;

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
