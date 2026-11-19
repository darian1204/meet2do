# Meet2do

Meet2do convierte juntas de equipo en una transcripción, un resumen y tareas con responsables. El repositorio incluye la aplicación web y el backend de procesamiento de audio e IA. El flujo de trabajo está orientado a juntas de arranque de turno en manufactura; no se presenta como un servicio desplegado ni configurado por defecto.

## Qué puede hacer una persona usuaria

- Crear cuenta o iniciar sesión con Supabase Auth.
- Grabar una junta desde el navegador y consultar sus grabaciones, transcripciones, resúmenes y tareas detectadas.
- Crear y organizar proyectos con tableros Kanban, tareas editables, columnas configurables y chat de texto.
- Cambiar idioma (español/inglés) y apariencia (sistema/claro/oscuro).

La aplicación activa es [`frontend/`](frontend/README.md). Incluye una guía paso a paso de sus flujos y de sus límites en [`FUNCIONALIDADES.md`](FUNCIONALIDADES.md). Importante: hoy cada cuenta funciona como su propio equipo; agregar un miembro crea una ficha de persona, no una invitación para que esa persona inicie sesión.

## Estructura

| Ruta | Contenido |
|---|---|
| `frontend/` | Aplicación Meet2do con Next.js 16, React 19 y TypeScript. |
| `backend/` | Acceso a datos, funciones Lambda de Amazon Transcribe y procesamiento con OpenAI; incluye pruebas locales. |
| `supabase/` | Migraciones SQL, aislamiento por equipo mediante RLS y datos opcionales para pruebas. |
| `infra/` | Scripts para configurar/desplegar recursos backend en AWS; ejecutarlos requiere credenciales y acceso a una cuenta. |
| `web/` | Interfaz anterior; no es la aplicación indicada para iniciar el desarrollo actual. |

## Desarrollo local

Requiere Node.js compatible con Next.js 16 y pnpm (`frontend/package.json` fija pnpm 11.19.0).

```sh
cd frontend
pnpm install --frozen-lockfile
cp .env.example .env.local
# Completa las variables según la sección de configuración de frontend/README.md
pnpm dev
```

Sin Supabase la app muestra que falta configuración; sin credenciales de datos del servidor, los endpoints de la aplicación no funcionan. No hay inicio alternativo con cuentas, grabaciones o respuestas de IA ficticias.

## Comprobaciones

```sh
# Desde frontend/
pnpm typecheck
pnpm build

# Desde la raíz del repositorio
cd backend
npm ci
npm test
```

`npm test` ejecuta pruebas locales del backend; no demuestra que Supabase, AWS, Amazon Transcribe, OpenAI o n8n estén disponibles en una cuenta real.

## Configuración y operación

- La plantilla para el frontend activo es [`frontend/.env.example`](frontend/.env.example). La configuración del pipeline AWS y sus variables está descrita en [`infra/desplegar.sh`](infra/desplegar.sh) y los READMEs de [`backend/transcripcion/`](backend/transcripcion/README.md) y [`backend/procesar/`](backend/procesar/README.md).
- Las migraciones se encuentran en [`supabase/migrations/`](supabase/migrations/). `supabase/README.md` conserva instrucciones antiguas de Clerk; para esta aplicación usa Supabase Auth según la plantilla y guía del frontend, y confirma el proyecto destino antes de aplicar migraciones.
- La conexión de la interfaz con los contratos actuales y las funciones todavía ausentes se explica en [`frontend/docs/backend-connection.md`](frontend/docs/backend-connection.md).
- No se debe publicar `SUPABASE_SERVICE_ROLE_KEY`, secretos de AWS ni `OPENAI_API_KEY` en el navegador, en variables `NEXT_PUBLIC_*` o en Git.

## Licencias de componentes

Los componentes de terceros integrados en el frontend y sus licencias están listados en [`frontend/docs/component-sources.md`](frontend/docs/component-sources.md) y `frontend/components/vendor/licenses/`.
