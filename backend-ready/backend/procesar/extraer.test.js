import { test } from 'node:test';
import assert from 'node:assert/strict';
import OpenAI from 'openai';
import { extraerDeJunta, construirMensaje, normalizar, resumenConTareas, describirFecha } from './extraer.js';

const TRANSCRIPCION = [
  'Hablante 1: Buenos dias. Luis, puedes revisar el inventario antes del viernes?',
  'Hablante 2: Si, yo me encargo. Tambien que Marta de contabilidad mande el reporte.',
  'Hablante 1: Perfecto.',
].join('\n');

// Viernes 25 de septiembre 2026, mediodia en Chihuahua
const FECHA = new Date('2026-09-25T18:00:00Z');

const respuestaModelo = {
  titulo: 'Arranque turno A',
  resumen: 'Luis revisara la maquina 4. Marta mandara el reporte.',
  turno: 'A',
  area: null,
  hablantes: [
    { etiqueta: 'Hablante 1', nombre: null },
    { etiqueta: 'Hablante 2', nombre: 'Luis' },
  ],
  pendientes: [
    { descripcion: 'Revisar el molde', responsable: 'Luis', fecha_limite: '2026-10-02', categoria: 'mantenimiento', prioridad: 'alta', linea: 'Linea 3', maquina: 'maquina 4' },
    { descripcion: 'Mandar el reporte de scrap', responsable: 'Marta', fecha_limite: null, categoria: 'calidad', prioridad: 'media', linea: null, maquina: null },
    { descripcion: '  ', responsable: null, fecha_limite: null, categoria: 'otro', prioridad: 'baja', linea: null, maquina: null },
  ],
};

function clienteFalso(respuesta) {
  const llamadas = [];
  return {
    llamadas,
    responses: {
      parse: async (params) => {
        llamadas.push(params);
        return respuesta;
      },
    },
  };
}

test('la fecha incluye dia de la semana en la zona del equipo', () => {
  assert.equal(describirFecha(FECHA), 'viernes 2026-09-25');
});

test('el mensaje lleva fecha, integrantes como referencia y la transcripcion', () => {
  const m = construirMensaje({
    transcripcion: TRANSCRIPCION,
    fechaJunta: FECHA,
    integrantes: [{ nombre: 'Luis', rol: 'Almacen' }, { nombre: 'Ana' }],
  });
  assert.match(m, /viernes 2026-09-25/);
  assert.match(m, /Luis \(Almacen\), Ana/);
  assert.match(m, /puede haber responsables que no esten en esta lista/);
  assert.match(m, /<transcripcion>\nHablante 1: Buenos dias/);
});

test('sin integrantes registrados no se menciona la lista', () => {
  const m = construirMensaje({ transcripcion: 'x', fechaJunta: FECHA });
  assert.doesNotMatch(m, /Integrantes/);
});

test('normaliza: quita pendientes vacios y fechas invalidas', () => {
  const r = normalizar({
    ...respuestaModelo,
    pendientes: [
      ...respuestaModelo.pendientes,
      { descripcion: 'X', responsable: ' ', fecha_limite: 'martes', categoria: 'inventada', prioridad: 'urgente', linea: '', maquina: null },
      { descripcion: 'Limpiar aceite', responsable: 'Jorge', fecha_limite: null, categoria: 'seguridad', prioridad: 'baja', linea: null, maquina: 'prensa 2' },
    ],
  });
  assert.equal(r.pendientes.length, 4);
  assert.deepEqual(r.pendientes[2], {
    descripcion: 'X', responsable: null, fecha_limite: null, categoria: 'otro', prioridad: 'media', linea: null, maquina: null,
  });
  assert.equal(r.pendientes[3].prioridad, 'alta', 'seguridad siempre es alta');
  assert.equal(r.pendientes[0].maquina, 'Maquina 4');
  assert.equal(r.turno, 'A');
});

