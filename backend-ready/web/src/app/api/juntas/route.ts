import { equipoActual, noAutorizado } from '@/lib/servidor/equipo';
import { crearJunta, listarJuntas } from '@/lib/servidor/datos';
import { extensionDe, procesarJunta, urlSubidaAudio } from '@/lib/servidor/aws';

// Historial de juntas del equipo
export async function GET() {
  const sesion = await equipoActual();
  if (!sesion) return noAutorizado();
  return Response.json(await listarJuntas(sesion.equipoId));
}

// Crear junta:
//  - { fuente: 'audio', tipo: 'audio/webm' }  -> devuelve URL firmada para subir el audio a S3
//  - { fuente: 'texto', transcripcion: '...' } -> se manda directo a procesar con OpenAI
export async function POST(request: Request) {
  const sesion = await equipoActual();
  if (!sesion) return noAutorizado();
  const cuerpo = await request.json().catch(() => null);

  if (cuerpo?.fuente === 'audio') {
    const tipo = String(cuerpo.tipo ?? '');
    if (!extensionDe(tipo)) {
      return Response.json({ error: `Formato de audio no soportado: ${tipo}` }, { status: 400 });
    }
    const junta = await crearJunta(sesion.equipoId, sesion.userId, { fuente: 'audio', titulo: cuerpo.titulo });
    const subida = await urlSubidaAudio(sesion.equipoId, junta.id, tipo);
    return Response.json({ id: junta.id, subida: { url: subida.url, contentType: subida.contentType } }, { status: 201 });
  }

  if (cuerpo?.fuente === 'texto') {
    const transcripcion = String(cuerpo.transcripcion ?? '').trim();
    if (transcripcion.length < 20) {
      return Response.json({ error: 'El texto de la junta es muy corto' }, { status: 400 });
    }
    if (transcripcion.length > 100_000) {
      return Response.json({ error: 'El texto de la junta es demasiado largo' }, { status: 400 });
    }
    const junta = await crearJunta(sesion.equipoId, sesion.userId, { fuente: 'texto', titulo: cuerpo.titulo, transcripcion });
    await procesarJunta(sesion.equipoId, junta.id);
    return Response.json({ id: junta.id }, { status: 201 });
  }

  return Response.json({ error: "fuente debe ser 'audio' o 'texto'" }, { status: 400 });
}
