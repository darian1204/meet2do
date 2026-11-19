// Lambda juntaflow-procesar-junta
// Disparo: invocacion asincrona con { "equipo_id": "...", "junta_id": "..." }
//   - desde juntaflow-terminar-transcripcion (juntas de audio)
//   - desde la API de la app (juntas de texto pegado)
// Hace: lee la transcripcion, llama a la API de OpenAI, guarda resumen y
// pendientes en Supabase (estado -> lista) y avisa a n8n para crear las tarjetas.
// Usa la API de OpenAI (OPENAI_API_KEY en el entorno de la Lambda).

import OpenAI from 'openai';
import { obtenerJunta, listarIntegrantes, guardarResultado, actualizarJunta, marcarError } from '../db/db.js';
import { extraerDeJunta } from './extraer.js';

const openai = new OpenAI();

export async function handler(event) {
  const equipoId = event.equipo_id;
  const juntaId = event.junta_id;
  if (!equipoId || !juntaId) throw new Error('Faltan equipo_id o junta_id');

  try {
    const junta = await obtenerJunta(equipoId, juntaId);
    if (!junta) {
      console.warn('Junta no encontrada:', equipoId, juntaId);
      return;
    }
    if (!junta.transcripcion?.trim()) {
      await marcarError(equipoId, juntaId, 'La junta no tiene transcripcion para procesar');
      return;
    }
    if (junta.estado === 'lista') {
      console.log('Junta ya procesada, se ignora:', juntaId); // invocacion repetida
      return;
    }

    const integrantes = await listarIntegrantes(equipoId);
    const resultado = await extraerDeJunta(openai, {
      transcripcion: junta.transcripcion,
      fechaJunta: new Date(junta.creado_en),
      integrantes,
    });

    const pendientes = await guardarResultado(equipoId, juntaId, {
      transcripcion: resultado.transcripcion,
      resumen: resultado.resumen,
      pendientes: resultado.pendientes,
    });
    const datosJunta = { turno: junta.turno ?? resultado.turno, area: junta.area ?? resultado.area };
    if (junta.titulo === 'Junta sin titulo' || !junta.titulo) datosJunta.titulo = resultado.titulo;
    await actualizarJunta(equipoId, juntaId, datosJunta);
    console.log('Junta procesada:', juntaId, `${pendientes.length} pendientes`);

    await avisarN8n({
      equipoId,
      juntaId,
      titulo: datosJunta.titulo ?? junta.titulo,
      turno: datosJunta.turno,
      area: datosJunta.area,
      resumen: resultado.resumen,
      pendientes,
      integrantes,
    });
  } catch (err) {
    console.error('Error procesando junta:', juntaId, err);
    await marcarError(equipoId, juntaId, `Error al procesar la junta: ${err.message}`);
  }
}

// n8n recibe los pendientes ya guardados (con su id): manda cada uno por WhatsApp al
// responsable (con nota de voz de ElevenLabs) y/o crea la tarjeta en Trello.
async function avisarN8n({ equipoId, juntaId, titulo, turno, area, resumen, pendientes, integrantes }) {
  const url = process.env.N8N_WEBHOOK_URL;
  if (!url || pendientes.length === 0) return;

  const porNombre = new Map(integrantes.map((i) => [i.nombre.toLowerCase(), i]));
  const de = (p) => (p.responsable ? porNombre.get(p.responsable.toLowerCase()) : undefined);
  const cuerpo = {
    equipo_id: equipoId,
    junta_id: juntaId,
    titulo,
    turno,
    area,
    resumen,
    pendientes: pendientes.map((p) => ({
      id: p.id,
      descripcion: p.descripcion,
      responsable: p.responsable,
      fecha_limite: p.fecha_limite,
      categoria: p.categoria,
      prioridad: p.prioridad,
      linea: p.linea,
      maquina: p.maquina,
      whatsapp: de(p)?.whatsapp ?? null,
      trello_username: de(p)?.trello_username ?? null,
    })),
  };

  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) console.warn('n8n respondio', r.status, await r.text());
  } catch (err) {
    // Los pendientes ya quedaron guardados; que n8n falle no debe marcar la junta en error
    console.warn('No se pudo avisar a n8n:', err.message);
  }
}
