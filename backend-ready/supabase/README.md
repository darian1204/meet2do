# Base de datos (Supabase)

## Montarla

Los cambios de base de datos se manejan como migraciones con el CLI de Supabase
(`brew install supabase/tap/supabase`). El esquema vive en `migrations/`.

1. Una vez por laptop: `supabase login` y `supabase link --project-ref wzozqgznggomwhplfnec`
   (pide la contrasena de la base de datos).
2. Aplicar migraciones pendientes: `supabase db push`
   Con datos de prueba (`seed.sql`, equipo `org_demo`): `supabase db push --include-seed`
3. Cambiar el esquema: `supabase migration new que_cambia`, escribir el SQL en el archivo
   nuevo de `migrations/`, y `supabase db push`. Nunca editar una migracion ya aplicada.
4. Conectar Clerk: Supabase > Authentication > Sign In / Providers > Third-Party Auth > Clerk,
   y en Clerk activar la integracion con Supabase. Asi el token de Clerk sirve para RLS.
5. Llenar en `.env`: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   (Supabase > Project Settings > API).

## Tablas

- `juntas`: id, equipo_id (org de Clerk), titulo, fuente (texto/audio), estado
  (esperando_audio/transcribiendo/procesando/lista/error), transcripcion, resumen, audio_s3_key, audio_resumen_s3_key,
  trello_board_url, creado_por, creado_en
- `juntas` (ademas): turno, area
- `pendientes`: id, junta_id, equipo_id, descripcion, responsable, fecha_limite, categoria, prioridad,
  linea, maquina, estado (abierto/cerrado), cerrado_en, trello_card_url
- `integrantes`: id, equipo_id, nombre, rol, whatsapp, clerk_user_id, trello_username (el dashboard los administra)
- Vista `problemas_recurrentes`: maquina o linea que aparece en 2+ juntas en 14 dias (veces, abiertos, de_seguridad)

Que va en Supabase y que va en S3: [docs/datos.md](../docs/datos.md)

## Quien usa que

| Quien | Como | Llave |
|---|---|---|
| Lambda (backend) | `backend/db/db.js` | service role (secreta) |
| Frontend | `supabase-js` con el token de Clerk, solo lectura | anon (publica) |
| n8n | Llama a la API de la Lambda, no a Supabase directo | ninguna |

## Funciones de `backend/db/db.js`

- `crearJunta({ equipoId, titulo, fuente, transcripcion, creadoPor })`
- `cambiarEstado(equipoId, juntaId, estado, { audio_s3_key })`
- `guardarTranscripcion(equipoId, juntaId, texto)`
- `guardarResultado(equipoId, juntaId, { resumen, pendientes, transcripcion? })`
- `marcarError(equipoId, juntaId, detalle)`
- `actualizarJunta(equipoId, juntaId, { audio_resumen_s3_key, trello_board_url, titulo })`
- `guardarTarjetaTrello(equipoId, pendienteId, trelloCardUrl)`
- `obtenerJunta(equipoId, juntaId)` (incluye pendientes)
- `listarJuntas(equipoId, { limite })`
- `listarIntegrantes(equipoId)`

Prueba rapida contra Supabase real: `cd backend && npm install && npm run probar:db`
