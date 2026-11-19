/* eslint-disable @typescript-eslint/no-explicit-any -- la Web Speech API no tiene tipos en lib.dom */
// node --test transcripcion-web/   (Node 23.6+ corre TypeScript directo)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Transcriptor, segmentosATexto, type Segmento } from './transcriptor.ts';

const seg = (hablante: string, texto: string): Segmento => ({ hablante, texto, inicioMs: 0, finMs: 0 });

test('junta segmentos seguidos del mismo hablante', () => {
  const texto = segmentosATexto([
    seg('Ana', 'hay que mandar la cotizacion'),
    seg('Ana', 'yo la mando el martes'),
    seg('Luis', 'yo reviso el inventario'),
    seg('Ana', 'perfecto'),
  ]);
  assert.equal(
    texto,
    'Ana: Hay que mandar la cotizacion yo la mando el martes\nLuis: Yo reviso el inventario\nAna: Perfecto'
  );
});

test('ignora segmentos vacios', () => {
  assert.equal(segmentosATexto([seg('Ana', '  '), seg('Luis', 'hola')]), 'Luis: Hola');
  assert.equal(segmentosATexto([]), '');
});

// Simula la Web Speech API de Chrome para probar la clase sin navegador
class ReconocedorFalso {
  static ultimo: ReconocedorFalso;
  lang = '';
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  onstart: any; onresult: any; onerror: any; onend: any;
  constructor() { ReconocedorFalso.ultimo = this; }
  start() { this.onstart?.(); }
  stop() {}
  decir(texto: string, isFinal: boolean) {
    const r: any = [{ transcript: texto }];
    r.isFinal = isFinal;
    this.onresult({ resultIndex: 0, results: [r] });
  }
}

test('arma la transcripcion con cambios de hablante y texto a medias', () => {
  (globalThis as any).window = { webkitSpeechRecognition: ReconocedorFalso };
  const estados: string[] = [];
  const t = new Transcriptor({ hablanteInicial: 'Ana', onEstado: (e) => estados.push(e) });
  t.iniciar();
  const rec = ReconocedorFalso.ultimo;
  assert.equal(rec.lang, 'es-MX');
  assert.equal(rec.continuous, true);

  rec.decir('hay que mandar la cotización', true);
  rec.decir('Luis tú revisas', false);       // Ana va a medias...
  t.cambiarHablante('Luis');                   // ...y lo a medias se queda con Ana
  rec.decir('sí yo reviso el inventario', true);
  rec.decir('antes del viernes', false);       // a medias al detener: tambien cuenta

  const texto = t.detener();
  assert.equal(
    texto,
    'Ana: Hay que mandar la cotización Luis tú revisas\nLuis: Sí yo reviso el inventario antes del viernes'
  );
  assert.deepEqual(estados, ['escuchando', 'detenido']);
  delete (globalThis as any).window;
});

test('permiso de microfono denegado detiene y avisa', () => {
  (globalThis as any).window = { webkitSpeechRecognition: ReconocedorFalso };
  let detalle = '';
  const t = new Transcriptor({ onEstado: (e, d) => { if (e === 'error') detalle = d ?? ''; } });
  t.iniciar();
  ReconocedorFalso.ultimo.onerror({ error: 'not-allowed' });
  assert.match(detalle, /microfono/);
  delete (globalThis as any).window;
});

test('sin soporte del navegador avisa en vez de tronar', () => {
  (globalThis as any).window = {};
  let estado = '';
  new Transcriptor({ onEstado: (e) => (estado = e) }).iniciar();
  assert.equal(estado, 'error');
  delete (globalThis as any).window;
});
