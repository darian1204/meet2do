import { equipoActual, noAutorizado } from '@/lib/servidor/equipo';
import { cargarDemo, listarJuntas } from '@/lib/servidor/datos';

// Carga juntas de ejemplo (planta de moldeo) si el equipo no tiene ninguna
export async function POST() {
  const sesion = await equipoActual();
  if (!sesion) return noAutorizado();
  if ((await listarJuntas(sesion.equipoId)).length > 0) {
    return Response.json({ error: 'El equipo ya tiene juntas' }, { status: 409 });
  }
  await cargarDemo(sesion.equipoId, sesion.userId);
  return Response.json({ ok: true }, { status: 201 });
}
