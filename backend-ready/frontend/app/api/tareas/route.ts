import { equipoActual, noAutorizado } from "@/lib/servidor/equipo";
import { crearTarea, listarTareas } from "@/lib/servidor/proyectos";
import { cambiosTarea, Invalido, leerJson, manejar, uuidONull } from "@/lib/servidor/validar";

// Todas las tareas del equipo (?proyecto=<id> para filtrar)
export const GET = manejar(async (request: Request) => {
  const s = await equipoActual();
  if (!s) return noAutorizado();
  const proyecto = uuidONull(new URL(request.url).searchParams.get("proyecto") ?? undefined, "proyecto");
  return Response.json(await listarTareas(s.equipoId, proyecto ?? undefined));
});

// Tarea creada a mano: { descripcion, notas?, responsable?, fecha_limite?, prioridad?, categoria?, proyecto_id?, columna? }
export const POST = manejar(async (request: Request) => {
  const s = await equipoActual();
  if (!s) return noAutorizado();
  const c = cambiosTarea(await leerJson(request));
  if (!c.descripcion) throw new Invalido("La tarea necesita un titulo");
  return Response.json(await crearTarea(s.equipoId, s.userId, { ...c, descripcion: c.descripcion }), { status: 201 });
});
