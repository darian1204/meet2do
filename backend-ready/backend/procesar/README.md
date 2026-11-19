# Procesar junta (API de OpenAI)

Lambda `juntaflow-procesar-junta`. Recibe `{ "equipo_id", "junta_id" }` y, con la transcripcion
de una **junta de arranque de turno** (maquila / manufactura), saca en una sola llamada a la API de OpenAI
(`gpt-5.4` con razonamiento `low` por defecto, configurable con `MODELO_OPENAI` y `RAZONAMIENTO_OPENAI`; salida JSON estructurada estricta, `store: false`). Entiende el vocabulario de planta
(scrap, downtime, setup, rebaba, primer articulo, cuarentena, "la 4" = Maquina 4...):

- **titulo**, **resumen** (3 a 5 lineas), **turno** y **area**
- **transcripcion en formato libreto**: una intervencion por linea (`- Hablante 1: ...`), con las
  voces que separo Amazon Transcribe. Se conservan como Hablante 1, 2, 3...
- **resumen**: termina con la lista de todas las tareas, `- tarea / persona / fecha de entrega`
  (la arma el codigo a partir de los pendientes, no la IA)
- **pendientes**: tarea, responsable y fecha limite. El responsable puede ser alguien que **no estuvo
  en la junta** ("que Marta de contabilidad mande el reporte"). Resuelve "yo me encargo" con la
  identidad del hablante. Fechas relativas ("el martes") se vuelven YYYY-MM-DD con la fecha de la junta.
  Ademas: **categoria** (seguridad, calidad, mantenimiento, produccion, materiales, personal, otro),
  **prioridad** (alta/media/baja; seguridad siempre alta), **linea** y **maquina** normalizadas
  ("la 4" -> "Maquina 4"), que alimentan la vista `problemas_recurrentes`.

No hace falta registrar a los asistentes. Si hay `integrantes` del equipo en Supabase, se le pasan a
al modelo solo como referencia para escribir bien los nombres, y a n8n para el WhatsApp y el usuario de Trello.

## Quien la invoca

- `juntaflow-terminar-transcripcion` cuando termina de transcribir un audio (automatico)
- La API de la app cuando alguien pega texto: `crearJunta({ fuente: 'texto', transcripcion })`
  y luego invocar esta Lambda de forma asincrona con `{ equipo_id, junta_id }`

## Lo que recibe n8n (`N8N_WEBHOOK_URL`, POST JSON)

```json
{
  "equipo_id": "org_123",
  "junta_id": "uuid",
  "titulo": "Arranque turno A - Moldeo",
  "turno": "A",
  "area": "Moldeo",
  "resumen": "La maquina 4 tuvo 40 minutos de paro...",
  "pendientes": [
    { "id": "uuid", "descripcion": "Revisar el molde de la maquina 4", "responsable": "Luis",
      "fecha_limite": "2026-10-02", "categoria": "mantenimiento", "prioridad": "alta",
      "linea": "Linea 3", "maquina": "Maquina 4",
      "whatsapp": "+526141234567", "trello_username": "luis_mtto" }
  ]
}
```

`whatsapp` y `trello_username` salen de la tabla `integrantes` (null si el responsable no esta
registrado, por ejemplo alguien de otra area). Flujo sugerido en n8n: por cada pendiente con
`whatsapp`, generar nota de voz con ElevenLabs y mandar mensaje + audio por WhatsApp. Si crea
tarjeta en Trello, guardar la URL con `guardarTarjetaTrello(equipo_id, pendiente.id, url)`.

## Probar

```bash
cd backend && npm test   # local, sin AWS: incluye una prueba del SDK real de OpenAI
```
