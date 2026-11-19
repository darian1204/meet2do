# Meet2do — frontend

La aplicación web de Meet2do permite iniciar sesión, grabar juntas y convertir su contenido en transcripciones, resúmenes y tareas. También permite organizar tareas en proyectos y conversar en un chat de texto por proyecto. La app no trae cuentas ni datos demo: necesita configuración real para cargar y guardar información.

Para el recorrido funcional completo, sus dependencias y límites, consulta [`../FUNCIONALIDADES.md`](../FUNCIONALIDADES.md). La integración HTTP está descrita en [`docs/backend-connection.md`](docs/backend-connection.md).

## Requisitos y arranque

Requiere Node.js compatible con Next.js 16 y pnpm 11.19.0.

```sh
pnpm install --frozen-lockfile
cp .env.example .env.local
# Completar .env.local con configuración real (ver abajo)
pnpm dev
```

Comprobaciones locales:

```sh
pnpm typecheck
pnpm build
```

## Configuración

Los nombres de variables de esta lista corresponden a `frontend/.env.example`; nunca copies sus secretos a una variable pública o al repositorio.

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL pública del proyecto Supabase; requerida por Auth en navegador y servidor. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave publicable del proyecto. `NEXT_PUBLIC_SUPABASE_ANON_KEY` es alternativa heredada si no se usa la anterior. |
| `SUPABASE_URL` | URL usada por las rutas del servidor para consultar datos. |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor: las rutas usan esta credencial y filtran cada consulta por `equipo_id`. No publicarla. |
| `JUNTAFLOW_BUCKET` | Bucket S3 donde se suben audios y se leen los audios firmados. |
| `JF_AWS_REGION` | Región AWS; opcionalmente el código acepta `AWS_REGION` y tiene un valor de respaldo. |
| `JF_AWS_ACCESS_KEY_ID`, `JF_AWS_SECRET_ACCESS_KEY` | Credenciales opcionales para desarrollo local. Si se omiten, AWS SDK usa las credenciales configuradas localmente; en un entorno alojado se prefiere un rol IAM. Solo servidor. |
| `PROCESAR_FUNCION` | Nombre de Lambda de OpenAI para procesar juntas pegadas como texto; opcional, el código usa el nombre predeterminado documentado en `.env.example`. |

Además de las variables, hacen falta el esquema/migraciones de Supabase y permisos AWS adecuados. Para que la grabación termine en transcripción y resumen, debe existir el pipeline de S3 + Amazon Transcribe + Lambda de procesamiento. La interfaz no instala ni despliega esos recursos por sí sola.

Sin variables públicas de Supabase, la app muestra una pantalla de configuración. Las rutas de datos responden `503` si falta la conexión de servidor a Supabase; las operaciones que necesitan audio además requieren AWS configurado.

## Alcance conectado

- Supabase Auth para registro e inicio de sesión por correo y contraseña.
- Historial de juntas y tareas reales del servidor; no usa registros de ejemplo como fallback.
- Grabación desde el micrófono mediante `MediaRecorder`, pausa/reanudación y carga directa a S3 con URL firmada.
- Transcripción final y análisis por el backend cuando AWS y OpenAI están configurados; texto de junta también puede enviarse al pipeline del backend.
- Proyectos, miembros como fichas de personas, chat de texto, tareas editables y estados/columnas del tablero.
- Preferencias de tema e idioma guardadas localmente en el navegador.

No están habilitados adjuntos ni comentarios en tareas. Tampoco existe aún colaboración multiusuario compartida por proyecto: cada usuario autenticado es su propio equipo. La transcripción provisional en vivo depende de la Web Speech API del navegador y no reemplaza el resultado final del backend. No se garantiza que la grabación continúe al cerrar o suspender la pestaña/dispositivo.

## Implementación

- Next.js 16, React 19, TypeScript y pnpm.
- `app/api/` contiene rutas servidor para sesión, grabaciones/juntas, tareas y proyectos.
- `lib/servidor/` conecta datos de Supabase y recursos AWS; `lib/client-api.ts` llama a las rutas autenticadas.
- `components/` contiene la interfaz principal, tableros y editores.
- `web/` en la raíz del repositorio es una interfaz anterior, no el frontend activo.
