'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { EtiquetaCategoria, EtiquetaEstado, EtiquetaPrioridad, fechaCorta } from '@/components/Etiquetas';
import type { Junta, Pendiente } from '@/lib/tipos';

const PASOS = ['esperando_audio', 'transcribiendo', 'procesando', 'lista'] as const;

export default function DetalleJunta({ id }: { id: string }) {
  const [junta, setJunta] = useState<Junta | null>(null);
  const [noExiste, setNoExiste] = useState(false);

  const enCurso = junta ? junta.estado !== 'lista' && junta.estado !== 'error' : true;
  useEffect(() => {
    let activo = true;
    async function traer() {
      const r = await fetch(`/api/juntas/${id}`);
      if (!activo) return;
      if (r.status === 404) setNoExiste(true);
      else if (r.ok) setJunta(await r.json());
    }
    traer();
    if (!enCurso) return () => void (activo = false);
    const t = setInterval(traer, 2500);
    return () => {
      activo = false;
      clearInterval(t);
    };
  }, [id, enCurso]);

  async function alternar(p: Pendiente) {
    const estado = p.estado === 'abierto' ? 'cerrado' : 'abierto';
    setJunta((j) => j && { ...j, pendientes: j.pendientes.map((x) => (x.id === p.id ? { ...x, estado } : x)) });
    await fetch(`/api/pendientes/${p.id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ estado }),
    });
  }

  if (noExiste) return <p>Esta junta no existe o es de otro equipo. <Link href="/" className="text-acento underline">Volver</Link></p>;
  if (!junta) return <p className="text-suave">Cargando…</p>;

  const pasoActual = PASOS.indexOf(junta.estado as (typeof PASOS)[number]);

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm text-suave">← Tablero</Link>

      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{junta.titulo}</h1>
          <EtiquetaEstado estado={junta.estado} />
        </div>
        <p className="mt-1 text-sm text-suave">
          {fechaCorta(junta.creado_en)}
          {junta.turno && ` · Turno ${junta.turno}`}
          {junta.area && ` · ${junta.area}`}
        </p>
      </div>

      {enCurso && (
        <ol className="flex flex-wrap gap-2 text-sm">
          {(junta.fuente === 'audio' ? PASOS : PASOS.slice(2)).map((p, i, lista) => {
            const indice = PASOS.indexOf(p);
            const hecho = indice < pasoActual;
            const actual = indice === pasoActual;
            return (
              <li key={p} className={hecho ? 'text-acento' : actual ? 'font-medium' : 'text-suave'}>
                {hecho ? '✓ ' : actual ? '● ' : '○ '}
                {{ esperando_audio: 'Subir audio', transcribiendo: 'Separar voces y transcribir', procesando: 'Sacar pendientes', lista: 'Listo' }[p]}
                {i < lista.length - 1 && <span className="ml-2 text-suave">→</span>}
              </li>
            );
          })}
        </ol>
      )}

      {junta.estado === 'error' && (
        <p className="rounded-lg border border-peligro p-3 text-sm text-peligro">{junta.error_detalle}</p>
      )}

      {junta.resumen && (
        <section className="rounded-xl border border-borde bg-tarjeta p-5">
          <h2 className="font-semibold">Resumen</h2>
          <p className="mt-2 whitespace-pre-line">{junta.resumen}</p>
        </section>
      )}

      {junta.pendientes.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">Pendientes ({junta.pendientes.length})</h2>
          <ul className="space-y-2">
            {junta.pendientes.map((p) => (
              <li
                key={p.id}
                className={`flex gap-3 rounded-xl border border-borde bg-tarjeta p-4 ${p.estado === 'cerrado' ? 'opacity-50' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={p.estado === 'cerrado'}
                  onChange={() => alternar(p)}
                  className="mt-1 h-5 w-5 accent-[var(--acento)]"
                  aria-label="Marcar como hecho"
                />
                <div className="flex-1">
                  <p className={p.estado === 'cerrado' ? 'line-through' : ''}>{p.descripcion}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-medium">{p.responsable ?? 'Sin responsable'}</span>
                    <EtiquetaPrioridad prioridad={p.prioridad} />
                    <EtiquetaCategoria categoria={p.categoria} />
                    {p.maquina && <span className="text-suave">{p.maquina}</span>}
                    {p.linea && <span className="text-suave">{p.linea}</span>}
                    {p.fecha_limite && <span className="text-suave">para {p.fecha_limite}</span>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {junta.audio_url && (
        <section>
          <h2 className="mb-2 font-semibold">Audio</h2>
          <audio controls src={junta.audio_url} className="w-full" />
        </section>
      )}

      {junta.transcripcion && (
        <section className="rounded-xl border border-borde bg-tarjeta p-5">
          <h2 className="font-semibold">Transcripcion</h2>
          <div className="mt-2 space-y-1.5 text-sm">
            {junta.transcripcion.split('\n').map((linea, i) => {
              const corte = linea.indexOf(':');
              return corte > 0 ? (
                <p key={i}>
                  <b className="text-acento">{linea.slice(0, corte)}:</b>
                  {linea.slice(corte + 1)}
                </p>
              ) : (
                <p key={i}>{linea}</p>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
