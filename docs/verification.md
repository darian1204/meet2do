# Verificación de interfaz — 26 septiembre 2026

## Resultado

- `pnpm build`: correcto (Next.js 16.3.6, generación estática de `/`).
- `pnpm typecheck`: correcto.
- Navegador: Chromium local de pruebas, Playwright CLI.
- Receipt-driven development: **disabled/unmanaged**. No se activó ni se obtuvo una aprobación sintética.

## Recorridos comprobados

1. Inicio de sesión simulada → navegación a Kanban → pausa → reanudar → finalizar → revisión.
2. Selección de dos proyectos en el resultado; cada sugerencia se asigna a uno y aparece en el Kanban solo después de confirmar.
3. Edición de título/descripción desde detalle, reflejada en tarjeta.
4. Cambio de identidad, idioma inglés y tema claro.
5. Registro simulado crea proyecto propio; recarga conserva su selección y no expone sesiones ajenas.
6. Arrastre real de tarjeta de New a Ready; selector alternativo disponible.
7. Estado personalizado creado en un proyecto y ausente al cambiar a otro.
8. Miembro no administrador puede editar tarea; no recibe control de editar proyecto.
9. Subida de archivo local `.txt`, vista previa de contenido y cierre sin enviar accidentalmente el formulario de tarea.
10. Envío de mensaje de chat del proyecto.
11. Escape cierra diálogo y devuelve foco al botón que lo abrió.
12. Capturas inspeccionadas en desktop 1440 × 1000 y móvil 390 × 844; sin desbordamiento horizontal de Home en móvil.

## Correcciones realizadas durante la prueba

- Proyecto válido restaurado junto a identidad; limpieza de detalles al cambiar identidad.
- Sesiones y sus tareas vinculadas filtradas por acceso a proyectos/propietario.
- Validación de membresía en operaciones locales de tarea/adjuntos.
- Botones de archivos son `type="button"` dentro de formularios.
- Contador basado en marcas temporales, no número de ejecuciones de intervalos.
- Feedback de arrastre y destino, movimiento reducido, guardado local con manejo de errores.

## Límites de lo verificado

No prueba servicios externos ni colaboración entre equipos reales. No hay autenticación, permisos de servidor, grabación, transcripción o IA reales. El audio del reproductor es sintético y no corresponde al texto de la transcripción de demostración. Los archivos subidos solo duran la sesión de navegador. No se garantiza continuidad después de recargar, cerrar o suspender la aplicación. No es una auditoría exhaustiva de accesibilidad ni una prueba de todos los formatos de archivos/dispositivos.

## Revisión visual funcional

- Retirados saludos, introducciones y eslóganes; Home conserva selector de proyecto, botón de grabación centrado y paneles de tareas.
- Botón y dock pill completos, paleta morado/azul marino/blanco en ambos temas.
- Capturas desktop y móvil actualizadas e inspeccionadas.
- Detectado y corregido desbordamiento de controles móviles: Motion sobrescribía `translateX(-50%)`. Posición fija separada del elemento animado con wrapper flex.
- Revalidado iniciar/pausar/reanudar/finalizar a 390px, y compilación/tipos.

## Integración de componentes y dock actualizado

- Integradas las fuentes oficiales de VoiceNote, MatrixOrb, GooeyNav, DeleteButton, TaskList y ReorderList; procedencia en `docs/component-sources.md`.
- Dock comprobado con cuatro accesos: Inicio, Tareas, Proyectos y Grabaciones. Sin archivos, usuarios o resúmenes independientes.
- Grabaciones muestran transcripción íntegra y resumen de IA simulado juntos; VoiceNote reproduce una muestra WAV sintética válida.
- MatrixOrb comprobado en listening durante sesión y thinking durante análisis simulado.
- TaskList cambia una tarjeta a Done y permite desmarcarla; eliminación confirmada de tarea de prueba y cancelación de eliminación de archivo comprobadas.
- Reordenamiento de estados mediante flechas y conservación tras recargar; etiquetas y controles accesibles. Detectado y corregido aria-hidden heredado de children en fuente oficial ReorderList.
- Dock probado en móvil: baja oculta y sube muestra; bordes superior/inferior siempre muestran. Ocultación con inert/aria-hidden/pointer-events, reduced motion sin desplazamiento. Hook probado con umbrales estrictos 4/2 px, margen 12 px y rAF/pasivo.
- Capturas desktop 1440x1000 y móvil 390x844 inspeccionadas, Home sin overflow horizontal. Sin halo neón; dock navy y morado.
- Build y TypeScript comprobados nuevamente. Reordenamiento por arrastre incluido desde fuente oficial, pero esta ronda verificó controles alternativos, no arrastre de estados.