test('el resumen termina con todas las tareas: tarea / persona / fecha', () => {
  const r = resumenConTareas('Se reviso la maquina 4.', [
    { descripcion: 'Revisar el molde', responsable: 'Luis', fecha_limite: '2026-10-02' },
    { descripcion: 'Mandar reporte', responsable: null, fecha_limite: null },
  ]);
  assert.equal(
    r,
    'Se reviso la maquina 4.\n\nTareas:\n- Revisar el molde / Luis / 02/10/2026\n- Mandar reporte / Sin responsable / Sin fecha'
  );
  assert.match(resumenConTareas('Nada.', []), /Sin tareas asignadas/);
});

test('extraerDeJunta arma la llamada y devuelve resultado limpio', async () => {
  const cliente = clienteFalso({ status: 'completed', output: [], output_parsed: respuestaModelo });
  const r = await extraerDeJunta(cliente, { transcripcion: TRANSCRIPCION, fechaJunta: FECHA });

  const params = cliente.llamadas[0];
  assert.equal(params.model, 'gpt-5.4');
  assert.deepEqual(params.reasoning, { effort: 'low' });
  assert.equal(params.text.format.type, 'json_schema', 'usa salida estructurada');
  assert.equal(params.store, false, 'no guarda la junta en OpenAI');
  assert.equal(r.pendientes.length, 2);
  assert.equal(r.pendientes[1].responsable, 'Marta'); // no estuvo en la junta
  assert.equal(r.transcripcion, TRANSCRIPCION, 'la transcripcion conserva Hablante 1, 2...');
  assert.match(r.resumen, /Tareas:\n- Revisar el molde \/ Luis \/ 02\/10\/2026\n- Mandar el reporte de scrap \/ Marta \/ Sin fecha$/);
});

test('errores del modelo se reportan claros', async () => {
  const rechazo = { status: 'completed', output: [{ type: 'message', content: [{ type: 'refusal', refusal: 'no' }] }], output_parsed: null };
  await assert.rejects(extraerDeJunta(clienteFalso(rechazo), { transcripcion: 'x' }), /refusal/);
  const cortada = { status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' }, output: [], output_parsed: null };
  await assert.rejects(extraerDeJunta(clienteFalso(cortada), { transcripcion: 'x' }), /max_output_tokens/);
  await assert.rejects(extraerDeJunta(clienteFalso({ status: 'completed', output: [], output_parsed: null }), { transcripcion: 'x' }), /JSON/);
});

test('el SDK real de OpenAI arma bien la peticion (sin llamar a la API)', async () => {
  let peticion;
  const cliente = new OpenAI({
    apiKey: 'sk-prueba',
    maxRetries: 0,
    fetch: async (url, init) => {
      peticion = { url: String(url), body: JSON.parse(init.body), headers: new Headers(init.headers) };
      return new Response(
        JSON.stringify({
          id: 'resp_1', object: 'response', created_at: 0, status: 'completed', model: 'gpt-5.4',
          output: [{
            id: 'msg_1', type: 'message', role: 'assistant', status: 'completed',
            content: [{ type: 'output_text', text: JSON.stringify(respuestaModelo), annotations: [] }],
          }],
          usage: { input_tokens: 10, output_tokens: 10, total_tokens: 20 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    },
  });

  const r = await extraerDeJunta(cliente, { transcripcion: TRANSCRIPCION, fechaJunta: FECHA });
  assert.equal(peticion.url, 'https://api.openai.com/v1/responses');
  assert.equal(peticion.body.model, 'gpt-5.4');
  assert.equal(peticion.body.reasoning.effort, 'low');
  assert.equal(peticion.headers.get('authorization'), 'Bearer sk-prueba');
  const formato = peticion.body.text.format;
  assert.equal(formato.type, 'json_schema');
  assert.equal(formato.strict, true);
  assert.deepEqual(Object.keys(formato.schema.properties), ['titulo', 'resumen', 'turno', 'area', 'hablantes', 'pendientes']);
  assert.deepEqual(formato.schema.properties.pendientes.items.properties.categoria.enum, ['seguridad', 'calidad', 'mantenimiento', 'produccion', 'materiales', 'personal', 'otro']);
  assert.equal(r.pendientes[0].responsable, 'Luis');
  assert.equal(r.pendientes[0].maquina, 'Maquina 4');
});
