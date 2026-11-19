import type { Junta, Pendiente } from "./tipos";
export type Task = {
  id: string;
  title: string;
  description: string;
  status: "New" | "Done";
  priority: string;
  responsible: string | null;
  due: string | null;
  created: string;
  recordingId: string;
};
export type Session = {
  id: string;
  title: string;
  transcript: string;
  summary: string;
  date: string;
  state: Junta["estado"];
  error: string | null;
  audioUrl: string | null;
  tasks: Task[];
};
export const toTask = (pending: Pendiente): Task => ({
  id: pending.id,
  title: pending.descripcion,
  description: pending.descripcion,
  status: pending.estado === "cerrado" ? "Done" : "New",
  priority: pending.prioridad,
  responsible: pending.responsable,
  due: pending.fecha_limite,
  created: pending.creado_en,
  recordingId: pending.junta_id,
});
export const toSession = (recording: Junta): Session => ({
  id: recording.id,
  title: recording.titulo,
  transcript: recording.transcripcion || "",
  summary: recording.resumen || "",
  date: recording.creado_en,
  state: recording.estado,
  error: recording.error_detalle,
  audioUrl: recording.audio_url || null,
  tasks: recording.pendientes.map(toTask),
});
