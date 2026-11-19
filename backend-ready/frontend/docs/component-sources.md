# Procedencia de componentes

Verificado el 26 de septiembre de 2026. Estos archivos son implementaciones oficiales integradas en la aplicación, no imitaciones etiquetadas con el nombre de las bibliotecas.

| Biblioteca | Componente local | Fuente oficial | Licencia y adaptación |
| --- | --- | --- | --- |
| Interior | `components/vendor/copy-button.tsx` | https://www.interior.dev/r/copy-button.json | MIT, Copyright 2026 ozzy. Fuente íntegra del registro, más comentario de procedencia. Clipboard con fallback, feedback animado, ancho estable y movimiento reducido. |
| Beautiful UI | `components/vendor/loading-state.tsx` | https://www.beautifului.dev/ — fuente `LoadingState.tsx` entregada por el propio sitio | MIT, Copyright 2026 Shane Levine; https://www.beautifului.dev/license. Se conservan los patrones Drive/Dots/Orbit y el contador; se elimina Surfer y su vídeo remoto, se adaptan tokens/keyframes a CSS local, etiqueta predeterminada en español. |
| Rare UI | `components/vendor/folder.tsx` | https://raw.githubusercontent.com/swamimalode07/rare-ui/main/components/ui/folder-component.tsx | MIT + Commons Clause + atribución, Copyright 2026 Swami Malode. Se sustituye el helper `cn` por concatenación local y se añade teclado/semántica al control interactivo, movimiento reducido y IDs SVG únicos para varias carpetas. |

## Dependencias

React, Motion (`motion/react`) y Tailwind CSS v4. `vendor.css` contiene los keyframes y tokens adaptados del loader. Exportaciones centralizadas en `components/vendor/index.ts`.

## Obligaciones de licencia

Las licencias íntegras se conservan en `components/vendor/licenses/`.

Rare UI exige un enlace visible a https://rareui.com en créditos, footer, about o README. Sus componentes pueden formar parte de una aplicación; no deben revenderse ni redistribuirse como una biblioteca, plantilla, kit o port independiente. La licencia actual del repositorio gobierna; notas anteriores de buscadores que afirman que la atribución es opcional están desactualizadas.

Créditos: [Beautiful UI](https://www.beautifului.dev/), [Interior](https://www.interior.dev/) y [Rare UI](https://rareui.com).

## Componentes solicitados — actualización 26 septiembre 2026

Fuentes descargadas directamente del repositorio oficial de Rare UI y del registro oficial de Interior. No se usaron imitaciones ni réplicas. Se conservan las licencias existentes.

| Componente | Fuente oficial | Exportación local y adaptación |
| --- | --- | --- |
| Voice Note | https://github.com/swamimalode07/rare-ui/blob/main/components/ui/voice-note.tsx | `VoiceNote`, `VoiceNoteGroup`; audio HTML real al recibir `src`, waveform y control de velocidad. `cn` local; etiquetas traducibles. `glowEnabled` desactivado por defecto para eliminar neón. |
| Matrix Orb | https://github.com/swamimalode07/rare-ui/blob/main/components/ui/matrix-orb.tsx | `MatrixOrb`; estados `listening` y `thinking`, canvas, densidad de píxeles y movimiento reducido originales. `cn` local. |
| Gooey Nav | https://github.com/swamimalode07/rare-ui/blob/main/components/ui/gooey-nav.tsx | `GooeyNav`; navegación controlada mediante `value`/`onChange`, iconos, conexiones SVG y resortes originales. `cn` local. |
| Delete Button | https://github.com/swamimalode07/rare-ui/blob/main/components/ui/delete-button.tsx | `DeleteButton`; confirmación interna, cancelación, Escape y animación originales. `cn` local; etiquetas traducibles con valores predeterminados en español. |
| Task List | https://github.com/swamimalode07/rare-ui/blob/main/components/ui/task-list.tsx | `TaskList`, `TaskItem`; checkbox animado, tachado y reordenación de completadas originales. `cn` local; anuncios traducibles con `locale`. |
| Reorder List | https://www.interior.dev/r/reorder-list.json | `ReorderList`, `useReorderList`; fuente íntegra del registro con traducción de instrucciones/anuncios mediante `locale`. Arrastre y teclado originales. |

### API de integración

Todas las exportaciones están disponibles desde `components/vendor/index.ts`. Sin dependencias nuevas: React, Next Link/navigation, Motion, clsx y tailwind-merge ya forman parte del proyecto.

- `VoiceNote`: `src`, `duration`, `accent`, `size`, `playing`, `onPlayingChange`, `seekable`, `speeds`; `labels: {play,pause,seek,speed}`. `glowEnabled=false` conserva controles y waveform sin aurora.
- `MatrixOrb`: `state: idle | listening | thinking`, `level`, `size`, `color`, `dots`, `labels` por estado.
- `GooeyNav`: `items: {label,icon?,href?}[]`, `value`, `onChange(index)`, `activeColor`, `activeLabelColor`, `radius`, `separation`, `size`.
- `DeleteButton`: `onConfirm`, `onCancel`, `labels: {delete,confirm,cancel,deleted,kept}`. El callback destructivo se ejecuta únicamente después de confirmar.
- `TaskList`: `tasks: {id,label,done?}[]`, `onTasksChange`, `accent`, `size`, `locale: es | en`. `TaskItem` admite `checked` y `onCheckedChange` para un control individual.
- `ReorderList<T>`: `items`, `getId`, `getLabel`, `onReorder`, `onCommit`, `disabled`, `locale`, `label`, `children(item)`. Cada instancia se alimenta exclusivamente con los estados del proyecto en curso.

Rare UI mantiene MIT + Commons Clause + obligación de crédito. Interior mantiene MIT. Las adaptaciones no eliminan esas obligaciones. Una nota de voz reproducible requiere `src` válido: sin él, el componente oficial solamente simula progreso y no produce audio.

### Adaptación del dock compacto

GooeyNav conserva conexiones SVG y resortes oficiales. La opción local `iconOnly` añade nombres accesibles y tooltips visuales no interactivos, animados durante 0.2s al hover/foco; el dock ajusta su ancho al contenido. Sin dependencia adicional.
