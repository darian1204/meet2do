import 'server-only';
import { supabaseSesion } from '@/lib/supabase/servidor';

// Por ahora cada usuario es su propio equipo (equipo_id = id del usuario en Supabase Auth).
export async function equipoActual(): Promise<{ equipoId: string; userId: string; email?: string } | null> {
  const supabase = await supabaseSesion();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;
  return { equipoId: id, userId: id, email: data.claims.email as string | undefined };
}

export function noAutorizado() {
  return Response.json({ error: 'Inicia sesion' }, { status: 401 });
}
