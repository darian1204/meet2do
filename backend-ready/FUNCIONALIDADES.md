# Meet2do: funcionalidades para la persona usuaria

Este documento describe lo que implementa la rama actual del repositorio, distinguiendo lo que ya está disponible de lo que depende de servicios externos o todavía no existe en la interfaz. Meet2do tiene dos partes principales: la aplicación web de `frontend/` y un backend que procesa audio/transcripciones. El flujo de análisis está orientado especialmente a juntas de arranque de turno en manufactura.

## Resumen rápido

| Funcionalidad | Estado actual |
|---|---|
| Registro e inicio de sesión por correo | Implementado con Supabase Auth; requiere proyecto Supabase configurado. |
| Grabación desde el navegador y pausa/reanudación | Implementado con `MediaRecorder`; requiere permiso de micrófono y navegador compatible. |
| Subida y procesamiento de audio | Implementado con URL firmada de S3 y Lambdas; requiere infraestructura AWS real. |
| Transcripción final, resumen y extracción de tareas | Backend implementado con Amazon Transcribe y OpenAI; requiere credenciales, configuración y despliegue de las Lambdas. |
| Proyectos con tablero Kanban, tareas CRUD y chat | Implementado y conectado a Supabase. |
| Miembros | Implementado como contactos/fichas de persona del equipo; no envía invitaciones ni crea cuentas. |
| Tema e idioma | Implementado; preferencias guardadas en el almacenamiento local del navegador. |
| Adjuntos y comentarios de tareas | No disponible en la aplicación conectada actual. |
| Equipos multiusuario compartidos por varias cuentas | No disponible todavía: cada cuenta autenticada es su propio equipo. |

## 1. Cuenta y acceso

1. En `/entrar` se puede crear una cuenta o iniciar sesión usando correo y contraseña.
2. La contraseña de registro debe tener al menos ocho caracteres.
3. La confirmación del correo depende de la política configurada en Supabase Auth. Si Supabase pide confirmación, la app avisa que hay que revisar el correo antes de entrar.
4. Desde el panel de cuenta se puede consultar el correo autenticado y cerrar sesión.

**Alcance y límite:** no hay en esta interfaz inicio con Google/SSO, recuperación de contraseña ni administración de cuentas. Las rutas de datos validan una sesión real. Cada usuario tiene un `equipo_id` igual al identificador de su cuenta de Supabase; por eso dos cuentas distintas no comparten proyectos, grabaciones, tareas ni chat.

## 2. Inicio y navegación

El dock lleva a **Inicio**, **Tareas**, **Proyectos** y **Grabaciones**. Se puede abrir un enlace a una sección directamente mediante su hash (por ejemplo, `/#projects`).

En Inicio aparecen:

- El botón para iniciar una grabación.
- Dos resúmenes de tareas abiertas: las que no tienen fecha límite y las que sí tienen fecha.
- Accesos desde esos paneles al tablero de Tareas.

El selector de proyecto que aparece junto a Inicio todavía está deshabilitado y muestra “Sin proyectos conectados”; el trabajo con proyectos se realiza desde la sección **Proyectos**.

## 3. Grabar una junta

1. Desde Inicio, se solicita acceso al micrófono y se inicia la grabación.
2. Durante la sesión se puede pausar, reanudar o finalizar. La interfaz muestra el tiempo y una transcripción provisional cuando el navegador la soporta.
3. Al finalizar, la app crea el registro de la junta, solicita una URL temporal de carga y sube el audio directamente a S3.
4. El frontend consulta el estado del procesamiento y muestra si está esperando audio, transcribiendo, analizando, listo o en error.
5. Al completar, se abre la revisión con transcripción, resumen, tareas detectadas y controles de edición.

**Dependencias y límites:**

- Se requiere permiso de micrófono, conexión a internet y soporte de `MediaRecorder`; si se deniega el permiso o el navegador no lo soporta, no se puede grabar.
- La transcripción provisional en vivo usa la Web Speech API nativa del navegador (idioma `es-MX` o `en-US`). No todos los navegadores la ofrecen; Chrome/Edge son los indicados por el código de transcripción. La API del navegador puede procesar voz fuera del dispositivo. Esta salida provisional no es el registro final.
- La grabación final se transcribe en el backend con Amazon Transcribe; el idioma predeterminado del servidor es `es-US`, configurable allí. Puede diferir de la transcripción provisional y cometer errores; las etiquetas de hablante no equivalen a identificación segura de una persona.
- La grabación no tiene garantía de continuar con la pestaña cerrada, la página recargada o el equipo suspendido. Si el procesamiento sigue en marcha más allá de los reintentos de consulta de la pantalla, Grabaciones permite volver a consultar el estado.
- El despliegue de infraestructura define expiración de 30 días en S3 para los prefijos de audios, transcripciones y resúmenes. Esta regla depende de aplicar/configurar el script de infraestructura, no de abrir la app local.

