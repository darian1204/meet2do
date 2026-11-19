"use client";

import { useEffect, useState } from "react";
import { apiProyectos } from "@/lib/client-api";
import type { Proyecto, Tarea } from "@/lib/tipos-proyectos";
import { Dialogo } from "./dialogo";

const CATEGORIAS = ["seguridad", "calidad", "mantenimiento", "produccion", "materiales", "personal", "otro"] as const;

type Formulario = {
  descripcion: string;
  notas: string;
  responsable: string;
  fecha_limite: string;
  prioridad: "alta" | "media" | "baja";
  categoria: Tarea["categoria"];
  proyecto_id: string;
  columna: string;
};

const vacio = (proyectoId = ""): Formulario => ({
  descripcion: "",
  notas: "",
  responsable: "",
  fecha_limite: "",
  prioridad: "media",
  categoria: "otro",
  proyecto_id: proyectoId,
  columna: "",
});

/**
 * Crear o editar una tarea. Con `tareaId` carga la tarea del servidor y permite borrarla.
 * Sin `tareaId` crea una tarea nueva (necesita proyecto para verse en un tablero).
 */
export function EditorTarea({
  abierto,
  cerrar,
  lang,
  tareaId = null,
  proyectoId = "",
  personas = [],
  alGuardar,
  avisar,
}: {
  abierto: boolean;
  cerrar(): void;
  lang: string;
  tareaId?: string | null;
  proyectoId?: string;
  personas?: string[];
  alGuardar(): void;
  avisar(mensaje: string): void;
}) {
  const t = (es: string, en: string) => (lang === "es" ? es : en);
  const [proyectos, setProyectos] = useState<Proyecto[]>([]);
  const [f, setF] = useState<Formulario>(vacio(proyectoId));
  const [original, setOriginal] = useState<Tarea | null>(null);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!abierto) return;
    let activo = true;
    setCargando(true);
    (async () => {
      try {
        const [lista, tareas] = await Promise.all([
          apiProyectos.projects(),
          tareaId ? apiProyectos.tasks() : Promise.resolve([] as Tarea[]),
        ]);
        if (!activo) return;
        setProyectos(lista);
        const tarea = tareaId ? tareas.find((x) => x.id === tareaId) ?? null : null;
        setOriginal(tarea);
        setF(
          tarea
            ? {
                descripcion: tarea.descripcion,
                notas: tarea.notas ?? "",
                responsable: tarea.responsable ?? "",
                fecha_limite: tarea.fecha_limite ?? "",
                prioridad: tarea.prioridad,
                categoria: tarea.categoria,
                proyecto_id: tarea.proyecto_id ?? "",
                columna: tarea.columna ?? "",
              }
            : vacio(proyectoId || lista[0]?.id || ""),
        );
      } catch (e) {
        if (activo) avisar(e instanceof Error ? e.message : t("No se pudo cargar", "Could not load"));
      } finally {
        if (activo) setCargando(false);
      }
    })();
    return () => {
      activo = false;
    };
  }, [abierto, tareaId, proyectoId]);

  const proyecto = proyectos.find((p) => p.id === f.proyecto_id);
  const columnas = proyecto?.estados ?? [];
  const cambiar = <K extends keyof Formulario>(k: K, v: Formulario[K]) => setF((x) => ({ ...x, [k]: v }));

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!f.descripcion.trim()) return avisar(t("Escribe un título para la tarea", "Enter a task title"));
    if (!tareaId && !f.proyecto_id)
      return avisar(t("Elige un proyecto (o crea uno en Proyectos)", "Choose a project (or create one in Projects)"));
    setGuardando(true);
    const datos = {
      descripcion: f.descripcion,
      notas: f.notas,
      responsable: f.responsable.trim() || null,
      fecha_limite: f.fecha_limite || null,
      prioridad: f.prioridad,
      categoria: f.categoria,
      proyecto_id: f.proyecto_id || null,
      ...(f.columna && columnas.includes(f.columna) ? { columna: f.columna } : {}),
    };
    try {
      if (tareaId) await apiProyectos.updateTask(tareaId, datos);
      else await apiProyectos.createTask(datos);
      avisar(tareaId ? t("Tarea guardada", "Task saved") : t("Tarea creada", "Task created"));
      alGuardar();
      cerrar();
    } catch (err) {
      avisar(err instanceof Error ? err.message : t("No se pudo guardar", "Could not save"));
    } finally {
      setGuardando(false);
    }
  }

  async function borrar() {
    if (!tareaId || !window.confirm(t("¿Eliminar esta tarea?", "Delete this task?"))) return;
    setGuardando(true);
    try {
      await apiProyectos.deleteTask(tareaId);
      avisar(t("Tarea eliminada", "Task deleted"));
      alGuardar();
      cerrar();
    } catch (err) {
      avisar(err instanceof Error ? err.message : t("No se pudo eliminar", "Could not delete"));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialogo
      abierto={abierto}
      cerrar={cerrar}
      lang={lang}
      titulo={tareaId ? t("Editar tarea", "Edit task") : t("Nueva tarea", "New task")}
    >
      {cargando ? (
        <p className="muted">{t("Cargando…", "Loading…")}</p>
      ) : (
        <form className="stack" onSubmit={guardar}>
          <label>
            {t("Título", "Title")}
            <input
              required
              maxLength={300}
              value={f.descripcion}
              onChange={(e) => cambiar("descripcion", e.target.value)}
            />
          </label>
          <label>
            {t("Notas", "Notes")}
            <textarea rows={3} maxLength={4000} value={f.notas} onChange={(e) => cambiar("notas", e.target.value)} />
          </label>
          <div className="form-row">
            <label>
              {t("Responsable", "Assignee")}
              <input
                list="editor-tarea-personas"
                maxLength={80}
                value={f.responsable}
                onChange={(e) => cambiar("responsable", e.target.value)}
              />
              <datalist id="editor-tarea-personas">
                {personas.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </label>
            <label>
              {t("Fecha límite", "Due date")}
              <input type="date" value={f.fecha_limite} onChange={(e) => cambiar("fecha_limite", e.target.value)} />
            </label>
          </div>
          <div className="form-row">
            <label>
              {t("Prioridad", "Priority")}
              <select value={f.prioridad} onChange={(e) => cambiar("prioridad", e.target.value as Formulario["prioridad"])}>
                <option value="alta">{t("Alta", "High")}</option>
                <option value="media">{t("Media", "Medium")}</option>
                <option value="baja">{t("Baja", "Low")}</option>
              </select>
            </label>
            <label>
              {t("Categoría", "Category")}
              <select value={f.categoria} onChange={(e) => cambiar("categoria", e.target.value as Formulario["categoria"])}>
                {CATEGORIAS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="form-row">
            <label>
              {t("Proyecto", "Project")}
              <select
                value={f.proyecto_id}
                onChange={(e) => setF((x) => ({ ...x, proyecto_id: e.target.value, columna: "" }))}
              >
                <option value="">{t("Sin proyecto", "No project")}</option>
                {proyectos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Columna", "Column")}
              <select
                value={f.columna}
                disabled={!columnas.length}
                onChange={(e) => cambiar("columna", e.target.value)}
              >
                <option value="">{columnas.length ? t("Primera columna", "First column") : "—"}</option>
                {columnas.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {original?.junta_id && (
            <p className="muted">{t("Tarea detectada en una grabación.", "Task detected in a recording.")}</p>
          )}
          <div className="dialog-actions">
            {tareaId && (
              <button type="button" className="text-button" disabled={guardando} onClick={() => void borrar()}>
                {t("Eliminar", "Delete")}
              </button>
            )}
            <button type="button" className="button" onClick={cerrar}>
              {t("Cancelar", "Cancel")}
            </button>
            <button className="button primary" disabled={guardando}>
              {guardando ? t("Guardando…", "Saving…") : t("Guardar", "Save")}
            </button>
          </div>
        </form>
      )}
    </Dialogo>
  );
}
