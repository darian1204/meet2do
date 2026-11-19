import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { Junta, JuntaResumen, Pendiente, ProblemaRecurrente } from '@/lib/tipos';

// Service role: se salta RLS, por eso TODA consulta filtra por equipo_id.
// Este archivo solo corre en el servidor ('server-only'); la llave nunca llega al navegador.
function db() {
  const url = process.env.SUPABASE_URL;
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !llave) throw new Error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
  return createClient(url, llave, { auth: { persistSession: false } });
}

function revisar<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(`Supabase: ${error.message}`);
  return data as T;
}

export async function crearUsuario(email: string, password: string): Promise<string | null> {
  const { error } = await db().auth.admin.createUser({ email, password, email_confirm: true });
  if (!error) return null;
  return /already|registered|exists/i.test(error.message) ? 'Ya existe una cuenta con ese correo' : error.message;
}

export async function listarJuntas(equipoId: string): Promise<JuntaResumen[]> {
  return revisar(
    await db()
      .from('juntas')
      .select('id, titulo, turno, area, fuente, estado, resumen, creado_en, pendientes(count)')
      .eq('equipo_id', equipoId)
      .order('creado_en', { ascending: false })
      .limit(30)
  );
}

export async function obtenerJunta(equipoId: string, juntaId: string): Promise<Junta | null> {
  const junta = revisar<Junta | null>(
    await db()
      .from('juntas')
      .select('id, titulo, turno, area, fuente, estado, resumen, transcripcion, error_detalle, audio_s3_key, creado_en, pendientes(*)')
      .eq('id', juntaId)
      .eq('equipo_id', equipoId)
      .maybeSingle()
  );
  if (junta) {
    const orden = { alta: 0, media: 1, baja: 2 };
    junta.pendientes.sort((a, b) => orden[a.prioridad] - orden[b.prioridad]);
  }
  return junta;
}

export async function crearJunta(
  equipoId: string,
  userId: string,
  datos: { fuente: 'audio' | 'texto'; titulo?: string; transcripcion?: string }
): Promise<{ id: string }> {
  return revisar(
    await db()
      .from('juntas')
      .insert({
        equipo_id: equipoId,
        creado_por: userId,
        fuente: datos.fuente,
        titulo: datos.titulo?.trim() || 'Junta sin titulo',
        transcripcion: datos.transcripcion ?? null,
        estado: datos.fuente === 'audio' ? 'esperando_audio' : 'procesando',
      })
      .select('id')
      .single()
  );
}

export async function cambiarEstadoPendiente(
  equipoId: string,
  pendienteId: string,
  estado: 'abierto' | 'cerrado'
): Promise<Pendiente | null> {
  return revisar(
    await db()
      .from('pendientes')
      .update({ estado, cerrado_en: estado === 'cerrado' ? new Date().toISOString() : null })
      .eq('id', pendienteId)
      .eq('equipo_id', equipoId)
      .select()
      .maybeSingle()
  );
}

export async function problemasRecurrentes(equipoId: string): Promise<ProblemaRecurrente[]> {
  return revisar(
    await db()
      .from('problemas_recurrentes')
      .select('punto, veces, juntas, abiertos, de_seguridad, ultima_vez, ultimo_pendiente')
      .eq('equipo_id', equipoId)
      .order('abiertos', { ascending: false })
  );
}

export async function pendientesAbiertos(equipoId: string): Promise<Pendiente[]> {
  return revisar(
    await db()
      .from('pendientes')
      .select('*')
      .eq('equipo_id', equipoId)
      .eq('estado', 'abierto')
      .order('creado_en', { ascending: false })
      .limit(50)
  );
}

// Carga juntas de ejemplo de una planta de moldeo en el equipo actual (para la demo).
export async function cargarDemo(equipoId: string, userId: string) {
  const hace = (horas: number) => new Date(Date.now() - horas * 3600_000).toISOString();
  const dia = (delta: number) => new Date(Date.now() + delta * 86400_000).toISOString().slice(0, 10);

  const juntas = [
    {
      horas: 48, turno: 'A',
      transcripcion: 'Ana: Ayer la maquina 4 tuvo 40 minutos de downtime por el molde. Luis, lo revisas antes de las 10?\nLuis: Si, yo lo reviso. Tambien falta resina para la linea 3.\nAna: Sofia que surta la resina hoy. Carla, el scrap de la linea 3 subio a 4 por ciento.',
      resumen: 'La Maquina 4 tuvo 40 minutos de paro por el molde. Falta resina en la Linea 3 y el scrap subio a 4%.',
      pendientes: [
        ['Revisar el molde de la Maquina 4', 'Luis', dia(-2), 'mantenimiento', 'alta', 'Linea 3', 'Maquina 4', 'cerrado'],
        ['Surtir resina a la Linea 3', 'Sofia', dia(-2), 'materiales', 'alta', 'Linea 3', null, 'cerrado'],
        ['Analizar scrap de 4% con primer articulo', 'Carla', dia(-1), 'calidad', 'media', 'Linea 3', null, 'abierto'],
      ],
    },
    {
      horas: 24, turno: 'B',
      transcripcion: 'Pedro: La maquina 4 otra vez se paro, ahora por temperatura. Que Luis la vea manana temprano.\nPedro: Y hay aceite en el pasillo de la prensa 2, que Jorge lo reporte hoy.',
      resumen: 'La Maquina 4 volvio a pararse por temperatura. Hay aceite en el pasillo de la Prensa 2 (riesgo de seguridad).',
      pendientes: [
        ['Revisar temperatura de la Maquina 4', 'Luis', dia(0), 'mantenimiento', 'alta', 'Linea 3', 'Maquina 4', 'abierto'],
        ['Limpiar aceite en el pasillo de la Prensa 2', 'Jorge', dia(-1), 'seguridad', 'alta', null, 'Prensa 2', 'abierto'],
      ],
    },
    {
      horas: 2, turno: 'A',
      transcripcion: 'Ana: La maquina 4 sigue con rebaba en las piezas. Carla, pon en cuarentena el lote de ayer.\nCarla: Va. Y que Roberto de ingenieria revise los parametros de la 4.',
      resumen: 'La Maquina 4 sigue produciendo piezas con rebaba. Se pone en cuarentena el lote de ayer y se pide a ingenieria revisar parametros.',
      pendientes: [
        ['Poner en cuarentena el lote de ayer de la Maquina 4', 'Carla', dia(0), 'calidad', 'alta', 'Linea 3', 'Maquina 4', 'abierto'],
        ['Revisar parametros de proceso de la Maquina 4', 'Roberto', dia(1), 'produccion', 'media', 'Linea 3', 'Maquina 4', 'abierto'],
      ],
    },
  ] as const;

  for (const j of juntas) {
    const creada = revisar<{ id: string }>(
      await db()
        .from('juntas')
        .insert({
          equipo_id: equipoId, creado_por: userId, fuente: 'audio', estado: 'lista',
          titulo: `Arranque turno ${j.turno} - Moldeo`, turno: j.turno, area: 'Moldeo',
          transcripcion: j.transcripcion, resumen: j.resumen, creado_en: hace(j.horas),
        })
        .select('id')
        .single()
    );
    revisar(
      await db().from('pendientes').insert(
        j.pendientes.map(([descripcion, responsable, fecha_limite, categoria, prioridad, linea, maquina, estado]) => ({
          junta_id: creada.id, equipo_id: equipoId, descripcion, responsable, fecha_limite,
          categoria, prioridad, linea, maquina, estado, creado_en: hace(j.horas),
        }))
      )
    );
  }
}
