// Prueba de punta a punta contra AWS y Supabase reales.
// Uso (desde backend/):  npm run probar:transcripcion -- ruta/al/audio.webm
// Crea una junta de audio, sube el archivo a S3 y espera a que las Lambdas
// la dejen en "lista" (transcrita y con pendientes) o en "error".

import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { crearJunta, obtenerJunta } from '../db/db.js';

const archivo = process.argv[2];
const bucket = process.env.JUNTAFLOW_BUCKET;
if (!archivo || !bucket) {
  console.error('Uso: npm run probar:transcripcion -- ruta/al/audio.webm  (y JUNTAFLOW_BUCKET en .env)');
  process.exit(1);
}

const EQUIPO = process.env.EQUIPO_PRUEBA || 'org_prueba';
const ext = extname(archivo).slice(1).toLowerCase();

const junta = await crearJunta({
  equipoId: EQUIPO,
  titulo: `Prueba de transcripcion ${new Date().toLocaleTimeString()}`,
  fuente: 'audio',
  creadoPor: 'user_prueba',
});
console.log('Junta creada:', junta.id);

const llave = `audios/${EQUIPO}/${junta.id}.${ext}`;
await new S3Client({}).send(
  new PutObjectCommand({ Bucket: bucket, Key: llave, Body: await readFile(archivo) })
);
console.log('Audio subido a', `s3://${bucket}/${llave}`);

const inicio = Date.now();
let estadoAnterior;
while (Date.now() - inicio < 5 * 60_000) {
  const actual = await obtenerJunta(EQUIPO, junta.id);
  if (actual.estado !== estadoAnterior) {
    console.log(`[${Math.round((Date.now() - inicio) / 1000)}s] estado: ${actual.estado}`);
    estadoAnterior = actual.estado;
  }
  if (actual.estado === 'error') {
    console.error('Error:', actual.error_detalle);
    process.exit(1);
  }
  if (actual.estado === 'lista') {
    console.log(`\nTitulo: ${actual.titulo} | Turno: ${actual.turno ?? '-'} | Area: ${actual.area ?? '-'}`);
    console.log(`\nTranscripcion:\n${actual.transcripcion}`);
    console.log(`\nResumen:\n${actual.resumen}\n\nPendientes:`);
    for (const p of actual.pendientes) {
      console.log(`- [${p.prioridad}/${p.categoria}] ${p.descripcion} -> ${p.responsable ?? 'sin asignar'}` +
        `${p.maquina ? ` (${p.maquina})` : ''}${p.fecha_limite ? ` para ${p.fecha_limite}` : ''}`);
    }
    if (process.env.BORRAR_PRUEBA !== 'no') {
      const { createClient } = await import('@supabase/supabase-js');
      await createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
        .from('juntas').delete().eq('id', junta.id);
      console.log('\n(Junta de prueba borrada de Supabase)');
    }
    process.exit(0);
  }
  await new Promise((r) => setTimeout(r, 3000));
}
console.error('Se acabo el tiempo (5 min). Revisa los logs en CloudWatch.');
process.exit(1);
