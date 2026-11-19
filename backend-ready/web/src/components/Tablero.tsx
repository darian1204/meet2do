'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import NuevaJunta from '@/components/NuevaJunta';
import { EtiquetaCategoria, EtiquetaEstado, EtiquetaPrioridad, fechaCorta } from '@/components/Etiquetas';
import type { JuntaResumen, Pendiente, ProblemaRecurrente } from '@/lib/tipos';

export default function Tablero() {
  const [juntas, setJuntas] = useState<JuntaResumen[] | null>(null);
  const [recurrentes, setRecurrentes] = useState<ProblemaRecurrente[]>([]);
  const [abiertos, setAbiertos] = useState<Pendiente[]>([]);
  const [cargandoDemo, setCargandoDemo] = useState(false);

  const [version, setVersion] = useState(0);
  const cargar = useCallback(() => setVersion((v) => v + 1), []);

  // Mientras alguna junta se este procesando, refrescar seguido
  const enCurso = juntas?.some((j) => j.estado !== 'lista' && j.estado !== 'error') ?? false;
  useEffect(() => {
    let activo = true;
    async function traer() {
      const [j, r] = await Promise.all([fetch('/api/juntas'), fetch('/api/recurrentes')]);
      if (!activo) return;
      if (j.ok) setJuntas(await j.json());
      if (r.ok) {
        const datos = await r.json();
        setRecurrentes(datos.recurrentes);
        setAbiertos(datos.abiertos);
      }
    }
    traer();
    const t = setInterval(traer, enCurso ? 3000 : 20000);
    return () => {
      activo = false;
      clearInterval(t);
    };
  }, [version, enCurso]);

  async function cargarDemo() {
    setCargandoDemo(true);
    await fetch('/api/demo', { method: 'POST' });
    cargar();
    setCargandoDemo(false);
  }

  return (
    <div className="space-y-6">
      <NuevaJunta alCrear={cargar} />

      {recurrentes.length > 0 && (
        <section className="rounded-xl border border-peligro/40 bg-tarjeta p-5">
          <h2 className="font-semibold">Problemas que se repiten (14 dias)</h2>
          <ul className="mt-3 space-y-2">
            {recurrentes.map((p) => (
              <li key={p.punto} className="flex flex-wrap items-baseline gap-x-3">
                <span className="font-medium text-peligro">{p.punto}</span>
                <span className="text-sm">
                  en {p.juntas} juntas · {p.abiertos} abiertos
                  {p.de_seguridad > 0 && ` · ${p.de_seguridad} de seguridad`}
                </span>
                <span className="text-sm text-suave">Ultimo: {p.ultimo_pendiente}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section>
          <h2 className="mb-3 font-semibold">Juntas</h2>
          {juntas === null && <p className="text-suave">Cargando…</p>}
          {juntas?.length === 0 && (
            <div className="rounded-xl border border-dashed border-borde p-5 text-sm text-suave">
              Todavia no hay juntas.{' '}
              <button onClick={cargarDemo} disabled={cargandoDemo} className="text-acento underline">
                {cargandoDemo ? 'Cargando…' : 'Cargar juntas de ejemplo'}
              </button>
            </div>
          )}
          <ul className="space-y-2">
            {juntas?.map((j) => (
              <li key={j.id}>
                <Link href={`/juntas/${j.id}`} className="block rounded-xl border border-borde bg-tarjeta p-4 hover:border-acento">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{j.titulo}</span>
                    <EtiquetaEstado estado={j.estado} />
                  </div>
                  <div className="mt-1 text-sm text-suave">
                    {fechaCorta(j.creado_en)}
                    {j.turno && ` · Turno ${j.turno}`}
                    {j.estado === 'lista' && ` · ${j.pendientes[0]?.count ?? 0} pendientes`}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-3 font-semibold">Pendientes abiertos</h2>
          {abiertos.length === 0 && <p className="text-sm text-suave">Nada abierto.</p>}
          <ul className="space-y-2">
            {abiertos.map((p) => (
              <li key={p.id} className="rounded-xl border border-borde bg-tarjeta p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <EtiquetaPrioridad prioridad={p.prioridad} />
                  <EtiquetaCategoria categoria={p.categoria} />
                  {p.maquina && <span className="text-xs text-suave">{p.maquina}</span>}
                </div>
                <p className="mt-1.5 text-sm">{p.descripcion}</p>
                <p className="text-xs text-suave">
                  {p.responsable ?? 'Sin responsable'}
                  {p.fecha_limite && ` · para ${p.fecha_limite}`}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
