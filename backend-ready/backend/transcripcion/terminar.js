// Lambda juntaflow-terminar-transcripcion
// Disparos:
//   1. Evento de S3 "ObjectCreated" en transcripciones/{equipo_id}/{junta_id}.json (exito)
//   2. Regla de EventBridge "Transcribe Job State Change" con estado FAILED (fallo)
// Hace: lee el JSON de Transcribe, lo pasa a texto por hablante, lo guarda en la junta
// (estado -> procesando) e invoca la Lambda de procesamiento si esta configurada.
//
// Contrato con la Lambda de procesamiento (PROCESAR_FUNCION):
//   se invoca asincrona con { "equipo_id": "...", "junta_id": "..." }
//   y lee la transcripcion con obtenerJunta(equipo_id, junta_id).

import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { TranscribeClient, GetTranscriptionJobCommand } from '@aws-sdk/client-transcribe';
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { guardarTranscripcion, marcarError } from '../db/db.js';
import {
  decodificarLlaveS3,
  leerLlaveTranscripcion,
  leerNombreTrabajo,
  textoConHablantes,
} from './texto.js';

const s3 = new S3Client({});
const transcribe = new TranscribeClient({});
const lambda = new LambdaClient({});

export async function handler(event) {
  if (event.source === 'aws.transcribe') {
    return manejarFallo(event.detail);
  }

  for (const registro of event.Records ?? []) {
    const bucket = registro.s3.bucket.name;
    const llave = decodificarLlaveS3(registro.s3.object.key);
    const info = leerLlaveTranscripcion(llave);
    if (!info) {
      // Transcribe tambien escribe archivos de prueba de permisos; se ignoran
      console.warn('Llave ignorada:', llave);
      continue;
    }
    const { equipoId, juntaId } = info;

    try {
      const objeto = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: llave }));
      const json = JSON.parse(await objeto.Body.transformToString());
      const texto = textoConHablantes(json);

      if (!texto) {
        await marcarError(equipoId, juntaId, 'La transcripcion salio vacia. Revisa que el audio tenga voz.');
        continue;
      }

      await guardarTranscripcion(equipoId, juntaId, texto);
      console.log('Transcripcion guardada:', juntaId, `${texto.length} caracteres`);

      if (process.env.PROCESAR_FUNCION) {
        await lambda.send(
          new InvokeCommand({
            FunctionName: process.env.PROCESAR_FUNCION,
            InvocationType: 'Event',
            Payload: JSON.stringify({ equipo_id: equipoId, junta_id: juntaId }),
          })
        );
      }
    } catch (err) {
      console.error('Error al terminar la transcripcion:', juntaId, err);
      await marcarError(equipoId, juntaId, `Error al leer la transcripcion: ${err.message}`);
    }
  }
}

async function manejarFallo(detalle = {}) {
  if (detalle.TranscriptionJobStatus !== 'FAILED') return;
  const ids = leerNombreTrabajo(detalle.TranscriptionJobName);
  if (!ids) return; // trabajo que no es de JuntaFlow

  let motivo = 'Amazon Transcribe no pudo procesar el audio';
  try {
    const { TranscriptionJob } = await transcribe.send(
      new GetTranscriptionJobCommand({ TranscriptionJobName: detalle.TranscriptionJobName })
    );
    if (TranscriptionJob?.FailureReason) motivo += `: ${TranscriptionJob.FailureReason}`;
  } catch (err) {
    console.warn('No se pudo leer el motivo del fallo:', err.message);
  }

  console.error('Transcripcion fallida:', ids.juntaId, motivo);
  await marcarError(ids.equipoId, ids.juntaId, motivo);
}
