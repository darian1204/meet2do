// Tipos compartidos entre servidor y navegador (espejo de las tablas de Supabase).

export type EstadoJunta = 'esperando_audio' | 'transcribiendo' | 'procesando' | 'lista' | 'error';
export type Categoria = 'seguridad' | 'calidad' | 'mantenimiento' | 'produccion' | 'materiales' | 'personal' | 'otro';
export type Prioridad = 'alta' | 'media' | 'baja';

export interface Pendiente {
  id: string;
  junta_id: string;
  descripcion: string;
  responsable: string | null;
  fecha_limite: string | null;
  categoria: Categoria;
  prioridad: Prioridad;
  linea: string | null;
  maquina: string | null;
  estado: 'abierto' | 'cerrado';
  cerrado_en: string | null;
  trello_card_url: string | null;
  creado_en: string;
}

export interface JuntaResumen {
  id: string;
  titulo: string;
  turno: string | null;
  area: string | null;
  fuente: 'texto' | 'audio';
  estado: EstadoJunta;
  resumen: string | null;
  creado_en: string;
  pendientes: { count: number }[];
}

export interface Junta extends Omit<JuntaResumen, 'pendientes'> {
  transcripcion: string | null;
  error_detalle: string | null;
  audio_s3_key: string | null;
  pendientes: Pendiente[];
  audio_url?: string | null; // URL firmada temporal, la agrega la API
}

export interface ProblemaRecurrente {
  punto: string;
  veces: number;
  juntas: number;
  abiertos: number;
  de_seguridad: number;
  ultima_vez: string;
  ultimo_pendiente: string;
}

export const ETIQUETA_ESTADO: Record<EstadoJunta, string> = {
  esperando_audio: 'Subiendo audio',
  transcribiendo: 'Transcribiendo voces',
  procesando: 'Sacando pendientes',
  lista: 'Lista',
  error: 'Error',
};
