import { equipoActual, noAutorizado } from "@/lib/servidor/equipo";
import { quitarMiembro } from "@/lib/servidor/proyectos";
import { esUuid, manejar, noExiste } from "@/lib/servidor/validar";

export const DELETE = manejar(
  async (_r: Request, { params }: { params: Promise<{ id: string; integranteId: string }> }) => {
    const s = await equipoActual();
    if (!s) return noAutorizado();
    const { id, integranteId } = await params;
    const ok = esUuid(id) && esUuid(integranteId) && (await quitarMiembro(s.equipoId, id, integranteId));
    return ok ? Response.json({ ok: true }) : noExiste("Miembro");
  },
);
