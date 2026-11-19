<div align="center">

<img src="public/meet2do-logo.png" alt="Meet2do" width="120" />

# Meet2do

**Convierte juntas de equipo en transcripción, resumen y tareas con responsables.**

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth_·_Postgres_·_RLS-3FCF8E?logo=supabase&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-S3_·_Lambda_·_Transcribe-FF9900?logo=amazonwebservices&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI-structured_output-412991?logo=openai&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-11-F69220?logo=pnpm&logoColor=white)

</div>

## ✨ Qué es

Meet2do toma el audio de una junta, lo transcribe, lo resume y extrae las tareas con responsable y fecha. Después las organiza en tableros Kanban por proyecto.

Está pensado para juntas de arranque de turno en manufactura (maquila): entiende vocabulario de planta como scrap, downtime, setup o "la 4" como "Máquina 4".

El repositorio tiene **dos partes**:

| Parte | Dónde | Qué es |
|---|---|---|
| Prototipo de interfaz | raíz (`app/`, `components/`) | Demo navegable con datos locales. Sin backend, auth real, audio ni IA. |
| Versión conectada | `backend-ready/` | Frontend + backend real: Supabase, S3, Amazon Transcribe y OpenAI. Requiere configuración propia. |

Nada se presenta como servicio desplegado: ambas partes se corren en local o en tu propia cuenta.

## 💡 Funcionalidades

- **Graba** juntas desde el navegador con pausa y reanudación, y muestra una transcripción provisional en vivo.
- **Transcribe** el audio final con Amazon Transcribe, con etiquetas de hablante.
- **Resume** y **extrae** tareas con OpenAI: responsable, fecha límite, categoría, prioridad, línea y máquina.
- **Detecta** problemas recurrentes: máquina o línea que aparece en 2 o más juntas en 14 días.
- **Organiza** tareas en proyectos con Kanban, columnas configurables, tareas editables y chat de texto por proyecto.
- **Aísla** los datos por equipo con RLS en Supabase.
- **Cambia** entre español e inglés y entre tema claro, oscuro o del sistema.

Límites actuales de la versión conectada: cada cuenta es su propio equipo (agregar un miembro crea una ficha, no una invitación), y no hay adjuntos ni comentarios en tareas. Detalle en [`backend-ready/FUNCIONALIDADES.md`](backend-ready/FUNCIONALIDADES.md).

## 🏗️ Arquitectura

Versión conectada (`backend-ready/`):

```mermaid
flowchart LR
    subgraph Navegador
        UI["Next.js 16 + React 19<br/>MediaRecorder · Web Speech API"]
    end

    subgraph Servidor["Servidor Next.js"]
        PX["proxy.ts<br/>sesión Supabase"]
        API["Route Handlers /api<br/>juntas · tareas · proyectos"]
    end

    subgraph Supabase
        AUTH["Auth"]
        PG[("Postgres + RLS<br/>por equipo_id")]
    end

    subgraph AWS
        S3[("S3 privado<br/>audios y transcripciones")]
        L1["Lambda iniciar"]
        TR["Amazon Transcribe"]
        L2["Lambda terminar"]
        L3["Lambda procesar"]
    end

    OAI["OpenAI API"]
    N8N["n8n (opcional)<br/>webhook"]

    UI --> PX --> AUTH
    UI --> API
    API -- "service_role + filtro equipo_id" --> PG
    API -- "URL firmada" --> UI
    UI -- "sube audio" --> S3
    S3 -- ObjectCreated --> L1 --> TR --> S3
    S3 -- ObjectCreated --> L2
    L2 -- "estado: procesando" --> PG
    L2 --> L3 --> OAI
    L3 -- "resumen + pendientes" --> PG
    L3 -.-> N8N
```

### Capas y carpetas

| Capa | Ruta | Rol |
|---|---|---|
| Frontend | `backend-ready/frontend/` | App activa: UI, `app/api/` (rutas servidor), `lib/servidor/` (Supabase y AWS), `proxy.ts` |
| Backend | `backend-ready/backend/` | Lambdas de transcripción (`iniciar`, `terminar`) y de procesamiento con IA (`procesar`), acceso a datos |
| Base de datos | `backend-ready/supabase/` | Migraciones SQL (esquema, nicho maquila, Auth, proyectos y colaboración) |
| Infra | `backend-ready/infra/` | Scripts de despliegue AWS (`desplegar.sh`), idempotentes |
| Hosting | `backend-ready/amplify.yml` | Build del frontend en AWS Amplify |
| Prototipo | `app/`, `components/`, `hooks/` | Demo de interfaz sin backend |

