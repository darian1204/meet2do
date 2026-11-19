# Que se guarda donde

**Regla:** S3 guarda **archivos** (pesados, temporales, se borran solos a los 30 dias).
Supabase guarda **datos** (lo que el dashboard consulta, filtra y muestra, permanente).
Supabase solo guarda la *llave* del archivo en S3, nunca el archivo.

## S3: bucket `juntaflow-audios-{cuenta}` (privado)

| Ruta | Que es | Quien lo escribe | Vida |
|---|---|---|---|
| `audios/{equipo_id}/{junta_id}.webm` | Audio original de la junta | Navegador, con URL firmada | 30 dias |
| `transcripciones/{equipo_id}/{junta_id}.json` | JSON crudo de Amazon Transcribe (tiempos, confianza) | Amazon Transcribe | 30 dias |
| `resumenes/{equipo_id}/{junta_id}.mp3` | Resumen narrado por ElevenLabs | Lambda de narracion, solo si alguien lo pide | 30 dias (se puede regenerar) |

- Nada es publico. Para reproducir un audio, el backend genera una URL firmada que dura minutos.
- El bucket solo acepta subidas (PUT) desde los dominios del frontend en `CORS_ORIGENES`.

## Supabase: base de datos Postgres

| Tabla | Que guarda | Quien escribe | Quien lee |
|---|---|---|---|
| `juntas` | Titulo, estado, transcripcion en texto limpio ("Hablante 1: ..."), resumen, `audio_s3_key`, `audio_resumen_s3_key`, link al tablero de Trello | Lambdas (service role) | Dashboard, solo su equipo |
| `pendientes` | Tarea, responsable, fecha limite, categoria, prioridad, linea, maquina, estado (abierto/cerrado), link de Trello | Lambdas (service role); el dashboard solo puede cerrar | Dashboard, solo su equipo |
| `integrantes` | Nombre, rol, WhatsApp y usuario de Trello de cada persona del equipo | Dashboard (alta de equipo), solo su equipo | Lambda de extraccion (nombres para el modelo de IA), n8n (WhatsApp, Trello) |
| `problemas_recurrentes` (vista) | Maquinas o lineas que salen en 2+ juntas en los ultimos 14 dias | Se calcula sola | Dashboard, solo su equipo |

## En ningun lado

- **Llaves y secretos:** solo en `.env` (local) y en la configuracion de las Lambdas. Nunca en Supabase, S3, el repo ni el frontend.
- **Usuarios y contrasenas:** los maneja Clerk. Aqui solo guardamos `clerk_user_id` y el `org_id` como `equipo_id`.
