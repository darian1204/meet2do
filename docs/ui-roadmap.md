# Roadmap UI — alcance confirmado

1. Base Next.js + TypeScript + PNPM; sistema visual unificado.
2. Navegación dock, selector de proyecto y ajustes tema/idioma/cuenta.
3. Home, sesión simulada persistente entre vistas, revisión de resultados.
4. Kanban, filtros, estados propios, tarea editable, comentarios y adjuntos.
5. Proyectos, miembros/roles, conversación del proyecto.
6. Resúmenes, grabaciones/transcripción/audio demo, usuarios y archivos.
7. Login/registro simulados, accesibilidad, responsive y verificación.

## Decisiones

- Tarea con un solo proyecto; múltiples proyectos elegibles al revisar una sesión, no tareas compartidas.
- Estado/participantes dependen del proyecto de cada tarea.
- Todos los miembros editan tareas; solo administrador gestiona miembros/ajustes.
- Archivos unificados con evidencias.
- Segundo plano significa otra sección/pestaña desenfocada, no cerrar la aplicación.
- Datos de demostración y operaciones locales etiquetadas; ningún servicio remoto.

## Criterios

- No incorporación de sugerencias hasta confirmar.
- Inicio/pausa/reanudar/finalizar mantienen contexto entre vistas.
- Cambio de proyecto actualiza estados/miembros/tareas.
- Filtros sin resultados se diferencian de tablero vacío.
- Tarea y tablero representan el mismo estado local.
- Diálogos con foco, Escape y nombres accesibles; alternativa al drag.
- Dock no cubre acciones ni depende de hover en móvil.
- Tema y selección de idioma consistentes.
- Adjuntos con vista previa/descarga/eliminación y permisos demostrativos.

## Ajuste visual solicitado

- Interfaz de herramienta, no landing promocional: sin saludo, introducciones, eslóganes ni explicación alrededor del botón de grabación.
- Inicio conserva selector de proyecto y paneles de tareas pendientes/próximas.
- Únicamente el botón de grabación centrado en su área; etiqueta funcional dentro del botón.
- Botón de grabación y dock con esquinas completamente redondeadas.
- Paleta de producto: morado, azul marino y blanco, incluidos temas claro y oscuro.

## Navegación y componentes interactivos

- Dock: Inicio, Tareas, Proyectos y Grabaciones. Archivos permanecen en tareas; miembros en proyectos.
- Cada grabación reúne audio, transcripción íntegra editable y resumen de IA simulado adjunto. Sin sección separada de Resúmenes.
- Rare UI: Voice Note para audio, Matrix Orb listening durante sesión y thinking al analizar, Gooey Nav en dock, Delete Button en eliminaciones, Task List al completar tareas.
- Interior Reorder List ordena estados del Kanban sin cambiar identidad de estados ni pertenencia de tareas.
- Sin efecto neón.
- Dock se oculta con scroll hacia abajo >4px y aparece hacia arriba >2px; extremos de página con margen12px siempre visible. Motion y140%/opacidad0, transición0.24s; oculto no interactivo ni accesible. Listener pasivo, rAF y movimiento reducido.

## Ajuste de motion y densidad — 26 septiembre

- Dock compacto de cuatro iconos centrados; los nombres se presentan en tooltip superior al hover o foco. Etiqueta no interactiva, punta y sombra, transición simétrica de 0.2s; los enlaces conservan nombre accesible.
- Home reduce la zona del botón. Hover/press del botón da feedback sin neón; inicio de sesión reduce la zona de grabación y desplaza verticalmente los paneles de tareas hacia arriba.
- Barra de grabación pill completa con motion de entrada/salida y estados de pausa; conserva navegación y controles accesibles.
- Respetar movimiento reducido y no provocar scroll automático del usuario al cambiar estado.

## Jerarquía tipográfica y acción circular

- Títulos con peso negrita y tamaño ligeramente mayor; subtítulos legibles un nivel debajo, descripciones en peso regular sin decoración.
- Acción principal círculo con micrófono, sin texto visible; nombre accesible en español/inglés. Feedback hover, foco y pulsación, sin neón y respetando movimiento reducido.
- Conserva el cambio de círculo a barra de sesión y desplazamiento de paneles al grabar.

## Proyectos centrados en comunicación

- Al abrir cualquier proyecto, chat del equipo primero; tareas y miembros disponibles como accesos secundarios.
- Edición administrativa solo desde ajustes del proyecto o menú de tres puntos de su tarjeta, no como acción principal del encabezado.
- Transiciones suaves breves para navegación, pestañas y ventanas/edición, respetando movimiento reducido y evitando animación ornamental de datos.

## Transcripción real del micrófono

- Panel visible durante sesión debajo del control grabando y encima del selector de proyecto en Home; texto definitivo y provisional diferenciado, estado pausa/espera/error.
- Reconocimiento real mediante SpeechRecognition/webkitSpeechRecognition del navegador; ES-MX/EN-US, resultados continuos y parciales. No inventar texto si no hay soporte, permisos o red.
- Pausa conserva texto, reanudar agrega fragmentos sin duplicar; navegación no desmonta escucha. Finalización conserva texto real en revisión.
- El motor puede usar servicio remoto del navegador y requiere compatibilidad/permisos. No garantiza reconocimiento en todos los navegadores ni cuando el sistema suspende la pestaña.
- El audio persistido y el resumen/las sugerencias locales siguen siendo demostraciones hasta conectar servicios reales.
