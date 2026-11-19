'use client';

// Hook de React/Next.js sobre Transcriptor.
//
//   const t = useTranscriptor();
//   <button onClick={t.iniciar}>Empezar junta</button>
//   <select onChange={(e) => t.cambiarHablante(e.target.value)}>...</select>
//   <p>{t.texto}<i>{t.parcial}</i></p>
//   const final = t.detener();  // mandarlo a la API como transcripcion

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSoporte } from '../usarSoporte';
import {
  Transcriptor,
  segmentosATexto,
  soportaTranscripcion,
  type EstadoTranscriptor,
  type Segmento,
} from './transcriptor';

export function useTranscriptor(idioma = 'es-MX', hablanteInicial = 'Hablante 1') {
  const ref = useRef<Transcriptor | null>(null);
  const [segmentos, setSegmentos] = useState<Segmento[]>([]);
  const [parcial, setParcial] = useState('');
  const [estado, setEstado] = useState<EstadoTranscriptor>('inactivo');
  const [error, setError] = useState<string | null>(null);
  const [hablante, setHablante] = useState(hablanteInicial);
  const soportado = useSoporte(soportaTranscripcion);

  useEffect(() => {
    return () => {
      ref.current?.detener();
    };
  }, []);

  const iniciar = useCallback(() => {
    setError(null);
    ref.current = new Transcriptor({
      idioma,
      hablanteInicial: hablante,
      onCambio: (s, p) => {
        setSegmentos(s);
        setParcial(p);
      },
      onEstado: (e, detalle) => {
        setEstado(e);
        if (e === 'error') setError(detalle ?? 'Error desconocido');
      },
    });
    ref.current.iniciar();
  }, [idioma, hablante]);

  const detener = useCallback((): string => ref.current?.detener() ?? '', []);

  const cambiarHablante = useCallback((nombre: string) => {
    setHablante(nombre);
    ref.current?.cambiarHablante(nombre);
  }, []);

  return {
    soportado,
    estado,
    error,
    hablante,
    segmentos,
    parcial,
    texto: segmentosATexto(segmentos),
    iniciar,
    detener,
    cambiarHablante,
  };
}