## 4. Transcripción, resumen y tareas extraídas

El pipeline implementado sigue este recorrido cuando está configurado:

1. La carga de audio a S3 dispara la Lambda que inicia un trabajo de Amazon Transcribe con etiquetas de hablantes.
2. Una segunda Lambda convierte el resultado de Transcribe en texto y lo guarda en Supabase.
3. La Lambda de procesamiento llama a la API de OpenAI con salida estructurada. El código está especializado en contexto de arranque de turno/manufactura.
4. El resultado contiene título, resumen breve, turno/área si se mencionan y tareas con descripción, responsable, fecha límite, categoría, prioridad y, cuando se detectan, línea y máquina.
5. El sistema arma al final del resumen una lista de tareas derivada de las tareas guardadas, para mantenerlas consistentes.

El análisis intenta resolver expresiones como “yo me encargo”, fechas relativas y prioridades de seguridad. Son sugerencias automáticas: conviene revisar nombres, fechas, clasificación y compromisos antes de usarlos. Una transcripción incorrecta o ambigua puede afectar el resultado.

Si se configura `N8N_WEBHOOK_URL`, el backend también puede enviar el resumen y las tareas a n8n. El README del backend describe como posibilidades flujos posteriores de WhatsApp/Trello; no son acciones que la interfaz Meet2do realice por sí sola ni deben considerarse disponibles sin configurar esos flujos y sus integraciones.

**Texto pegado:** la API de backend acepta crear una junta a partir de una transcripción de texto (de 20 a 100,000 caracteres) y enviarla al análisis de OpenAI, pero la interfaz actual no expone un formulario visible para pegar texto.

## 5. Ver y editar grabaciones

En **Grabaciones** se ve el historial del usuario, junto con título, fecha/estado, extractos de transcripción y resumen. Se puede actualizar la lista y abrir un detalle que incluye:

- Reproductor de audio si todavía existe el objeto en S3 y se puede generar su URL firmada.
- Transcripción, resumen y tareas ligadas a la junta.
- Edición del título, transcripción y resumen después de procesar la junta.
- Asignación de la grabación a un proyecto. Las tareas abiertas de esa junta que aún no tengan proyecto se agregan al tablero elegido; las tareas cerradas se colocan en su última columna.

El historial visible consulta hasta 30 juntas recientes. La URL firmada de reproducción es temporal; además, el script de despliegue configura la expiración de objetos S3 después de 30 días, por lo que la ficha puede seguir en la base de datos aunque el audio ya no se pueda reproducir.

## 6. Proyectos, personas y chat

### Proyectos

- Crear, abrir, renombrar, describir y eliminar proyectos.
- Ver tareas, chat, miembros y configuración en pestañas dentro del proyecto.
- Al eliminar un proyecto, el aviso de la app indica que las tareas quedan sin proyecto, mientras que mensajes y asociaciones de miembros se eliminan.

### Personas / miembros

- Agregar una ficha con nombre, rol (`miembro` o `admin`) y WhatsApp opcional (formato internacional con `+`).
- Ver y quitar fichas del proyecto.
- Esas fichas pueden servir de referencia para nombres de responsables y, si se configura la integración n8n, para datos de contacto.

**No son invitaciones de usuario.** Agregar una persona no crea una cuenta Supabase ni permite que inicie sesión o colabore desde otra cuenta. Aunque se guarda una etiqueta de rol, en el backend actual no hay control de acceso por rol que limite las operaciones según `admin`/`miembro`; no presentar esos valores como permisos aplicados.

### Chat

- Enviar y leer mensajes de texto asociados al proyecto.
- El autor guardado es el correo de la cuenta iniciada. La interfaz vuelve a consultar los mensajes cada cinco segundos.
- La API devuelve como máximo los 200 mensajes más recientes del proyecto.

El chat no incluye adjuntos, reacciones, edición/borrado de mensajes ni transporte realtime. Bajo el modelo actual los mensajes solo son visibles para la misma cuenta/equipo, no para cuentas añadidas como fichas.

## 7. Tareas y tableros

### Tareas dentro de proyectos

- Crear tareas manuales (se necesita elegir un proyecto), editar sus datos y eliminarlas con confirmación.
- Datos editables: título/descripción, notas, responsable como texto, fecha límite, prioridad (alta/media/baja), categoría (seguridad, calidad, mantenimiento, producción, materiales, personal u otro), proyecto y columna del tablero.
- Arrastrar una tarjeta o usar el selector para cambiarla de columna.
- Configurar entre 2 y 12 columnas por proyecto; cambiar su nombre y orden, agregar o quitar columnas. La última columna significa “terminada”. Si se elimina una columna que contiene tarjetas, esas tarjetas pasan a la primera columna.

