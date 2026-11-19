-- JuntaFlow: esquema de base de datos (Supabase / Postgres)
-- Ejecutar completo en Supabase > SQL Editor. Es idempotente: se puede correr varias veces.
--
-- Modelo de seguridad:
--   * Login con Clerk (third-party auth en Supabase). El token trae el user_id en "sub"
--     y la organizacion (equipo) en "o.id" (tokens v2) u "org_id" (tokens v1).
--   * El frontend solo LEE, y RLS le deja ver unicamente las filas de su equipo.
--   * La Lambda ESCRIBE con la service role key (se salta RLS), por eso siempre
--     filtra por equipo_id en backend/db/db.js. Esa llave nunca va al frontend.

-- ---------------------------------------------------------------------------
-- Helpers de identidad (leen el token de Clerk)
-- ---------------------------------------------------------------------------
create or replace function public.equipo_actual()
returns text
language sql stable
as $$
  select coalesce(
    auth.jwt() -> 'o' ->> 'id',
    auth.jwt() ->> 'org_id'
  );
$$;

create or replace function public.usuario_actual()
returns text
language sql stable
as $$
  select auth.jwt() ->> 'sub';
$$;

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------
create table if not exists public.juntas (
  id                uuid primary key default gen_random_uuid(),
  equipo_id         text not null,                 -- org_id de Clerk
  titulo            text not null default 'Junta sin titulo',
  fuente            text not null check (fuente in ('texto', 'audio')),
  estado            text not null default 'procesando',
  transcripcion     text,
  resumen           text,
  audio_s3_key      text,                          -- audio original en S3 (si fuente = audio)
  audio_resumen_s3_key text,                       -- MP3 narrado por ElevenLabs en S3 (bajo demanda)
  trello_board_url  text,
  error_detalle     text,
  creado_por        text,                          -- user_id de Clerk
  creado_en         timestamptz not null default now(),
  actualizado_en    timestamptz not null default now()
);

create table if not exists public.pendientes (
  id               uuid primary key default gen_random_uuid(),
  junta_id         uuid not null references public.juntas(id) on delete cascade,
  equipo_id        text not null,                  -- duplicado a proposito: RLS sin joins
  descripcion      text not null,
  responsable      text,
  fecha_limite     date,
  trello_card_url  text,
  creado_en        timestamptz not null default now()
);

-- Ciclo de vida de una junta:
--   texto: procesando -> lista
--   audio: esperando_audio -> transcribiendo -> procesando -> lista
--   cualquier paso puede terminar en error
alter table public.juntas add column if not exists audio_s3_key text;
alter table public.juntas drop column if exists audio_url;
do $$ begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'juntas' and column_name = 'audio_resumen_url') then
    alter table public.juntas rename column audio_resumen_url to audio_resumen_s3_key;
  end if;
end $$;
alter table public.juntas drop constraint if exists juntas_estado_check;
alter table public.juntas add constraint juntas_estado_check
  check (estado in ('esperando_audio', 'transcribiendo', 'procesando', 'lista', 'error'));

-- Integrantes del equipo: Claude usa los nombres para asignar pendientes
-- ("Hablante 2" -> "Ana") y n8n usa trello_username para asignar la tarjeta.
create table if not exists public.integrantes (
  id               uuid primary key default gen_random_uuid(),
  equipo_id        text not null,                  -- org_id de Clerk
  nombre           text not null,
  rol              text,
  clerk_user_id    text,
  trello_username  text,
  creado_en        timestamptz not null default now(),
  unique (equipo_id, nombre)
);

create index if not exists juntas_equipo_fecha_idx
  on public.juntas (equipo_id, creado_en desc);
create index if not exists pendientes_junta_idx
  on public.pendientes (junta_id);
create index if not exists pendientes_equipo_idx
  on public.pendientes (equipo_id);

-- Mantener actualizado_en al dia
create or replace function public.tocar_actualizado_en()
returns trigger
language plpgsql
as $$
begin
  new.actualizado_en = now();
  return new;
end;
$$;

drop trigger if exists juntas_actualizado_en on public.juntas;
create trigger juntas_actualizado_en
  before update on public.juntas
  for each row execute function public.tocar_actualizado_en();

-- Un pendiente siempre pertenece al mismo equipo que su junta
create or replace function public.validar_equipo_pendiente()
returns trigger
language plpgsql
as $$
begin
  if new.equipo_id <> (select equipo_id from public.juntas where id = new.junta_id) then
    raise exception 'equipo_id del pendiente no coincide con el de la junta';
  end if;
  return new;
end;
$$;

drop trigger if exists pendientes_validar_equipo on public.pendientes;
create trigger pendientes_validar_equipo
  before insert or update on public.pendientes
  for each row execute function public.validar_equipo_pendiente();

-- ---------------------------------------------------------------------------
-- Row Level Security: cada equipo solo ve lo suyo
-- ---------------------------------------------------------------------------
alter table public.juntas     enable row level security;
alter table public.pendientes enable row level security;
alter table public.integrantes enable row level security;

drop policy if exists "equipo lee sus juntas" on public.juntas;
create policy "equipo lee sus juntas"
  on public.juntas for select
  to authenticated
  using (equipo_id = public.equipo_actual());

drop policy if exists "equipo lee sus pendientes" on public.pendientes;
create policy "equipo lee sus pendientes"
  on public.pendientes for select
  to authenticated
  using (equipo_id = public.equipo_actual());

drop policy if exists "equipo administra sus integrantes" on public.integrantes;
create policy "equipo administra sus integrantes"
  on public.integrantes for all
  to authenticated
  using (equipo_id = public.equipo_actual())
  with check (equipo_id = public.equipo_actual());

-- Juntas y pendientes: sin politicas de insert/update/delete para "authenticated"
-- ni "anon": esas escrituras pasan por la Lambda (service role).
-- Integrantes: el dashboard si los da de alta, solo dentro de su propio equipo.

-- ---------------------------------------------------------------------------
-- Permisos explicitos (el proyecto no expone tablas nuevas automaticamente)
-- anon: nada. authenticated: solo leer (y RLS filtra por equipo). service_role: todo.
-- ---------------------------------------------------------------------------
revoke all on public.juntas, public.pendientes, public.integrantes from anon;
grant select on public.juntas, public.pendientes to authenticated;
grant select, insert, update, delete on public.integrantes to authenticated;
grant select, insert, update, delete on public.juntas, public.pendientes, public.integrantes to service_role;
grant execute on function public.equipo_actual(), public.usuario_actual() to authenticated, service_role;
--
-- Los archivos (audios, JSON de Transcribe, MP3 narrados) viven en S3, no en
-- Supabase Storage. Aqui solo se guarda la llave de S3. Ver docs/datos.md.
