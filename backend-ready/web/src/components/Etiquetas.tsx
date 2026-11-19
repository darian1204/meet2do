import type { Categoria, EstadoJunta, Prioridad } from '@/lib/tipos';
import { ETIQUETA_ESTADO } from '@/lib/tipos';

const base = 'inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium';

export function EtiquetaPrioridad({ prioridad }: { prioridad: Prioridad }) {
  const estilos: Record<Prioridad, string> = {
    alta: 'border-peligro text-peligro',
    media: 'border-aviso text-aviso',
    baja: 'border-borde text-suave',
  };
  return <span className={`${base} ${estilos[prioridad]}`}>{prioridad}</span>;
}

export function EtiquetaCategoria({ categoria }: { categoria: Categoria }) {
  const estilo = categoria === 'seguridad' ? 'border-peligro bg-peligro text-white' : 'border-borde text-texto';
  return <span className={`${base} ${estilo}`}>{categoria === 'seguridad' ? '⚠ seguridad' : categoria}</span>;
}

export function EtiquetaEstado({ estado }: { estado: EstadoJunta }) {
  const enCurso = estado !== 'lista' && estado !== 'error';
  const estilo =
    estado === 'error' ? 'border-peligro text-peligro' : estado === 'lista' ? 'border-acento text-acento' : 'border-aviso text-aviso';
  return (
    <span className={`${base} ${estilo}`}>
      {enCurso && <span className="mr-1.5 h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
      {ETIQUETA_ESTADO[estado]}
    </span>
  );
}

export function fechaCorta(iso: string): string {
  return new Date(iso).toLocaleString('es-MX', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
