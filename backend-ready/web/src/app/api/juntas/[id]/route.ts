import { equipoActual, noAutorizado } from '@/lib/servidor/equipo';
import { obtenerJunta } from '@/lib/servidor/datos';
import { urlLecturaAudio } from '@/lib/servidor/aws';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const sesion = await equipoActual();
  if (!sesion) return noAutorizado();
  const { id } = await params;

  const junta = await obtenerJunta(sesion.equipoId, id);
  if (!junta) return Response.json({ error: 'Junta no encontrada' }, { status: 404 });

  const audio_url = junta.audio_s3_key ? await urlLecturaAudio(junta.audio_s3_key) : null;
  return Response.json({ ...junta, audio_url });
}
