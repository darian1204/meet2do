import "server-only";
import type { CambiosTarea } from "@/lib/tipos-proyectos";

// Errores de validacion -> 400 con mensaje claro
export class Invalido extends Error {}

export const malo = (mensaje: string) => Response.json({ error: mensaje }, { status: 400 });
export const noExiste = (que: string) => Response.json({ error: `${que} no encontrado` }, { status: 404 });

export async function leerJson(request: Request): Promise<Record<string, unknown>> {
  const cuerpo = await request.json().catch(() => null);
  if (!cuerpo || typeof cuerpo !== "object" || Array.isArray(cuerpo)) throw new Invalido("Cuerpo JSON no valido");
  return cuerpo as Record<string, unknown>;
}

export function texto(v: unknown, campo: string, max: number, { requerido = false, min = 0 } = {}): string | undefined {
  if (v === undefined) {
    if (requerido) throw new Invalido(`Falta ${campo}`);
    return undefined;
  }
  if (typeof v !== "string") throw new Invalido(`${campo} debe ser texto`);
  const t = v.trim();
  if (t.length < min || (requerido && !t)) throw new Invalido(`${campo} es obligatorio`);
  if (t.length > max) throw new Invalido(`${campo} es demasiado largo (max ${max})`);
  return t;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function uuidONull(v: unknown, campo: string): string | null | undefined {
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (typeof v !== "string" || !UUID.test(v)) throw new Invalido(`${campo} no es un id valido`);
  return v;
}

export function esUuid(v: string): boolean {
  return UUID.test(v);
}

const PRIORIDADES = ["alta", "media", "baja"] as const;
const CATEGORIAS = ["seguridad", "calidad", "mantenimiento", "produccion", "materiales", "personal", "otro"] as const;

export function cambiosTarea(c: Record<string, unknown>): CambiosTarea {
  const r: CambiosTarea = {};
  const d = texto(c.descripcion, "descripcion", 300);
  if (d !== undefined) {
    if (!d) throw new Invalido("La tarea necesita un titulo");
    r.descripcion = d;
  }
  const n = texto(c.notas, "notas", 4000);
  if (n !== undefined) r.notas = n;
  if (c.responsable !== undefined) r.responsable = c.responsable === null ? null : texto(c.responsable, "responsable", 80) || null;
  if (c.fecha_limite !== undefined) {
    if (c.fecha_limite !== null && (typeof c.fecha_limite !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(c.fecha_limite)))
      throw new Invalido("fecha_limite debe ser YYYY-MM-DD");
    r.fecha_limite = (c.fecha_limite as string | null) || null;
  }
  if (c.prioridad !== undefined) {
    if (!PRIORIDADES.includes(c.prioridad as never)) throw new Invalido("prioridad debe ser alta, media o baja");
    r.prioridad = c.prioridad as CambiosTarea["prioridad"];
  }
  if (c.categoria !== undefined) {
    if (!CATEGORIAS.includes(c.categoria as never)) throw new Invalido("categoria no valida");
    r.categoria = c.categoria as CambiosTarea["categoria"];
  }
  const p = uuidONull(c.proyecto_id, "proyecto_id");
  if (p !== undefined) r.proyecto_id = p;
  if (c.columna !== undefined) r.columna = c.columna === null ? null : texto(c.columna, "columna", 40) || null;
  if (c.estado !== undefined) {
    if (c.estado !== "abierto" && c.estado !== "cerrado") throw new Invalido("estado debe ser abierto o cerrado");
    r.estado = c.estado;
  }
  return r;
}

export function estadosProyecto(v: unknown): string[] | undefined {
  if (v === undefined) return undefined;
  if (!Array.isArray(v) || v.length < 2 || v.length > 12) throw new Invalido("Un proyecto necesita entre 2 y 12 columnas");
  const lista = v.map((e) => texto(e, "columna", 40, { requerido: true })!);
  if (new Set(lista.map((e) => e.toLowerCase())).size !== lista.length) throw new Invalido("Las columnas no se pueden repetir");
  return lista;
}

// Envuelve un handler: Invalido -> 400, otros errores -> 500 sin filtrar detalles internos
export function manejar<A extends unknown[]>(fn: (...a: A) => Promise<Response>) {
  return async (...a: A): Promise<Response> => {
    try {
      return await fn(...a);
    } catch (e) {
      if (e instanceof Invalido) return malo(e.message);
      if (e instanceof Error && /no existe en el proyecto|Proyecto no encontrado/.test(e.message)) return malo(e.message);
      console.error(e);
      return Response.json({ error: "Error del servidor" }, { status: 500 });
    }
  };
}
