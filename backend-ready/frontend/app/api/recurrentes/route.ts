import { equipoActual, noAutorizado } from '@/lib/servidor/equipo';
import { pendientesAbiertos, problemasRecurrentes } from '@/lib/servidor/datos';

// Tablero: maquinas/lineas que se repiten y pendientes abiertos del equipo
export async function GET() {
  const sesion = await equipoActual();
  if (!sesion) return noAutorizado();
  const [recurrentes, abiertos] = await Promise.all([
    problemasRecurrentes(sesion.equipoId),
    pendientesAbiertos(sesion.equipoId),
  ]);
  return Response.json({ recurrentes, abiertos });
}
