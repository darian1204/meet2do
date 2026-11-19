// Tipos de proyectos, miembros, chat y tareas editables (espejo de las tablas de Supabase).
import type { Pendiente } from "./tipos";

export type Rol = "admin" | "miembro";

export interface Proyecto {
  id: string;
  nombre: string;
  descripcion: string;
  color: string;
  estados: string[]; // columnas del Kanban, en orden
  creado_en: string;
}

export interface Miembro {
  integrante_id: string;
  nombre: string;
  rol: Rol;
  whatsapp: string | null;
}

export interface Mensaje {
  id: string;
  autor: string;
  texto: string;
  creado_en: string;
}

export type Tarea = Pendiente & {
  proyecto_id: string | null;
  columna: string | null;
  notas: string;
};

export interface ProyectoDetalle extends Proyecto {
  miembros: Miembro[];
  tareas: Tarea[];
}

// Campos que se pueden cambiar de una tarea
export interface CambiosTarea {
  descripcion?: string;
  notas?: string;
  responsable?: string | null;
  fecha_limite?: string | null;
  prioridad?: "alta" | "media" | "baja";
  categoria?: Pendiente["categoria"];
  proyecto_id?: string | null;
  columna?: string | null;
  estado?: "abierto" | "cerrado";
}
