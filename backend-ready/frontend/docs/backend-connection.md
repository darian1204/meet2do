# Conexión al backend

Base: rama `dev`, revisión `bc2f66d` del 26/09/2026. No se sustituyó backend, infraestructura ni migraciones. No se borraron datos remotos ni datos locales previos.

## Arranque

1. `cd frontend && pnpm install --frozen-lockfile`.
2. Copiar `.env.example` a `.env.local` y completar credenciales reales.
3. `pnpm dev`. Sin configuración aparece una pantalla vacía de preparación; las APIs responden 503, no datos demo.
4. Registrar/iniciar sesión real de Supabase. La confirmación del correo depende de la política Auth del proyecto; no se confirma mediante service role.
5. Configurar S3, CORS y Lambdas con infraestructura existente para procesar grabaciones.

La URL y clave pública de Supabase pueden llegar al cliente. Service role y credenciales AWS solamente al servidor. Variables NEXT_PUBLIC se fijan al construir Next.js.

## Contratos existentes

| Recurso | Endpoint | Operación |
|---|---|---|
| Sesión | GET `/api/sesion` | email, userId, equipoId verificados |
| Juntas | GET/POST `/api/juntas` | Historial real / creación texto o audio |
| Junta | GET `/api/juntas/:id` | Transcripción, resumen, pendientes, audio_url firmado |
| Pendiente | PATCH `/api/pendientes/:id` | Solo `abierto` / `cerrado` |
| Recurrentes | GET `/api/recurrentes` | Agregaciones reales |
| Cuenta | POST `/api/cuenta` | Registro público normal de Supabase |

| Proyectos | GET/POST `/api/proyectos` | Lista / crear `{nombre, descripcion?, color?}` |
| Proyecto | GET/PATCH/DELETE `/api/proyectos/:id` | Detalle con `miembros` y `tareas` / editar `{nombre, descripcion, color, estados[]}` / borrar |
| Miembros | POST `/api/proyectos/:id/miembros`, DELETE `/miembros/:integranteId` | Agregar `{nombre, whatsapp?, rol?}` (crea el integrante del equipo) / quitar |
| Chat | GET/POST `/api/proyectos/:id/mensajes` | Mensajes del proyecto / enviar `{texto}` (autor = correo de la sesión) |
| Tareas | GET/POST `/api/tareas` | Todas (`?proyecto=id`) / crear a mano `{descripcion, notas?, responsable?, fecha_limite?, prioridad?, categoria?, proyecto_id?, columna?}` |
| Tarea | PATCH/DELETE `/api/tareas/:id` | Editar cualquier campo, mover de columna o proyecto / borrar |
| Junta (edición) | PATCH `/api/juntas/:id` | `{titulo?, transcripcion?, resumen?, proyecto_id?}`; asignar proyecto manda sus tareas a ese tablero |

Reglas: la última columna de un proyecto equivale a `estado = cerrado` (se sincronizan solos). Cliente: `apiProyectos` en `lib/client-api.ts`; tipos en `lib/tipos-proyectos.ts`. UI: `components/proyectos-vista.tsx`, `editor-tarea.tsx`, `editor-grabacion.tsx`.

Pendiente: archivos adjuntos y comentarios por tarea (sin contrato todavía). El backend actual trata cada usuario como equipo independiente (`equipo_id = userId`); colaboración entre cuentas requiere otro modelo en servidor.

## Limpieza

No se usa `meet2do-demo-v1` como datos reales. Preferencias visuales pueden guardarse separadas. IDs de juntas y pendientes son los del servidor; responsable detectado es texto, no una cuenta ficticia. No hay ejemplos precargados ni audio sintético. `/api/demo` retirado, `cargarDemo` retirado y seed automático desactivado. El SQL seed queda opt-in para pruebas aisladas; no ejecutar reset ni borrar filas de una instancia real para limpiar la interfaz.

Transcripción en vivo: reconocimiento nativo del navegador como vista provisional, con errores/compatibilidad; la transcripción procesada del backend permanece canónica. El navegador puede enviar audio al servicio de reconocimiento. Suspender la pestaña/sistema no garantiza continuidad.
