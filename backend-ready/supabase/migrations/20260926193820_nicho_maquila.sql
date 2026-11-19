-- Nicho: juntas de arranque de turno en maquila / manufactura.
-- Agrega datos de planta a juntas y pendientes, y una vista de problemas recurrentes.

-- ---------------------------------------------------------------------------
-- Juntas: turno y area de la planta
-- ---------------------------------------------------------------------------
alter table public.juntas add column if not exists turno text;   -- 'A', 'B', 'C', 'Mixto'...
alter table public.juntas add column if not exists area  text;   -- 'Moldeo', 'Ensamble linea 3'...

-- ---------------------------------------------------------------------------
-- Pendientes: categoria, prioridad, linea, maquina y seguimiento
-- ---------------------------------------------------------------------------
alter table public.pendientes add column if not exists categoria text not null default 'otro';
alter table public.pendientes add column if not exists prioridad text not null default 'media';
alter table public.pendientes add column if not exists linea     text;   -- 'Linea 3'
alter table public.pendientes add column if not exists maquina   text;   -- 'Maquina 4', 'Molde 12', 'Prensa 2'
alter table public.pendientes add column if not exists estado    text not null default 'abierto';
alter table public.pendientes add column if not exists cerrado_en timestamptz;

alter table public.pendientes drop constraint if exists pendientes_categoria_check;
alter table public.pendientes add constraint pendientes_categoria_check
  check (categoria in ('seguridad', 'calidad', 'mantenimiento', 'produccion', 'materiales', 'personal', 'otro'));

alter table public.pendientes drop constraint if exists pendientes_prioridad_check;
alter table public.pendientes add constraint pendientes_prioridad_check
  check (prioridad in ('alta', 'media', 'baja'));

alter table public.pendientes drop constraint if exists pendientes_estado_check;
alter table public.pendientes add constraint pendientes_estado_check
  check (estado in ('abierto', 'cerrado'));

create index if not exists pendientes_equipo_maquina_idx on public.pendientes (equipo_id, maquina);
create index if not exists pendientes_equipo_estado_idx  on public.pendientes (equipo_id, estado);

-- Integrantes: telefono para mandar pendientes por WhatsApp (formato E.164, ej. +526141234567)
alter table public.integrantes add column if not exists whatsapp text;

-- ---------------------------------------------------------------------------
-- Vista: problemas que se repiten (misma maquina o linea en varias juntas)
-- security_invoker = el dashboard solo ve lo de su equipo (aplica RLS de pendientes)
-- ---------------------------------------------------------------------------
create or replace view public.problemas_recurrentes
with (security_invoker = true)
as
select
  p.equipo_id,
  coalesce(p.maquina, p.linea)                        as punto,
  count(*)                                            as veces,
  count(distinct p.junta_id)                          as juntas,
  count(*) filter (where p.estado = 'abierto')        as abiertos,
  count(*) filter (where p.categoria = 'seguridad')   as de_seguridad,
  max(p.creado_en)                                    as ultima_vez,
  (array_agg(p.descripcion order by p.creado_en desc))[1] as ultimo_pendiente
from public.pendientes p
where coalesce(p.maquina, p.linea) is not null
  and p.creado_en > now() - interval '14 days'
group by p.equipo_id, coalesce(p.maquina, p.linea)
having count(distinct p.junta_id) >= 2;

revoke all on public.problemas_recurrentes from anon;
grant select on public.problemas_recurrentes to authenticated, service_role;

-- El dashboard puede cerrar pendientes de su equipo (solo estado y cerrado_en)
drop policy if exists "equipo cierra sus pendientes" on public.pendientes;
create policy "equipo cierra sus pendientes"
  on public.pendientes for update
  to authenticated
  using (equipo_id = public.equipo_actual())
  with check (equipo_id = public.equipo_actual());
grant update (estado, cerrado_en) on public.pendientes to authenticated;
