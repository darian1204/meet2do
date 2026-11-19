# Meet2do

Interfaz de demostración de reuniones, tareas y colaboración. Next.js App Router, React, TypeScript y PNPM. **Sin backend, autenticación real, captura de audio ni IA.**

## Desarrollo

```sh
pnpm install
pnpm dev
```

Abrir http://127.0.0.1:3000. Validar con `pnpm typecheck` y `pnpm build`.

## Alcance acordado

- Desktop prioritario, diseño adaptable a móvil.
- Español por defecto, inglés seleccionable; temas oscuro, claro y sistema.
- Navegación mediante dock flotante con Inicio, Tareas, Proyectos y Grabaciones; se oculta al bajar y reaparece al subir o llegar a los extremos. Avatar para cuenta/ajustes.
- Selector compartido de proyecto. Home muestra todas sus tareas nuevas y listas.
- Estados iniciales New, Ready, In process, Done; personalizados por proyecto.
- Una tarea pertenece a un proyecto, permite varios responsables entre sus miembros y es editable por los miembros.
- Administrador por proyecto gestiona miembros y ajustes; archivos propios eliminables por su autor, administrador puede eliminar cualquiera.
- Grabación simulada inicia/pausa/reanuda/finaliza y continúa al cambiar de sección o dejar la pestaña sin foco mientras siga abierta.
- Resultado revisable: seleccionar proyectos, distribuir cada tarea a uno y confirmar antes de incorporarla al tablero.
- Comentarios por tarea, chat por proyecto. Archivos y evidencias son la misma función.
- Cada grabación incluye audio de demostración, transcripción editable y resumen de IA simulado adjunto; tareas vinculadas accesibles desde la grabación. Archivos en tareas y miembros en proyectos, sin accesos globales en el dock.

## Límites

La demostración no garantiza continuidad con pestaña cerrada, suspensión del equipo ni recarga. No valida identidades ni protege datos mediante permisos de servidor. No introducir datos sensibles o contraseñas reales. Los permisos visuales son solo parte del prototipo. Los adjuntos locales no se comparten con otras personas.

Las fuentes de los componentes se documentan en `docs/component-sources.md`.

## Créditos

Componentes de [Beautiful UI](https://www.beautifului.dev/), [Interior](https://www.interior.dev/) y [Rare UI](https://rareui.com). Ver licencias completas en `components/vendor/licenses/`.
