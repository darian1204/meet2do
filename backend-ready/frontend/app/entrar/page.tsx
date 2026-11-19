"use client";

import { useState } from "react";
import { Brand } from "@/components/brand";
import { supabaseConfigured } from "@/lib/supabase/config";
import { supabaseNavegador } from "@/lib/supabase/navegador";

export default function Entrar() {
  const [modo, setModo] = useState<"entrar" | "crear">("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const configured = supabaseConfigured();

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!configured) return;
    setConfirmation(false);
    setError(null);
    setCargando(true);
    try {
      if (modo === "crear") {
        const r = await fetch("/api/cuenta", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const datos = await r.json();
        if (!r.ok) throw new Error(datos.error ?? "No se pudo crear la cuenta");
        if (datos.needsConfirmation) {
          setConfirmation(true);
          setCargando(false);
          return;
        }
      }
      const { error } = await supabaseNavegador().auth.signInWithPassword({
        email,
        password,
      });
      if (error)
        throw new Error(
          error.message === "Invalid login credentials"
            ? "Correo o contraseña incorrectos"
            : error.message,
        );
      window.location.href = "/";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Algo falló");
      setCargando(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 16,
      }}
    >
      <section
        className="panel"
        style={{ width: "100%", maxWidth: 400, padding: 28 }}
      >
        <h1 className="login-brand" style={{ margin: 0 }}>
          <Brand />
        </h1>
        <p className="subtle-note" style={{ marginTop: 6 }}>
          {modo === "entrar" ? "Entra a tu espacio" : "Crea tu cuenta"}
        </p>
        {!configured && (
          <p role="alert">Configura Supabase para iniciar sesión.</p>
        )}
        {confirmation && (
          <p role="status">
            Revisa tu correo para confirmar tu cuenta antes de entrar.
          </p>
        )}
        <form
          onSubmit={enviar}
          style={{ display: "grid", gap: 14, marginTop: 18 }}
        >
          <label>
            Email
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              required
              minLength={8}
              autoComplete={
                modo === "entrar" ? "current-password" : "new-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && <p style={{ color: "#f87171", margin: 0 }}>{error}</p>}
          <button
            className="button primary full"
            disabled={cargando || !configured}
          >
            {cargando
              ? "Un momento…"
              : modo === "entrar"
                ? "Entrar"
                : "Crear cuenta y entrar"}
          </button>
        </form>
        <button
          className="text-button"
          style={{ marginTop: 12 }}
          onClick={() => setModo(modo === "entrar" ? "crear" : "entrar")}
        >
          {modo === "entrar" ? "Crear una cuenta" : "Ya tengo cuenta"}
        </button>
      </section>
    </main>
  );
}
