import { equipoActual, noAutorizado } from "@/lib/servidor/equipo";
import { enviarMensaje, listarMensajes } from "@/lib/servidor/proyectos";
import { esUuid, leerJson, manejar, noExiste, texto } from "@/lib/servidor/validar";

type Ctx = { params: Promise<{ id: string }> };

export const GET = manejar(async (_r: Request, { params }: Ctx) => {
  const s = await equipoActual();
  if (!s) return noAutorizado();
  const { id } = await params;
  if (!esUuid(id)) return noExiste("Proyecto");
  return Response.json(await listarMensajes(s.equipoId, id));
});

// { texto } -> el autor es el correo de la sesion
export const POST = manejar(async (request: Request, { params }: Ctx) => {
  const s = await equipoActual();
  if (!s) return noAutorizado();
  const { id } = await params;
  if (!esUuid(id)) return noExiste("Proyecto");
  const c = await leerJson(request);
  const t = texto(c.texto, "texto", 2000, { requerido: true })!;
  const m = await enviarMensaje(s.equipoId, id, s.email ?? "Usuario", t);
  return m ? Response.json(m, { status: 201 }) : noExiste("Proyecto");
});
