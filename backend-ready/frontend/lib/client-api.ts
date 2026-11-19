import type { Junta, JuntaResumen, Pendiente } from "./tipos";
import type {
  CambiosTarea,
  Mensaje,
  Miembro,
  Proyecto,
  ProyectoDetalle,
  Rol,
  Tarea,
} from "./tipos-proyectos";

/** Only capabilities backed by authenticated server routes are enabled. */
export const capabilities = Object.freeze({
  recordings: true,
  taskStatus: true,
  projects: true,
  members: true,
  chat: true,
  files: false,
  taskEditing: true,
  customStatuses: true,
  recordingEditing: true,
});
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, { ...options, cache: "no-store" });
  const body = await response.json().catch(() => null);
  if (!response.ok)
    throw new ApiError(
      body?.error || `Error HTTP ${response.status}`,
      response.status,
    );
  if (body === null)
    throw new ApiError(
      "La respuesta del servidor no es válida",
      response.status,
    );
  return body as T;
}
export const api = {
  uploadAudio: async (
    url: string,
    audio: Blob,
    contentType: string,
    signal?: AbortSignal,
  ): Promise<void> => {
    const response = await fetch(url, {
      method: "PUT",
      body: audio,
      headers: { "Content-Type": contentType },
      signal,
    });
    if (!response.ok)
      throw new ApiError(
        `No se pudo subir el audio (${response.status})`,
        response.status,
      );
  },
  listRecordings: (signal?: AbortSignal) =>
    request<JuntaResumen[]>("/api/juntas", { signal }),
  recording: (id: string, signal?: AbortSignal) =>
    request<Junta>(`/api/juntas/${encodeURIComponent(id)}`, { signal }),
  createRecording: (tipo: string, signal?: AbortSignal) =>
    request<{ id: string; subida: { url: string; contentType: string } }>(
      "/api/juntas",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fuente: "audio", tipo }),
        signal,
      },
    ),
  setTaskStatus: (
    id: string,
    estado: "abierto" | "cerrado",
    signal?: AbortSignal,
  ) =>
    request<Pendiente>(`/api/pendientes/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado }),
      signal,
    }),
};

const enviar = (method: string, body: unknown, signal?: AbortSignal): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
  signal,
});
const id = encodeURIComponent;

/** Proyectos, miembros, chat, tareas editables y edicion de grabaciones. */
export const apiProyectos = {
  projects: (signal?: AbortSignal) => request<Proyecto[]>("/api/proyectos", { signal }),
  project: (projectId: string, signal?: AbortSignal) =>
    request<ProyectoDetalle>(`/api/proyectos/${id(projectId)}`, { signal }),
  createProject: (datos: { nombre: string; descripcion?: string; color?: string }) =>
    request<Proyecto>("/api/proyectos", enviar("POST", datos)),
  updateProject: (
    projectId: string,
    datos: { nombre?: string; descripcion?: string; color?: string; estados?: string[] },
  ) => request<Proyecto>(`/api/proyectos/${id(projectId)}`, enviar("PATCH", datos)),
  deleteProject: (projectId: string) =>
    request<{ ok: true }>(`/api/proyectos/${id(projectId)}`, { method: "DELETE" }),
  addMember: (projectId: string, datos: { nombre: string; whatsapp?: string; rol?: Rol }) =>
    request<Miembro[]>(`/api/proyectos/${id(projectId)}/miembros`, enviar("POST", datos)),
  removeMember: (projectId: string, integranteId: string) =>
    request<{ ok: true }>(`/api/proyectos/${id(projectId)}/miembros/${id(integranteId)}`, {
      method: "DELETE",
    }),
  messages: (projectId: string, signal?: AbortSignal) =>
    request<Mensaje[]>(`/api/proyectos/${id(projectId)}/mensajes`, { signal }),
  sendMessage: (projectId: string, texto: string) =>
    request<Mensaje>(`/api/proyectos/${id(projectId)}/mensajes`, enviar("POST", { texto })),
  tasks: (projectId?: string, signal?: AbortSignal) =>
    request<Tarea[]>(`/api/tareas${projectId ? `?proyecto=${id(projectId)}` : ""}`, { signal }),
  createTask: (datos: CambiosTarea & { descripcion: string }) =>
    request<Tarea>("/api/tareas", enviar("POST", datos)),
  updateTask: (taskId: string, datos: CambiosTarea) =>
    request<Tarea>(`/api/tareas/${id(taskId)}`, enviar("PATCH", datos)),
  deleteTask: (taskId: string) =>
    request<{ ok: true }>(`/api/tareas/${id(taskId)}`, { method: "DELETE" }),
  updateRecording: (
    recordingId: string,
    datos: { titulo?: string; transcripcion?: string; resumen?: string; proyecto_id?: string | null },
  ) => request<{ ok: true }>(`/api/juntas/${id(recordingId)}`, enviar("PATCH", datos)),
};
