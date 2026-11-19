import { equipoActual, noAutorizado } from '@/lib/servidor/equipo';
import { obtenerJunta } from '@/lib/servidor/datos';
import { urlLecturaAudio } from '@/lib/servidor/aws';
import { editarJunta } from '@/lib/servidor/proyectos';
import { esUuid, leerJson, manejar, noExiste, texto, uuidONull } from '@/lib/servidor/validar';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const sesion = await equipoActual();
  if (!sesion) return noAutorizado();
  const { id } = await params;

  const junta = await obtenerJunta(sesion.equipoId, id);
  if (!junta) return Response.json({ error: 'Junta no encontrada' }, { status: 404 });

  const audio_url = junta.audio_s3_key ? await urlLecturaAudio(junta.audio_s3_key) : null;
  return Response.json({ ...junta, audio_url });
}

// Editar grabacion: { titulo?, transcripcion?, resumen?, proyecto_id? }
// Asignarla a un proyecto lleva sus tareas sin proyecto a ese tablero.
export const PATCH = manejar(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const sesion = await equipoActual();
  if (!sesion) return noAutorizado();
  const { id } = await params;
  if (!esUuid(id)) return noExiste('Junta');
  const c = await leerJson(request);
  const ok = await editarJunta(sesion.equipoId, id, {
    titulo: texto(c.titulo, 'titulo', 120),
    transcripcion: texto(c.transcripcion, 'transcripcion', 200_000),
    resumen: texto(c.resumen, 'resumen', 20_000),
    proyecto_id: uuidONull(c.proyecto_id, 'proyecto_id'),
  });
  return ok ? Response.json({ ok: true }) : noExiste('Junta');
});
