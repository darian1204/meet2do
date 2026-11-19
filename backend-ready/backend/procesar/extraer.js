// Extraccion con la API de OpenAI: de la transcripcion de una junta de arranque de turno
// (maquila / manufactura) saca titulo, resumen, turno, area y los pendientes con responsable,
// categoria, prioridad, linea y maquina. El resumen termina con la lista de tareas.
// Sin AWS ni Supabase aqui: recibe el cliente de OpenAI, asi se prueba local.

import { z } from 'zod';
import { zodTextFormat } from 'openai/helpers/zod';

export const MODELO = process.env.MODELO_OPENAI || 'gpt-5.4';
// gpt-5.4 no razona por defecto; 'low' ayuda con varios "yo me encargo", fechas relativas y correcciones
export const RAZONAMIENTO = process.env.RAZONAMIENTO_OPENAI || 'low';
const ZONA_HORARIA = process.env.ZONA_HORARIA || 'America/Chihuahua';

export const CATEGORIAS = ['seguridad', 'calidad', 'mantenimiento', 'produccion', 'materiales', 'personal', 'otro'];
export const PRIORIDADES = ['alta', 'media', 'baja'];

export const EsquemaJunta = z.object({
  titulo: z.string().describe('Titulo corto, ej. "Arranque turno A - Moldeo"'),
  resumen: z.string().describe('Resumen ejecutivo de 3 a 5 lineas'),
  turno: z.string().nullable().describe('Turno si se menciona ("A", "B", "C", "noche"...); si no, null'),
  area: z.string().nullable().describe('Area o departamento de la planta si se menciona; si no, null'),
  hablantes: z
    .array(
      z.object({
        etiqueta: z.string().describe('Etiqueta tal cual aparece en la transcripcion, ej. "Hablante 1"'),
        nombre: z.string().nullable().describe('Nombre real si se deduce con certeza del contexto; si no, null'),
      })
    )
    .describe('Una entrada por cada etiqueta de hablante de la transcripcion'),
  pendientes: z.array(
    z.object({
      descripcion: z.string().describe('Tarea concreta en infinitivo, ej. "Mandar la cotizacion a Grupo Norte"'),
      responsable: z
        .string()
        .nullable()
        .describe('Nombre de la persona asignada, este o no en la junta; null si nadie quedo asignado'),
      fecha_limite: z.string().nullable().describe('Fecha en formato YYYY-MM-DD si se menciono; si no, null'),
      categoria: z.enum(CATEGORIAS),
      prioridad: z.enum(PRIORIDADES),
      linea: z.string().nullable().describe('Linea de produccion, normalizada como "Linea 3"; null si no aplica'),
      maquina: z
        .string()
        .nullable()
        .describe('Equipo especifico normalizado: "Maquina 4", "Prensa 2", "Molde 12"; null si no aplica'),
    })
  ),
});

const INSTRUCCIONES = `Eres el asistente de minutas de una planta de manufactura (maquiladora) en Chihuahua, Mexico. Recibes la transcripcion automatica de una junta de arranque de turno, grabada con un celular en el piso de produccion, y devuelves los acuerdos en el formato pedido.

Vocabulario de planta (se mezcla espanol e ingles): scrap (piezas de desecho), downtime o paro (maquina detenida), setup o cambio de modelo, rebaba, molde, prensa, inyectora, primer articulo (primera pieza para validar), cuarentena (lote retenido por calidad), 5S, OEE, cycle time, retrabajo, lote, turno A/B/C, supervisor, tecnico, almacen, embarques, "la 4" suele significar "la maquina 4".

Sobre la transcripcion:
- Viene de un reconocedor de voz: puede tener errores de ortografia, palabras mal reconocidas y poca puntuacion. Interpreta la intencion.
- Cada linea empieza con quien habla. Si dice "Hablante 1", "Hablante 2", etc., el sistema separo voces pero no sabe los nombres.

Hablantes:
- Para cada etiqueta "Hablante N", deduce el nombre real solo si el contexto lo deja claro (alguien lo llama por su nombre y esa voz responde, se presenta, o firma algo). Si hay duda, usa null. Nunca inventes nombres.

Pendientes:
- Un pendiente es un compromiso concreto: alguien queda de hacer algo. No incluyas ideas sueltas, opiniones ni cosas que ya se hicieron.
- El responsable puede ser alguien que no esta en la junta (ej. "que Marta de contabilidad mande el reporte"). Usa el nombre tal como se menciona.
- Resuelve "yo", "tu", "te toca", "me encargo" con la identidad de los hablantes: si el Hablante 2 es Luis y dice "yo reviso el inventario", el responsable es Luis.
- Si nadie quedo asignado o no se puede saber quien, responsable = null. No adivines.
- Convierte fechas relativas ("el martes", "manana", "fin de mes") a YYYY-MM-DD usando la fecha de la junta. Si no se menciona fecha, null.
- Si una tarea se repite o se corrige durante la junta, dejala una sola vez con la version final.
- Categoria: seguridad (riesgos a personas: derrames, guardas, EPP, incidentes), calidad (scrap, defectos, cuarentenas, auditorias), mantenimiento (reparar o revisar equipo), produccion (metas, parametros, programacion, setups), materiales (surtir, inventario, resina, empaques), personal (ausencias, capacitacion, rotacion), otro.
- Prioridad: alta si hay riesgo de seguridad, linea parada, cliente afectado o se pide "hoy"/"ya"; baja si es mejora sin urgencia; media en lo demas. Todo lo de seguridad es alta.
- Linea y maquina: normaliza ("la 4" -> "Maquina 4", "linea tres" -> "Linea 3"). Si el pendiente no es de un equipo o linea concreta, null.

Resumen: 3 a 5 lineas, en espanol neutro, con lo que se decidio. Sin saludos ni relleno.`;

