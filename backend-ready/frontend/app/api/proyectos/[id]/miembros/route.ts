import { equipoActual, noAutorizado } from "@/lib/servidor/equipo";
import { agregarMiembro } from "@/lib/servidor/proyectos";
import { esUuid, Invalido, leerJson, manejar, noExiste, texto } from "@/lib/servidor/validar";

// { nombre, whatsapp?, rol? } -> lista de miembros actualizada
export const POST = manejar(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const s = await equipoActual();
  if (!s) return noAutorizado();
  const { id } = await params;
  if (!esUuid(id)) return noExiste("Proyecto");
  const c = await leerJson(request);
  const nombre = texto(c.nombre, "nombre", 80, { requerido: true })!;
  const whatsapp = c.whatsapp === undefined || c.whatsapp === null || c.whatsapp === "" ? undefined : texto(c.whatsapp, "whatsapp", 20);
  if (whatsapp && !/^\+\d{8,15}$/.test(whatsapp)) throw new Invalido("WhatsApp debe ir con lada, ej. +526141234567");
  if (c.rol !== undefined && c.rol !== "admin" && c.rol !== "miembro") throw new Invalido("rol debe ser admin o miembro");
  const miembros = await agregarMiembro(s.equipoId, id, { nombre, whatsapp, rol: c.rol as "admin" | "miembro" | undefined });
  return miembros ? Response.json(miembros, { status: 201 }) : noExiste("Proyecto");
});
