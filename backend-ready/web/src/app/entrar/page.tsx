'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseNavegador } from '@/lib/supabase/navegador';

export default function Entrar() {
  const router = useRouter();
  const [modo, setModo] = useState<'entrar' | 'crear'>('entrar');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      if (modo === 'crear') {
        const r = await fetch('/api/cuenta', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const datos = await r.json();
        if (!r.ok) throw new Error(datos.error ?? 'No se pudo crear la cuenta');
      }
      const { error } = await supabaseNavegador().auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Correo o contrasena incorrectos' : error.message);
      router.push('/');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo fallo');
      setCargando(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm py-12">
      <h1 className="text-2xl font-semibold tracking-tight">{modo === 'entrar' ? 'Entrar' : 'Crear cuenta'}</h1>
      <form onSubmit={enviar} className="mt-6 space-y-4">
        <label className="block text-sm">
          Correo
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-borde bg-tarjeta px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          Contrasena
          <input
            type="password"
            required
            minLength={8}
            autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-borde bg-tarjeta px-3 py-2"
          />
        </label>
        {error && <p className="text-sm text-peligro">{error}</p>}
        <button
          type="submit"
          disabled={cargando}
          className="w-full rounded-lg bg-acento px-4 py-2.5 font-medium text-acento-texto disabled:opacity-50"
        >
          {cargando ? 'Un momento…' : modo === 'entrar' ? 'Entrar' : 'Crear cuenta y entrar'}
        </button>
      </form>
      <p className="mt-4 text-sm text-suave">
        {modo === 'entrar' ? 'No tienes cuenta? ' : 'Ya tienes cuenta? '}
        <button onClick={() => setModo(modo === 'entrar' ? 'crear' : 'entrar')} className="text-acento underline">
          {modo === 'entrar' ? 'Crear una' : 'Entrar'}
        </button>
      </p>
    </div>
  );
}
