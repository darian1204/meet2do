import { equipoActual, noAutorizado } from "@/lib/servidor/equipo";
import { borrarTarea, editarTarea } from "@/lib/servidor/proyectos";
import { cambiosTarea, esUuid, leerJson, manejar, noExiste } from "@/lib/servidor/validar";

type Ctx = { params: Promise<{ id: string }> };

// Editar cualquier campo: titulo (descripcion), notas, responsable, fecha, prioridad,
// categoria, proyecto, columna del Kanban o estado (la ultima columna = terminada)
export const PATCH = manejar(async (request: Request, { params }: Ctx) => {
  const s = await equipoActual();
  if (!s) return noAutorizado();
  const { id } = await params;
  if (!esUuid(id)) return noExiste("Tarea");
  const t = await editarTarea(s.equipoId, id, cambiosTarea(await leerJson(request)));
  return t ? Response.json(t) : noExiste("Tarea");
});

export const DELETE = manejar(async (_r: Request, { params }: Ctx) => {
  const s = await equipoActual();
  if (!s) return noAutorizado();
  const { id } = await params;
  const ok = esUuid(id) && (await borrarTarea(s.equipoId, id));
  return ok ? Response.json({ ok: true }) : noExiste("Tarea");
});