### Tareas en el tablero general

El área **Tareas** muestra tareas de las juntas cargadas, permite buscarlas por texto de título/descripción o responsable y filtrar entre todos los estados, **Nueva** y **Terminada**. Se puede marcar una tarea como nueva/terminada desde su tarjeta o detalle y abrir su editor.

El tablero general no es el mismo que los tableros de proyectos: usa los dos estados básicos y no representa las columnas personalizadas. Para organizar una tarea por columnas, abre el proyecto correspondiente. La API devuelve un máximo de 300 tareas por consulta.

**No disponible:** comentarios y archivos adjuntos por tarea. Aunque existe una vista/API de problemas recurrentes en el backend y la base de datos, no hay una pantalla de esa función en el frontend actual.

## 8. Idioma, tema y ajustes

En **Cuenta y ajustes** se puede seleccionar español/inglés y apariencia **Sistema**, **Claro** u **Oscuro**. En modo sistema se sigue la preferencia del dispositivo. El idioma/tema se guardan en `localStorage` del navegador; no se sincronizan con la cuenta ni con otros dispositivos. Cambiar el idioma afecta las cadenas traducidas de la interfaz, no el idioma real de una transcripción ya guardada.

## 9. Configuración necesaria para probar el producto

### Interfaz y datos

1. Instala dependencias y copia la plantilla local:

   ```sh
   cd frontend
   pnpm install --frozen-lockfile
   cp .env.example .env.local
   ```

2. Configura Supabase en `frontend/.env.local` usando los nombres de `frontend/.env.example`:

   - Cliente: `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (o `NEXT_PUBLIC_SUPABASE_ANON_KEY` como alternativa heredada).
   - Servidor: `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.
   - AWS: `JUNTAFLOW_BUCKET` y `JF_AWS_REGION`; `JF_AWS_ACCESS_KEY_ID` y `JF_AWS_SECRET_ACCESS_KEY` son opcionales para desarrollo local si AWS CLI ya tiene credenciales configuradas.
   - `PROCESAR_FUNCION` es opcional y permite indicar la Lambda que procesa juntas de texto; revisa el valor predeterminado del template/código.

3. Aplica las migraciones de `supabase/migrations/` en el proyecto Supabase correcto. La plantilla por sí sola no crea tablas ni cuentas.
4. Para grabación, configura S3, CORS y las Lambdas de Transcribe/procesamiento con permisos y variables documentados en `infra/desplegar.sh` y los READMEs de `backend/`.
5. Inicia Next.js:

   ```sh
   pnpm dev
   ```

Sin el backend de datos, las rutas protegidas responden `503`; sin sesión real, el usuario se redirige al acceso. La app no crea datos falsos para disimular una integración incompleta.

### Procesamiento backend

Las funciones Lambda requieren sus propias variables/roles en AWS. El backend documenta `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `PROCESAR_FUNCION`, `TRANSCRIBE_IDIOMA`, `TRANSCRIBE_MAX_HABLANTES`, `MODELO_OPENAI`, `RAZONAMIENTO_OPENAI`, `ZONA_HORARIA` y opciones `N8N_WEBHOOK_URL`, según la función que las utiliza. Los nombres del template raíz `.env.example` corresponden a la configuración de esos scripts/backend y no sustituyen la plantilla del frontend.

No se da por hecho que exista una instancia cloud/prod operativa. El despliegue depende de credenciales AWS/Supabase y de ejecutar/configurar las migraciones y recursos requeridos.

**Nota de documentación del repositorio:** `supabase/README.md` conserva pasos antiguos que mencionan Clerk, aunque el frontend actual registra e inicia sesión con Supabase Auth. No uses esa instrucción de conexión a Clerk como descripción del acceso actual.

## 10. Fuera del alcance actual / interfaz anterior

- No hay invitación/autenticación de miembros, espacios compartidos entre cuentas, roles de servidor, ni controles administrativos implementados por rol.
- No hay adjuntos ni comentarios dentro de tareas, búsqueda/filtros avanzados por proyecto/prioridad/categoría, notificaciones internas ni sección de problemas recurrentes.
- No hay formulario visible para enviar una transcripción pegada, aunque el backend ofrece el endpoint.
- `web/` conserva una interfaz anterior y documentos de pruebas simuladas; no confundir esos recorridos o esas funciones locales con los servicios reales de `frontend/`.
- No hay garantías de exactitud del reconocimiento de voz ni del análisis automático. El servicio externo requiere sus propias credenciales, permisos, disponibilidad y costos.
