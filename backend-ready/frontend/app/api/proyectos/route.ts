import { equipoActual, noAutorizado } from "@/lib/servidor/equipo";
import { crearProyecto, listarProyectos } from "@/lib/servidor/proyectos";
import { leerJson, manejar, texto } from "@/lib/servidor/validar";

export const GET = manejar(async () => {
  const s = await equipoActual();
  if (!s) return noAutorizado();
  return Response.json(await listarProyectos(s.equipoId));
});

// { nombre, descripcion?, color? }
export const POST = manejar(async (request: Request) => {
  const s = await equipoActual();
  if (!s) return noAutorizado();
  const c = await leerJson(request);
  const nombre = texto(c.nombre, "nombre", 80, { requerido: true })!;
  const descripcion = texto(c.descripcion, "descripcion", 500);
  const color = typeof c.color === "string" && /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : undefined;
  return Response.json(await crearProyecto(s.equipoId, s.userId, { nombre, descripcion, color }), { status: 201 });
});
