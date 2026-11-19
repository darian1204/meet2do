// Capa de acceso a datos de JuntaFlow (Supabase).
// Uso exclusivo del backend (Lambda): usa la service role key, que se salta RLS.
// Por eso TODAS las funciones reciben equipoId y filtran por el.

import { createClient } from '@supabase/supabase-js';

let cliente;

function db() {
  if (!cliente) {
    const url = process.env.SUPABASE_URL;
    const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !llave) {
      throw new Error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en el entorno');
    }
    cliente = createClient(url, llave, { auth: { persistSession: false } });
  }
  return cliente;
}

function revisar({ data, error }) {
  if (error) throw new Error(`Supabase: ${error.message}`);
  return data;
}

// Crea la junta. Si es de audio queda en "esperando_audio" hasta que el archivo
// llegue a S3; si es de texto queda en "procesando". Devuelve la fila creada.
export async function crearJunta({ equipoId, titulo, fuente, transcripcion, creadoPor }) {
  return revisar(
    await db()
      .from('juntas')
      .insert({
        equipo_id: equipoId,
        titulo,
        fuente,
        transcripcion,
        estado: fuente === 'audio' ? 'esperando_audio' : 'procesando',
        creado_por: creadoPor,
      })
      .select()
      .single()
  );
}

// Avanza el estado de la junta. extra permite guardar audio_s3_key al mismo tiempo.
export async function cambiarEstado(equipoId, juntaId, estado, extra = {}) {
  const cambios = { estado };
  if (extra.audio_s3_key !== undefined) cambios.audio_s3_key = extra.audio_s3_key;
  revisar(
    await db()
      .from('juntas')
      .update(cambios)
      .eq('id', juntaId)
      .eq('equipo_id', equipoId)
  );
}

// La llama la Lambda de transcripcion al terminar. Deja la junta lista para extraer pendientes.
export async function guardarTranscripcion(equipoId, juntaId, transcripcion) {
  revisar(
    await db()
      .from('juntas')
      .update({ transcripcion, estado: 'procesando' })
      .eq('id', juntaId)
      .eq('equipo_id', equipoId)
  );
}

// Guarda el resultado del procesamiento: resumen + lista de pendientes.
// pendientes: [{ descripcion, responsable, fecha_limite }]
export async function guardarResultado(equipoId, juntaId, { transcripcion, resumen, pendientes = [] }) {
  const cambios = { resumen, estado: 'lista' };
  if (transcripcion !== undefined) cambios.transcripcion = transcripcion;

  revisar(
    await db()
      .from('juntas')
      .update(cambios)
      .eq('id', juntaId)
      .eq('equipo_id', equipoId)
      .select('id')
      .single()
  );

  if (pendientes.length === 0) return [];

  return revisar(
    await db()
      .from('pendientes')
      .insert(
        pendientes.map((p) => ({
          junta_id: juntaId,
          equipo_id: equipoId,
          descripcion: p.descripcion,
          responsable: p.responsable ?? null,
          fecha_limite: p.fecha_limite ?? null,
          categoria: p.categoria ?? 'otro',
          prioridad: p.prioridad ?? 'media',
          linea: p.linea ?? null,
          maquina: p.maquina ?? null,
        }))
      )
      .select()
  );
}

export async function marcarError(equipoId, juntaId, detalle) {
  revisar(
    await db()
      .from('juntas')
      .update({ estado: 'error', error_detalle: String(detalle).slice(0, 1000) })
      .eq('id', juntaId)
      .eq('equipo_id', equipoId)
  );
}

// Actualiza campos sueltos de la junta (titulo, turno, area, audio_resumen_s3_key, trello_board_url).
export async function actualizarJunta(equipoId, juntaId, campos) {
  const permitidos = ['titulo', 'turno', 'area', 'audio_resumen_s3_key', 'trello_board_url'];
  const cambios = Object.fromEntries(
    Object.entries(campos).filter(([k]) => permitidos.includes(k))
  );
  return revisar(
    await db()
      .from('juntas')
      .update(cambios)
      .eq('id', juntaId)
      .eq('equipo_id', equipoId)
      .select()
      .single()
  );
}

// n8n llama a esto (via la API) cuando crea la tarjeta en Trello.
export async function guardarTarjetaTrello(equipoId, pendienteId, trelloCardUrl) {
  return revisar(
    await db()
      .from('pendientes')
      .update({ trello_card_url: trelloCardUrl })
      .eq('id', pendienteId)
      .eq('equipo_id', equipoId)
      .select()
      .single()
  );
}

// Una junta con sus pendientes. Devuelve null si no existe o es de otro equipo.
export async function obtenerJunta(equipoId, juntaId) {
  return revisar(
    await db()
      .from('juntas')
      .select('*, pendientes(*)')
      .eq('id', juntaId)
      .eq('equipo_id', equipoId)
      .maybeSingle()
  );
}

// Historial del equipo, mas reciente primero.
export async function listarJuntas(equipoId, { limite = 20 } = {}) {
  return revisar(
    await db()
      .from('juntas')
      .select('id, titulo, turno, area, fuente, estado, resumen, audio_resumen_s3_key, trello_board_url, creado_en, pendientes(count)')
      .eq('equipo_id', equipoId)
      .order('creado_en', { ascending: false })
      .limit(limite)
  );
}

// Integrantes del equipo (Claude: nombres bien escritos; n8n: Trello y WhatsApp).
export async function listarIntegrantes(equipoId) {
  return revisar(
    await db()
      .from('integrantes')
      .select('nombre, rol, trello_username, whatsapp')
      .eq('equipo_id', equipoId)
      .order('nombre')
  );
}
