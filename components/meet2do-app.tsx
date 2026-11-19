"use client";

import { useEffect, useState, useRef, type ReactNode } from "react";
import {
  motion,
  AnimatePresence,
  MotionConfig,
  useReducedMotion,
} from "motion/react";
import { useLiveTranscription } from "@/hooks/use-live-transcription";
import { useScrollDock } from "@/hooks/use-scroll-dock";
import * as Dialog from "@radix-ui/react-dialog";
import { Brand } from "@/components/brand";
import {
  CopyButton,
  VoiceNote,
  MatrixOrb,
  GooeyNav,
  DeleteButton,
  TaskList,
  ReorderList,
} from "@/components/vendor";
import {
  Home,
  Columns3,
  FolderKanban,
  FileText,
  Users,
  Mic,
  Paperclip,
  Plus,
  ArrowUpRight,
  Search,
  ChevronDown,
  Pause,
  Play,
  Square,
  X,
  Send,
  Settings,
  Check,
  Download,
  AudioLines,
  ArrowLeft,
  MoreHorizontal,
  Sun,
  Moon,
  GripVertical,
} from "lucide-react";

type Person = { id: string; name: string; initials: string; color: string };
type Project = {
  id: string;
  name: string;
  description: string;
  color: string;
  members: string[];
  admin: string;
  statuses: string[];
};
type Task = {
  id: string;
  title: string;
  description: string;
  project: string;
  status: string;
  priority: string;
  assignees: string[];
  created: string;
  createdBy?: string;
  comments: { author: string; text: string; date: string }[];
};
type Session = {
  id: string;
  owner?: string;
  projects?: string[];
  title: string;
  transcript: string;
  summary: string;
  duration: number;
  date: string;
  tasks: string[];
};
type Attachment = {
  id: string;
  name: string;
  type: string;
  size: number;
  task: string;
  owner: string;
  url?: string;
  demo?: boolean;
};
type Data = {
  people: Person[];
  projects: Project[];
  tasks: Task[];
  sessions: Session[];
  files: Attachment[];
  chats: Record<string, { author: string; text: string; date: string }[]>;
};
const uid = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const now = () => new Date().toISOString();
const displayColor = (color?: string) => {
  const colors: Record<string, string> = {
    "#c7e8b3": "#5b2b83",
    "#ddc6f3": "#eee5f4",
    "#f0c89d": "#70627a",
    "#a8d6dd": "#eee5f4",
  };
  return color ? colors[color.toLowerCase()] || color : undefined;
};
const people: Person[] = [
  { id: "darian", name: "Darian Maynez", initials: "DM", color: "#eee5f4" },
  { id: "ana", name: "Ana García", initials: "AG", color: "#eee5f4" },
  { id: "leo", name: "Leonardo Ruiz", initials: "LR", color: "#70627a" },
  { id: "sofia", name: "Sofía Martínez", initials: "SM", color: "#ff725e" },
];
const projects: Project[] = [
  {
    id: "p1",
    name: "Website redesign",
    description: "Una experiencia más simple, humana y memorable.",
    color: "#eee5f4",
    members: ["darian", "ana", "leo", "sofia"],
    admin: "darian",
    statuses: ["New", "Ready", "In process", "Done"],
  },
  {
    id: "p2",
    name: "App móvil",
    description: "Todo el equipo, conectado desde cualquier lugar.",
    color: "#eee5f4",
    members: ["darian", "ana", "sofia"],
    admin: "ana",
    statuses: ["New", "Ready", "In process", "Done"],
  },
  {
    id: "p3",
    name: "Lanzamiento de marca",
    description: "Demos forma a lo que viene después.",
    color: "#70627a",
    members: ["darian", "leo"],
    admin: "darian",
    statuses: ["New", "Ready", "In process", "Done"],
  },
];
const taskTitles = [
  "Definir la dirección visual",
  "Explorar referencias de interfaz",
  "Diseñar el flujo de onboarding",
  "Crear el sistema de componentes",
  "Revisar la propuesta con el equipo",
  "Documentar decisiones de diseño",
  "Preparar prototipo interactivo",
  "Auditar la experiencia actual",
];
const initial: Data = {
  people,
  projects,
  tasks: taskTitles.map((title, i) => ({
    id: `t${i}`,
    title,
    description: [
      "Alinear la propuesta con los objetivos del proyecto y compartir una primera versión con el equipo.",
      "Recopilar referencias que nos ayuden a construir una interfaz clara y consistente.",
    ][i % 2],
    project: "p1",
    status: [
      "New",
      "New",
      "Ready",
      "Ready",
      "In process",
      "In process",
      "Done",
      "Done",
    ][i],
    priority: [
      "Alta",
      "Media",
      "Media",
      "Alta",
      "Baja",
      "Media",
      "Alta",
      "Baja",
    ][i],
    assignees: [people[i % 4].id, ...(i === 0 ? ["ana"] : [])],
    created: "2026-09-26T09:00:00Z",
    comments:
      i === 0
        ? [
            {
              author: "ana",
              text: "Me gusta la dirección. Voy a preparar algunas referencias para revisarlas juntos.",
              date: "2026-09-26T10:00:00Z",
            },
          ]
        : [],
  })),
  sessions: [
    {
      id: "s1",
      title: "Kickoff · Website redesign",
      transcript:
        "Darian: Queremos una experiencia más simple y amigable. Ana: Puedo explorar las referencias de interfaz. Leonardo: Trabajaré en el sistema de componentes. Sofía: Revisemos el onboarding la próxima semana. Darian: Perfecto, primero confirmemos la dirección visual con todo el equipo.",
      summary:
        "El equipo alineó la dirección del rediseño: una experiencia simple y amigable. Se definieron los siguientes pasos para referencias, componentes y onboarding.",
      duration: 1250,
      date: "2026-09-26T09:00:00Z",
      tasks: ["t0", "t1", "t2", "t3"],
    },
  ],
  files: [
    {
      id: "f1",
      name: "Brief del proyecto.txt",
      type: "text/plain",
      size: 1240,
      task: "t0",
      owner: "darian",
      demo: true,
    },
  ],
  chats: {
    p1: [
      {
        author: "ana",
        text: "¡Hola equipo! Dejé las primeras referencias en las tareas. ¿Qué les parece la nueva dirección?",
        date: "2026-09-26T10:00:00Z",
      },
      {
        author: "darian",
        text: "Se ve muy bien. Lo revisamos en la próxima sesión ✨",
        date: "2026-09-26T10:05:00Z",
      },
    ],
  },
};
const nav = [
  { id: "home", es: "Inicio", en: "Home", icon: Home },
  { id: "kanban", es: "Tareas", en: "Tasks", icon: Columns3 },
  { id: "projects", es: "Proyectos", en: "Projects", icon: FolderKanban },
  { id: "recordings", es: "Grabaciones", en: "Recordings", icon: Mic },
];
function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
  language = "es",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
  language?: string;
}) {
  const previousFocus = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className={`dialog ${wide ? "wide" : ""}`}
          onOpenAutoFocus={() => {
            previousFocus.current = document.activeElement as HTMLElement;
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (previousFocus.current?.isConnected)
              previousFocus.current.focus();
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
            {language === "es"
              ? "Formulario y detalles de Meet2do"
              : "Meet2do form and details"}
          </Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
function Avatar({ person, size = 30 }: { person?: Person; size?: number }) {
  return (
    <span
      className="avatar"
      style={{
        background: displayColor(person?.color),
        width: size,
        height: size,
      }}
      title={person?.name}
    >
      {person?.initials || "?"}
    </span>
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

export default function Meet2doApp() {
  const [data, setData] = useState<Data>(initial),
    [loaded, setLoaded] = useState(false),
    [view, setView] = useState("home"),
    [projectId, setProjectId] = useState("p1"),
    [user, setUser] = useState("darian"),
    [lang, setLang] = useState("es"),
    [theme, setTheme] = useState("dark"),
    [settings, setSettings] = useState(false),
    [auth, setAuth] = useState(false),
    [register, setRegister] = useState(false),
    [authIdentity, setAuthIdentity] = useState("darian"),
    [authName, setAuthName] = useState(""),
    [authEmail, setAuthEmail] = useState(""),
    [authPassword, setAuthPassword] = useState(""),
    [notice, setNotice] = useState(""),
    [detail, setDetail] = useState<Task | null>(null),
    [comment, setComment] = useState(""),
    [projectDetail, setProjectDetail] = useState<string | null>(null),
    [projectTab, setProjectTab] = useState("chat"),
    [chat, setChat] = useState(""),
    [search, setSearch] = useState(""),
    [draggedTask, setDraggedTask] = useState<string | null>(null),
    [dropTarget, setDropTarget] = useState<string | null>(null),
    [filterStatus, setFilterStatus] = useState("all"),
    [filterPerson, setFilterPerson] = useState("all"),
    [newProject, setNewProject] = useState(false),
    [projectName, setProjectName] = useState(""),
    [projectDescription, setProjectDescription] = useState(""),
    [memberDialog, setMemberDialog] = useState(false),
    [newMember, setNewMember] = useState(""),
    [customStatus, setCustomStatus] = useState(""),
    [statusDialog, setStatusDialog] = useState(false),
    [reorderDialog, setReorderDialog] = useState(false),
    [record, setRecord] = useState<{
      start: number;
      elapsed: number;
      paused: boolean;
    } | null>(null),
    [tick, setTick] = useState(Date.now()),
    [processing, setProcessing] = useState(false),
    [review, setReview] = useState(false),
    [selectedProjects, setSelectedProjects] = useState<string[]>(["p1"]),
    [suggestions, setSuggestions] = useState<Task[]>([]),
    [draftSession, setDraftSession] = useState<Session | null>(null),
    [sessionDetail, setSessionDetail] = useState<Session | null>(null),
    [preview, setPreview] = useState<Attachment | null>(null);
  const transcription = useLiveTranscription(lang);
  const [finishingRecording, setFinishingRecording] = useState(false);
  const dock = useScrollDock();
  const reducedMotion = useReducedMotion();
  const deleteLabels =
    lang === "es"
      ? undefined
      : {
          delete: "Delete",
          confirm: "Confirm",
          cancel: "Cancel",
          deleted: "Deleted",
          kept: "Kept",
        };
  const t = (es: string, en: string) => (lang === "es" ? es : en);
  const project =
    data.projects.find((p) => p.id === projectId && p.members.includes(user)) ||
    data.projects.find((p) => p.members.includes(user)) ||
    data.projects[0];
  const me = data.people.find((p) => p.id === user) || data.people[0];
  const currentProject =
    data.projects.find((p) => p.id === projectDetail) || project;
  const isAdmin = currentProject?.admin === user;
  const canAccess = (id: string) =>
    !!data.projects.find((p) => p.id === id)?.members.includes(user);
  const canAccessSession = (session: Session) =>
    session.owner === user ||
    (
      session.projects ||
      data.tasks
        .filter((task) => session.tasks.includes(task.id))
        .map((task) => task.project)
    ).some(canAccess);
  const accessibleSessions = data.sessions.filter(canAccessSession);
  function clearIdentityContext() {
    setProjectDetail(null);
    setDetail(null);
    setSessionDetail(null);
    setPreview(null);
    setComment("");
    setChat("");
    setSearch("");
    setFilterStatus("all");
    setFilterPerson("all");
    setReview(false);
    setDraftSession(null);
    setMemberDialog(false);
    setNewProject(false);
    setStatusDialog(false);
  }
  function selectIdentity(id: string) {
    if (record) return;
    clearIdentityContext();
    setUser(id);
    setProjectId(data.projects.find((p) => p.members.includes(id))?.id || "");
  }
  const statusName = (s: string) =>
    lang === "es"
      ? (
          {
            New: "Nueva",
            Ready: "Lista para iniciar",
            "In process": "En proceso",
            Done: "Terminada",
          } as Record<string, string>
        )[s] || s
      : s;
  const date = (s: string) =>
    new Date(s).toLocaleDateString(lang === "es" ? "es-MX" : "en-US", {
      day: "numeric",
      month: "short",
    });
  const notify = (s: string) => setNotice(s);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("meet2do-demo-v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.data?.projects?.length) {
          setData({
            ...parsed.data,
            files: parsed.data.files.filter((f: Attachment) => f.demo),
          });
          const restoredUser = parsed.data.people.some(
            (p: Person) => p.id === parsed.user,
          )
            ? parsed.user
            : parsed.data.people[0].id;
          setUser(restoredUser);
          const restoredProject =
            parsed.data.projects.find(
              (p: Project) =>
                p.id === parsed.projectId && p.members.includes(restoredUser),
            ) ||
            parsed.data.projects.find((p: Project) =>
              p.members.includes(restoredUser),
            );
          setProjectId(restoredProject?.id || "");
          setLang(parsed.lang || "es");
          setTheme(parsed.theme || "dark");
        }
      }
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) {
      try {
        localStorage.setItem(
          "meet2do-demo-v1",
          JSON.stringify({
            data: { ...data, files: data.files.map(({ url, ...f }) => f) },
            user,
            projectId,
            lang,
            theme,
          }),
        );
      } catch {
        setNotice(
          lang === "es"
            ? "No se pudo guardar en este navegador"
            : "Unable to save in this browser",
        );
      }
    }
  }, [data, user, projectId, lang, theme, loaded]);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const resolved =
        theme === "system" ? (media.matches ? "dark" : "light") : theme;
      document.documentElement.dataset.theme = resolved;
      document.documentElement.classList.toggle("dark", resolved === "dark");
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);
  useEffect(() => {
    if (!record) return;
    const id = setInterval(() => setTick(Date.now()), 500);
    return () => clearInterval(id);
  }, [record]);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(id);
  }, [notice]);
  useEffect(() => {
    const listening = transcription.status === "listening";
    const n = Date.now();
    setTick(n);
    setRecord((r) =>
      r && r.paused === listening
        ? {
            start: n,
            elapsed: r.elapsed + (r.paused ? 0 : n - r.start),
            paused: !listening,
          }
        : r,
    );
  }, [transcription.status]);
  const elapsed = record
    ? record.elapsed + (record.paused ? 0 : Math.max(0, tick - record.start))
    : 0;
  const clock = (n: number) =>
    `${String(Math.floor(n / 60000)).padStart(2, "0")}:${String(Math.floor(n / 1000) % 60).padStart(2, "0")}`;
  function closeTask() {
    if (!detail) return;
    const original = data.tasks.find((x) => x.id === detail.id);
    if (
      (!original || JSON.stringify(original) !== JSON.stringify(detail)) &&
      !window.confirm(
        t("¿Descartar los cambios sin guardar?", "Discard unsaved changes?"),
      )
    )
      return;
    if (!original)
      setData((d) => ({
        ...d,
        files: d.files.filter((f) => f.task !== detail.id),
      }));
    setComment("");
    setDetail(null);
  }
  function saveTask(task: Task) {
    if (!task.title.trim()) {
      notify(t("Escribe un título para la tarea", "Enter a task title"));
      return;
    }
    task = { ...task, title: task.title.trim() };
    const original = data.tasks.find((x) => x.id === task.id);
    if (
      !canAccess(task.project) ||
      (original && !canAccess(original.project))
    ) {
      notify(
        t(
          "No perteneces a este proyecto",
          "You are not a member of this project",
        ),
      );
      return;
    }
    const members =
      data.projects.find((p) => p.id === task.project)?.members || [];
    task = {
      ...task,
      assignees: task.assignees.filter((id) => members.includes(id)),
    };
    task = { ...task, createdBy: task.createdBy || user };
    setData((d) => ({
      ...d,
      tasks: d.tasks.some((x) => x.id === task.id)
        ? d.tasks.map((x) => (x.id === task.id ? task : x))
        : [...d.tasks, task],
    }));
    notify(t("Tarea guardada en esta demo", "Task saved in this demo"));
    setDetail(null);
  }
  function createTask() {
    if (!canAccess(projectId)) return;
    setDetail({
      id: uid(),
      title: "",
      description: "",
      project: projectId,
      status: "New",
      priority: "Media",
      assignees: [],
      created: now(),
      createdBy: user,
      comments: [],
    });
  }
  function move(id: string, status: string) {
    const task = data.tasks.find((x) => x.id === id);
    if (
      !task ||
      !canAccess(task.project) ||
      !data.projects
        .find((p) => p.id === task.project)
        ?.statuses.includes(status)
    )
      return;
    setData((d) => ({
      ...d,
      tasks: d.tasks.map((x) => (x.id === id ? { ...x, status } : x)),
    }));
    // A status filter must not hide the card immediately after moving it.
    if (filterStatus !== "all" && filterStatus !== status) {
      setFilterStatus("all");
    }
    setDraggedTask(null);
    setDropTarget(null);
    if (task.status !== status) {
      notify(
        t(
          `Tarea movida a ${statusName(status)}`,
          `Task moved to ${statusName(status)}`,
        ),
      );
    }
  }
  function deleteTask(task: Task) {
    if (!canAccess(task.project)) return;
    data.files
      .filter((f) => f.task === task.id && f.url)
      .forEach((f) => URL.revokeObjectURL(f.url!));
    setData((d) => ({
      ...d,
      tasks: d.tasks.filter((x) => x.id !== task.id),
      files: d.files.filter((x) => x.task !== task.id),
      sessions: d.sessions.map((s) => ({
        ...s,
        tasks: s.tasks.filter((id) => id !== task.id),
      })),
    }));
    setDetail(null);
    setComment("");
    notify(t("Tarea eliminada", "Task deleted"));
  }
  function reorderStatuses(statuses: string[]) {
    if (
      !canAccess(project.id) ||
      statuses.length !== project.statuses.length ||
      new Set(statuses).size !== statuses.length ||
      statuses.some((s) => !project.statuses.includes(s))
    )
      return;
    setData((d) => ({
      ...d,
      projects: d.projects.map((p) =>
        p.id === project.id ? { ...p, statuses } : p,
      ),
    }));
  }
  async function stopRecording() {
    if (finishingRecording) return;
    setFinishingRecording(true);
    const realTranscript = await transcription.stop();
    setFinishingRecording(false);
    const duration = Math.max(1, Math.floor(elapsed / 1000));
    setRecord(null);
    const session = {
      id: uid(),
      owner: user,
      projects: [projectId],
      title: t("Nueva sesión de equipo", "New team session"),
      transcript: realTranscript,
      summary: t(
        "El equipo revisó los avances y acordó preparar una propuesta visual y documentar las decisiones. Revisa y asigna las tareas sugeridas antes de agregarlas al tablero.",
        "The team reviewed progress and agreed to prepare a visual proposal and document decisions. Review and assign suggested tasks before adding them to the board.",
      ),
      duration,
      date: now(),
      tasks: [],
    };
    setDraftSession(session);
    setProcessing(true);
    setTimeout(() => setProcessing(false), 650);
    setSelectedProjects([projectId]);
    setSuggestions(
      [
        t("Preparar propuesta visual", "Prepare visual proposal"),
        t("Documentar decisiones del equipo", "Document team decisions"),
      ].map((title) => ({
        id: uid(),
        title,
        description: "",
        project: projectId,
        status: "New",
        priority: "Media",
        assignees: [],
        created: now(),
        createdBy: user,
        comments: [],
      })),
    );
    setReview(true);
  }
  function upload(files: FileList | null, taskId: string) {
    const task =
      data.tasks.find((x) => x.id === taskId) ||
      (detail?.id === taskId ? detail : null);
    if (!task || !canAccess(task.project)) return;
    if (!files) return;
    const list = Array.from(files).map((f) => ({
      id: uid(),
      name: f.name,
      type: f.type,
      size: f.size,
      task: taskId,
      owner: user,
      url: URL.createObjectURL(f),
    }));
    setData((d) => ({ ...d, files: [...d.files, ...list] }));
    notify(
      t(
        "Archivos añadidos. Disponibles durante esta sesión.",
        "Files added. Available for this session.",
      ),
    );
  }
  function download(f: Attachment) {
    const a = document.createElement("a");
    a.href =
      f.url ||
      URL.createObjectURL(
        new Blob(
          [
            "Meet2do · Archivo de demostración\nBrief del proyecto: construir una experiencia simple, amigable y colaborativa.",
          ],
          { type: "text/plain" },
        ),
      );
    a.download = f.name;
    a.click();
  }
  const visibleTasks = data.tasks.filter(
    (x) =>
      x.project === projectId &&
      (!search || x.title.toLowerCase().includes(search.toLowerCase())) &&
      (filterStatus === "all" || x.status === filterStatus) &&
      (filterPerson === "all" || x.assignees.includes(filterPerson)),
  );
  const taskCard = (task: Task, compact = false) => (
    <motion.article
      layout
      key={task.id}
      className={`task-card ${compact ? "compact" : ""} ${draggedTask === task.id ? "dragging" : ""}`}
      draggable={!compact}
      onDragEndCapture={() => {
        setDraggedTask(null);
        setDropTarget(null);
      }}
      onDragStartCapture={(e) => {
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
        setDraggedTask(task.id);
      }}
    >
      <div className="task-card-top">
        <span
          className={`priority ${task.priority === "Alta" ? "high" : task.priority === "Baja" ? "low" : ""}`}
        >
          {t(
            task.priority,
            task.priority === "Alta"
              ? "High"
              : task.priority === "Baja"
                ? "Low"
                : "Medium",
          )}
        </span>
        <button
          className="icon-btn"
          aria-label={t("Abrir tarea", "Open task")}
          onClick={() => setDetail({ ...task })}
        >
          <MoreHorizontal size={17} />
        </button>
      </div>
      <button className="task-title" onClick={() => setDetail({ ...task })}>
        {task.title}
      </button>
      <span className="task-project-tag">
        {data.projects.find((p) => p.id === task.project)?.name}
      </span>
      {!compact && <p>{task.description}</p>}
      <div className="task-card-bottom">
        <div className="avatar-stack">
          {task.assignees.map((id) => (
            <Avatar
              key={id}
              person={data.people.find((p) => p.id === id)}
              size={25}
            />
          ))}
        </div>
        <span className="task-meta">
          <Paperclip size={13} />
          {data.files.filter((f) => f.task === task.id).length}
          <span>·</span>
          {date(task.created)}
        </span>
      </div>
      {!compact && (
        <div className="task-completion">
          <TaskList
            locale={lang === "es" ? "es" : "en"}
            tasks={[
              {
                id: task.id,
                label: t("Completada", "Completed"),
                done: task.status === "Done",
              },
            ]}
            accent="var(--accent)"
            size="sm"
            onTasksChange={(items) =>
              move(task.id, items[0]?.done ? "Done" : "New")
            }
          />
        </div>
      )}
      {!compact && (
        <select
          className="status-select"
          aria-label={t("Cambiar estado", "Change status")}
          value={task.status}
          onChange={(e) => move(task.id, e.target.value)}
        >
          {data.projects
            .find((p) => p.id === task.project)
            ?.statuses.map((s) => (
              <option key={s} value={s}>
                {statusName(s)}
              </option>
            ))}
        </select>
      )}
    </motion.article>
  );
  const fileList = (files: Attachment[]) => (
    <div className="file-list">
      {files.length === 0 ? (
        <Empty text={t("Todavía no hay archivos", "No files yet")} />
      ) : (
        files.map((f) => (
          <div className="file-row" key={f.id}>
            <span className="file-icon">
              <FileText size={22} />
            </span>
            <button
              type="button"
              className="file-name"
              onClick={() => setPreview(f)}
            >
              <strong>{f.name}</strong>
              <small>
                {Math.max(1, Math.round(f.size / 1024))} KB ·{" "}
                {data.tasks.find((x) => x.id === f.task)?.title || "—"}{" "}
                {!f.demo && `· ${t("solo esta sesión", "session only")}`}
              </small>
            </button>
            <button
              type="button"
              className="icon-btn"
              title={t("Descargar", "Download")}
              onClick={() => download(f)}
            >
              <Download size={17} />
            </button>
            {(f.owner === user ||
              data.projects.find(
                (p) =>
                  p.id === data.tasks.find((x) => x.id === f.task)?.project,
              )?.admin === user) && (
              <DeleteButton
                labels={deleteLabels}
                aria-label={t("Eliminar archivo", "Delete file")}
                onConfirm={() => {
                  if (f.url) URL.revokeObjectURL(f.url);
                  setData((d) => ({
                    ...d,
                    files: d.files.filter((x) => x.id !== f.id),
                  }));
                  if (preview?.id === f.id) setPreview(null);
                }}
              />
            )}
          </div>
        ))
      )}
    </div>
  );
  const projectSelector = (
    <div className="project-select">
      <span
        className="project-dot"
        style={{ background: displayColor(project.color) }}
      />
      <select
        aria-label={t("Proyecto en curso", "Current project")}
        value={projectId}
        onChange={(e) => {
          setProjectId(e.target.value);
          setFilterStatus("all");
          setFilterPerson("all");
        }}
      >
        {data.projects
          .filter((p) => p.members.includes(user))
          .map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
      </select>
      <ChevronDown size={15} />
    </div>
  );
  return (
    <MotionConfig reducedMotion="user">
      <div className={`app-shell ${record ? "has-recording" : ""}`}>
        <header className="app-header">
          <button
            className="brand"
            onClick={() => {
              setView("home");
              setProjectDetail(null);
            }}
          >
            <Brand />
          </button>
          <div className="header-right">
            <span className="demo-pill">
              <span /> {t("Demo", "Demo")}
            </span>
            <button
              className="profile-button"
              aria-label={t("Cuenta y ajustes", "Account and settings")}
              onClick={() => setSettings(true)}
            >
              <Avatar person={me} size={37} />
            </button>
          </div>
        </header>
        <main className="main">
          <div
            className={`page-heading ${view === "home" ? "home-heading" : ""}`}
          >
            {view !== "home" && (
              <h1>
                {nav.find((n) => n.id === view)?.[lang === "es" ? "es" : "en"]}
              </h1>
            )}
            <div className="heading-actions">
              {view === "kanban" && projectSelector}
              {view === "kanban" && canAccess(project.id) && (
                <button className="button primary" onClick={createTask}>
                  <Plus size={16} />
                  {t("Nueva tarea", "New task")}
                </button>
              )}
              {view === "projects" && !projectDetail && (
                <button
                  className="button primary"
                  onClick={() => setNewProject(true)}
                >
                  <Plus size={16} />
                  {t("Nuevo proyecto", "New project")}
                </button>
              )}
            </div>
          </div>
          {["home", "kanban"].includes(view) && !canAccess(project.id) && (
            <section className="panel">
              <Empty
                text={t(
                  "Todavía no perteneces a un proyecto. Crea uno desde Proyectos.",
                  "You do not belong to a project yet. Create one from Projects.",
                )}
              />
            </section>
          )}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${view}-${projectDetail || ""}`}
              initial={{ opacity: 0, transform: "translateY(8px)" }}
              animate={{ opacity: 1, transform: "translateY(0px)" }}
              exit={{ opacity: 0, transform: "translateY(-4px)" }}
              transition={{
                duration: reducedMotion ? 0 : 0.2,
                ease: [0.23, 1, 0.32, 1],
              }}
            >
              {view === "home" && canAccess(project.id) && (
                <>
                  <motion.section
                    layout="position"
                    transition={{
                      duration: reducedMotion ? 0 : 0.24,
                      ease: [0.23, 1, 0.32, 1],
                    }}
                    className={`record-hero ${record ? "is-recording" : ""}`}
                  >
                    <div className="record-start">
                      {!record ? (
                        <motion.button
                          layoutId="record-control"
                          className="record-button"
                          style={{ borderRadius: 999 }}
                          type="button"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{
                            duration: reducedMotion ? 0 : 0.24,
                            ease: [0.23, 1, 0.32, 1],
                          }}
                          onClick={() => {
                            const n = Date.now();
                            setTick(n);
                            setRecord({ start: n, elapsed: 0, paused: true });
                            transcription.start();
                          }}
                          aria-label={t(
                            "Iniciar transcripción del micrófono",
                            "Start microphone transcription",
                          )}
                        >
                          <Mic size={40} strokeWidth={1.7} aria-hidden="true" />
                        </motion.button>
                      ) : null}
                    </div>
                  </motion.section>
                  {record && (
                    <LiveTranscriptPanel
                      lang={lang}
                      status={transcription.status}
                      error={transcription.error}
                      confirmed={transcription.confirmed}
                      interim={transcription.interim}
                      onResume={() => {
                        void transcription.resume();
                      }}
                    />
                  )}
                  <div className="home-project-select">{projectSelector}</div>
                  <motion.div
                    layout="position"
                    className="dashboard-grid"
                    transition={{
                      duration: reducedMotion ? 0 : 0.24,
                      ease: [0.23, 1, 0.32, 1],
                    }}
                  >
                    {["New", "Ready"].map((s, i) => (
                      <section className="panel" key={s}>
                        <div className="panel-heading">
                          <div>
                            <span className={`status-dot s${i}`} />
                            <h3>
                              {i === 0
                                ? t("Tareas pendientes", "Pending tasks")
                                : t("Próximas tareas", "Upcoming tasks")}
                            </h3>
                            <span className="count">
                              {
                                data.tasks.filter(
                                  (x) =>
                                    x.project === projectId && x.status === s,
                                ).length
                              }
                            </span>
                          </div>
                          <button
                            className="text-button"
                            onClick={() => {
                              setView("kanban");
                              setFilterStatus(s);
                            }}
                          >
                            {t("Ver todas", "View all")}
                            <ArrowUpRight size={15} />
                          </button>
                        </div>
                        <div className="home-tasks">
                          {data.tasks
                            .filter(
                              (x) => x.project === projectId && x.status === s,
                            )
                            .map((task) => taskCard(task, true))}
                          {!data.tasks.some(
                            (x) => x.project === projectId && x.status === s,
                          ) && <Empty text={t("Sin tareas.", "No tasks.")} />}
                        </div>
                      </section>
                    ))}
                  </motion.div>
                </>
              )}
              {view === "kanban" && canAccess(project.id) && (
                <>
                  <div className="toolbar">
                    <div className="search-field">
                      <Search size={16} />
                      <input
                        aria-label={t("Buscar tareas", "Search tasks")}
                        placeholder={t("Buscar tareas…", "Search tasks…")}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </div>
                    <select
                      aria-label={t("Estado", "Status")}
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                    >
                      <option value="all">
                        {t("Todos los estados", "All statuses")}
                      </option>
                      {project.statuses.map((s) => (
                        <option key={s} value={s}>
                          {statusName(s)}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label={t("Responsable", "Assignee")}
                      value={filterPerson}
                      onChange={(e) => setFilterPerson(e.target.value)}
                    >
                      <option value="all">
                        {t("Todos los responsables", "All assignees")}
                      </option>
                      {data.people
                        .filter((p) => project.members.includes(p.id))
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                    {(search ||
                      filterStatus !== "all" ||
                      filterPerson !== "all") && (
                      <button
                        className="text-button"
                        onClick={() => {
                          setSearch("");
                          setFilterStatus("all");
                          setFilterPerson("all");
                        }}
                      >
                        {t("Limpiar", "Clear")}
                      </button>
                    )}
                    <button
                      className="text-button toolbar-end"
                      onClick={() => setReorderDialog(true)}
                    >
                      <GripVertical size={15} />
                      {t("Ordenar estados", "Reorder statuses")}
                    </button>
                    <button
                      className="text-button"
                      onClick={() => setStatusDialog(true)}
                    >
                      <Plus size={15} />
                      {t("Añadir estado", "Add status")}
                    </button>
                  </div>
                  {!visibleTasks.length &&
                    (search ||
                      filterStatus !== "all" ||
                      filterPerson !== "all") && (
                      <Empty
                        text={t(
                          "No hay tareas que coincidan con estos filtros",
                          "No tasks match these filters",
                        )}
                      />
                    )}
                  <div className="kanban-board">
                    {project.statuses.map((s, i) => (
                      <section
                        className={`kanban-column ${dropTarget === s ? "drop-target" : ""}`}
                        key={s}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDropTarget(s);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const id = e.dataTransfer.getData("text/plain");
                          setDraggedTask(null);
                          setDropTarget(null);
                          if (
                            data.tasks.some(
                              (x) => x.id === id && x.project === projectId,
                            )
                          )
                            move(id, s);
                        }}
                      >
                        <div className="column-heading">
                          <span className={`status-dot s${i % 4}`} />
                          <h3>{statusName(s)}</h3>
                          <span className="count">
                            {visibleTasks.filter((x) => x.status === s).length}
                          </span>
                          <button
                            className="icon-btn"
                            aria-label={t("Añadir tarea", "Add task")}
                            onClick={() =>
                              setDetail({
                                id: uid(),
                                title: "",
                                description: "",
                                project: projectId,
                                status: s,
                                priority: "Media",
                                assignees: [],
                                created: now(),
                                createdBy: user,
                                comments: [],
                              })
                            }
                          >
                            <Plus size={17} />
                          </button>
                        </div>
                        <div className="column-cards">
                          {visibleTasks
                            .filter((x) => x.status === s)
                            .map((task) => taskCard(task))}
                          {visibleTasks.filter((x) => x.status === s).length ===
                            0 && (
                            <div className="drop-empty">
                              {t("Arrastra una tarea aquí", "Drop a task here")}
                            </div>
                          )}
                        </div>
                      </section>
                    ))}
                  </div>
                  <p className="subtle-note">
                    <GripVertical size={14} />
                    {t(
                      "Arrastra las tarjetas o usa su selector para cambiar el estado.",
                      "Drag cards or use their selector to change status.",
                    )}
                  </p>
                </>
              )}
              {view === "projects" && !projectDetail && (
                <div className="project-grid">
                  {data.projects
                    .filter((p) => p.members.includes(user))
                    .map((p, i) => {
                      const tasks = data.tasks.filter(
                          (x) => x.project === p.id,
                        ),
                        done = tasks.filter((x) => x.status === "Done").length;
                      return (
                        <article key={p.id} className="project-card">
                          <button
                            className="project-card-open"
                            aria-label={t(
                              `Abrir chat de ${p.name}`,
                              `Open ${p.name} chat`,
                            )}
                            onClick={() => {
                              setProjectDetail(p.id);
                              setProjectTab("chat");
                              setChat("");
                            }}
                          >
                            <div className="project-card-top">
                              <span
                                className="project-symbol"
                                style={{ background: displayColor(p.color) }}
                              >
                                <FolderKanban size={24} />
                              </span>
                              {p.admin !== user && <ArrowUpRight size={20} />}
                            </div>
                            <span className="small-label">
                              {String(i + 1).padStart(2, "0")} /{" "}
                              {t("PROYECTO", "PROJECT")}
                            </span>
                            <h2>{p.name}</h2>
                            <p>{p.description}</p>
                            <div className="progress-label">
                              <span>
                                {done} / {tasks.length}{" "}
                                {t("tareas completadas", "tasks complete")}
                              </span>
                              <span>
                                {tasks.length
                                  ? Math.round((done / tasks.length) * 100)
                                  : 0}
                                %
                              </span>
                            </div>
                            <div className="progress-track">
                              <span
                                style={{
                                  width: `${tasks.length ? (done / tasks.length) * 100 : 0}%`,
                                  background: displayColor(p.color),
                                }}
                              />
                            </div>
                            <div className="project-card-foot">
                              <div className="avatar-stack">
                                {p.members.map((id) => (
                                  <Avatar
                                    key={id}
                                    person={data.people.find(
                                      (x) => x.id === id,
                                    )}
                                  />
                                ))}
                              </div>
                              <span>
                                {p.members.length} {t("miembros", "members")}
                              </span>
                            </div>
                          </button>
                          {p.admin === user && (
                            <details
                              className="project-preview-menu"
                              onKeyDown={(event) => {
                                if (event.key === "Escape") {
                                  event.currentTarget.open = false;
                                  event.currentTarget
                                    .querySelector("summary")
                                    ?.focus();
                                }
                              }}
                            >
                              <summary
                                aria-label={t(
                                  `Opciones de ${p.name}`,
                                  `${p.name} options`,
                                )}
                              >
                                <MoreHorizontal size={20} />
                              </summary>
                              <div className="project-preview-popover">
                                <button
                                  type="button"
                                  className="text-button"
                                  onClick={() => {
                                    setProjectDetail(p.id);
                                    setProjectTab("settings");
                                    setChat("");
                                  }}
                                >
                                  <Settings size={16} />
                                  {t(
                                    "Configuración del proyecto",
                                    "Project settings",
                                  )}
                                </button>
                                <button
                                  type="button"
                                  className="text-button"
                                  onClick={() => {
                                    setProjectDetail(p.id);
                                    setProjectTab("settings");
                                    setProjectName(p.name);
                                    setProjectDescription(p.description);
                                    setNewProject(true);
                                  }}
                                >
                                  {t("Editar proyecto", "Edit project")}
                                </button>
                              </div>
                            </details>
                          )}
                        </article>
                      );
                    })}
                </div>
              )}
              {view === "projects" && projectDetail && (
                <>
                  <button
                    className="text-button back"
                    onClick={() => setProjectDetail(null)}
                  >
                    <ArrowLeft size={16} />
                    {t("Todos los proyectos", "All projects")}
                  </button>
                  <section className="project-detail-head">
                    <div>
                      <h2>{currentProject.name}</h2>
                      <p>{currentProject.description}</p>
                    </div>
                  </section>
                  <div className="tabs">
                    {[
                      ["chat", t("Chat del proyecto", "Project chat")],
                      ["tasks", t("Tareas", "Tasks")],
                      ["members", t("Miembros", "Members")],
                      ...(isAdmin
                        ? [["settings", t("Configuración", "Settings")]]
                        : []),
                    ].map(([id, label]) => (
                      <button
                        key={id}
                        className={`${projectTab === id ? "active" : ""} ${id === "chat" ? "project-primary-tab" : ""}`}
                        aria-pressed={projectTab === id}
                        onClick={() => setProjectTab(id)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <motion.div
                    key={projectTab}
                    className="project-tab-content"
                    initial={{ opacity: 0, transform: "translateY(6px)" }}
                    animate={{ opacity: 1, transform: "translateY(0px)" }}
                    transition={{
                      duration: reducedMotion ? 0 : 0.18,
                      ease: [0.23, 1, 0.32, 1],
                    }}
                  >
                    {projectTab === "settings" && isAdmin && (
                      <section className="panel">
                        <div className="panel-heading">
                          <h3>
                            {t(
                              "Configuración del proyecto",
                              "Project settings",
                            )}
                          </h3>
                        </div>
                        <p>{currentProject.description}</p>
                        <button
                          type="button"
                          className="button"
                          onClick={() => {
                            setProjectName(currentProject.name);
                            setProjectDescription(currentProject.description);
                            setNewProject(true);
                          }}
                        >
                          <Settings size={16} />
                          {t("Editar proyecto", "Edit project")}
                        </button>
                      </section>
                    )}
                    {projectTab === "tasks" && (
                      <div className="task-grid">
                        {data.tasks
                          .filter((x) => x.project === projectDetail)
                          .map((task) => taskCard(task))}
                        {!data.tasks.some(
                          (x) => x.project === projectDetail,
                        ) && (
                          <Empty
                            text={t(
                              "Este proyecto todavía no tiene tareas",
                              "No tasks in this project yet",
                            )}
                          />
                        )}
                      </div>
                    )}
                    {projectTab === "members" && (
                      <section className="panel">
                        <div className="panel-heading">
                          <h3>{t("Tu equipo", "Your team")}</h3>
                          {isAdmin && (
                            <button
                              className="button"
                              onClick={() => setMemberDialog(true)}
                            >
                              <Plus size={15} />
                              {t("Añadir miembro", "Add member")}
                            </button>
                          )}
                        </div>
                        {data.people
                          .filter((p) => currentProject.members.includes(p.id))
                          .map((p) => (
                            <div className="member-row" key={p.id}>
                              <Avatar person={p} size={40} />
                              <div>
                                <strong>{p.name}</strong>
                                <small>
                                  {currentProject.admin === p.id
                                    ? t("Administrador", "Administrator")
                                    : t("Miembro", "Member")}
                                </small>
                              </div>
                              {isAdmin && p.id !== currentProject.admin && (
                                <DeleteButton
                                  labels={deleteLabels}
                                  aria-label={t(
                                    "Quitar miembro",
                                    "Remove member",
                                  )}
                                  onConfirm={() =>
                                    setData((d) => ({
                                      ...d,
                                      projects: d.projects.map((x) =>
                                        x.id === projectDetail
                                          ? {
                                              ...x,
                                              members: x.members.filter(
                                                (id) => id !== p.id,
                                              ),
                                            }
                                          : x,
                                      ),
                                      tasks: d.tasks.map((x) =>
                                        x.project === projectDetail
                                          ? {
                                              ...x,
                                              assignees: x.assignees.filter(
                                                (id) => id !== p.id,
                                              ),
                                            }
                                          : x,
                                      ),
                                    }))
                                  }
                                />
                              )}
                            </div>
                          ))}
                      </section>
                    )}
                    {projectTab === "chat" && (
                      <section className="panel chat-panel">
                        <div className="panel-heading">
                          <h3>
                            {t(
                              "La conversación del equipo",
                              "The team conversation",
                            )}
                          </h3>
                          <span className="small-label">
                            {currentProject.members.length}{" "}
                            {t("MIEMBROS", "MEMBERS")}
                          </span>
                        </div>
                        <div className="messages">
                          {(data.chats[projectDetail] || []).map((m, i) => (
                            <div
                              className={`message ${m.author === user ? "mine" : ""}`}
                              key={i}
                            >
                              <Avatar
                                person={data.people.find(
                                  (p) => p.id === m.author,
                                )}
                              />
                              <div>
                                <span>
                                  <strong>
                                    {
                                      data.people.find((p) => p.id === m.author)
                                        ?.name
                                    }
                                  </strong>
                                  <small>{date(m.date)}</small>
                                </span>
                                <p>{m.text}</p>
                              </div>
                            </div>
                          ))}
                          {!(data.chats[projectDetail] || []).length && (
                            <Empty
                              text={t(
                                "Empieza la conversación",
                                "Start the conversation",
                              )}
                            />
                          )}
                        </div>
                        <form
                          className="message-input"
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!chat.trim()) return;
                            setData((d) => ({
                              ...d,
                              chats: {
                                ...d.chats,
                                [projectDetail]: [
                                  ...(d.chats[projectDetail] || []),
                                  {
                                    author: user,
                                    text: chat.trim(),
                                    date: now(),
                                  },
                                ],
                              },
                            }));
                            setChat("");
                          }}
                        >
                          <input
                            aria-label={t("Mensaje", "Message")}
                            value={chat}
                            onChange={(e) => setChat(e.target.value)}
                            placeholder={t(
                              "Comparte algo con tu equipo…",
                              "Share something with your team…",
                            )}
                          />
                          <button
                            className="button primary"
                            aria-label={t("Enviar mensaje", "Send message")}
                            disabled={!chat.trim()}
                          >
                            <Send size={17} />
                          </button>
                        </form>
                      </section>
                    )}
                  </motion.div>
                </>
              )}
              {view === "recordings" && (
                <>
                  <div className="section-intro">
                    <AudioLines size={25} />
                    <p>
                      {t(
                        "El audio es una muestra sintética. Las transcripciones pueden editarse.",
                        "Audio is a synthetic sample. Transcripts can be edited.",
                      )}
                    </p>
                  </div>
                  <div className="recording-list">
                    {!accessibleSessions.length && (
                      <Empty
                        text={t(
                          "Todavía no hay grabaciones. Inicia una sesión desde Inicio.",
                          "No recordings yet. Start a session from Home.",
                        )}
                      />
                    )}
                    {accessibleSessions.map((s) => (
                      <article className="panel recording-card" key={s.id}>
                        <div className="recording-title">
                          <span className="file-icon">
                            <AudioLines size={25} />
                          </span>
                          <div>
                            <h3>{s.title}</h3>
                            <small>
                              {date(s.date)} · {clock(s.duration * 1000)} ·{" "}
                              {t("Audio de demostración", "Demo audio")}
                            </small>
                          </div>
                          <button
                            className="button"
                            onClick={() => setSessionDetail({ ...s })}
                          >
                            {t("Abrir grabación", "Open recording")}
                            <ArrowUpRight size={15} />
                          </button>
                        </div>
                        <DemoAudio
                          label={t(
                            "Muestra de audio sintético",
                            "Synthetic audio sample",
                          )}
                        />
                        <div className="session-content-preview">
                          <section>
                            <h4>
                              {t("Transcripción íntegra", "Full transcript")}
                            </h4>
                            <p className="transcript-preview">{s.transcript}</p>
                          </section>
                          <section>
                            <h4>
                              {t(
                                "Resumen de IA · Simulado",
                                "AI summary · Simulated",
                              )}
                            </h4>
                            <p>{s.summary}</p>
                            <small>
                              {s.tasks.length}{" "}
                              {t("tareas confirmadas", "confirmed tasks")}
                            </small>
                          </section>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
        {draftSession &&
          !review &&
          !data.sessions.some((s) => s.id === draftSession.id) && (
            <button
              className="draft-reopen button"
              onClick={() => setReview(true)}
            >
              <FileText size={16} />
              {t("Revisar sesión pendiente", "Review pending session")}
            </button>
          )}
        {record && (
          <div className="recording-position">
            <motion.div
              layoutId="record-control"
              className="recording-bar"
              style={{ borderRadius: 999 }}
              transition={{
                duration: reducedMotion ? 0 : 0.24,
                ease: [0.23, 1, 0.32, 1],
              }}
            >
              <span className={`live-dot ${record.paused ? "paused" : ""}`} />
              <span className="recording-orb">
                <MatrixOrb
                  state={
                    transcription.status === "listening" ? "listening" : "idle"
                  }
                  size={36}
                  color="#5b2b83"
                  labels={{
                    idle: t("En pausa", "Paused"),
                    listening: t("Grabando", "Recording"),
                  }}
                />
              </span>
              <strong>
                {transcription.status === "listening"
                  ? t("Escuchando", "Listening")
                  : transcription.status === "starting"
                    ? t("Conectando", "Connecting")
                    : transcription.status === "paused"
                      ? t("En pausa", "Paused")
                      : t("Sin escucha", "Not listening")}
              </strong>
              <span className="mono">{clock(elapsed)}</span>
              <span className="demo-label">DEMO</span>
              <button
                className="icon-btn"
                aria-label={
                  record.paused ? t("Reanudar", "Resume") : t("Pausar", "Pause")
                }
                disabled={
                  finishingRecording ||
                  transcription.status === "starting" ||
                  transcription.status === "unsupported"
                }
                onClick={() => {
                  if (transcription.status === "listening")
                    void transcription.pause();
                  else void transcription.resume();
                }}
              >
                {record.paused ? <Play size={17} /> : <Pause size={17} />}
              </button>
              <button
                className="stop-button"
                aria-label={t("Finalizar", "Finish")}
                disabled={finishingRecording}
                onClick={stopRecording}
              >
                <Square size={13} />
                {t("Finalizar", "Finish")}
              </button>
            </motion.div>
          </div>
        )}
        <div className="dock-position">
          <motion.nav
            className="dock"
            aria-label={t("Navegación principal", "Main navigation")}
            aria-hidden={!dock}
            inert={!dock}
            style={{ pointerEvents: dock ? "auto" : "none" }}
            animate={{
              transform:
                dock || reducedMotion ? "translateY(0%)" : "translateY(140%)",
              opacity: dock ? 1 : 0,
            }}
            transition={{ duration: reducedMotion ? 0 : 0.24 }}
          >
            <GooeyNav
              className="meet-dock-nav"
              iconOnly
              size="sm"
              separation={10}
              value={Math.max(
                0,
                nav.findIndex((n) => n.id === view),
              )}
              items={nav.map((n) => ({
                label: n[lang === "es" ? "es" : "en"],
                icon: <n.icon size={21} />,
                href: `#${n.id}`,
              }))}
              activeColor="var(--accent)"
              activeLabelColor="var(--on-accent)"
              radius={28}
              onChange={(index) => {
                setView(nav[index].id);
                setProjectDetail(null);
                setSearch("");
              }}
            />
          </motion.nav>
        </div>
        <AnimatePresence>
          {notice && (
            <motion.div
              className="toast"
              role="status"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <Check size={16} />
              {notice}
            </motion.div>
          )}
        </AnimatePresence>
        <Modal
          language={lang}
          open={settings}
          onClose={() => setSettings(false)}
          title={t("Tu cuenta y preferencias", "Your account and preferences")}
        >
          <div className="account-summary">
            <Avatar person={me} size={55} />
            <div>
              <h3>{me.name}</h3>
              <p>
                {t(
                  "Cuenta de demostración · Datos locales",
                  "Demo account · Local data",
                )}
              </p>
            </div>
          </div>
          <label>
            {t("Identidad de demostración", "Demo identity")}
            <select
              value={user}
              disabled={!!record}
              onChange={(e) => {
                selectIdentity(e.target.value);
              }}
            >
              {data.people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("Idioma", "Language")}
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="es">Español</option>
              <option value="en">English</option>
            </select>
          </label>
          <label>
            {t("Apariencia", "Appearance")}
            <select value={theme} onChange={(e) => setTheme(e.target.value)}>
              <option value="dark">{t("Oscuro", "Dark")}</option>
              <option value="light">{t("Claro", "Light")}</option>
              <option value="system">{t("Sistema", "System")}</option>
            </select>
          </label>
          <p className="credits">
            Componentes:{" "}
            <a
              href="https://www.beautifului.dev/"
              target="_blank"
              rel="noreferrer"
            >
              Beautiful UI
            </a>{" "}
            ·{" "}
            <a
              href="https://www.interior.dev/"
              target="_blank"
              rel="noreferrer"
            >
              Interior
            </a>{" "}
            ·{" "}
            <a href="https://rareui.com" target="_blank" rel="noreferrer">
              RareUI
            </a>
          </p>
          <p className="subtle-note">
            {t(
              "Cambiar de identidad permite probar los permisos de cada proyecto. No hay autenticación real.",
              "Switch identities to test project permissions. There is no real authentication.",
            )}
          </p>
          <button
            className="button"
            disabled={!!record}
            onClick={() => {
              setSettings(false);
              setAuth(true);
            }}
          >
            {t(
              "Ver inicio de sesión / registro",
              "View sign in / registration",
            )}
          </button>
        </Modal>
        <Modal
          language={lang}
          open={auth}
          onClose={() => setAuth(false)}
          title={
            register
              ? t("Crear tu cuenta", "Create your account")
              : t("Bienvenido de nuevo", "Welcome back")
          }
        >
          <p className="subtle-note">
            {t(
              "Formulario simulado. No envía ni almacena contraseñas.",
              "Simulated form. Passwords are not sent or stored.",
            )}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (register) {
                const id = uid();
                setData((d) => ({
                  ...d,
                  people: [
                    ...d.people,
                    {
                      id,
                      name: authName,
                      initials: authName
                        .split(" ")
                        .map((s) => s[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase(),
                      color: "#eee5f4",
                    },
                  ],
                  projects: [
                    ...d.projects,
                    {
                      id: "project-" + id,
                      name: authName + " · Workspace",
                      description: t(
                        "Tu primer proyecto",
                        "Your first project",
                      ),
                      color: "#eee5f4",
                      members: [id],
                      admin: id,
                      statuses: ["New", "Ready", "In process", "Done"],
                    },
                  ],
                }));
                clearIdentityContext();
                setUser(id);
                setProjectId("project-" + id);
              } else {
                selectIdentity(authIdentity);
              }
              setAuth(false);
              setAuthPassword("");
              notify(
                t("Acceso de demostración completado", "Demo access completed"),
              );
            }}
          >
            {!register && (
              <label>
                {t("Identidad de demostración", "Demo identity")}
                <select
                  value={authIdentity}
                  onChange={(e) => setAuthIdentity(e.target.value)}
                >
                  {data.people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {register && (
              <label>
                {t("Nombre", "Name")}
                <input
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                />
              </label>
            )}
            <label>
              Email
              <input
                required
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
              />
            </label>
            <label>
              {t("Contraseña", "Password")}
              <input
                required
                type="password"
                minLength={6}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
              />
            </label>
            <button className="button primary full">
              {register
                ? t("Crear cuenta de demo", "Create demo account")
                : t("Entrar a la demo", "Enter demo")}
            </button>
          </form>
          <button
            className="text-button"
            onClick={() => setRegister(!register)}
          >
            {register
              ? t("Ya tengo cuenta", "I already have an account")
              : t("Crear una cuenta", "Create an account")}
          </button>
        </Modal>
        <Modal
          language={lang}
          open={!!detail}
          onClose={closeTask}
          title={t("Detalle de tarea", "Task detail")}
          wide
        >
          {detail && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveTask(detail);
              }}
            >
              <div className="detail-layout">
                <div>
                  <label>
                    {t("Título", "Title")}
                    <input
                      required
                      value={detail.title}
                      onChange={(e) =>
                        setDetail({ ...detail, title: e.target.value })
                      }
                      placeholder={t(
                        "¿Qué hay que hacer?",
                        "What needs to be done?",
                      )}
                    />
                  </label>
                  <label>
                    {t("Descripción", "Description")}
                    <textarea
                      rows={4}
                      value={detail.description}
                      onChange={(e) =>
                        setDetail({ ...detail, description: e.target.value })
                      }
                    />
                  </label>
                  <div className="form-row">
                    <label>
                      {t("Proyecto", "Project")}
                      <select
                        value={detail.project}
                        onChange={(e) =>
                          setDetail({
                            ...detail,
                            project: e.target.value,
                            status: "New",
                            assignees: [],
                          })
                        }
                      >
                        {data.projects
                          .filter((p) => p.members.includes(user))
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                      </select>
                    </label>
                    <label>
                      {t("Estado", "Status")}
                      <select
                        value={detail.status}
                        onChange={(e) =>
                          setDetail({ ...detail, status: e.target.value })
                        }
                      >
                        {data.projects
                          .find((p) => p.id === detail.project)
                          ?.statuses.map((s) => (
                            <option key={s} value={s}>
                              {statusName(s)}
                            </option>
                          ))}
                      </select>
                    </label>
                  </div>
                  <div className="form-row">
                    <label>
                      {t("Importancia", "Priority")}
                      <select
                        value={detail.priority}
                        onChange={(e) =>
                          setDetail({ ...detail, priority: e.target.value })
                        }
                      >
                        {["Alta", "Media", "Baja"].map((s) => (
                          <option key={s} value={s}>
                            {t(
                              s,
                              s === "Alta"
                                ? "High"
                                : s === "Baja"
                                  ? "Low"
                                  : "Medium",
                            )}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {t("Creada el", "Created on")}
                      <input readOnly value={date(detail.created)} />
                    </label>
                  </div>
                  <p className="subtle-note">
                    {t("Creada por", "Created by")}:{" "}
                    {data.people.find(
                      (p) => p.id === (detail.createdBy || "darian"),
                    )?.name || t("Usuario de demostración", "Demo user")}
                  </p>
                  <label>{t("Responsables", "Assignees")}</label>
                  <div className="assignee-options">
                    {data.people
                      .filter((p) =>
                        data.projects
                          .find((x) => x.id === detail.project)
                          ?.members.includes(p.id),
                      )
                      .map((p) => (
                        <label key={p.id} className="check-person">
                          <input
                            type="checkbox"
                            checked={detail.assignees.includes(p.id)}
                            onChange={(e) =>
                              setDetail({
                                ...detail,
                                assignees: e.target.checked
                                  ? [...detail.assignees, p.id]
                                  : detail.assignees.filter(
                                      (id) => id !== p.id,
                                    ),
                              })
                            }
                          />
                          <Avatar person={p} size={24} />
                          {p.name}
                        </label>
                      ))}
                  </div>
                  <div className="task-completion">
                    <TaskList
                      locale={lang === "es" ? "es" : "en"}
                      tasks={[
                        {
                          id: detail.id,
                          label: t("Tarea completada", "Task completed"),
                          done: detail.status === "Done",
                        },
                      ]}
                      accent="var(--accent)"
                      onTasksChange={(items) =>
                        setDetail({
                          ...detail,
                          status: items[0]?.done ? "Done" : "New",
                        })
                      }
                    />
                  </div>
                  <div className="detail-section">
                    <h3>
                      <Paperclip size={16} />
                      {t("Archivos y evidencias", "Files and evidence")}
                    </h3>
                    {fileList(data.files.filter((f) => f.task === detail.id))}
                    <label className="upload-zone">
                      <Plus size={17} />
                      {t(
                        "Añadir archivos · Solo esta sesión",
                        "Add files · Session only",
                      )}
                      <input
                        type="file"
                        multiple
                        onChange={(e) => upload(e.target.files, detail.id)}
                      />
                    </label>
                  </div>
                </div>
                <aside className="comments-area">
                  <h3>{t("Comentarios", "Comments")}</h3>
                  <div className="comments">
                    {detail.comments.map((c, i) => (
                      <div className="comment" key={i}>
                        <Avatar
                          person={data.people.find((p) => p.id === c.author)}
                          size={27}
                        />
                        <div>
                          <strong>
                            {data.people.find((p) => p.id === c.author)?.name}
                          </strong>
                          <small>{date(c.date)}</small>
                          <p>{c.text}</p>
                        </div>
                      </div>
                    ))}
                    {!detail.comments.length && (
                      <p className="subtle-note">
                        {t(
                          "Deja el primer comentario.",
                          "Leave the first comment.",
                        )}
                      </p>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    aria-label={t("Nuevo comentario", "New comment")}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={t("Añade un comentario…", "Add a comment…")}
                  />
                  <button
                    type="button"
                    className="button"
                    disabled={!comment.trim()}
                    onClick={() => {
                      setDetail({
                        ...detail,
                        comments: [
                          ...detail.comments,
                          { author: user, text: comment.trim(), date: now() },
                        ],
                      });
                      setComment("");
                    }}
                  >
                    <Send size={15} />
                    {t("Añadir comentario", "Add comment")}
                  </button>
                </aside>
              </div>
              <div className="dialog-actions">
                {data.tasks.some((x) => x.id === detail.id) && (
                  <DeleteButton
                    labels={deleteLabels}
                    aria-label={t("Eliminar tarea", "Delete task")}
                    onConfirm={() => deleteTask(detail)}
                  />
                )}
                <button type="button" className="button" onClick={closeTask}>
                  {t("Cancelar", "Cancel")}
                </button>
                <button className="button primary">
                  <Check size={16} />
                  {t("Guardar cambios", "Save changes")}
                </button>
              </div>
            </form>
          )}
        </Modal>
        <Modal
          language={lang}
          open={newProject}
          onClose={() => {
            setNewProject(false);
            setProjectName("");
            setProjectDescription("");
          }}
          title={
            projectDetail
              ? t("Editar proyecto", "Edit project")
              : t("Nuevo proyecto", "New project")
          }
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!projectName.trim()) {
                notify(
                  t(
                    "Escribe un nombre para el proyecto",
                    "Enter a project name",
                  ),
                );
                return;
              }
              if (projectDetail && !isAdmin) return;
              if (projectDetail)
                setData((d) => ({
                  ...d,
                  projects: d.projects.map((p) =>
                    p.id === projectDetail
                      ? {
                          ...p,
                          name: projectName.trim(),
                          description: projectDescription,
                        }
                      : p,
                  ),
                }));
              else
                setData((d) => ({
                  ...d,
                  projects: [
                    ...d.projects,
                    {
                      id: uid(),
                      name: projectName.trim(),
                      description: projectDescription,
                      color: "#eee5f4",
                      members: [user],
                      admin: user,
                      statuses: ["New", "Ready", "In process", "Done"],
                    },
                  ],
                }));
              setNewProject(false);
              setProjectName("");
              setProjectDescription("");
            }}
          >
            <label>
              {t("Nombre", "Name")}
              <input
                required
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
              />
            </label>
            <label>
              {t("Descripción", "Description")}
              <textarea
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
              />
            </label>
            <button className="button primary full">
              {t("Guardar proyecto", "Save project")}
            </button>
          </form>
        </Modal>
        <Modal
          language={lang}
          open={memberDialog}
          onClose={() => setMemberDialog(false)}
          title={t("Añadir miembro al proyecto", "Add project member")}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newMember || !isAdmin) return;
              setData((d) => ({
                ...d,
                projects: d.projects.map((p) =>
                  p.id === projectDetail
                    ? { ...p, members: [...p.members, newMember] }
                    : p,
                ),
              }));
              setMemberDialog(false);
              setNewMember("");
            }}
          >
            <label>
              {t("Usuarios disponibles", "Available users")}
              <select
                required
                value={newMember}
                onChange={(e) => setNewMember(e.target.value)}
              >
                <option value="">
                  {t("Selecciona una persona", "Select a person")}
                </option>
                {data.people
                  .filter((p) => !currentProject.members.includes(p.id))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
            <button className="button primary" disabled={!newMember}>
              {t("Añadir al proyecto", "Add to project")}
            </button>
          </form>
        </Modal>
        <Modal
          language={lang}
          open={statusDialog}
          onClose={() => setStatusDialog(false)}
          title={t("Estado personalizado", "Custom status")}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const s = customStatus.trim();
              if (
                !s ||
                project.statuses.some(
                  (x) => x.toLowerCase() === s.toLowerCase(),
                )
              ) {
                notify(t("El nombre debe ser único", "Name must be unique"));
                return;
              }
              setData((d) => ({
                ...d,
                projects: d.projects.map((p) =>
                  p.id === projectId
                    ? { ...p, statuses: [...p.statuses, s] }
                    : p,
                ),
              }));
              setCustomStatus("");
              setStatusDialog(false);
            }}
          >
            <p className="subtle-note">
              {t(
                "Este estado solo estará disponible en",
                "This status is only available in",
              )}{" "}
              {project.name}.
            </p>
            <label>
              {t("Nombre del estado", "Status name")}
              <input
                required
                maxLength={30}
                value={customStatus}
                onChange={(e) => setCustomStatus(e.target.value)}
              />
            </label>
            <button className="button primary">
              {t("Crear estado", "Create status")}
            </button>
          </form>
        </Modal>
        <Modal
          language={lang}
          open={reorderDialog}
          onClose={() => setReorderDialog(false)}
          title={t("Ordenar estados", "Reorder statuses")}
        >
          <p className="subtle-note">
            {t(
              "Arrastra para cambiar el orden o usa las flechas. Las tareas conservan su estado.",
              "Drag to reorder or use the arrows. Tasks keep their status.",
            )}
          </p>
          <ReorderList
            locale={lang === "es" ? "es" : "en"}
            items={project.statuses}
            getId={(s) => s}
            getLabel={statusName}
            onReorder={reorderStatuses}
            label={t("Estados del proyecto", "Project statuses")}
          >
            {(status) => {
              const index = project.statuses.indexOf(status);
              return (
                <div className="status-order">
                  <span>{statusName(status)}</span>
                  <span className="status-order-controls">
                    <button
                      className="icon-btn"
                      disabled={index === 0}
                      aria-label={t("Mover arriba", "Move up")}
                      onClick={() => {
                        const next = [...project.statuses];
                        [next[index - 1], next[index]] = [
                          next[index],
                          next[index - 1],
                        ];
                        reorderStatuses(next);
                      }}
                    >
                      ↑
                    </button>
                    <button
                      className="icon-btn"
                      disabled={index === project.statuses.length - 1}
                      aria-label={t("Mover abajo", "Move down")}
                      onClick={() => {
                        const next = [...project.statuses];
                        [next[index + 1], next[index]] = [
                          next[index],
                          next[index + 1],
                        ];
                        reorderStatuses(next);
                      }}
                    >
                      ↓
                    </button>
                  </span>
                </div>
              );
            }}
          </ReorderList>
        </Modal>
        <Modal
          language={lang}
          open={review}
          onClose={() => setReview(false)}
          title={t("Revisar resumen y tareas", "Review summary and tasks")}
          wide
        >
          {processing ? (
            <div className="processing-state" role="status">
              <MatrixOrb
                state="thinking"
                size={110}
                color="#5b2b83"
                labels={{
                  thinking: t("Analizando grabación", "Analyzing recording"),
                }}
              />
              <p>
                {t(
                  "Analizando grabación simulada…",
                  "Analyzing simulated recording…",
                )}
              </p>
            </div>
          ) : (
            draftSession && (
              <>
                <span className="demo-pill">
                  {t(
                    "Resultado simulado · Revisión necesaria",
                    "Simulated result · Review required",
                  )}
                </span>
                <label>
                  {t("Nombre de la sesión", "Session title")}
                  <input
                    value={draftSession.title}
                    onChange={(e) =>
                      setDraftSession({
                        ...draftSession,
                        title: e.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  {t("Transcripción editable", "Editable transcript")}
                  <textarea
                    rows={4}
                    value={draftSession.transcript}
                    onChange={(e) =>
                      setDraftSession({
                        ...draftSession,
                        transcript: e.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  {t("Resumen editable", "Editable summary")}
                  <textarea
                    rows={3}
                    value={draftSession.summary}
                    onChange={(e) =>
                      setDraftSession({
                        ...draftSession,
                        summary: e.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  {t("Proyectos de destino", "Destination projects")}
                </label>
                <div className="project-checks">
                  {data.projects
                    .filter((p) => p.members.includes(user))
                    .map((p) => (
                      <label className="check-person" key={p.id}>
                        <input
                          type="checkbox"
                          checked={selectedProjects.includes(p.id)}
                          onChange={(e) => {
                            const list = e.target.checked
                              ? [...selectedProjects, p.id]
                              : selectedProjects.filter((id) => id !== p.id);
                            setSelectedProjects(list);
                            setSuggestions((s) =>
                              s.map((x) =>
                                list.includes(x.project)
                                  ? x
                                  : {
                                      ...x,
                                      project: list[0] || "",
                                      assignees: [],
                                    },
                              ),
                            );
                          }}
                        />
                        {p.name}
                      </label>
                    ))}
                </div>
                <h3 className="section-title">
                  {t("Tareas sugeridas", "Suggested tasks")}{" "}
                  <span className="count">{suggestions.length}</span>
                </h3>
                {suggestions.map((task, i) => (
                  <div className="suggestion" key={task.id}>
                    <div className="suggestion-heading">
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      <input
                        required
                        aria-label="Título de tarea"
                        value={task.title}
                        onChange={(e) =>
                          setSuggestions((s) =>
                            s.map((x) =>
                              x.id === task.id
                                ? { ...x, title: e.target.value }
                                : x,
                            ),
                          )
                        }
                      />
                      <DeleteButton
                        labels={deleteLabels}
                        aria-label={t(
                          "Eliminar sugerencia",
                          "Delete suggestion",
                        )}
                        onConfirm={() =>
                          setSuggestions((items) =>
                            items.filter((x) => x.id !== task.id),
                          )
                        }
                      />
                    </div>
                    <div className="form-row">
                      <label>
                        {t("Proyecto", "Project")}
                        <select
                          value={task.project}
                          onChange={(e) =>
                            setSuggestions((s) =>
                              s.map((x) =>
                                x.id === task.id
                                  ? {
                                      ...x,
                                      project: e.target.value,
                                      assignees: [],
                                    }
                                  : x,
                              ),
                            )
                          }
                        >
                          <option value="">
                            {t("Elige proyecto", "Choose project")}
                          </option>
                          {data.projects
                            .filter((p) => selectedProjects.includes(p.id))
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                        </select>
                      </label>
                      <label>
                        {t("Descripción", "Description")}
                        <input
                          value={task.description}
                          onChange={(e) =>
                            setSuggestions((s) =>
                              s.map((x) =>
                                x.id === task.id
                                  ? { ...x, description: e.target.value }
                                  : x,
                              ),
                            )
                          }
                        />
                      </label>
                    </div>
                    <div className="assignee-options">
                      {data.people
                        .filter((p) =>
                          data.projects
                            .find((x) => x.id === task.project)
                            ?.members.includes(p.id),
                        )
                        .map((p) => (
                          <label className="check-person" key={p.id}>
                            <input
                              type="checkbox"
                              checked={task.assignees.includes(p.id)}
                              onChange={(e) =>
                                setSuggestions((s) =>
                                  s.map((x) =>
                                    x.id === task.id
                                      ? {
                                          ...x,
                                          assignees: e.target.checked
                                            ? [...x.assignees, p.id]
                                            : x.assignees.filter(
                                                (id) => id !== p.id,
                                              ),
                                        }
                                      : x,
                                  ),
                                )
                              }
                            />
                            {p.name}
                          </label>
                        ))}
                    </div>
                  </div>
                ))}
                <div className="dialog-actions">
                  <button
                    className="button"
                    onClick={() => {
                      setData((d) => ({
                        ...d,
                        sessions: [
                          {
                            ...draftSession,
                            owner: user,
                            projects: selectedProjects,
                            tasks: [],
                          },
                          ...d.sessions,
                        ],
                      }));
                      setReview(false);
                      notify(
                        t(
                          "Sesión guardada sin tareas",
                          "Session saved without tasks",
                        ),
                      );
                    }}
                  >
                    {t("Guardar sin tareas", "Save without tasks")}
                  </button>
                  <button
                    className="button primary"
                    disabled={
                      !selectedProjects.length ||
                      suggestions.some((s) => !s.title.trim() || !s.project)
                    }
                    onClick={() => {
                      setData((d) => ({
                        ...d,
                        tasks: [...d.tasks, ...suggestions],
                        sessions: [
                          {
                            ...draftSession,
                            owner: user,
                            projects: selectedProjects,
                            tasks: suggestions.map((s) => s.id),
                          },
                          ...d.sessions,
                        ],
                      }));
                      setReview(false);
                      setView("kanban");
                      setProjectId(selectedProjects[0]);
                      notify(
                        t(
                          "Tareas confirmadas y añadidas al tablero",
                          "Tasks confirmed and added to the board",
                        ),
                      );
                    }}
                  >
                    <Check size={16} />
                    {t("Confirmar tareas", "Confirm tasks")}
                  </button>
                </div>
              </>
            )
          )}
        </Modal>
        <Modal
          language={lang}
          open={!!sessionDetail}
          onClose={() => setSessionDetail(null)}
          title={sessionDetail?.title || ""}
          wide
        >
          {sessionDetail && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!canAccessSession(sessionDetail)) return;
                setData((d) => ({
                  ...d,
                  sessions: d.sessions.map((s) =>
                    s.id === sessionDetail.id ? sessionDetail : s,
                  ),
                }));
                setSessionDetail(null);
                notify(t("Sesión actualizada", "Session updated"));
              }}
            >
              <label>
                {t("Título", "Title")}
                <input
                  required
                  value={sessionDetail.title}
                  onChange={(e) =>
                    setSessionDetail({
                      ...sessionDetail,
                      title: e.target.value,
                    })
                  }
                />
              </label>
              <DemoAudio
                label={t(
                  "Audio sintético de demostración",
                  "Synthetic demo audio",
                )}
              />
              <CopyButton
                value={sessionDetail.transcript}
                label={t("Copiar transcripción", "Copy transcript")}
                copiedLabel={t("Copiado", "Copied")}
                errorLabel={t("No se pudo copiar", "Unable to copy")}
                className="vendor-copy"
              />
              <label>
                {t(
                  "Transcripción íntegra · Editable",
                  "Full transcript · Editable",
                )}
                <textarea
                  rows={8}
                  value={sessionDetail.transcript}
                  onChange={(e) =>
                    setSessionDetail({
                      ...sessionDetail,
                      transcript: e.target.value,
                    })
                  }
                />
              </label>
              <label>
                {t("Resumen · Editable", "Summary · Editable")}
                <textarea
                  rows={4}
                  value={sessionDetail.summary}
                  onChange={(e) =>
                    setSessionDetail({
                      ...sessionDetail,
                      summary: e.target.value,
                    })
                  }
                />
              </label>
              <h3>{t("Tareas confirmadas", "Confirmed tasks")}</h3>
              {data.tasks
                .filter(
                  (x) =>
                    sessionDetail.tasks.includes(x.id) && canAccess(x.project),
                )
                .map((x) => (
                  <button
                    type="button"
                    className="linked-task"
                    key={x.id}
                    onClick={() => {
                      setSessionDetail(null);
                      setDetail({ ...x });
                    }}
                  >
                    <Check size={15} />
                    {x.title}
                    <ArrowUpRight size={15} />
                  </button>
                ))}
              <div className="dialog-actions">
                <button className="button primary">
                  {t("Guardar cambios", "Save changes")}
                </button>
              </div>
            </form>
          )}
        </Modal>
        <Modal
          language={lang}
          open={!!preview}
          onClose={() => setPreview(null)}
          title={preview?.name || ""}
        >
          {preview && (
            <>
              {preview.type.startsWith("text/") && preview.url ? (
                <TextPreview url={preview.url} />
              ) : preview.type.startsWith("image/") && preview.url ? (
                <img
                  className="file-preview"
                  src={preview.url}
                  alt={preview.name}
                />
              ) : preview.type === "application/pdf" && preview.url ? (
                <iframe
                  className="pdf-preview"
                  src={preview.url}
                  title={preview.name}
                />
              ) : (
                <div className="empty">
                  <FileText size={40} />
                  <p>
                    {preview.demo
                      ? t(
                          "Archivo de demostración: brief del proyecto.",
                          "Demo file: project brief.",
                        )
                      : t(
                          "Vista previa no disponible para este formato. Puedes descargarlo.",
                          "Preview unavailable for this format. You can download it.",
                        )}
                  </p>
                </div>
              )}
              <button
                className="button primary"
                onClick={() => download(preview)}
              >
                <Download size={16} />
                {t("Descargar", "Download")}
              </button>
            </>
          )}
        </Modal>
      </div>
    </MotionConfig>
  );
}

function DemoAudio({ label }: { label: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const rate = 8000,
      len = rate * 4;
    const buffer = new ArrayBuffer(44 + len * 2);
    const v = new DataView(buffer);
    const str = (o: number, s: string) => {
      for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
    };
    str(0, "RIFF");
    v.setUint32(4, 36 + len * 2, true);
    str(8, "WAVE");
    str(12, "fmt ");
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, rate, true);
    v.setUint32(28, rate * 2, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    str(36, "data");
    v.setUint32(40, len * 2, true);
    for (let i = 0; i < len; i++)
      v.setInt16(
        44 + i * 2,
        Math.sin((i / rate) * Math.PI * 2 * 220) *
          1000 *
          Math.sin((i / len) * Math.PI),
        true,
      );
    const src = URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, []);
  return (
    <div className="audio-player">
      <VoiceNote
        src={url}
        duration={4}
        accent="var(--accent)"
        size="md"
        glowEnabled={false}
        labels={{
          play: label.startsWith("Synthetic") ? "Play" : "Reproducir",
          pause: label.startsWith("Synthetic") ? "Pause" : "Pausar",
          seek: label.startsWith("Synthetic")
            ? "Seek audio"
            : "Posición del audio",
          speed: label.startsWith("Synthetic") ? "Playback speed" : "Velocidad",
        }}
      />
      <small>{label} · 00:04</small>
    </div>
  );
}

function TextPreview({ url }: { url: string }) {
  const [content, setContent] = useState("");
  useEffect(() => {
    let active = true;
    fetch(url)
      .then((r) => r.text())
      .then((s) => {
        if (active) setContent(s.slice(0, 100000));
      })
      .catch(() => setContent("No se pudo abrir la vista previa."));
    return () => {
      active = false;
    };
  }, [url]);
  return <pre className="text-preview">{content}</pre>;
}

function LiveTranscriptPanel({
  lang,
  status,
  error,
  confirmed,
  interim,
  onResume,
}: {
  lang: string;
  status: import("@/hooks/use-live-transcription").TranscriptionStatus;
  error: string;
  confirmed: string;
  interim: string;
  onResume: () => void;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const t = (es: string, en: string) => (lang === "es" ? es : en);
  useEffect(() => {
    if (scroll.current && follow.current)
      scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [confirmed, interim]);
  const message =
    status === "unsupported"
      ? t(
          "Este navegador no admite transcripción en vivo. Abre la app en Chrome o Edge compatible.",
          "This browser does not support live transcription. Open the app in compatible Chrome or Edge.",
        )
      : status === "error"
        ? error === "not-allowed" || error === "service-not-allowed"
          ? t(
              "No se autorizó el micrófono. Revisa los permisos y vuelve a intentar.",
              "Microphone access was not authorized. Check permissions and try again.",
            )
          : error === "no-speech"
            ? t(
                "No se detectó voz. Puedes volver a escuchar.",
                "No speech detected. You can listen again.",
              )
            : error === "audio-capture"
              ? t(
                  "No hay un micrófono disponible. Revisa la conexión y permisos.",
                  "No microphone is available. Check connection and permissions.",
                )
              : t(
                  "No se pudo conectar al reconocimiento de voz. Revisa tu conexión y vuelve a intentar.",
                  "Speech recognition could not connect. Check your connection and retry.",
                )
        : status === "listening"
          ? t("Escuchando el micrófono", "Listening to microphone")
          : status === "starting"
            ? t(
                "Solicitando acceso al micrófono…",
                "Requesting microphone access…",
              )
            : status === "paused"
              ? t(
                  "En pausa; tu texto se conserva",
                  "Paused; your text is preserved",
                )
              : status === "stopping"
                ? t("Finalizando transcripción…", "Finishing transcription…")
                : t(
                    "La escucha terminó. Reanuda para continuar.",
                    "Listening ended. Resume to continue.",
                  );
  return (
    <motion.section
      className="panel live-transcript-panel"
      initial={{ opacity: 0, transform: "translateY(8px)" }}
      animate={{ opacity: 1, transform: "translateY(0px)" }}
      aria-label={t("Transcripción en vivo", "Live transcription")}
    >
      <p role="status" aria-live="polite" className="sr-only">
        {message}
      </p>
      <div
        className="live-transcript-text"
        ref={scroll}
        onScroll={() => {
          const el = scroll.current;
          if (el)
            follow.current =
              el.scrollHeight - el.scrollTop - el.clientHeight < 36;
        }}
      >
        {(confirmed || interim) && (
          <p>
            {confirmed}
            {confirmed && interim ? " " : ""}
            <span className="live-transcript-interim">{interim}</span>
          </p>
        )}
      </div>
    </motion.section>
  );
}