// Fecha de la junta en la zona horaria del equipo, con dia de la semana (para "el martes").
export function describirFecha(fecha) {
  const opciones = { timeZone: ZONA_HORARIA };
  const iso = new Intl.DateTimeFormat('en-CA', { ...opciones, year: 'numeric', month: '2-digit', day: '2-digit' }).format(fecha);
  const dia = new Intl.DateTimeFormat('es-MX', { ...opciones, weekday: 'long' }).format(fecha);
  return `${dia} ${iso}`;
}

export function construirMensaje({ transcripcion, fechaJunta, integrantes = [] }) {
  const partes = [`Fecha de la junta: ${describirFecha(fechaJunta)}.`];
  if (integrantes.length) {
    const lista = integrantes.map((i) => (i.rol ? `${i.nombre} (${i.rol})` : i.nombre)).join(', ');
    partes.push(
      `Integrantes registrados del equipo (referencia para escribir bien los nombres; ` +
        `puede haber responsables que no esten en esta lista): ${lista}.`
    );
  }
  partes.push(`<transcripcion>\n${transcripcion}\n</transcripcion>`);
  return partes.join('\n\n');
}

// Limpia la respuesta: fechas invalidas a null, textos vacios fuera.
const mayuscula = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

export function normalizar(resultado) {
  const fechaValida = (f) => (f && /^\d{4}-\d{2}-\d{2}$/.test(f) && !isNaN(Date.parse(f)) ? f : null);
  const limpio = (s) => (typeof s === 'string' && s.trim() ? s.trim() : null);
  return {
    titulo: limpio(resultado.titulo) ?? 'Junta de turno',
    resumen: limpio(resultado.resumen) ?? '',
    turno: limpio(resultado.turno),
    area: limpio(resultado.area),
    hablantes: resultado.hablantes.filter((h) => limpio(h.etiqueta)),
    pendientes: resultado.pendientes
      .filter((p) => limpio(p.descripcion))
      .map((p) => ({
        descripcion: p.descripcion.trim(),
        responsable: limpio(p.responsable),
        fecha_limite: fechaValida(p.fecha_limite),
        categoria: CATEGORIAS.includes(p.categoria) ? p.categoria : 'otro',
        // Seguridad siempre es alta, aunque el modelo diga otra cosa
        prioridad: p.categoria === 'seguridad' ? 'alta' : PRIORIDADES.includes(p.prioridad) ? p.prioridad : 'media',
        linea: mayuscula(limpio(p.linea)),
        maquina: mayuscula(limpio(p.maquina)),
      })),
  };
}

// "2026-09-26" -> "26/09/2026"
function fechaLegible(iso) {
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

// Resumen + lista de todas las tareas al final (la arma el codigo, no la IA, para que no falte ninguna):
//   Tareas:
//   - Revisar el molde de la Maquina 4 / Luis / 26/09/2026
export function resumenConTareas(resumen, pendientes) {
  if (!pendientes.length) return `${resumen}\n\nTareas:\n- Sin tareas asignadas en esta junta`;
  const lineas = pendientes.map(
    (p) =>
      `- ${p.descripcion} / ${p.responsable ?? 'Sin responsable'} / ${
        p.fecha_limite ? fechaLegible(p.fecha_limite) : 'Sin fecha'
      }`
  );
  return `${resumen}\n\nTareas:\n${lineas.join('\n')}`;
}

export async function extraerDeJunta(cliente, { transcripcion, fechaJunta = new Date(), integrantes = [] }) {
  const respuesta = await cliente.responses.parse({
    model: MODELO,
    max_output_tokens: 16000,
    instructions: INSTRUCCIONES,
    input: construirMensaje({ transcripcion, fechaJunta, integrantes }),
    text: { format: zodTextFormat(EsquemaJunta, 'junta_de_turno') },
    reasoning: { effort: RAZONAMIENTO },
    store: false, // no guardar la junta del lado de OpenAI
  });

  const rechazo = respuesta.output
    ?.flatMap((item) => item.content ?? [])
    .find((c) => c.type === 'refusal');
  if (rechazo) {
    throw new Error(`El modelo no proceso esta junta (refusal): ${rechazo.refusal}`);
  }
  if (respuesta.status === 'incomplete') {
    throw new Error(`La respuesta se corto (${respuesta.incomplete_details?.reason ?? 'incompleta'}). La junta es demasiado larga.`);
  }
  if (!respuesta.output_parsed) {
    throw new Error('El modelo no devolvio un JSON valido');
  }

  // La transcripcion se queda con "Hablante 1, 2, 3..." tal como la separo Amazon Transcribe
  const resultado = normalizar(respuesta.output_parsed);
  return { ...resultado, resumen: resumenConTareas(resultado.resumen, resultado.pendientes), transcripcion };
}
