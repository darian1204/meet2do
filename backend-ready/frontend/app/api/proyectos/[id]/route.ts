import { equipoActual, noAutorizado } from "@/lib/servidor/equipo";
import { actualizarProyecto, borrarProyecto, obtenerProyecto } from "@/lib/servidor/proyectos";
import { esUuid, estadosProyecto, leerJson, manejar, noExiste, texto } from "@/lib/servidor/validar";

type Ctx = { params: Promise<{ id: string }> };

// Proyecto con miembros y tareas
export const GET = manejar(async (_r: Request, { params }: Ctx) => {
  const s = await equipoActual();
  if (!s) return noAutorizado();
  const { id } = await params;
  const p = esUuid(id) ? await obtenerProyecto(s.equipoId, id) : null;
  return p ? Response.json(p) : noExiste("Proyecto");
});

// { nombre?, descripcion?, color?, estados? }
export const PATCH = manejar(async (request: Request, { params }: Ctx) => {
  const s = await equipoActual();
  if (!s) return noAutorizado();
  const { id } = await params;
  if (!esUuid(id)) return noExiste("Proyecto");
  const c = await leerJson(request);
  const p = await actualizarProyecto(s.equipoId, id, {
    nombre: texto(c.nombre, "nombre", 80, { min: 1 }),
    descripcion: texto(c.descripcion, "descripcion", 500),
    color: typeof c.color === "string" && /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : undefined,
    estados: estadosProyecto(c.estados),
  });
  return p ? Response.json(p) : noExiste("Proyecto");
});

export const DELETE = manejar(async (_r: Request, { params }: Ctx) => {
  const s = await equipoActual();
  if (!s) return noAutorizado();
  const { id } = await params;
  const ok = esUuid(id) && (await borrarProyecto(s.equipoId, id));
  return ok ? Response.json({ ok: true }) : noExiste("Proyecto");
});
