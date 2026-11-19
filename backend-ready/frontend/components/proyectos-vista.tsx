"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowDown, ArrowUp, Plus, Send, Trash2 } from "lucide-react";
import { apiProyectos } from "@/lib/client-api";
import type { Mensaje, Proyecto, ProyectoDetalle, Tarea } from "@/lib/tipos-proyectos";
import { Dialogo } from "./dialogo";
import { EditorTarea } from "./editor-tarea";

type Pestana = "tareas" | "chat" | "miembros" | "config";

const iniciales = (texto: string) =>
  texto
    .split(/[\s@.]+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** Vista de Proyectos conectada al backend: tablero con columnas propias, chat, miembros y ajustes. */
export default function ProyectosVista({
  lang,
  avisar,
  email,
  alCambiar,
}: {
  lang: string;
  avisar(mensaje: string): void;
  email: string | null;
  alCambiar(): void;
}) {
  const t = (es: string, en: string) => (lang === "es" ? es : en);
  const [proyectos, setProyectos] = useState<Proyecto[] | null>(null);
  const [actual, setActual] = useState<ProyectoDetalle | null>(null);
  const [pestana, setPestana] = useState<Pestana>("tareas");
  const [nuevo, setNuevo] = useState(false);
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [editor, setEditor] = useState<{ abierto: boolean; tareaId: string | null }>({ abierto: false, tareaId: null });
  const [arrastrando, setArrastrando] = useState<string | null>(null);

  const error = useCallback(
    (e: unknown) => avisar(e instanceof Error ? e.message : t("Algo falló", "Something failed")),
    // eslint-disable-next-line
    [avisar, lang],
  );

  const cargarLista = useCallback(async () => {
    try {
      setProyectos(await apiProyectos.projects());
    } catch (e) {
      error(e);
      setProyectos([]);
    }
  }, [error]);

  const abrir = useCallback(
    async (id: string) => {
      try {
        setActual(await apiProyectos.project(id));
      } catch (e) {
        error(e);
      }
    },
    [error],
  );

  const refrescar = useCallback(async () => {
    await cargarLista();
    if (actual) await abrir(actual.id);
    alCambiar();
  }, [actual, abrir, cargarLista, alCambiar]);

  useEffect(() => {
    void cargarLista();
  }, [cargarLista]);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    try {
      const p = await apiProyectos.createProject({ nombre, descripcion });
      setNuevo(false);
      setNombre("");
      setDescripcion("");
      await cargarLista();
      await abrir(p.id);
      setPestana("miembros");
      avisar(t("Proyecto creado. Agrega a tu equipo.", "Project created. Add your team."));
    } catch (err) {
      error(err);
    }
  }

  async function mover(tarea: Tarea, columna: string) {
    if (!actual || tarea.columna === columna) return;
    // Movimiento optimista: se ve de inmediato y se corrige si el servidor falla
    setActual({ ...actual, tareas: actual.tareas.map((x) => (x.id === tarea.id ? { ...x, columna } : x)) });
    try {
      await apiProyectos.updateTask(tarea.id, { columna });
      await abrir(actual.id);
      alCambiar();
    } catch (e) {
      error(e);
      await abrir(actual.id);
    }
  }

  // ------------------------------------------------------------ Lista de proyectos
  if (!actual)
    return (
      <>
        <div className="toolbar">
          <button className="button primary" onClick={() => setNuevo(true)}>
            <Plus size={16} /> {t("Nuevo proyecto", "New project")}
          </button>
        </div>
        {proyectos === null && <p className="muted">{t("Cargando…", "Loading…")}</p>}
        {proyectos?.length === 0 && (
          <div className="empty">
            <p>
              {t(
                "Todavía no hay proyectos. Crea uno para organizar tareas, miembros y el chat del equipo.",
                "No projects yet. Create one to organize tasks, members and team chat.",
              )}
            </p>
          </div>
        )}
        <div className="project-grid">
          {proyectos?.map((p) => (
            <button key={p.id} className="project-card" onClick={() => void abrir(p.id)}>
              <div className="project-card-top">
                <span className="project-dot" style={{ background: p.color }} />
                <span>{p.estados.length} {t("columnas", "columns")}</span>
              </div>
              <h2>{p.nombre}</h2>
              <p>{p.descripcion || t("Sin descripción", "No description")}</p>
              <div className="project-card-foot">
                <span>{new Date(p.creado_en).toLocaleDateString(lang === "es" ? "es-MX" : "en-US")}</span>
                <span>{t("Abrir", "Open")} →</span>
              </div>
            </button>
          ))}
        </div>
        <Dialogo abierto={nuevo} cerrar={() => setNuevo(false)} lang={lang} titulo={t("Nuevo proyecto", "New project")}>
          <form className="stack" onSubmit={crear}>
            <label>
              {t("Nombre", "Name")}
              <input required maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </label>
            <label>
              {t("Descripción", "Description")}
              <textarea rows={3} maxLength={500} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
            </label>
            <div className="dialog-actions">
              <button type="button" className="button" onClick={() => setNuevo(false)}>
                {t("Cancelar", "Cancel")}
              </button>
              <button className="button primary">{t("Crear proyecto", "Create project")}</button>
            </div>
          </form>
        </Dialogo>
      </>
    );

  // ------------------------------------------------------------ Proyecto abierto
  const personas = actual.miembros.map((m) => m.nombre);
  return (
    <section className="project-tab-content">
      <div className="project-detail-head">
        <div>
          <button className="text-button" onClick={() => setActual(null)}>
            <ArrowLeft size={15} /> {t("Proyectos", "Projects")}
          </button>
          <h2>{actual.nombre}</h2>
          {actual.descripcion && <p>{actual.descripcion}</p>}
        </div>
        {pestana === "tareas" && (
          <button className="button primary" onClick={() => setEditor({ abierto: true, tareaId: null })}>
            <Plus size={16} /> {t("Nueva tarea", "New task")}
          </button>
        )}
      </div>
      <div className="tabs" role="tablist">
        {(
          [
            ["tareas", t("Tareas", "Tasks")],
            ["chat", t("Chat", "Chat")],
            ["miembros", t("Miembros", "Members")],
            ["config", t("Configuración", "Settings")],
          ] as const
        ).map(([id, etiqueta]) => (
          <button
            key={id}
            role="tab"
            aria-selected={pestana === id}
            className={pestana === id ? "active" : ""}
            onClick={() => setPestana(id)}
          >
            {etiqueta}
          </button>
        ))}
      </div>

      {pestana === "tareas" && (
        <div className="kanban-board">
          {actual.estados.map((columna) => {
            const lista = actual.tareas.filter((x) => (x.columna ?? actual.estados[0]) === columna);
            return (
              <section
                key={columna}
                className="kanban-column"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const tarea = actual.tareas.find((x) => x.id === arrastrando);
                  setArrastrando(null);
                  if (tarea) void mover(tarea, columna);
                }}
              >
                <div className="column-heading">
                  <h3>{columna}</h3>
                  <span className="count">{lista.length}</span>
                </div>
                {lista.map((tarea) => (
                  <article
                    key={tarea.id}
                    className="task-card"
                    draggable
                    onDragStart={() => setArrastrando(tarea.id)}
                  >
                    <button className="task-main" onClick={() => setEditor({ abierto: true, tareaId: tarea.id })}>
                      <span className={`priority ${tarea.prioridad}`}>{tarea.prioridad}</span>
                      <h4>{tarea.descripcion}</h4>
                      <p>{tarea.responsable || t("Sin responsable", "Unassigned")}</p>
                      <small>
                        {[tarea.maquina, tarea.fecha_limite && `${t("Para", "Due")} ${tarea.fecha_limite}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </button>
                    <select
                      className="status-select"
                      aria-label={t("Mover a columna", "Move to column")}
                      value={tarea.columna ?? actual.estados[0]}
                      onChange={(e) => void mover(tarea, e.target.value)}
                    >
                      {actual.estados.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </article>
                ))}
                {!lista.length && <p className="drop-empty">{t("Sin tareas", "No tasks")}</p>}
              </section>
            );
          })}
        </div>
      )}

      {pestana === "chat" && <Chat proyectoId={actual.id} lang={lang} email={email} avisar={avisar} />}

      {pestana === "miembros" && (
        <Miembros proyecto={actual} lang={lang} avisar={avisar} alCambiar={() => void abrir(actual.id)} />
      )}

      {pestana === "config" && (
        <Ajustes
          proyecto={actual}
          lang={lang}
          avisar={avisar}
          alGuardar={() => void refrescar()}
          alBorrar={() => {
            setActual(null);
            void cargarLista();
            alCambiar();
          }}
        />
      )}

      <EditorTarea
        abierto={editor.abierto}
        cerrar={() => setEditor({ abierto: false, tareaId: null })}
        lang={lang}
        tareaId={editor.tareaId}
        proyectoId={actual.id}
        personas={personas}
        avisar={avisar}
        alGuardar={() => void refrescar()}
      />
    </section>
  );
}

// ------------------------------------------------------------ Chat del proyecto
function Chat({
  proyectoId,
  lang,
  email,
  avisar,
}: {
  proyectoId: string;
  lang: string;
  email: string | null;
  avisar(m: string): void;
}) {
  const t = (es: string, en: string) => (lang === "es" ? es : en);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const fin = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let activo = true;
    const traer = async () => {
      try {
        const lista = await apiProyectos.messages(proyectoId);
        if (activo) setMensajes(lista);
      } catch {
        /* se reintenta en el siguiente ciclo */
      }
    };
    void traer();
    const intervalo = setInterval(traer, 5000); // el chat se actualiza solo cada 5 s
    return () => {
      activo = false;
      clearInterval(intervalo);
    };
  }, [proyectoId]);

  useEffect(() => {
    fin.current?.scrollIntoView({ block: "end" });
  }, [mensajes.length]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!texto.trim()) return;
    setEnviando(true);
    try {
      const m = await apiProyectos.sendMessage(proyectoId, texto);
      setMensajes((x) => [...x, m]);
      setTexto("");
    } catch (err) {
      avisar(err instanceof Error ? err.message : t("No se pudo enviar", "Could not send"));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="panel chat-panel">
      <div className="messages" aria-live="polite">
        {!mensajes.length && <p className="muted">{t("Todavía no hay mensajes.", "No messages yet.")}</p>}
        {mensajes.map((m) => (
          <div className="message" key={m.id}>
            <span className="avatar" aria-hidden>
              {iniciales(m.autor)}
            </span>
            <div>
              <span>
                <strong>{m.autor === email ? t("Tú", "You") : m.autor}</strong>
                <small>
                  {new Date(m.creado_en).toLocaleTimeString(lang === "es" ? "es-MX" : "en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </small>
              </span>
              <p>{m.texto}</p>
            </div>
          </div>
        ))}
        <div ref={fin} />
      </div>
      <form className="message-input" onSubmit={enviar}>
        <input
          aria-label={t("Mensaje", "Message")}
          placeholder={t("Escribe un mensaje…", "Write a message…")}
          maxLength={2000}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <button className="button primary" disabled={enviando || !texto.trim()} aria-label={t("Enviar", "Send")}>
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}

// ------------------------------------------------------------ Miembros
function Miembros({
  proyecto,
  lang,
  avisar,
  alCambiar,
}: {
  proyecto: ProyectoDetalle;
  lang: string;
  avisar(m: string): void;
  alCambiar(): void;
}) {
  const t = (es: string, en: string) => (lang === "es" ? es : en);
  const [nombre, setNombre] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [rol, setRol] = useState<"miembro" | "admin">("miembro");

  async function agregar(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiProyectos.addMember(proyecto.id, { nombre, whatsapp: whatsapp.trim() || undefined, rol });
      setNombre("");
      setWhatsapp("");
      setRol("miembro");
      alCambiar();
    } catch (err) {
      avisar(err instanceof Error ? err.message : t("No se pudo agregar", "Could not add"));
    }
  }

  async function quitar(id: string, quien: string) {
    if (!window.confirm(t(`¿Quitar a ${quien} del proyecto?`, `Remove ${quien} from the project?`))) return;
    try {
      await apiProyectos.removeMember(proyecto.id, id);
      alCambiar();
    } catch (err) {
      avisar(err instanceof Error ? err.message : t("No se pudo quitar", "Could not remove"));
    }
  }

  return (
    <div className="panel">
      {!proyecto.miembros.length && (
        <p className="muted">
          {t(
            "Agrega a las personas del proyecto. Con su WhatsApp, n8n les manda sus tareas.",
            "Add the project's people. With their WhatsApp, n8n sends them their tasks.",
          )}
        </p>
      )}
      {proyecto.miembros.map((m) => (
        <div className="member-row" key={m.integrante_id}>
          <span className="avatar" aria-hidden>
            {iniciales(m.nombre)}
          </span>
          <div style={{ flex: 1 }}>
            <strong>{m.nombre}</strong>
            <small>
              {m.rol === "admin" ? t("Administrador", "Admin") : t("Miembro", "Member")}
              {m.whatsapp && ` · ${m.whatsapp}`}
            </small>
          </div>
          <button
            className="icon-btn"
            aria-label={t(`Quitar a ${m.nombre}`, `Remove ${m.nombre}`)}
            onClick={() => void quitar(m.integrante_id, m.nombre)}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <form className="stack" onSubmit={agregar} style={{ marginTop: 20 }}>
        <div className="form-row">
          <label>
            {t("Nombre", "Name")}
            <input required maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </label>
          <label>
            WhatsApp
            <input
              type="tel"
              placeholder="+526141234567"
              pattern="\+\d{8,15}"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
            />
          </label>
        </div>
        <div className="row">
          <select aria-label={t("Rol", "Role")} value={rol} onChange={(e) => setRol(e.target.value as typeof rol)}>
            <option value="miembro">{t("Miembro", "Member")}</option>
            <option value="admin">{t("Administrador", "Admin")}</option>
          </select>
          <button className="button primary">
            <Plus size={16} /> {t("Agregar miembro", "Add member")}
          </button>
        </div>
      </form>
    </div>
  );
}

// ------------------------------------------------------------ Configuracion
function Ajustes({
  proyecto,
  lang,
  avisar,
  alGuardar,
  alBorrar,
}: {
  proyecto: ProyectoDetalle;
  lang: string;
  avisar(m: string): void;
  alGuardar(): void;
  alBorrar(): void;
}) {
  const t = (es: string, en: string) => (lang === "es" ? es : en);
  const [nombre, setNombre] = useState(proyecto.nombre);
  const [descripcion, setDescripcion] = useState(proyecto.descripcion);
  const [estados, setEstados] = useState(proyecto.estados);
  const [nueva, setNueva] = useState("");
  const [guardando, setGuardando] = useState(false);

  const moverColumna = (i: number, d: -1 | 1) =>
    setEstados((x) => {
      const y = [...x];
      [y[i], y[i + d]] = [y[i + d], y[i]];
      return y;
    });

  async function guardar() {
    setGuardando(true);
    try {
      await apiProyectos.updateProject(proyecto.id, {
        nombre,
        descripcion,
        estados: estados.map((e) => e.trim()),
      });
      avisar(t("Proyecto guardado", "Project saved"));
      alGuardar();
    } catch (err) {
      avisar(err instanceof Error ? err.message : t("No se pudo guardar", "Could not save"));
    } finally {
      setGuardando(false);
    }
  }

  async function borrar() {
    if (
      !window.confirm(
        t(
          `¿Eliminar "${proyecto.nombre}"? Sus tareas quedan sin proyecto; el chat y los miembros se borran.`,
          `Delete "${proyecto.nombre}"? Its tasks stay without a project; chat and members are removed.`,
        ),
      )
    )
      return;
    try {
      await apiProyectos.deleteProject(proyecto.id);
      avisar(t("Proyecto eliminado", "Project deleted"));
      alBorrar();
    } catch (err) {
      avisar(err instanceof Error ? err.message : t("No se pudo eliminar", "Could not delete"));
    }
  }

  return (
    <div className="panel stack">
      <label>
        {t("Nombre", "Name")}
        <input maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} />
      </label>
      <label>
        {t("Descripción", "Description")}
        <textarea rows={2} maxLength={500} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
      </label>
      <div>
        <h3>{t("Columnas del tablero", "Board columns")}</h3>
        <p className="muted">
          {t(
            "La última columna marca la tarea como terminada.",
            "The last column marks the task as done.",
          )}
        </p>
        {estados.map((estado, i) => (
          <div className="status-order" key={i} style={{ marginTop: 8 }}>
            <input
              aria-label={t(`Columna ${i + 1}`, `Column ${i + 1}`)}
              maxLength={40}
              value={estado}
              onChange={(e) => setEstados((x) => x.map((v, j) => (j === i ? e.target.value : v)))}
            />
            <div className="status-order-controls">
              <button className="icon-btn" disabled={i === 0} aria-label={t("Subir", "Move up")} onClick={() => moverColumna(i, -1)}>
                <ArrowUp size={15} />
              </button>
              <button
                className="icon-btn"
                disabled={i === estados.length - 1}
                aria-label={t("Bajar", "Move down")}
                onClick={() => moverColumna(i, 1)}
              >
                <ArrowDown size={15} />
              </button>
              <button
                className="icon-btn"
                disabled={estados.length <= 2}
                aria-label={t("Quitar columna", "Remove column")}
                onClick={() => setEstados((x) => x.filter((_, j) => j !== i))}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
        <div className="row" style={{ marginTop: 12 }}>
          <input
            aria-label={t("Nueva columna", "New column")}
            placeholder={t("Nueva columna", "New column")}
            maxLength={40}
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
          />
          <button
            className="button"
            disabled={!nueva.trim() || estados.length >= 12}
            onClick={() => {
              // La nueva columna entra antes de la ultima (la de terminadas)
              setEstados((x) => [...x.slice(0, -1), nueva.trim(), x[x.length - 1]]);
              setNueva("");
            }}
          >
            <Plus size={15} /> {t("Agregar", "Add")}
          </button>
        </div>
      </div>
      <div className="dialog-actions">
        <button className="text-button" onClick={() => void borrar()}>
          {t("Eliminar proyecto", "Delete project")}
        </button>
        <button className="button primary" disabled={guardando} onClick={() => void guardar()}>
          {guardando ? t("Guardando…", "Saving…") : t("Guardar cambios", "Save changes")}
        </button>
      </div>
    </div>
  );
}
