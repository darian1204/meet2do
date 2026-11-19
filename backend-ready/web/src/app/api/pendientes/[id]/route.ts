import { equipoActual, noAutorizado } from '@/lib/servidor/equipo';
import { cambiarEstadoPendiente } from '@/lib/servidor/datos';

// Cerrar o reabrir un pendiente: { estado: 'cerrado' | 'abierto' }
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const sesion = await equipoActual();
  if (!sesion) return noAutorizado();
  const { id } = await params;
  const { estado } = await request.json().catch(() => ({}));
  if (estado !== 'cerrado' && estado !== 'abierto') {
    return Response.json({ error: "estado debe ser 'abierto' o 'cerrado'" }, { status: 400 });
  }
  const pendiente = await cambiarEstadoPendiente(sesion.equipoId, id, estado);
  if (!pendiente) return Response.json({ error: 'Pendiente no encontrado' }, { status: 404 });
  return Response.json(pendiente);
}
