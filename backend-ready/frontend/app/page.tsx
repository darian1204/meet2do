import { redirect } from "next/navigation";
import Meet2doApp from "@/components/meet2do-app";
import { equipoActual } from "@/lib/servidor/equipo";
import { supabaseConfigured } from "@/lib/supabase/config";
export default async function Page() {
  if (!supabaseConfigured())
    return (
      <Meet2doApp configurationError="Configura las variables de Supabase para conectar tu cuenta y cargar los datos." />
    );
  const sesion = await equipoActual();
  if (!sesion) redirect("/entrar");
  return (
    <Meet2doApp
      email={sesion.email ?? null}
      userId={sesion.userId}
      equipoId={sesion.equipoId}
    />
  );
}
