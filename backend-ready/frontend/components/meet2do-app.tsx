"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Columns3,
  FolderKanban,
  Home,
  Mic,
  Moon,
  Pause,
  Play,
  Search,
  Settings,
  Square,
  Sun,
  X,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { GooeyNav, MatrixOrb, TaskList, VoiceNote } from "@/components/vendor";
import { useScrollDock } from "@/hooks/use-scroll-dock";
import { useLiveTranscription } from "@/hooks/use-live-transcription";
import { Grabador, puedeGrabar } from "@/lib/grabador";
import { api, ApiError, capabilities } from "@/lib/client-api";
import ProyectosVista from "@/components/proyectos-vista";
import { EditorTarea } from "@/components/editor-tarea";
import { EditorGrabacion } from "@/components/editor-grabacion";
import { toSession, toTask, type Session, type Task } from "@/lib/ui-data";
import { supabaseNavegador } from "@/lib/supabase/navegador";

type View = "home" | "kanban" | "projects" | "recordings";
type Props = {
  email?: string | null;
  userId?: string;
  equipoId?: string;
  configurationError?: string | null;
};
const nav = [
  { id: "home", es: "Inicio", en: "Home", icon: Home },
  { id: "kanban", es: "Tareas", en: "Tasks", icon: Columns3 },
  { id: "projects", es: "Proyectos", en: "Projects", icon: FolderKanban },
  { id: "recordings", es: "Grabaciones", en: "Recordings", icon: Mic },
] as const;
function Modal({
  open,
  close,
  title,
  children,
  language,
  wide = false,
}: {
  open: boolean;
  close(): void;
  title: string;
  children: ReactNode;
  language: string;
  wide?: boolean;
}) {
  const focus = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root open={open} onOpenChange={(value) => !value && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className={`dialog ${wide ? "wide" : ""}`}
          onOpenAutoFocus={() => {
            focus.current = document.activeElement as HTMLElement;
          }}
          onCloseAutoFocus={(event) => {
            if (focus.current?.isConnected) {
              event.preventDefault();
              focus.current.focus();
            }
          }}
        >
          <div className="dialog-head">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close
              className="icon-btn"
              aria-label={language === "es" ? "Cerrar" : "Close"}
            >
              <X size={20} />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">
            {language === "es" ? "Detalles y opciones" : "Details and options"}
          </Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
function Empty({ text }: { text: string }) {
  return (
    <div className="empty">
      <FolderKanban size={30} />
      <p>{text}</p>
    </div>
  );
}

export default function Meet2doApp({
  email = null,
  userId = "",
  equipoId = "",
  configurationError = null,
}: Props = {}) {
  const [view, setView] = useState<View>("home");
  const [lang, setLang] = useState("es");
  const [theme, setTheme] = useState("system");
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [settings, setSettings] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "error" | "not-configured"
  >(configurationError ? "not-configured" : "loading");
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [detail, setDetail] = useState<Task | null>(null);
  const [taskEditor, setTaskEditor] = useState<{ open: boolean; id: string | null }>({
    open: false,
    id: null,
  });
  const [sessionDetail, setSessionDetail] = useState<Session | null>(null);
  const [record, setRecord] = useState<{
    start: number;
    elapsed: number;
    paused: boolean;
  } | null>(null);
  const [starting, setStarting] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [processingText, setProcessingText] = useState("");
  const [processingError, setProcessingError] = useState("");
  const [review, setReview] = useState(false);
  const [activeRecordingId, setActiveRecordingId] = useState<string | null>(
    null,
  );
  const [busyTask, setBusyTask] = useState<string | null>(null);
  const [tick, setTick] = useState(Date.now());
  const recorder = useRef<Grabador | null>(null);
  const startingRef = useRef(false);
  const mounted = useRef(true);
  const loadController = useRef<AbortController | null>(null);
  const processingController = useRef<AbortController | null>(null);
  const taskController = useRef<AbortController | null>(null);
  const sessionController = useRef<AbortController | null>(null);
  const busyTaskRef = useRef(false);
  const processingRef = useRef(false);
  const pendingUpload = useRef<{
    url: string;
    audio: Blob;
    contentType: string;
  } | null>(null);
  const dock = useScrollDock();
  const reducedMotion = useReducedMotion();
  const live = useLiveTranscription(lang);
  const t = (es: string, en: string) => (lang === "es" ? es : en);
  const configured = !configurationError && !!userId && !!equipoId;
  const tasks = sessions.flatMap((session) => session.tasks);
  const taskStatus = (value: Task["status"]) =>
    value === "Done" ? t("Terminada", "Done") : t("Nueva", "New");
  const date = (value: string) =>
    new Date(value).toLocaleDateString(lang === "es" ? "es-MX" : "en-US", {
      day: "numeric",
      month: "short",
    });
  const elapsed = record
    ? record.elapsed + (record.paused ? 0 : Math.max(0, tick - record.start))
    : 0;
  const clock = (value: number) =>
    `${String(Math.floor(value / 60000)).padStart(2, "0")}:${String(Math.floor(value / 1000) % 60).padStart(2, "0")}`;
  const transition = {
    duration: reducedMotion ? 0 : 0.2,
    ease: [0.23, 1, 0.32, 1] as const,
  };

  const load = useCallback(async () => {
    loadController.current?.abort();
    if (!configured) {
      setLoadState("not-configured");
      return;
    }
    const controller = new AbortController();
    loadController.current = controller;
    setLoadState("loading");
    setLoadError("");
    try {
      const list = await api.listRecordings(controller.signal);
      if (!Array.isArray(list))
        throw new Error("Respuesta de grabaciones no válida");
      const results = await Promise.all(
        list.map((item) => api.recording(item.id, controller.signal)),
      );
      if (!controller.signal.aborted && mounted.current) {
        setSessions(results.map(toSession));
        setLoadState("ready");
      }
    } catch (error) {
      if (controller.signal.aborted || !mounted.current) return;
      setLoadState("error");
      setLoadError(
        error instanceof Error
          ? error.message
          : "No se pudieron cargar las grabaciones",
      );
    }
  }, [configured]);
  useEffect(() => {
    mounted.current = true;
    void load();
    return () => {
      mounted.current = false;
      loadController.current?.abort();
      processingController.current?.abort();
      taskController.current?.abort();
      sessionController.current?.abort();
      recorder.current?.cancelar();
    };
  }, [load]);
  useEffect(() => {
    try {
      const prefs = JSON.parse(
        localStorage.getItem("meet2do-ui-preferences") || "{}",
      );
      if (["es", "en"].includes(prefs.language)) setLang(prefs.language);
      if (["system", "light", "dark"].includes(prefs.theme))
        setTheme(prefs.theme);
    } catch {
      /* Corrupted preferences never restore business data. */
    }
    setPrefsLoaded(true);
    const update = () => {
      const hash = window.location.hash.slice(1);
      if (nav.some((item) => item.id === hash)) setView(hash as View);
    };
    update();
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    if (prefsLoaded) {
      try {
        localStorage.setItem(
          "meet2do-ui-preferences",
          JSON.stringify({ language: lang, theme }),
        );
      } catch {
        /* Preferences are optional. */
      }
    }
    document.documentElement.lang = lang;
  }, [lang, theme, prefsLoaded]);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const value =
        theme === "system" ? (media.matches ? "dark" : "light") : theme;
      document.documentElement.dataset.theme = value;
      document.documentElement.classList.toggle("dark", value === "dark");
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);
  useEffect(() => {
    if (!record) return;
    const timer = window.setInterval(() => setTick(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [record]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function navigate(next: View) {
    setView(next);
    window.location.hash = next;
  }
  function handleError(error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : t("No se pudo completar la operación", "The operation failed");
    if (error instanceof ApiError && error.status === 401)
      setNotice(
        t(
          "La sesión expiró. Inicia sesión de nuevo.",
          "Your session expired. Sign in again.",
        ),
      );
    else setNotice(message);
  }
  async function setStatus(task: Task, status: Task["status"]) {
    if (
      !configured ||
      loadState !== "ready" ||
      busyTaskRef.current ||
      processingRef.current ||
      task.status === status
    )
      return;
    busyTaskRef.current = true;
    setBusyTask(task.id);
    loadController.current?.abort();
    const controller = new AbortController();
    taskController.current = controller;
    try {
      const result = toTask(
        await api.setTaskStatus(
          task.id,
          status === "Done" ? "cerrado" : "abierto",
          controller.signal,
        ),
      );
      if (!mounted.current) return;
      setSessions((current) =>
        current.map((session) => ({
          ...session,
          tasks: session.tasks.map((item) =>
            item.id === result.id ? result : item,
          ),
        })),
      );
      setDetail((current) => (current?.id === result.id ? result : current));
      setSessionDetail((current) =>
        current
          ? {
              ...current,
              tasks: current.tasks.map((item) =>
                item.id === result.id ? result : item,
              ),
            }
          : current,
      );
      setFilterStatus("all");
      setNotice(t("Estado actualizado", "Status updated"));
    } catch (error) {
      if (!controller.signal.aborted) handleError(error);
    } finally {
      busyTaskRef.current = false;
      if (mounted.current) setBusyTask(null);
    }
  }
  async function startRecording() {
    if (
      !configured ||
      startingRef.current ||
      recorder.current ||
      processingRef.current
    )
      return;
    startingRef.current = true;
    setStarting(true);
    const instance = new Grabador();
    try {
      if (!puedeGrabar())
        throw new Error(
          t(
            "Este navegador no admite grabación de audio",
            "This browser does not support audio recording",
          ),
        );
      await instance.iniciar();
      if (!mounted.current) {
        instance.cancelar();
        return;
      }
      recorder.current = instance;
      live.start();
      const now = Date.now();
      setTick(now);
      setRecord({ start: now, elapsed: 0, paused: false });
    } catch (error) {
      instance.cancelar();
      handleError(error);
    } finally {
      startingRef.current = false;
      if (mounted.current) setStarting(false);
    }
  }
  async function togglePause() {
    if (!record || !recorder.current) return;
    if (record.paused) {
      recorder.current.reanudar();
      void live.resume();
      const now = Date.now();
      setTick(now);
      setRecord({ ...record, start: now, paused: false });
    } else {
      recorder.current.pausar();
      setRecord({ start: Date.now(), elapsed, paused: true });
      await live.pause();
    }
  }
  const delay = (milliseconds: number, signal: AbortSignal) =>
    new Promise<void>((resolve, reject) => {
      if (signal.aborted) {
        reject(new DOMException("Aborted", "AbortError"));
        return;
      }
      const abort = () => {
        window.clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      };
      const timer = window.setTimeout(() => {
        signal.removeEventListener("abort", abort);
        resolve();
      }, milliseconds);
      signal.addEventListener("abort", abort, { once: true });
    });
  async function pollRecording(id: string, signal: AbortSignal) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const result = await api.recording(id, signal);
      if (result.estado === "lista") return toSession(result);
      if (result.estado === "error")
        throw new Error(
          result.error_detalle ||
            t(
              "No se pudo procesar la grabación",
              "Recording processing failed",
            ),
        );
      if (mounted.current)
        setProcessingText(
          result.estado === "transcribiendo"
            ? t("Transcribiendo", "Transcribing")
            : result.estado === "procesando"
              ? t("Analizando grabación", "Analyzing recording")
              : t("Esperando audio", "Waiting for audio"),
        );
      await delay(3000, signal);
    }
    throw new Error(
      t(
        "El procesamiento sigue pendiente. Actualiza Grabaciones para consultar el resultado.",
        "Processing is still pending. Refresh Recordings to check the result.",
      ),
    );
  }
  async function finishProcessing(id: string, controller: AbortController) {
    const completed = await pollRecording(id, controller.signal);
    if (!mounted.current) return;
    setSessions((current) => [
      completed,
      ...current.filter((item) => item.id !== completed.id),
    ]);
    setSessionDetail(completed);
    setLoadState("ready");
  }
  async function stopRecording() {
    const instance = recorder.current;
    if (!instance || processingRef.current) return;
    recorder.current = null;
    setRecord(null);
    void live.stop();
    processingRef.current = true;
    setProcessing(true);
    setReview(true);
    setProcessingError("");
    setSessionDetail(null);
    setActiveRecordingId(null);
    loadController.current?.abort();
    const controller = new AbortController();
    processingController.current = controller;
    try {
      setProcessingText(t("Subiendo audio", "Uploading audio"));
      const { audio, tipo } = await instance.detener();
      if (!audio.size)
        throw new Error(t("No se capturó audio", "No audio was captured"));
      const created = await api.createRecording(tipo, controller.signal);
      if (!mounted.current) return;
      setActiveRecordingId(created.id);
      pendingUpload.current = {
        url: created.subida.url,
        audio,
        contentType: created.subida.contentType,
      };
      await api.uploadAudio(
        created.subida.url,
        audio,
        created.subida.contentType,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      pendingUpload.current = null;
      await finishProcessing(created.id, controller);
    } catch (error) {
      if (!controller.signal.aborted && mounted.current) {
        setProcessingError(
          error instanceof Error
            ? error.message
            : t("No se pudo procesar", "Processing failed"),
        );
      }
    } finally {
      processingRef.current = false;
      if (mounted.current) {
        setProcessing(false);
        setProcessingText("");
      }
    }
  }
  async function retryProcessing() {
    if (!activeRecordingId || processingRef.current) return;
    processingRef.current = true;
    setProcessing(true);
    setProcessingError("");
    const controller = new AbortController();
    processingController.current = controller;
    try {
      const upload = pendingUpload.current;
      if (upload) {
        await api.uploadAudio(
          upload.url,
          upload.audio,
          upload.contentType,
          controller.signal,
        );
        pendingUpload.current = null;
      }
      await finishProcessing(activeRecordingId, controller);
    } catch (error) {
      if (!controller.signal.aborted && mounted.current)
        setProcessingError(error instanceof Error ? error.message : "Error");
    } finally {
      processingRef.current = false;
      if (mounted.current) setProcessing(false);
    }
  }
  async function openSession(session: Session) {
    sessionController.current?.abort();
    const controller = new AbortController();
    sessionController.current = controller;
    setSessionDetail(session);
    try {
      const result = toSession(
        await api.recording(session.id, controller.signal),
      );
      if (mounted.current)
        setSessionDetail((current) =>
          current?.id === result.id ? result : current,
        );
    } catch (error) {
      if (!controller.signal.aborted) handleError(error);
    }
  }
  const unavailable = t(
    "Esta función necesita un contrato de backend para habilitarse.",
    "This feature requires a backend contract before it can be enabled.",
  );
  const taskCard = (task: Task) => (
    <article className="task-card" key={task.id}>
      <button className="task-main" onClick={() => setDetail(task)}>
        <span className={`priority ${task.priority}`}>{task.priority}</span>
        <h4>{task.title}</h4>
        <p>{task.responsible || t("Sin responsable", "Unassigned")}</p>
        <small>{date(task.created)}</small>
      </button>
      <div
        inert={!!busyTask || processing || loadState !== "ready"}
        aria-busy={busyTask === task.id}
      >
        <TaskList
          tasks={[
            {
              id: task.id,
              label: t("Completar tarea", "Complete task"),
              done: task.status === "Done",
            },
          ]}
          locale={lang === "es" ? "es" : "en"}
          accent="var(--accent)"
          onTasksChange={(items) => {
            if (busyTaskRef.current || processingRef.current) return;
            void setStatus(task, items[0].done ? "Done" : "New");
          }}
        />
      </div>
    </article>
  );
  const projectSelector = (
    <div className="project-select">
      <span className="project-dot" />
      <select aria-label={t("Proyecto en curso", "Current project")} disabled>
        <option>
          {t("Sin proyectos conectados", "No connected projects")}
        </option>
      </select>
      <ChevronDown size={15} />
    </div>
  );
  const sessionContent = (session: Session) => (
    <div className="stack">
      <p>{date(session.date)}</p>
      {session.audioUrl ? (
        <VoiceNote
          src={session.audioUrl}
          glowEnabled={false}
          accent="var(--accent)"
          labels={
            lang === "es"
              ? {
                  play: "Reproducir",
                  pause: "Pausar",
                  seek: "Posición",
                  speed: "Velocidad",
                }
              : undefined
          }
        />
      ) : (
        <p>
          {t(
            "No hay audio disponible para esta grabación.",
            "No audio is available for this recording.",
          )}
        </p>
      )}
      <section className="panel">
        <h3>{t("Transcripción", "Transcript")}</h3>
        <p className="transcript-text">
          {session.transcript ||
            t("Transcripción pendiente", "Transcript pending")}
        </p>
      </section>
      <section className="panel">
        <h3>{t("Resumen", "Summary")}</h3>
        <p className="transcript-text">
          {session.summary || t("Resumen pendiente", "Summary pending")}
        </p>
      </section>
      <h3>{t("Tareas", "Tasks")}</h3>
      <div className="home-tasks">
        {session.tasks.map(taskCard)}
        {!session.tasks.length && (
          <Empty text={t("Sin tareas asociadas", "No linked tasks")} />
        )}
      </div>
      {session.error && <p role="alert">{session.error}</p>}
      <p className="muted">
        {t(
          "La edición de la transcripción y el resumen aún no está disponible.",
          "Transcript and summary editing is not available yet.",
        )}
      </p>
    </div>
  );
  const filtered = tasks.filter(
    (task) =>
      (filterStatus === "all" || task.status === filterStatus) &&
      `${task.title} ${task.responsible || ""}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className={`app-shell ${record ? "has-recording" : ""}`}>
        <header className="app-header">
          <button className="brand" onClick={() => navigate("home")}>
            <Brand />
          </button>
          <div className="header-right">
            <button
              className="profile-button"
              aria-label={t("Cuenta y ajustes", "Account and settings")}
              onClick={() => setSettings(true)}
            >
              <span
                className="avatar"
                style={{ width: 37, height: 37, background: "var(--lavender)" }}
              >
                {email ? (
                  email.slice(0, 2).toUpperCase()
                ) : (
                  <Settings size={19} />
                )}
              </span>
            </button>
          </div>
        </header>
        <main className="main">
          <div
            className={`page-heading ${view === "home" ? "home-heading" : ""}`}
          >
            {view !== "home" && (
              <h1>
                {
                  nav.find((item) => item.id === view)?.[
                    lang === "es" ? "es" : "en"
                  ]
                }
              </h1>
            )}
          </div>
          {loadState === "not-configured" && (
            <section className="panel" role="status">
              <p>
                {configurationError ||
                  t(
                    "Inicia sesión para conectar tus grabaciones y tareas.",
                    "Sign in to connect your recordings and tasks.",
                  )}
              </p>
              {!configurationError && (
                <a className="button" href="/entrar">
                  {t("Iniciar sesión", "Sign in")}
                </a>
              )}
            </section>
          )}
          {loadState === "loading" && (
            <p role="status">
              {t(
                "Cargando grabaciones y tareas…",
                "Loading recordings and tasks…",
              )}
            </p>
          )}
          {loadState === "error" && (
            <section className="panel" role="alert">
              <p>{loadError}</p>
              <button
                className="button"
                disabled={!!busyTask || processing}
                onClick={() => void load()}
              >
                {t("Volver a intentar", "Retry")}
              </button>
            </section>
          )}
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, transform: "translateY(8px)" }}
              animate={{ opacity: 1, transform: "translateY(0px)" }}
              exit={{ opacity: 0, transform: "translateY(-4px)" }}
              transition={transition}
            >
              {view === "home" && (
                <>
                  <motion.section
                    layout="position"
                    transition={transition}
                    className={`record-hero ${record ? "is-recording" : ""}`}
                  >
                    <div className="record-start">
                      {!record && (
                        <motion.button
                          className="record-button"
                          style={{ borderRadius: 999 }}
                          disabled={!configured || starting || processing}
                          onClick={() => void startRecording()}
                          aria-label={
                            starting
                              ? t(
                                  "Conectando micrófono",
                                  "Connecting microphone",
                                )
                              : t("Iniciar grabación", "Start recording")
                          }
                          whileHover={
                            reducedMotion ? undefined : { scale: 1.035 }
                          }
                          whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                        >
                          <Mic size={40} strokeWidth={1.7} aria-hidden="true" />
                        </motion.button>
                      )}
                    </div>
                  </motion.section>
                  {record && (
                    <section
                      className="panel live-transcript-panel"
                      aria-label={t("Transcripción en vivo", "Live transcript")}
                    >
                      <div
                        className="transcript-text"
                        aria-live="polite"
                        aria-atomic="false"
                      >
                        {live.confirmed}
                        {live.interim && (
                          <span className="transcript-interim">
                            {" "}
                            {live.interim}
                          </span>
                        )}
                      </div>
                    </section>
                  )}
                  <div className="home-project-select">{projectSelector}</div>
                  <motion.div
                    layout="position"
                    transition={transition}
                    className="dashboard-grid"
                  >
                    {[false, true].map((upcoming) => {
                      const items = tasks.filter(
                        (task) =>
                          task.status === "New" && !!task.due === upcoming,
                      );
                      return (
                        <section className="panel" key={String(upcoming)}>
                          <div className="panel-heading">
                            <div>
                              <span className="status-dot" />
                              <h3>
                                {upcoming
                                  ? t("Próximas tareas", "Upcoming tasks")
                                  : t("Tareas pendientes", "Pending tasks")}
                              </h3>
                              <span className="count">{items.length}</span>
                            </div>
                            <button
                              className="text-button"
                              onClick={() => {
                                setFilterStatus("New");
                                navigate("kanban");
                              }}
                            >
                              {t("Ver todas", "View all")}
                              <ArrowUpRight size={15} />
                            </button>
                          </div>
                          <div className="home-tasks">
                            {items.map(taskCard)}
                            {!items.length && (
                              <Empty text={t("Sin tareas", "No tasks")} />
                            )}
                          </div>
                        </section>
                      );
                    })}
                  </motion.div>
                </>
              )}
              {view === "kanban" && (
                <>
                  <div className="toolbar">
                    <div className="search-field">
                      <Search size={16} />
                      <input
                        aria-label={t("Buscar tareas", "Search tasks")}
                        placeholder={t("Buscar tareas…", "Search tasks…")}
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                      />
                    </div>
                    <select
                      value={filterStatus}
                      onChange={(event) => setFilterStatus(event.target.value)}
                      aria-label={t("Estado", "Status")}
                    >
                      <option value="all">
                        {t("Todos los estados", "All statuses")}
                      </option>
                      <option value="New">{taskStatus("New")}</option>
                      <option value="Done">{taskStatus("Done")}</option>
                    </select>
                    <button
                      className="button"
                      onClick={() => setTaskEditor({ open: true, id: null })}
                    >
                      {t("Nueva tarea", "New task")}
                    </button>
                    <button
                      className="text-button"
                      title={t(
                        "Las columnas se configuran en cada proyecto",
                        "Columns are configured per project",
                      )}
                      onClick={() => setView("projects")}
                    >
                      {t("Ordenar estados", "Reorder statuses")}
                    </button>
                  </div>
                  <div className="kanban-board">
                    {(["New", "Done"] as const).map((status) => (
                      <section
                        className="kanban-column"
                        key={status}
                        onDragOver={(event) => {
                          if (!busyTask && !processing) event.preventDefault();
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          const id = event.dataTransfer.getData("text/plain");
                          const task = tasks.find((item) => item.id === id);
                          if (task) void setStatus(task, status);
                        }}
                      >
                        <div className="column-heading">
                          <h3>{taskStatus(status)}</h3>
                          <span className="count">
                            {
                              filtered.filter((task) => task.status === status)
                                .length
                            }
                          </span>
                        </div>
                        {filtered
                          .filter((task) => task.status === status)
                          .map((task) => (
                            <div
                              key={task.id}
                              draggable={!busyTask && !processing}
                              onDragStart={(event) =>
                                event.dataTransfer.setData(
                                  "text/plain",
                                  task.id,
                                )
                              }
                            >
                              {taskCard(task)}
                            </div>
                          ))}
                        {!filtered.some((task) => task.status === status) && (
                          <Empty text={t("Sin tareas", "No tasks")} />
                        )}
                      </section>
                    ))}
                  </div>
                </>
              )}
              {view === "projects" && (
                <ProyectosVista
                  lang={lang}
                  email={email}
                  avisar={setNotice}
                  alCambiar={() => void load()}
                />
              )}
              {view === "recordings" && (
                <>
                  <div className="toolbar">
                    <button
                      className="button"
                      disabled={
                        !configured ||
                        !!busyTask ||
                        processing ||
                        loadState === "loading"
                      }
                      onClick={() => void load()}
                    >
                      {t("Actualizar", "Refresh")}
                    </button>
                  </div>
                  <div className="recording-list">
                    {sessions.map((session) => (
                      <section className="panel" key={session.id}>
                        <div className="recording-title">
                          <div>
                            <h3>{session.title}</h3>
                            <small>
                              {date(session.date)} · {session.state}
                            </small>
                          </div>
                          <button
                            className="button"
                            onClick={() => void openSession(session)}
                          >
                            {t("Abrir grabación", "Open recording")}
                            <ArrowUpRight size={16} />
                          </button>
                        </div>
                        <h4>{t("Transcripción", "Transcript")}</h4>
                        <p className="transcript-preview">
                          {session.transcript ||
                            t("Transcripción pendiente", "Transcript pending")}
                        </p>
                        <h4>{t("Resumen", "Summary")}</h4>
                        <p className="transcript-preview">
                          {session.summary ||
                            t("Resumen pendiente", "Summary pending")}
                        </p>
                      </section>
                    ))}
                    {!sessions.length && (
                      <section className="panel">
                        <Empty
                          text={t(
                            "Todavía no hay grabaciones",
                            "No recordings yet",
                          )}
                        />
                      </section>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
        <div className="dock-position">
          <motion.div
            className="dock"
            aria-hidden={!dock}
            inert={!dock}
            style={{ pointerEvents: dock ? "auto" : "none" }}
            initial={false}
            animate={{
              transform: dock ? "translateY(0%)" : "translateY(140%)",
              opacity: dock ? 1 : 0,
            }}
            transition={{ duration: reducedMotion ? 0 : 0.24 }}
          >
            <GooeyNav
              className="meet-dock-nav"
              iconOnly
              items={nav.map((item) => ({
                label: lang === "es" ? item.es : item.en,
                icon: (
                  <>
                    <item.icon size={21} />
                    <span className="dock-tooltip" aria-hidden="true">
                      {lang === "es" ? item.es : item.en}
                    </span>
                  </>
                ),
              }))}
              value={nav.findIndex((item) => item.id === view)}
              onChange={(index) => navigate(nav[index].id)}
              activeColor="var(--accent)"
              activeLabelColor="#fff"
              size="sm"
              radius={999}
              separation={8}
            />
          </motion.div>
        </div>
        <AnimatePresence>
          {record && (
            <div className="recording-position">
              <motion.div
                className="recording-bar"
                initial={{ opacity: 0, transform: "translateY(-8px)" }}
                animate={{ opacity: 1, transform: "translateY(0px)" }}
                exit={{ opacity: 0, transform: "translateY(-8px)" }}
                transition={transition}
              >
                <span className={`live-dot ${record.paused ? "paused" : ""}`} />
                <div className="recording-orb">
                  <MatrixOrb
                    state={record.paused ? "idle" : "listening"}
                    size={40}
                    color="var(--accent)"
                  />
                </div>
                <strong>
                  {record.paused
                    ? t("En pausa", "Paused")
                    : t("Grabando", "Recording")}
                </strong>
                <span>{clock(elapsed)}</span>
                <button
                  className="icon-btn"
                  onClick={() => void togglePause()}
                  aria-label={
                    record.paused
                      ? t("Reanudar", "Resume")
                      : t("Pausar", "Pause")
                  }
                >
                  {record.paused ? <Play size={20} /> : <Pause size={20} />}
                </button>
                <button
                  className="button stop-button"
                  onClick={() => void stopRecording()}
                >
                  <Square size={14} />
                  {t("Finalizar", "Finish")}
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
        {notice && (
          <div className="toast" role="status">
            {notice}
          </div>
        )}
        <Modal
          open={!!detail}
          close={() => setDetail(null)}
          title={t("Detalle de tarea", "Task details")}
          language={lang}
        >
          {detail && (
            <div className="stack">
              <h3>{detail.title}</h3>
              <p>{detail.description}</p>
              <p>
                {t("Responsable", "Assignee")}: {detail.responsible || "—"}
              </p>
              <p>
                {t("Creada", "Created")}: {date(detail.created)}
              </p>
              <p>
                {t("Fecha límite", "Due date")}:{" "}
                {detail.due ? date(detail.due) : "—"}
              </p>
              <label>
                {t("Estado", "Status")}
                <select
                  value={detail.status}
                  disabled={!!busyTask || processing}
                  onChange={(event) =>
                    void setStatus(detail, event.target.value as Task["status"])
                  }
                >
                  <option value="New">{taskStatus("New")}</option>
                  <option value="Done">{taskStatus("Done")}</option>
                </select>
              </label>
              <p className="muted">
                {t(
                  "Comentarios y archivos: próximamente.",
                  "Comments and files: coming soon.",
                )}
              </p>
              <button
                className="button primary"
                onClick={() => {
                  setTaskEditor({ open: true, id: detail.id });
                  setDetail(null);
                }}
              >
                {t("Editar tarea", "Edit task")}
              </button>
            </div>
          )}
        </Modal>
        <Modal
          open={!!sessionDetail && !review}
          close={() => setSessionDetail(null)}
          title={sessionDetail?.title || t("Grabación", "Recording")}
          language={lang}
          wide
        >
          {sessionDetail && sessionContent(sessionDetail)}
          {sessionDetail && sessionDetail.state === "lista" && (
            <EditorGrabacion
              key={sessionDetail.id}
              grabacion={sessionDetail}
              lang={lang}
              avisar={setNotice}
              alGuardar={() => void load()}
            />
          )}
        </Modal>
        <Modal
          open={review}
          close={() => {
            setReview(false);
            setSessionDetail(null);
          }}
          title={t("Revisar resumen y tareas", "Review summary and tasks")}
          language={lang}
          wide
        >
          {processing && (
            <div role="status" className="empty">
              <MatrixOrb state="thinking" size={90} color="var(--accent)" />
              <p>{processingText}</p>
            </div>
          )}
          {processingError && (
            <div role="alert">
              <p>{processingError}</p>
              {activeRecordingId && (
                <button
                  className="button"
                  disabled={processing}
                  onClick={() => void retryProcessing()}
                >
                  {t("Consultar estado", "Check status")}
                </button>
              )}
            </div>
          )}
          {sessionDetail && sessionContent(sessionDetail)}
          {!processing && sessionDetail && sessionDetail.state === "lista" && (
            <EditorGrabacion
              key={sessionDetail.id}
              grabacion={sessionDetail}
              lang={lang}
              avisar={setNotice}
              alGuardar={() => void load()}
            />
          )}
        </Modal>
        <EditorTarea
          abierto={taskEditor.open}
          cerrar={() => setTaskEditor({ open: false, id: null })}
          lang={lang}
          tareaId={taskEditor.id}
          personas={[
            ...new Set(
              tasks.map((task) => task.responsible).filter(Boolean) as string[],
            ),
          ]}
          avisar={setNotice}
          alGuardar={() => void load()}
        />
        <Modal
          open={settings}
          close={() => setSettings(false)}
          title={t("Cuenta y ajustes", "Account and settings")}
          language={lang}
        >
          <div className="stack">
            <p>{email || t("Sin sesión iniciada", "Not signed in")}</p>
            <label>
              {t("Idioma", "Language")}
              <select
                value={lang}
                disabled={!!record || starting}
                onChange={(event) => setLang(event.target.value)}
              >
                <option value="es">Español</option>
                <option value="en">English</option>
              </select>
            </label>
            <label>
              {t("Apariencia", "Appearance")}
              <select
                value={theme}
                onChange={(event) => setTheme(event.target.value)}
              >
                <option value="system">{t("Sistema", "System")}</option>
                <option value="light">{t("Claro", "Light")}</option>
                <option value="dark">{t("Oscuro", "Dark")}</option>
              </select>
            </label>
            <div className="row">
              <Sun size={17} />
              <Moon size={17} />
              <Check size={17} />
            </div>
            {configured && (
              <button
                className="button"
                disabled={!!record || processing || starting}
                onClick={async () => {
                  try {
                    const { error } = await supabaseNavegador().auth.signOut();
                    if (error) throw error;
                    window.location.assign("/entrar");
                  } catch (error) {
                    handleError(error);
                  }
                }}
              >
                {t("Cerrar sesión", "Sign out")}
              </button>
            )}
            <p className="muted">{!capabilities.projects && unavailable}</p>
            <small>
              Componentes de{" "}
              <a
                href="https://www.rareui.com/"
                target="_blank"
                rel="noreferrer"
              >
                Rare UI
              </a>
              ,{" "}
              <a
                href="https://www.interior.dev/"
                target="_blank"
                rel="noreferrer"
              >
                Interior
              </a>{" "}
              y{" "}
              <a
                href="https://www.beautifului.dev/"
                target="_blank"
                rel="noreferrer"
              >
                Beautiful UI
              </a>
              .
            </small>
          </div>
        </Modal>
      </div>
    </MotionConfig>
  );
}
