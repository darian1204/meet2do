import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  decodificarLlaveS3,
  leerLlaveAudio,
  leerLlaveTranscripcion,
  nombreTrabajo,
  leerNombreTrabajo,
  textoConHablantes,
} from './texto.js';

const JUNTA = '3f2b8c1e-9a4d-4e2f-8b6a-1c2d3e4f5a6b';

test('lee llaves de audio validas', () => {
  assert.deepEqual(leerLlaveAudio(`audios/org_2abc/${JUNTA}.webm`), {
    equipoId: 'org_2abc',
    juntaId: JUNTA,
    formato: 'webm',
  });
  assert.equal(leerLlaveAudio(`audios/org_2abc/${JUNTA}.M4A`).formato, 'm4a');
});

test('rechaza llaves de audio raras', () => {
  assert.equal(leerLlaveAudio(`audios/org_2abc/${JUNTA}.exe`), null);
  assert.equal(leerLlaveAudio(`audios/../org/${JUNTA}.webm`), null);
  assert.equal(leerLlaveAudio(`otra/org_2abc/${JUNTA}.webm`), null);
  assert.equal(leerLlaveAudio('audios/org_2abc/no-es-uuid.webm'), null);
});

test('lee llaves de transcripcion e ignora el archivo de prueba de Transcribe', () => {
  assert.deepEqual(leerLlaveTranscripcion(`transcripciones/org_2abc/${JUNTA}.json`), {
    equipoId: 'org_2abc',
    juntaId: JUNTA,
  });
  assert.equal(leerLlaveTranscripcion('transcripciones/.write_access_check_file.temp'), null);
});

test('decodifica llaves de eventos de S3', () => {
  assert.equal(decodificarLlaveS3('audios/org%5F1/a+b.webm'), 'audios/org_1/a b.webm');
});

test('nombre de trabajo ida y vuelta', () => {
  const nombre = nombreTrabajo('org_2abc', JUNTA, 123);
  assert.match(nombre, /^[0-9a-zA-Z._-]+$/);
  assert.deepEqual(leerNombreTrabajo(nombre), { equipoId: 'org_2abc', juntaId: JUNTA });
  assert.equal(leerNombreTrabajo('trabajo-de-otra-app'), null);
});

test('texto por hablante desde audio_segments', () => {
  const json = {
    results: {
      transcripts: [{ transcript: 'Hola. Que tal. Mando la cotizacion.' }],
      audio_segments: [
        { speaker_label: 'spk_0', transcript: 'Hola.' },
        { speaker_label: 'spk_1', transcript: 'Que tal.' },
        { speaker_label: 'spk_1', transcript: 'Mando la cotizacion.' },
      ],
    },
  };
  assert.equal(
    textoConHablantes(json),
    '- Hablante 1: Hola.\n- Hablante 2: Que tal. Mando la cotizacion.'
  );
});

test('texto por hablante desde items (formato viejo)', () => {
  const p = (content, speaker_label) => ({ type: 'pronunciation', speaker_label, alternatives: [{ content }] });
  const json = {
    results: {
      transcripts: [{ transcript: 'Hola, Ana. Si.' }],
      items: [
        p('Hola', 'spk_0'),
        { type: 'punctuation', alternatives: [{ content: ',' }] },
        p('Ana', 'spk_0'),
        { type: 'punctuation', alternatives: [{ content: '.' }] },
        p('Si', 'spk_1'),
        { type: 'punctuation', alternatives: [{ content: '.' }] },
      ],
    },
  };
  assert.equal(textoConHablantes(json), '- Hablante 1: Hola, Ana.\n- Hablante 2: Si.');
});

test('sin hablantes regresa el texto plano, y vacio si no hay nada', () => {
  assert.equal(textoConHablantes({ results: { transcripts: [{ transcript: ' Hola. ' }] } }), 'Hola.');
  assert.equal(textoConHablantes({}), '');
});