## Dock compacto y motion de grabación

- Tooltips comprobados al hover, salida y foco: opacidad visible/oculta, pointer-events none; nombres accesibles de los cuatro enlaces conservados.
- Dock icon-only compacto, iconos centrados, etiqueta con punta y sombra; captura desktop inspeccionada.
- Home compacto; se midió posición de paneles antes/después de grabar y suben más de 50px tras la transición, sin scroll automático.
- Barra grabando pill, pausa/reanudar/finalizar comprobados; móvil 390px sin overflow ni controles fuera de viewport.
- Preferencia reduce comprobada al montar: tooltip sin desplazamiento ni escala (solo fundido de opacidad).
- Build y typecheck correctos. Estos últimos ajustes son locales; no se hizo nuevo commit ni push.

## Tipografía y grabación circular

- Botón medido circular (ancho = alto), sin contenido textual visible y con nombre accesible conservado.
- Títulos comprobados en peso700; jerarquía reforzada para encabezados, subtítulos y títulos de tarjetas. Descripciones regulares.
- Capturas desktop1440x1000 y móvil390x844 actualizadas; móvil inspeccionado sin overflow horizontal.
- Flujo botón circular → listening → pausa → reanudar → finalizar → guardar sin tareas comprobado.
- Build y typecheck pasan. Ajustes locales, no publicados todavía.

## Proyectos chat-first y transiciones

- Previews abren Chat del proyecto por defecto; pestaña principal primera. Tareas/miembros secundarios siguen funcionando.
- Eliminado editar del encabezado; administrador abre edición desde tres puntos o Configuración. Modal abre/cierra con Escape; proyecto no administrado no expone Configuración.
- Envío de mensaje desde chat principal comprobado. Móvil390px sin overflow horizontal, captura inspeccionada.
- Navegación .2s, pestañas .18s, ventanas Radix entrada .22s/salida .18s y overlay; movimiento reducido respetado.
- Build/typecheck pasan. Cambios locales, sin nuevo commit/push.

## Movimiento de tareas

- Arrastre real comparó todos los IDs de tareas persistidas antes/después: ninguna eliminada.
- Detectado filtro de estado que ocultaba la tarjeta al cambiar a otra columna. Ahora se limpia ese filtro al mover y se informa destino.
- Drag end usa captura HTML nativa, no callback de gesto Motion, para limpiar feedback al cancelar.
- Verificado arrastre con filtro Ready→In process, tarjeta visible, IDs intactos tras recarga y selector de regreso New; TypeScript correcto.

## Transcripción real en vivo — integración local

- SpeechRecognition/webkitSpeechRecognition real conectado al gesto del botón. Ningún texto de ejemplo en el flujo de transcripción.
- Build/typecheck pasan. Browser con adaptador de reconocimiento controlado SOLO en el navegador de pruebas validó parciales/finales, agregación pausa/reanudar, posición del panel, texto real-recibido en revisión.
- Errores not-allowed y API ausente comprobados sin transcripción inventada ni orb escuchando. Captura error inspeccionada.
- No se verificó una voz física ni el servicio de reconocimiento real desde este entorno automatizado. Validar hablando y concediendo permiso en navegador compatible.
- Fuente local guarda audio sintético y simula IA/tareas; esto NO conecta streaming AWS ni modifica dev automáticamente. Motor navegador puede procesar audio remotamente. Compatibilidad: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition
