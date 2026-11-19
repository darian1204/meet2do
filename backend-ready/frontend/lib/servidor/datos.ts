import "server-only";
import { createClient } from "@supabase/supabase-js";
import type {
  Junta,
  JuntaResumen,
  Pendiente,
  ProblemaRecurrente,
} from "@/lib/tipos";

// Service role: se salta RLS, por eso TODA consulta filtra por equipo_id.
// Este archivo solo corre en el servidor ('server-only'); la llave nunca llega al navegador.
function db() {
  const url = process.env.SUPABASE_URL;
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !llave)
    throw new Error("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY");
  return createClient(url, llave, { auth: { persistSession: false } });
}

function revisar<T>({
  data,
  error,
}: {
  data: T | null;
  error: { message: string } | null;
}): T {
  if (error) throw new Error(`Supabase: ${error.message}`);
  return data as T;
}

export async function listarJuntas(equipoId: string): Promise<JuntaResumen[]> {
  return revisar(
    await db()
      .from("juntas")
      .select(
        "id, titulo, turno, area, fuente, estado, resumen, creado_en, pendientes(count)",
      )
      .eq("equipo_id", equipoId)
      .order("creado_en", { ascending: false })
      .limit(30),
  );
}

export async function obtenerJunta(
  equipoId: string,
  juntaId: string,
): Promise<Junta | null> {
  const junta = revisar<Junta | null>(
    await db()
      .from("juntas")
      .select(
        "id, titulo, turno, area, fuente, estado, resumen, transcripcion, error_detalle, audio_s3_key, proyecto_id, creado_en, pendientes(*)",
      )
      .eq("id", juntaId)
      .eq("equipo_id", equipoId)
      .maybeSingle(),
  );
  if (junta) {
    const orden = { alta: 0, media: 1, baja: 2 };
    junta.pendientes.sort((a, b) => orden[a.prioridad] - orden[b.prioridad]);
  }
  return junta;
}

export async function crearJunta(
  equipoId: string,
  userId: string,
  datos: { fuente: "audio" | "texto"; titulo?: string; transcripcion?: string },
): Promise<{ id: string }> {
  return revisar(
    await db()
      .from("juntas")
      .insert({
        equipo_id: equipoId,
        creado_por: userId,
        fuente: datos.fuente,
        titulo: datos.titulo?.trim() || "Junta sin titulo",
        transcripcion: datos.transcripcion ?? null,
        estado: datos.fuente === "audio" ? "esperando_audio" : "procesando",
      })
      .select("id")
      .single(),
  );
}

export async function cambiarEstadoPendiente(
  equipoId: string,
  pendienteId: string,
  estado: "abierto" | "cerrado",
): Promise<Pendiente | null> {
  return revisar(
    await db()
      .from("pendientes")
      .update({
        estado,
        cerrado_en: estado === "cerrado" ? new Date().toISOString() : null,
      })
      .eq("id", pendienteId)
      .eq("equipo_id", equipoId)
      .select()
      .maybeSingle(),
  );
}

export async function problemasRecurrentes(
  equipoId: string,
): Promise<ProblemaRecurrente[]> {
  return revisar(
    await db()
      .from("problemas_recurrentes")
      .select(
        "punto, veces, juntas, abiertos, de_seguridad, ultima_vez, ultimo_pendiente",
      )
      .eq("equipo_id", equipoId)
      .order("abiertos", { ascending: false }),
  );
}

export async function pendientesAbiertos(
  equipoId: string,
): Promise<Pendiente[]> {
  return revisar(
    await db()
      .from("pendientes")
      .select("*")
      .eq("equipo_id", equipoId)
      .eq("estado", "abierto")
      .order("creado_en", { ascending: false })
      .limit(50),
  );
}
