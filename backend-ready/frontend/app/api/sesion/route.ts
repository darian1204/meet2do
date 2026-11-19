import { equipoActual, noAutorizado } from "@/lib/servidor/equipo";

// Quien tiene la sesion abierta (para mostrar el correo y validar antes de grabar)
export async function GET() {
  const sesion = await equipoActual();
  if (!sesion) return noAutorizado();
  return Response.json({
    email: sesion.email ?? null,
    userId: sesion.userId,
    equipoId: sesion.equipoId,
  });
}
