import "server-only";
import { createClient } from "@supabase/supabase-js";
import type {
  CambiosTarea,
  Mensaje,
  Miembro,
  Proyecto,
  ProyectoDetalle,
  Rol,
  Tarea,
} from "@/lib/tipos-proyectos";

// Service role: se salta RLS, por eso TODA consulta filtra por equipo_id.
function db() {
  const url = process.env.SUPABASE_URL;
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !llave) throw new Error("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY");
  return createClient(url, llave, { auth: { persistSession: false } });
}

function revisar<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(`Supabase: ${error.message}`);
  return data as T;
}

const CAMPOS_PROYECTO = "id, nombre, descripcion, color, estados, creado_en";

// ---------------------------------------------------------------- Proyectos
export async function listarProyectos(equipoId: string): Promise<Proyecto[]> {
  return revisar(
    await db().from("proyectos").select(CAMPOS_PROYECTO).eq("equipo_id", equipoId).order("creado_en"),
  );
}

export async function crearProyecto(
  equipoId: string,
  userId: string,
  datos: { nombre: string; descripcion?: string; color?: string },
): Promise<Proyecto> {
  return revisar(
    await db()
      .from("proyectos")
      .insert({
        equipo_id: equipoId,
        creado_por: userId,
        nombre: datos.nombre.trim(),
        descripcion: datos.descripcion?.trim() ?? "",
        color: datos.color ?? "#8b5cf6",
      })
      .select(CAMPOS_PROYECTO)
      .single(),
  );
}

export async function obtenerProyecto(equipoId: string, id: string): Promise<ProyectoDetalle | null> {
  const proyecto = revisar<Proyecto | null>(
    await db().from("proyectos").select(CAMPOS_PROYECTO).eq("id", id).eq("equipo_id", equipoId).maybeSingle(),
  );
  if (!proyecto) return null;
  const [miembros, tareas] = await Promise.all([listarMiembros(equipoId, id), listarTareas(equipoId, id)]);
  return { ...proyecto, miembros, tareas };
}

export async function actualizarProyecto(
  equipoId: string,
  id: string,
  cambios: { nombre?: string; descripcion?: string; color?: string; estados?: string[] },
): Promise<Proyecto | null> {
  const actual = revisar<Proyecto | null>(
    await db().from("proyectos").select(CAMPOS_PROYECTO).eq("id", id).eq("equipo_id", equipoId).maybeSingle(),
  );
  if (!actual) return null;
  const nuevo = revisar<Proyecto>(
    await db()
      .from("proyectos")
      .update({
        ...(cambios.nombre !== undefined && { nombre: cambios.nombre.trim() }),
        ...(cambios.descripcion !== undefined && { descripcion: cambios.descripcion.trim() }),
        ...(cambios.color !== undefined && { color: cambios.color }),
        ...(cambios.estados !== undefined && { estados: cambios.estados }),
      })
      .eq("id", id)
      .eq("equipo_id", equipoId)
      .select(CAMPOS_PROYECTO)
      .single(),
  );
  // Tareas en una columna que ya no existe pasan a la primera columna
  if (cambios.estados) {
    const quitadas = actual.estados.filter((e) => !cambios.estados!.includes(e));
    if (quitadas.length) {
      revisar(
        await db()
          .from("pendientes")
          .update({ columna: cambios.estados[0] })
          .eq("proyecto_id", id)
          .eq("equipo_id", equipoId)
          .in("columna", quitadas),
      );
    }
  }
  return nuevo;
}

export async function borrarProyecto(equipoId: string, id: string): Promise<boolean> {
  const borrados = revisar<{ id: string }[]>(
    await db().from("proyectos").delete().eq("id", id).eq("equipo_id", equipoId).select("id"),
  );
  return borrados.length > 0;
}

// ---------------------------------------------------------------- Miembros
export async function listarMiembros(equipoId: string, proyectoId: string): Promise<Miembro[]> {
  type Persona = { nombre: string; whatsapp: string | null };
  // Sin tipos generados, supabase-js tipa la relacion como arreglo aunque llegue como objeto
  const filas = revisar<{ integrante_id: string; rol: Rol; integrantes: Persona | Persona[] }[]>(
    await db()
      .from("proyecto_miembros")
      .select("integrante_id, rol, integrantes(nombre, whatsapp)")
      .eq("proyecto_id", proyectoId)
      .eq("equipo_id", equipoId)
      .order("creado_en"),
  );
  return filas.map((f) => {
    const p = Array.isArray(f.integrantes) ? f.integrantes[0] : f.integrantes;
    return { integrante_id: f.integrante_id, rol: f.rol, nombre: p?.nombre ?? "", whatsapp: p?.whatsapp ?? null };
  });
}

