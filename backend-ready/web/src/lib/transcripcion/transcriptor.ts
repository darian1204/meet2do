/* eslint-disable @typescript-eslint/no-explicit-any -- la Web Speech API no tiene tipos en lib.dom */
// Transcripcion en vivo en el navegador con la Web Speech API (Chrome / Edge).
// No usa llaves, servidores ni modelos propios: el navegador reconoce la voz.
// Sin dependencias ni React: sirve en Next.js, en una pagina simple o en pruebas.
//
// Uso:
//   const t = new Transcriptor({ onCambio: (segmentos, parcial) => render(...) });
//   t.iniciar();
//   t.cambiarHablante('Ana');          // quien habla ahora (la API no distingue voces)
//   const texto = t.detener();         // "Ana: ...\nLuis: ..."

export interface Segmento {
  hablante: string;
  texto: string;
  inicioMs: number; // milisegundos desde que empezo la junta
  finMs: number;
}

export type EstadoTranscriptor = 'inactivo' | 'escuchando' | 'detenido' | 'error';

export interface OpcionesTranscriptor {
  idioma?: string; // BCP-47, por defecto 'es-MX'
  hablanteInicial?: string;
  onCambio?: (segmentos: Segmento[], parcial: string) => void;
  onEstado?: (estado: EstadoTranscriptor, detalle?: string) => void;
}

// Errores de la API que no deben detener la junta: se reinicia y sigue.
const ERRORES_RECUPERABLES = new Set(['no-speech', 'aborted', 'network', 'audio-capture']);
const ERRORES_FATALES: Record<string, string> = {
  'not-allowed': 'Permiso de microfono denegado. Activalo en el candado de la barra de direcciones.',
  'service-not-allowed': 'El navegador bloqueo el reconocimiento de voz. Usa Chrome o Edge.',
  'language-not-supported': 'El navegador no soporta ese idioma.',
};

export function soportaTranscripcion(): boolean {
  return (
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
  );
}

// Junta segmentos seguidos del mismo hablante y los pasa a texto:
//   Ana: Hay que mandar la cotizacion. Yo la mando.
//   Luis: Yo reviso el inventario.
export function segmentosATexto(segmentos: Segmento[]): string {
  const bloques: { hablante: string; texto: string }[] = [];
  for (const s of segmentos) {
    const texto = s.texto.trim();
    if (!texto) continue;
    const ultimo = bloques[bloques.length - 1];
    if (ultimo && ultimo.hablante === s.hablante) ultimo.texto += ` ${texto}`;
    else bloques.push({ hablante: s.hablante, texto });
  }
  return bloques.map((b) => `${b.hablante}: ${capitalizar(b.texto)}`).join('\n');
}

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export class Transcriptor {
  private opciones: OpcionesTranscriptor;
  private reconocedor: any = null;
  private activo = false;
  private segmentos: Segmento[] = [];
  private parcial = '';
  private hablante: string;
  private inicio = 0;
  private reintentos = 0;

  constructor(opciones: OpcionesTranscriptor = {}) {
    this.opciones = opciones;
    this.hablante = opciones.hablanteInicial ?? 'Hablante 1';
  }

  iniciar(): void {
    if (!soportaTranscripcion()) {
      this.cambiarEstado('error', 'Este navegador no soporta transcripcion. Usa Chrome o Edge.');
      return;
    }
    if (this.activo) return;
    this.activo = true;
    this.segmentos = [];
    this.parcial = '';
    this.inicio = Date.now();
    this.arrancar();
  }

  // Devuelve la transcripcion final como texto por hablante.
  detener(): string {
    this.activo = false;
    this.reconocedor?.stop();
    // Lo que se estaba diciendo al detener tambien cuenta
    if (this.parcial.trim()) this.agregar(this.parcial);
    this.parcial = '';
    this.notificar();
    this.cambiarEstado('detenido');
    return this.texto();
  }

  cambiarHablante(nombre: string): void {
    if (!nombre || nombre === this.hablante) return;
    // Lo que va a medias se le atribuye a quien lo estaba diciendo
    if (this.parcial.trim()) {
      this.agregar(this.parcial);
      this.parcial = '';
    }
    this.hablante = nombre;
    this.notificar();
  }

  hablanteActual(): string {
    return this.hablante;
  }

  texto(): string {
    return segmentosATexto(this.segmentos);
  }

  obtenerSegmentos(): Segmento[] {
    return [...this.segmentos];
  }

  private arrancar(): void {
    const Clase = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    const rec = new Clase();
    rec.lang = this.opciones.idioma ?? 'es-MX';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      this.reintentos = 0;
      this.cambiarEstado('escuchando');
    };

    rec.onresult = (evento: any) => {
      let parcial = '';
      for (let i = evento.resultIndex; i < evento.results.length; i++) {
        const resultado = evento.results[i];
        const texto: string = resultado[0].transcript;
        if (resultado.isFinal) this.agregar(texto);
        else parcial += texto;
      }
      this.parcial = parcial;
      this.notificar();
    };

    rec.onerror = (evento: any) => {
      const fatal = ERRORES_FATALES[evento.error];
      if (fatal) {
        this.activo = false;
        this.cambiarEstado('error', fatal);
      } else if (!ERRORES_RECUPERABLES.has(evento.error)) {
        console.warn('Transcriptor: error no esperado', evento.error);
      }
    };

    // Chrome corta el reconocimiento tras silencios o cada cierto tiempo.
    // Mientras la junta siga activa, se vuelve a arrancar solo.
    rec.onend = () => {
      if (!this.activo) return;
      if (this.parcial.trim()) {
        this.agregar(this.parcial);
        this.parcial = '';
        this.notificar();
      }
      const espera = Math.min(250 * 2 ** this.reintentos, 5000);
      this.reintentos++;
      setTimeout(() => {
        if (!this.activo) return;
        try {
          rec.start();
        } catch {
          this.arrancar(); // el objeto quedo inservible: se crea otro
        }
      }, espera);
    };

    this.reconocedor = rec;
    rec.start();
  }

  private agregar(texto: string): void {
    const limpio = texto.trim();
    if (!limpio) return;
    const ahora = Date.now() - this.inicio;
    const ultimo = this.segmentos[this.segmentos.length - 1];
    this.segmentos.push({
      hablante: this.hablante,
      texto: limpio,
      inicioMs: ultimo ? ultimo.finMs : 0,
      finMs: ahora,
    });
  }

  private notificar(): void {
    this.opciones.onCambio?.(this.obtenerSegmentos(), this.parcial);
  }

  private cambiarEstado(estado: EstadoTranscriptor, detalle?: string): void {
    this.opciones.onEstado?.(estado, detalle);
  }
}
