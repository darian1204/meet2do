// Lambda juntaflow-iniciar-transcripcion
// Disparo: evento de S3 "ObjectCreated" en audios/{equipo_id}/{junta_id}.{ext}
// Hace: valida que la junta exista y arranca un trabajo de Amazon Transcribe.
// Transcribe escribe el resultado en transcripciones/... y eso dispara terminar.js.

import { TranscribeClient, StartTranscriptionJobCommand } from '@aws-sdk/client-transcribe';
import { obtenerJunta, cambiarEstado, marcarError } from '../db/db.js';
import {
  decodificarLlaveS3,
  leerLlaveAudio,
  llaveTranscripcion,
  nombreTrabajo,
} from './texto.js';

const transcribe = new TranscribeClient({});
const IDIOMA = process.env.TRANSCRIBE_IDIOMA || 'es-US';
const MAX_HABLANTES = Number(process.env.TRANSCRIBE_MAX_HABLANTES || 10);

export async function handler(event) {
  for (const registro of event.Records ?? []) {
    const bucket = registro.s3.bucket.name;
    const llave = decodificarLlaveS3(registro.s3.object.key);
    const info = leerLlaveAudio(llave);
    if (!info) {
      console.warn('Llave ignorada (no sigue audios/{equipo}/{junta}.{ext}):', llave);
      continue;
    }
    const { equipoId, juntaId, formato } = info;

    // Solo se transcriben audios de juntas que existen y son de ese equipo
    const junta = await obtenerJunta(equipoId, juntaId);
    if (!junta) {
      console.warn('Audio sin junta en la base de datos, se ignora:', llave);
      continue;
    }

    try {
      await transcribe.send(
        new StartTranscriptionJobCommand({
          TranscriptionJobName: nombreTrabajo(equipoId, juntaId),
          Media: { MediaFileUri: `s3://${bucket}/${llave}` },
          MediaFormat: formato,
          LanguageCode: IDIOMA,
          Settings: { ShowSpeakerLabels: true, MaxSpeakerLabels: MAX_HABLANTES },
          OutputBucketName: bucket,
          OutputKey: llaveTranscripcion(equipoId, juntaId),
        })
      );
      await cambiarEstado(equipoId, juntaId, 'transcribiendo', { audio_s3_key: llave });
      console.log('Transcripcion iniciada:', juntaId);
    } catch (err) {
      console.error('No se pudo iniciar la transcripcion:', juntaId, err);
      await marcarError(equipoId, juntaId, `No se pudo iniciar la transcripcion: ${err.message}`);
    }
  }
}
