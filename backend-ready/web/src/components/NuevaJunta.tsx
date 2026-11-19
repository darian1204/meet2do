'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Grabador, puedeGrabar, subirAudio } from '@/lib/grabador';
import { useTranscriptor } from '@/lib/transcripcion/useTranscriptor';
import { useSoporte } from '@/lib/usarSoporte';

type Paso = 'listo' | 'grabando' | 'subiendo' | 'texto' | 'enviando';

export default function NuevaJunta({ alCrear }: { alCrear: () => void }) {
  const router = useRouter();
  const grabador = useRef<Grabador | null>(null);
  const [paso, setPaso] = useState<Paso>('listo');
  const [segundos, setSegundos] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [texto, setTexto] = useState('');
  const soportado = useSoporte(puedeGrabar);
  // Vista previa en vivo (solo Chrome/Edge/Safari). La transcripcion oficial la hace el servidor.
  const vivo = useTranscriptor('es-MX');

  useEffect(() => {
    if (paso !== 'grabando') return;
    const t = setInterval(() => setSegundos(grabador.current?.segundos() ?? 0), 500);
    return () => clearInterval(t);
  }, [paso]);

  async function empezar() {
    setError(null);
    try {
      grabador.current = new Grabador();
      await grabador.current.iniciar();
      setSegundos(0);
      setPaso('grabando');
      if (vivo.soportado) vivo.iniciar();
    } catch {
      setError('No se pudo usar el microfono. Revisa el permiso en la barra de direcciones.');
    }
  }

  async function terminar() {
    if (!grabador.current) return;
    if (vivo.soportado) vivo.detener();
    setPaso('subiendo');
    try {
      const { audio, tipo, segundos: duracion } = await grabador.current.detener();
      if (duracion < 3) throw new Error('La grabacion es muy corta.');
      const r = await fetch('/api/juntas', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ fuente: 'audio', tipo }),
      });
      const datos = await r.json();
      if (!r.ok) throw new Error(datos.error ?? 'No se pudo crear la junta');
      await subirAudio(datos.subida.url, audio, datos.subida.contentType);
      alCrear();
      router.push(`/juntas/${datos.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Algo fallo al subir el audio');
      setPaso('listo');
    }
  }

  async function enviarTexto() {
    setError(null);
    setPaso('enviando');
    try {
      const r = await fetch('/api/juntas', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ fuente: 'texto', transcripcion: texto }),
      });
      const datos = await r.json();
      if (!r.ok) throw new Error(datos.error ?? 'No se pudo crear la junta');
      alCrear();
      router.push(`/juntas/${datos.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Algo fallo');
      setPaso('texto');
    }
  }

  const reloj = `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;

  return (
    <section className="rounded-xl border border-borde bg-tarjeta p-5">
      {paso === 'listo' && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={empezar}
            disabled={!soportado}
            className="rounded-lg bg-acento px-5 py-3 font-medium text-acento-texto disabled:opacity-50"
          >
            ● Grabar junta de turno
          </button>
          <button onClick={() => setPaso('texto')} className="rounded-lg border border-borde px-4 py-3 text-sm">
            Pegar texto
          </button>
          {!soportado && <p className="text-sm text-peligro">Este navegador no permite grabar audio.</p>}
        </div>
      )}

      {paso === 'grabando' && (
        <div>
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-2 font-mono text-2xl">
              <span className="h-3 w-3 animate-pulse rounded-full bg-peligro" />
              {reloj}
            </span>
            <button onClick={terminar} className="rounded-lg bg-texto px-5 py-3 font-medium text-fondo">
              Terminar y procesar
            </button>
            <button
              onClick={() => {
                grabador.current?.cancelar();
                if (vivo.soportado) vivo.detener();
                setPaso('listo');
              }}
              className="text-sm text-suave underline"
            >
              Cancelar
            </button>
          </div>
          {vivo.soportado && (
            <p className="mt-4 max-h-32 overflow-y-auto whitespace-pre-wrap text-sm text-suave">
              {vivo.segmentos.map((s) => s.texto).join(' ')} <i>{vivo.parcial}</i>
              {!vivo.segmentos.length && !vivo.parcial && 'Escuchando…'}
            </p>
          )}
        </div>
      )}

      {paso === 'subiendo' && <p className="text-suave">Subiendo audio…</p>}

      {(paso === 'texto' || paso === 'enviando') && (
        <div>
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={6}
            placeholder={'Pega aqui las notas o la transcripcion de la junta.\nEj: Ana: Luis, revisas el molde de la 4 antes de las 10?'}
            className="w-full rounded-lg border border-borde bg-fondo p-3 text-sm"
          />
          <div className="mt-3 flex gap-3">
            <button
              onClick={enviarTexto}
              disabled={paso === 'enviando' || texto.trim().length < 20}
              className="rounded-lg bg-acento px-4 py-2 font-medium text-acento-texto disabled:opacity-50"
            >
              {paso === 'enviando' ? 'Enviando…' : 'Sacar pendientes'}
            </button>
            <button onClick={() => setPaso('listo')} className="text-sm text-suave underline">
              Cancelar
            </button>
          </div>
        </div>
      )}

      {error && <p className="mt-3 text-sm text-peligro">{error}</p>}
    </section>
  );
}
