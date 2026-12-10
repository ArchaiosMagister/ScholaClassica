# ScholaGlass DOM — 0.1.0-rc.1

Paquete local experimental de Liquid Glass UI para webapps HTML/CSS/JavaScript. No depende del portal ScholaClassica, de un CDN, de React, de una API o del almacenamiento de otra aplicación. Se exporta un directorio completo; la app receptora conserva esa copia y su versión, y puede actualizarla cuando se decida. El motor y los shaders vienen del upstream fijado en `upstream.json`; `LICENSE.txt` y los encabezados MIT de Distortion Waves deben distribuirse con él.

## Construcción y uso

Desde el repositorio de desarrollo, con Node 22:

```sh
npm run build:glass-package
# o, eligiendo un directorio nuevo:
node scripts/export-liquid-glass.mjs build/glass-local-0.1
```

El directorio generado contiene módulos JavaScript, estilos, demo, licencia, lock y un manifiesto de integridad SHA-256. No se publica automáticamente en Pages. Copia el directorio a la app receptora, por ejemplo `vendor/schola-glass/`. Sirve `demo.html` desde HTTP local para verlo; los módulos ES no se ejecutan directamente mediante file:// en todos los navegadores.

```html
<link rel="stylesheet" href="./vendor/schola-glass/styles.css">
<button id="guardar">Guardar</button>
<div id="acciones" role="group" aria-label="Tipo">
  <button aria-pressed="true">Todo</button>
  <button aria-pressed="false">Latín</button>
</div>
<script type="module">
  import {createGlassSession} from './vendor/schola-glass/index.js';
  const glass=createGlassSession({enabled:false});
  const unmount=glass.register(document.querySelector('#guardar'),'button');
  glass.register(document.querySelector('#acciones'),'filters');
  // La app conserva sus propios listeners y su preferencia de aspecto.
  glass.setEnabled(true);
  // Al retirar un componente: unmount();
  // Al desmontar la aplicación: glass.dispose();
</script>
```

El paquete no implementa ni sustituye las acciones de los botones, el cambio de filtro, el estado de navegación, el foco de pestañas o la persistencia. Esos comportamientos siguen en el código HTML/JS de la aplicación. La vista del motor es decorativa, `aria-hidden` y sin eventos. Registra un elemento HTML conectado (un contenedor para inputs/selects, no un elemento void). El registro es exclusivo incluso en modo clásico; un elemento eliminado del documento se libera automáticamente. Usa igualmente la función de retirada al desmontar un componente. Si lo vuelves a insertar en una tarea posterior, regístralo de nuevo. Moverlo dentro del mismo documento no recrea la lente. No se admiten inputs, selects, textareas ni elementos void como hosts: registra su contenedor.

## API provisional

- `createGlassSession({enabled, onStatus})`: una sesión por aplicación/documento. Estados `classic`, `loading`, `webgl` (primer fotograma óptico), `fallback` y `disposed`. El valor inicial es clásico. No escribe localStorage. Carga los módulos WebGL bajo demanda. Los errores y la pérdida de contexto restauran CSS estático hasta recargar; la reducción de movimiento desactiva la GPU, y alto contraste/reducción de transparencia restauran la interfaz clásica.
- `session.register(host, kind, options)` devuelve una función de retirada idempotente. Tipos: button, button-group, navigation, control, panel, tabs y filters. Las pestañas necesitan `role="tab"` + `aria-selected`; los filtros botones con `aria-pressed`. El host receptor mantiene el comportamiento y accesibilidad.
- `session.invalidate()` repinta las superficies después de cambios del fondo o de contenido; el motor ya atiende a tamaño y desplazamiento. `setEnabled(boolean)`, `getStatus()`, `dispose()`.
- Personaliza `--glass-face`, `--glass-rim`, `--glass-selected`, `--glass-selected-ink`, `--glass-radius` en la app receptora. Para las superficies ópticas, `options.palette` admite lightNeutral, darkNeutral, lightAccent, darkAccent, lightBorder, darkBorder; `options.theme` es un callback opcional que devuelve light/dark/oled. Configura esos colores según el contraste real. Por defecto lee `document.documentElement.dataset.theme` y, en su ausencia, el esquema del sistema. El CSS se limita a hosts activados.
- `loadGlassSweep()` importa el Sweep original de forma opcional, con sus módulos locales. No inicia una transición por sí mismo. La app anfitriona debe definir cuándo y cómo aplicar un cambio sin perder acciones, con respaldo inmediato; ver el adaptador de tema del piloto para un ejemplo. No todos los navegadores admiten View Transitions.
- `bindTouchActivation` y `mountGlassSurface` son primitivas avanzadas; evita montar directamente una vista ya gestionada por la sesión.

## PWA y aislamiento

Precacha en el service worker **de la propia app** los archivos de `manifest.json` → `cacheFiles`, con su prefijo local. Genera tu versión de caché a partir del manifiesto. Nunca descargues en ejecución archivos de la rama de ScholaClassica. No copies el service worker, el almacenamiento o la lógica de negocio del portal. Las apps podrán usar versiones distintas y seguir funcionando si se retira este repositorio.

Los adaptadores de curso, búsqueda, avisos y panel de actualización de Schola no forman parte de esta primera API: tienen semántica específica de la portada. El paquete permite reutilizar su motor óptico y controles genéricos, no sustituir interfaces complejas automáticamente.

Estado: experimental. Validar visualmente con los fondos, tipografías, tamaños, accesibilidad y rendimiento de cada app antes de activar por defecto.

Las superficies se limitan a 6,5 millones de píxeles físicos (incluidos márgenes) y 4096 por lado; un panel muy grande conserva CSS sin crear una textura excesiva. Al reducir su tamaño puede recuperar WebGL. El límite es deliberadamente conservador para iPad; no cambia el contenido ni el tamaño del panel.

## Integración en PWA

La copia exportada no registra ningún service worker por su cuenta. Añade `manifest.cacheFiles` a la lista de recursos locales de tu aplicación durante su propia compilación; conserva el prefijo del directorio donde hayas copiado el paquete. La versión de caché debe cambiar si cambian los hashes. Elimina exclusivamente las versiones anteriores de la caché de esa aplicación, nunca todas las cachés del origen. La prueba `tests/portal-glass-offline-browser.mjs` monta dos aplicaciones independientes con un service worker mínimo de ensayo, bajo `/a/` y `/b/`, y comprueba recarga offline, importación tardía del motor y conservación de las cachés ajenas. No copies ese worker de ensayo como sustituto del tuyo.

Los tipos tabs y filters representan una selección única: sin selección o con varias opciones activas se conserva el HTML/CSS nativo sin una lente engañosa. Al volver a una única selección se recupera la óptica. Las barras registradas con posición sticky, fixed o absolute conservan su posición original. Los controles deben tener una altura táctil adecuada definida por la app.
