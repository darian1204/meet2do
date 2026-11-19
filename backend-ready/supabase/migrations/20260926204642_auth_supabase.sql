-- Autenticacion con Supabase Auth (en lugar de Clerk).
-- Por ahora cada usuario es su propio equipo: equipo_id = auth.uid() (claim "sub").
-- Se conservan los claims de organizacion de Clerk por si se regresa a equipos compartidos.
create or replace function public.equipo_actual()
returns text
language sql stable
as $$
  select coalesce(
    auth.jwt() -> 'o' ->> 'id',
    auth.jwt() ->> 'org_id',
    auth.jwt() ->> 'sub'
  );
$$;
