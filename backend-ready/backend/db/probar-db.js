// Prueba de punta a punta de db.js contra Supabase real.
// Uso: desde backend/db ->  npm run probar
// Crea una junta en el equipo org_prueba, la llena, la lee y la borra.

import { createClient } from '@supabase/supabase-js';
import {
  crearJunta,
  guardarResultado,
  guardarTarjetaTrello,
  obtenerJunta,
  listarJuntas,
} from './db.js';

const EQUIPO = 'org_prueba';

const junta = await crearJunta({
  equipoId: EQUIPO,
  titulo: 'Junta de prueba',
  fuente: 'texto',
  transcripcion: 'Ana manda la cotizacion el martes.',
  creadoPor: 'user_prueba',
});
console.log('1. creada:', junta.id, junta.estado);

const pendientes = await guardarResultado(EQUIPO, junta.id, {
  resumen: 'Ana enviara la cotizacion.',
  pendientes: [{ descripcion: 'Mandar cotizacion', responsable: 'Ana', fecha_limite: '2026-09-29' }],
});
console.log('2. pendientes guardados:', pendientes.length);

await guardarTarjetaTrello(EQUIPO, pendientes[0].id, 'https://trello.com/c/prueba');
console.log('3. tarjeta de Trello ligada');

const leida = await obtenerJunta(EQUIPO, junta.id);
console.log('4. leida:', leida.estado, '|', leida.pendientes[0].trello_card_url);

const deOtroEquipo = await obtenerJunta('org_otro', junta.id);
console.log('5. otro equipo la ve?', deOtroEquipo !== null ? 'SI (MAL)' : 'no (bien)');

const historial = await listarJuntas(EQUIPO);
console.log('6. historial:', historial.length, 'junta(s)');

const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
await admin.from('juntas').delete().eq('equipo_id', EQUIPO);
console.log('7. limpieza hecha. Todo OK');
