// Grabador universal: usa MediaRecorder, que existe en Chrome, Edge, Firefox, Safari
// (Mac y iPhone) y Android. Cada navegador graba en su formato; se elige el primero
// que soporte. La transcripcion la hace el servidor, asi que funciona en todos.

const FORMATOS = [
  'audio/webm;codecs=opus', // Chrome, Edge, Firefox, Android
  'audio/webm',
  'audio/mp4', // Safari (Mac y iPhone)
  'audio/ogg;codecs=opus', // Firefox viejo
  'audio/ogg',
];

export function puedeGrabar(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia
  );
}

function formatoSoportado(): string {
  for (const f of FORMATOS) {
    if (MediaRecorder.isTypeSupported?.(f)) return f;
  }
  return ''; // el navegador elige; se lee de mediaRecorder.mimeType
}

export class Grabador {
  private recorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private partes: Blob[] = [];
  private inicio = 0;

  async iniciar(): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    const formato = formatoSoportado();
    this.recorder = new MediaRecorder(this.stream, formato ? { mimeType: formato } : undefined);
    this.partes = [];
    this.recorder.ondataavailable = (e) => {
      if (e.data.size > 0) this.partes.push(e.data);
    };
    this.recorder.start(1000); // un pedazo por segundo: si algo falla no se pierde todo
    this.inicio = Date.now();
  }

  pausar(): void {
    if (this.recorder?.state === 'recording') this.recorder.pause();
  }

  reanudar(): void {
    if (this.recorder?.state === 'paused') this.recorder.resume();
  }

  grabando(): boolean {
    return !!this.recorder && this.recorder.state !== 'inactive';
  }

  segundos(): number {
    return this.inicio ? Math.floor((Date.now() - this.inicio) / 1000) : 0;
  }

  // Detiene y devuelve el audio completo con su tipo (ej. "audio/webm")
  detener(): Promise<{ audio: Blob; tipo: string; segundos: number }> {
    return new Promise((resolve, reject) => {
      const rec = this.recorder;
      if (!rec) return reject(new Error('No se estaba grabando'));
      const segundos = this.segundos();
      rec.onstop = () => {
        const tipo = (rec.mimeType || this.partes[0]?.type || 'audio/webm').split(';')[0];
        const audio = new Blob(this.partes, { type: tipo });
        this.liberar();
        resolve({ audio, tipo, segundos });
      };
      rec.stop();
    });
  }

  cancelar(): void {
    if (this.recorder && this.recorder.state !== 'inactive') this.recorder.stop();
    this.liberar();
  }

  private liberar(): void {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.recorder = null;
    this.inicio = 0;
  }
}

// Sube el audio a S3 con la URL firmada que da la API
export async function subirAudio(url: string, audio: Blob, contentType: string): Promise<void> {
  const r = await fetch(url, { method: 'PUT', body: audio, headers: { 'Content-Type': contentType } });
  if (!r.ok) throw new Error(`No se pudo subir el audio (${r.status})`);
}
