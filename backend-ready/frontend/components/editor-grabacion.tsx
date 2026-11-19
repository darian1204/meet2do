"use client";

import { useEffect, useState } from "react";
import { apiProyectos } from "@/lib/client-api";
import type { Proyecto } from "@/lib/tipos-proyectos";

/**
 * Dentro del detalle de una grabacion: asignarla a un proyecto (sus tareas pasan a ese
 * tablero) y corregir titulo, transcripcion o resumen.
 */
export function EditorGrabacion({
  grabacion,
  lang,
  avisar,
  alGuardar,
}: {
  grabacion: { id: string; title: string; transcript: string; summary: string };
  lang: string;
  avisar(m: string): void;
  alGuardar(): void;
}) {
  const t = (es: string, en: string) => (lang === "es" ? es : en);
  const [proyectos, setProyectos] = useState<Proyecto[]>([]);
  const [proyecto, setProyecto] = useState("");
  const [editando, setEditando] = useState(false);
  const [titulo, setTitulo] = useState(grabacion.title);
  const [transcripcion, setTranscripcion] = useState(grabacion.transcript);
  const [resumen, setResumen] = useState(grabacion.summary);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    apiProyectos
      .projects()
      .then(setProyectos)
      .catch(() => setProyectos([]));
  }, []);

  async function guardar(datos: Parameters<typeof apiProyectos.updateRecording>[1], mensaje: string) {
    setGuardando(true);
    try {
      await apiProyectos.updateRecording(grabacion.id, datos);
      avisar(mensaje);
      alGuardar();
      setEditando(false);
    } catch (err) {
      avisar(err instanceof Error ? err.message : t("No se pudo guardar", "Could not save"));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section className="panel stack">
      <div className="row" style={{ alignItems: "end" }}>
        <label style={{ flex: 1 }}>
          {t("Enviar sus tareas al proyecto", "Send its tasks to project")}
          <select value={proyecto} onChange={(e) => setProyecto(e.target.value)}>
            <option value="">{proyectos.length ? t("Elige un proyecto", "Choose a project") : t("Crea un proyecto primero", "Create a project first")}</option>
            {proyectos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </label>
        <button
          className="button primary"
          disabled={!proyecto || guardando}
          onClick={() =>
            void guardar({ proyecto_id: proyecto }, t("Tareas enviadas al tablero del proyecto", "Tasks sent to the project board"))
          }
        >
          {t("Asignar", "Assign")}
        </button>
      </div>

      {!editando ? (
        <button className="text-button" onClick={() => setEditando(true)}>
          {t("Editar título, transcripción o resumen", "Edit title, transcript or summary")}
        </button>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            void guardar({ titulo, transcripcion, resumen }, t("Grabación guardada", "Recording saved"));
          }}
        >
          <label>
            {t("Título", "Title")}
            <input maxLength={120} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
          </label>
          <label>
            {t("Transcripción", "Transcript")}
            <textarea rows={8} value={transcripcion} onChange={(e) => setTranscripcion(e.target.value)} />
          </label>
          <label>
            {t("Resumen", "Summary")}
            <textarea rows={6} value={resumen} onChange={(e) => setResumen(e.target.value)} />
          </label>
          <div className="dialog-actions">
            <button type="button" className="button" onClick={() => setEditando(false)}>
              {t("Cancelar", "Cancel")}
            </button>
            <button className="button primary" disabled={guardando}>
              {guardando ? t("Guardando…", "Saving…") : t("Guardar", "Save")}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