// Agrega a alguien por nombre (crea el integrante del equipo si no existe)
export async function agregarMiembro(
  equipoId: string,
  proyectoId: string,
  datos: { nombre: string; whatsapp?: string | null; rol?: Rol },
): Promise<Miembro[] | null> {
  const proyecto = revisar<{ id: string } | null>(
    await db().from("proyectos").select("id").eq("id", proyectoId).eq("equipo_id", equipoId).maybeSingle(),
  );
  if (!proyecto) return null;
  const nombre = datos.nombre.trim();
  const integrante = revisar<{ id: string }>(
    await db()
      .from("integrantes")
      .upsert(
        { equipo_id: equipoId, nombre, ...(datos.whatsapp !== undefined && { whatsapp: datos.whatsapp || null }) },
        { onConflict: "equipo_id,nombre" },
      )
      .select("id")
      .single(),
  );
  revisar(
    await db()
      .from("proyecto_miembros")
      .upsert(
        { proyecto_id: proyectoId, integrante_id: integrante.id, equipo_id: equipoId, rol: datos.rol ?? "miembro" },
        { onConflict: "proyecto_id,integrante_id" },
      ),
  );
  return listarMiembros(equipoId, proyectoId);
}

export async function quitarMiembro(equipoId: string, proyectoId: string, integranteId: string): Promise<boolean> {
  const borrados = revisar<unknown[]>(
    await db()
      .from("proyecto_miembros")
      .delete()
      .eq("proyecto_id", proyectoId)
      .eq("integrante_id", integranteId)
      .eq("equipo_id", equipoId)
      .select("integrante_id"),
  );
  return borrados.length > 0;
}

// ---------------------------------------------------------------- Chat
export async function listarMensajes(equipoId: string, proyectoId: string): Promise<Mensaje[]> {
  return revisar(
    await db()
      .from("mensajes")
      .select("id, autor, texto, creado_en")
      .eq("proyecto_id", proyectoId)
      .eq("equipo_id", equipoId)
      .order("creado_en")
      .limit(200),
  );
}

export async function enviarMensaje(
  equipoId: string,
  proyectoId: string,
  autor: string,
  texto: string,
): Promise<Mensaje | null> {
  const proyecto = revisar<{ id: string } | null>(
    await db().from("proyectos").select("id").eq("id", proyectoId).eq("equipo_id", equipoId).maybeSingle(),
  );
  if (!proyecto) return null;
  return revisar(
    await db()
      .from("mensajes")
      .insert({ proyecto_id: proyectoId, equipo_id: equipoId, autor, texto: texto.trim() })
      .select("id, autor, texto, creado_en")
      .single(),
  );
}

// ---------------------------------------------------------------- Tareas
export async function listarTareas(equipoId: string, proyectoId?: string): Promise<Tarea[]> {
  let q = db().from("pendientes").select("*").eq("equipo_id", equipoId);
  if (proyectoId) q = q.eq("proyecto_id", proyectoId);
  return revisar(await q.order("creado_en", { ascending: false }).limit(300));
}

async function columnasDe(equipoId: string, proyectoId: string | null | undefined): Promise<string[] | null> {
  if (!proyectoId) return null;
  const p = revisar<{ estados: string[] } | null>(
    await db().from("proyectos").select("estados").eq("id", proyectoId).eq("equipo_id", equipoId).maybeSingle(),
  );
  if (!p) throw new Error("Proyecto no encontrado");
  return p.estados;
}

// La ultima columna del proyecto significa "terminada": estado y columna se mantienen sincronizados
function sincronizar(cambios: CambiosTarea, columnas: string[] | null): CambiosTarea {
  if (!columnas) return cambios;
  const ultima = columnas[columnas.length - 1];
  const r = { ...cambios };
  if (r.columna !== undefined && r.columna !== null) {
    if (!columnas.includes(r.columna)) throw new Error("Esa columna no existe en el proyecto");
    r.estado = r.columna === ultima ? "cerrado" : "abierto";
  } else if (r.estado) {
    r.columna = r.estado === "cerrado" ? ultima : columnas[0];
  }
  return r;
}