### Flujo de datos principal

1. La persona inicia sesión con Supabase Auth; `proxy.ts` mantiene la sesión.
2. Al finalizar la grabación, el frontend crea la junta (`esperando_audio`) y recibe una URL firmada de S3.
3. El navegador sube el audio directo a `audios/{equipo_id}/{junta_id}`.
4. El evento de S3 dispara la Lambda `iniciar`, que arranca Amazon Transcribe (`es-US`, con hablantes).
5. Al terminar, la Lambda `terminar` guarda la transcripción y pasa la junta a `procesando`.
6. La Lambda `procesar` llama a OpenAI con salida JSON estricta y guarda resumen y tareas.
7. El frontend consulta el estado (`transcribiendo`, `procesando`, `lista`, `error`) y abre la revisión.

### Seguridad

- Las rutas servidor usan `service_role` y filtran cada consulta por `equipo_id`; el navegador solo ve la clave publicable.
- RLS permite lectura solo del propio equipo.
- Bucket S3 privado con borrado automático a los 30 días.
- Los secretos (`SUPABASE_SERVICE_ROLE_KEY`, credenciales AWS, `OPENAI_API_KEY`) nunca van en variables `NEXT_PUBLIC_*`.

## 🧰 Stack

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript 5, Tailwind CSS 4, `motion`, Radix Dialog |
| Auth y datos | Supabase (Auth, Postgres, RLS) |
| Audio e IA | S3, Amazon Transcribe, AWS Lambda, OpenAI (`openai` SDK, `zod`) |
| Automatización | n8n por webhook (opcional) |
| Hosting | AWS Amplify |
| Tooling | pnpm, `tsc`, Playwright |

## 🚀 Correrlo en local

### Prototipo de interfaz (raíz)

```sh
pnpm install
pnpm dev          # http://127.0.0.1:3000
pnpm typecheck
pnpm build
```

No requiere variables de entorno.

### Versión conectada

```sh
cd backend-ready/frontend
pnpm install --frozen-lockfile
cp .env.example .env.local   # completa con tu proyecto Supabase y AWS
pnpm dev

# Pruebas del backend (locales, sin AWS)
cd ../backend && npm ci && npm test
```

Variables del frontend (solo nombres; ver `backend-ready/frontend/.env.example`):

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (alternativa heredada), `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JUNTAFLOW_BUCKET`, `JF_AWS_REGION`, `JF_AWS_ACCESS_KEY_ID`, `JF_AWS_SECRET_ACCESS_KEY`, `PROCESAR_FUNCION`

Variables del backend y del despliegue (ver `backend-ready/.env.example`): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `N8N_WEBHOOK_URL`, `JUNTAFLOW_BUCKET`, `CORS_ORIGENES`, `AWS_REGION`, `AWS_PROFILE`.

Despliegue del pipeline AWS: `./infra/desplegar.sh` desde `backend-ready/` (requiere AWS CLI y credenciales). Las migraciones se aplican con el CLI de Supabase (`supabase db push`). Guía completa en [`backend-ready/frontend/README.md`](backend-ready/frontend/README.md) y [`backend-ready/frontend/docs/backend-connection.md`](backend-ready/frontend/docs/backend-connection.md).

## 📁 Estructura

```text
app/ components/ hooks/     prototipo de interfaz (sin backend)
docs/                       roadmap de UI, verificación, fuentes de componentes
backend-ready/
  frontend/                 app activa: UI + app/api + lib/servidor
  backend/                  Lambdas: transcripcion/, procesar/, db/
  supabase/                 migraciones y seed
  infra/                    desplegar.sh, env-web.sh
  docs/                     datos y material de Innovathon 2026
innovathon/                 página de panorama del proyecto
```

## 🗺️ Estado

- Prototipo de interfaz: completo según el alcance de [`docs/ui-roadmap.md`](docs/ui-roadmap.md).
- Versión conectada: frontend, migraciones, Lambdas y pruebas locales del backend implementados; falta validar de punta a punta en una cuenta AWS y Supabase reales.
- Pendiente: equipos multiusuario con invitaciones, adjuntos y comentarios en tareas.

## 🙏 Créditos

Componentes de [Beautiful UI](https://www.beautifului.dev/), [Interior](https://www.interior.dev/) y [Rare UI](https://rareui.com). Licencias en `components/vendor/licenses/` y fuentes en [`docs/component-sources.md`](docs/component-sources.md).

## 👤 Autor

**Darian Maynez** · [github.com/darian1204](https://github.com/darian1204)
