// Funciones puras de la transcripcion (sin AWS ni Supabase), para poder probarlas local.

// Convencion de rutas en el bucket:
//   audios/{equipo_id}/{junta_id}.{ext}           <- lo sube el navegador
//   transcripciones/{equipo_id}/{junta_id}.json   <- lo escribe Amazon Transcribe
const FORMATOS = ['webm', 'mp3', 'mp4', 'm4a', 'wav', 'ogg', 'flac', 'amr'];
const EQUIPO = '[A-Za-z0-9_-]+';
const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';

const RE_AUDIO = new RegExp(`^audios/(${EQUIPO})/(${UUID})\\.(${FORMATOS.join('|')})$`, 'i');
const RE_TRANSCRIPCION = new RegExp(`^transcripciones/(${EQUIPO})/(${UUID})\\.json$`);

// Las llaves en eventos de S3 vienen URL-encoded (espacios como "+").
export function decodificarLlaveS3(llave) {
  return decodeURIComponent(llave.replace(/\+/g, ' '));
}

export function leerLlaveAudio(llave) {
  const m = RE_AUDIO.exec(llave);
  if (!m) return null;
  return { equipoId: m[1], juntaId: m[2].toLowerCase(), formato: m[3].toLowerCase() };
}

export function leerLlaveTranscripcion(llave) {
  const m = RE_TRANSCRIPCION.exec(llave);
  if (!m) return null;
  return { equipoId: m[1], juntaId: m[2].toLowerCase() };
}

export function llaveTranscripcion(equipoId, juntaId) {
  return `transcripciones/${equipoId}/${juntaId}.json`;
}

// Nombre del trabajo de Transcribe. Lleva equipo y junta para poder
// marcar el error si el trabajo falla (el evento de fallo solo trae el nombre).
// Solo se permiten [0-9a-zA-Z._-]; los ids de Clerk y los uuid cumplen.
export function nombreTrabajo(equipoId, juntaId, ahora = Date.now()) {
  return `jf__${equipoId}__${juntaId}__${ahora}`;
}

export function leerNombreTrabajo(nombre) {
  const partes = String(nombre).split('__');
  if (partes.length !== 4 || partes[0] !== 'jf') return null;
  return { equipoId: partes[1], juntaId: partes[2] };
}

// Convierte el JSON de Amazon Transcribe en formato libreto, una intervencion por linea:
//   - Hablante 1: Hay que mandar la cotizacion.
//   - Hablante 2: Yo la mando el martes.
// Si no hay etiquetas de hablante, regresa el texto plano.
export function textoConHablantes(json) {
  const r = json?.results ?? {};
  const plano = (r.transcripts ?? []).map((t) => t.transcript).join(' ').trim();

  let bloques = [];
  if (Array.isArray(r.audio_segments) && r.audio_segments.some((s) => s.speaker_label)) {
    bloques = r.audio_segments.map((s) => ({ hablante: s.speaker_label, texto: s.transcript.trim() }));
  } else if (Array.isArray(r.items) && r.items.some((i) => i.speaker_label)) {
    let actual = null;
    for (const item of r.items) {
      const palabra = item.alternatives?.[0]?.content ?? '';
      if (item.type === 'punctuation') {
        if (actual) actual.texto += palabra;
        continue;
      }
      if (!actual || item.speaker_label !== actual.hablante) {
        actual = { hablante: item.speaker_label, texto: palabra };
        bloques.push(actual);
      } else {
        actual.texto += ` ${palabra}`;
      }
    }
  } else {
    return plano;
  }

  // Unir turnos seguidos del mismo hablante
  const unidos = [];
  for (const b of bloques) {
    if (!b.texto) continue;
    const ultimo = unidos.at(-1);
    if (ultimo && ultimo.hablante === b.hablante) ultimo.texto += ` ${b.texto}`;
    else unidos.push({ ...b });
  }

  // spk_0 -> Hablante 1, en orden de aparicion
  const nombres = new Map();
  return unidos
    .map((b) => {
      if (!nombres.has(b.hablante)) nombres.set(b.hablante, `Hablante ${nombres.size + 1}`);
      return `- ${nombres.get(b.hablante)}: ${b.texto}`;
    })
    .join('\n');
}
