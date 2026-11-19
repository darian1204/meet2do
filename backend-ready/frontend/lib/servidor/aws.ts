import 'server-only';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';

// En Amplify las variables AWS_* estan reservadas, por eso se usan JF_AWS_*.
// En local no hacen falta: se usan las credenciales de `aws configure`.
const region = process.env.JF_AWS_REGION ?? process.env.AWS_REGION ?? 'us-east-2';
const credentials =
  process.env.JF_AWS_ACCESS_KEY_ID && process.env.JF_AWS_SECRET_ACCESS_KEY
    ? { accessKeyId: process.env.JF_AWS_ACCESS_KEY_ID, secretAccessKey: process.env.JF_AWS_SECRET_ACCESS_KEY }
    : undefined;
// Sin checksums automaticos: si no, la URL firmada exige un header que el navegador no manda
const s3 = new S3Client({ region, credentials, requestChecksumCalculation: 'WHEN_REQUIRED' });
const lambda = new LambdaClient({ region, credentials });

function bucket(): string {
  const b = process.env.JUNTAFLOW_BUCKET;
  if (!b) throw new Error('Falta JUNTAFLOW_BUCKET');
  return b;
}

// Formatos que graban los navegadores -> extension que entiende la Lambda de transcripcion
const EXTENSIONES: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'mp4',
  'audio/x-m4a': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
};

export function extensionDe(tipo: string): string | null {
  return EXTENSIONES[tipo.split(';')[0].trim().toLowerCase()] ?? null;
}

// URL para que el navegador suba el audio directo a S3 (sin pasar por nuestro servidor)
export async function urlSubidaAudio(equipoId: string, juntaId: string, tipo: string) {
  const ext = extensionDe(tipo);
  if (!ext) throw new Error(`Formato de audio no soportado: ${tipo}`);
  const contentType = tipo.split(';')[0].trim();
  const llave = `audios/${equipoId}/${juntaId}.${ext}`;
  const url = await getSignedUrl(
    s3,
    new PutObjectCommand({ Bucket: bucket(), Key: llave, ContentType: contentType }),
    { expiresIn: 15 * 60 }
  );
  return { url, llave, contentType };
}

// URL temporal para reproducir un audio privado
export async function urlLecturaAudio(llave: string) {
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket(), Key: llave }), { expiresIn: 10 * 60 });
}

// Manda una junta de texto directo a la Lambda de OpenAI (sin transcripcion)
export async function procesarJunta(equipoId: string, juntaId: string) {
  await lambda.send(
    new InvokeCommand({
      FunctionName: process.env.PROCESAR_FUNCION ?? 'juntaflow-procesar-junta',
      InvocationType: 'Event',
      Payload: JSON.stringify({ equipo_id: equipoId, junta_id: juntaId }),
    })
  );
}
