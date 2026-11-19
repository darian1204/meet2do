-- Proyectos, miembros, chat y tareas editables para el frontend Meet2do.
-- Todo sigue aislado por equipo_id (hoy = usuario de Supabase Auth).
-- La app escribe desde el servidor (service role) filtrando por equipo; RLS permite
-- solo lectura del propio equipo a usuarios autenticados.

-- ---------------------------------------------------------------------------
-- Proyectos (cada uno con sus columnas del Kanban)
-- ---------------------------------------------------------------------------
create table if not exists public.proyectos (
  id          uuid primary key default gen_random_uuid(),
  equipo_id   text not null,
  nombre      text not null check (length(trim(nombre)) between 1 and 80),
  descripcion text not null default '',
  color       text not null default '#8b5cf6',
  estados     text[] not null default array['Nueva', 'En proceso', 'Terminada'],
  creado_por  text,
  creado_en   timestamptz not null default now(),
  constraint proyectos_estados_validos check (array_length(estados, 1) between 2 and 12)
);
create index if not exists proyectos_equipo_idx on public.proyectos (equipo_id, creado_en);

-- Miembros: personas del equipo (tabla integrantes) asignadas a un proyecto
create table if not exists public.proyecto_miembros (
  proyecto_id   uuid not null references public.proyectos(id) on delete cascade,
  integrante_id uuid not null references public.integrantes(id) on delete cascade,
  equipo_id     text not null,
  rol           text not null default 'miembro' check (rol in ('admin', 'miembro')),
  creado_en     timestamptz not null default now(),
  primary key (proyecto_id, integrante_id)
);

-- Chat del proyecto
create table if not exists public.mensajes (
  id          uuid primary key default gen_random_uuid(),
  proyecto_id uuid not null references public.proyectos(id) on delete cascade,
  equipo_id   text not null,
  autor       text not null,
  texto       text not null check (length(trim(texto)) between 1 and 2000),
  creado_en   timestamptz not null default now()
);
create index if not exists mensajes_proyecto_idx on public.mensajes (proyecto_id, creado_en);

-- ---------------------------------------------------------------------------
-- Tareas (pendientes): creadas a mano o por la IA, asignables a proyecto y columna
-- ---------------------------------------------------------------------------
alter table public.pendientes alter column junta_id drop not null;
alter table public.pendientes add column if not exists proyecto_id uuid references public.proyectos(id) on delete set null;
alter table public.pendientes add column if not exists columna text;   -- nombre de la columna del Kanban del proyecto
alter table public.pendientes add column if not exists notas text not null default '';
alter table public.pendientes add column if not exists creado_por text;
create index if not exists pendientes_proyecto_idx on public.pendientes (proyecto_id);

-- Grabaciones asignables a un proyecto
alter table public.juntas add column if not exists proyecto_id uuid references public.proyectos(id) on delete set null;

-- Un pendiente siempre es del mismo equipo que su junta y su proyecto (si los tiene)
create or replace function public.validar_equipo_pendiente()
returns trigger
language plpgsql
as $$
begin
  if new.junta_id is not null
     and new.equipo_id <> (select equipo_id from public.juntas where id = new.junta_id) then
    raise exception 'equipo_id del pendiente no coincide con el de la junta';
  end if;
  if new.proyecto_id is not null
     and new.equipo_id <> (select equipo_id from public.proyectos where id = new.proyecto_id) then
    raise exception 'equipo_id del pendiente no coincide con el del proyecto';
  end if;
  return new;
end;
$$;

create or replace function public.validar_equipo_hijo_proyecto()
returns trigger
language plpgsql
as $$
begin
  if new.equipo_id <> (select equipo_id from public.proyectos where id = new.proyecto_id) then
    raise exception 'equipo_id no coincide con el del proyecto';
  end if;
  return new;
end;
$$;

drop trigger if exists mensajes_validar_equipo on public.mensajes;
create trigger mensajes_validar_equipo before insert or update on public.mensajes
  for each row execute function public.validar_equipo_hijo_proyecto();
drop trigger if exists miembros_validar_equipo on public.proyecto_miembros;
create trigger miembros_validar_equipo before insert or update on public.proyecto_miembros
  for each row execute function public.validar_equipo_hijo_proyecto();

-- ---------------------------------------------------------------------------
-- Seguridad
-- ---------------------------------------------------------------------------
alter table public.proyectos         enable row level security;
alter table public.proyecto_miembros enable row level security;
alter table public.mensajes          enable row level security;

drop policy if exists "equipo lee sus proyectos" on public.proyectos;
create policy "equipo lee sus proyectos" on public.proyectos for select to authenticated
  using (equipo_id = public.equipo_actual());
drop policy if exists "equipo lee sus miembros" on public.proyecto_miembros;
create policy "equipo lee sus miembros" on public.proyecto_miembros for select to authenticated
  using (equipo_id = public.equipo_actual());
drop policy if exists "equipo lee sus mensajes" on public.mensajes;
create policy "equipo lee sus mensajes" on public.mensajes for select to authenticated
  using (equipo_id = public.equipo_actual());

revoke all on public.proyectos, public.proyecto_miembros, public.mensajes from anon;
grant select on public.proyectos, public.proyecto_miembros, public.mensajes to authenticated;
grant select, insert, update, delete on public.proyectos, public.proyecto_miembros, public.mensajes to service_role;