export async function crearTarea(
  equipoId: string,
  userId: string,
  datos: CambiosTarea & { descripcion: string },
): Promise<Tarea> {
  const columnas = await columnasDe(equipoId, datos.proyecto_id);
  const c = sincronizar({ columna: columnas?.[0] ?? null, ...datos }, columnas);
  return revisar(
    await db()
      .from("pendientes")
      .insert({
        equipo_id: equipoId,
        creado_por: userId,
        junta_id: null,
        descripcion: c.descripcion!.trim(),
        notas: c.notas ?? "",
        responsable: c.responsable ?? null,
        fecha_limite: c.fecha_limite ?? null,
        prioridad: c.prioridad ?? "media",
        categoria: c.categoria ?? "otro",
        proyecto_id: c.proyecto_id ?? null,
        columna: c.columna ?? null,
        estado: c.estado ?? "abierto",
        cerrado_en: c.estado === "cerrado" ? new Date().toISOString() : null,
      })
      .select("*")
      .single(),
  );
}

export async function editarTarea(equipoId: string, id: string, cambios: CambiosTarea): Promise<Tarea | null> {
  const actual = revisar<Tarea | null>(
    await db().from("pendientes").select("*").eq("id", id).eq("equipo_id", equipoId).maybeSingle(),
  );
  if (!actual) return null;
  const proyectoId = cambios.proyecto_id !== undefined ? cambios.proyecto_id : actual.proyecto_id;
  const columnas = await columnasDe(equipoId, proyectoId);
  // Al mover a otro proyecto sin columna explicita, entra en su primera columna
  const base: CambiosTarea =
    cambios.proyecto_id !== undefined && cambios.proyecto_id !== actual.proyecto_id && cambios.columna === undefined
      ? { ...cambios, columna: columnas?.[0] ?? null }
      : cambios;
  const c = sincronizar(base, columnas);
  const fila: Record<string, unknown> = { ...c };
  if (typeof fila.descripcion === "string") fila.descripcion = (fila.descripcion as string).trim();
  if (c.estado) fila.cerrado_en = c.estado === "cerrado" ? new Date().toISOString() : null;
  return revisar(
    await db().from("pendientes").update(fila).eq("id", id).eq("equipo_id", equipoId).select("*").maybeSingle(),
  );
}

export async function borrarTarea(equipoId: string, id: string): Promise<boolean> {
  const borrados = revisar<unknown[]>(
    await db().from("pendientes").delete().eq("id", id).eq("equipo_id", equipoId).select("id"),
  );
  return borrados.length > 0;
}

// ---------------------------------------------------------------- Grabaciones
export async function editarJunta(
  equipoId: string,
  id: string,
  cambios: { titulo?: string; transcripcion?: string; resumen?: string; proyecto_id?: string | null },
): Promise<boolean> {
  const columnas = await columnasDe(equipoId, cambios.proyecto_id);
  const fila: Record<string, unknown> = {};
  if (cambios.titulo !== undefined) fila.titulo = cambios.titulo.trim() || "Junta sin titulo";
  if (cambios.transcripcion !== undefined) fila.transcripcion = cambios.transcripcion;
  if (cambios.resumen !== undefined) fila.resumen = cambios.resumen;
  if (cambios.proyecto_id !== undefined) fila.proyecto_id = cambios.proyecto_id;
  const filas = revisar<{ id: string }[]>(
    await db().from("juntas").update(fila).eq("id", id).eq("equipo_id", equipoId).select("id"),
  );
  if (!filas.length) return false;
  // Asignar la grabacion a un proyecto lleva sus tareas sin proyecto a ese tablero
  if (cambios.proyecto_id && columnas) {
    revisar(
      await db()
        .from("pendientes")
        .update({ proyecto_id: cambios.proyecto_id, columna: columnas[0] })
        .eq("junta_id", id)
        .eq("equipo_id", equipoId)
        .is("proyecto_id", null)
        .eq("estado", "abierto"),
    );
    revisar(
      await db()
        .from("pendientes")
        .update({ proyecto_id: cambios.proyecto_id, columna: columnas[columnas.length - 1] })
        .eq("junta_id", id)
        .eq("equipo_id", equipoId)
        .is("proyecto_id", null)
        .eq("estado", "cerrado"),
    );
  }
  return true;
}
