// Prueba real contra la API de OpenAI con una junta de turno de ejemplo (no toca Supabase).
// Uso (desde backend/):  npm run probar:ia   (necesita OPENAI_API_KEY en ../.env)
import OpenAI from 'openai';
import { extraerDeJunta, MODELO } from './extraer.js';

const transcripcion = [
  'Hablante 1: Buenos dias turno A. Ayer la 4 tuvo como 40 minutos de downtime por el molde. Luis, lo revisas antes de las 10?',
  'Hablante 2: Si, yo me encargo del molde. Tambien hay aceite en el pasillo de la prensa 2, alguien se puede resbalar.',
  'Hablante 1: Que Jorge de seguridad lo reporte hoy. Y el scrap de la linea 3 subio a 4 por ciento, que Carla de calidad lo revise con el primer articulo.',
].join('\n');

const inicio = Date.now();
const r = await extraerDeJunta(new OpenAI(), { transcripcion });
console.log(`${MODELO} respondio en ${((Date.now() - inicio) / 1000).toFixed(1)} s\n`);
console.log(JSON.stringify(r, null, 2));
