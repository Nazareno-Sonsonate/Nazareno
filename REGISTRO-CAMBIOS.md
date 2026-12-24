# Registro de cambios

Bitácora del trabajo de los agentes sobre este repositorio. **Lo más nuevo va
arriba.** El formato y las reglas están en [`AGENTS.md`](AGENTS.md), sección 7.

---

## 2026-12-24 — No pintar «EN VIVO» con el dato viejo al abrir

**Agente:** Claude (Claude Code)  **Commit:** `8f6257a`  **Rama:** `claude/dato-viejo-al-abrir`

**Qué cambié:** Javier reportó (captura del teléfono) que al refrescar salía «EN VIVO · Grupo #10 · Cambio 34» y el cronómetro en 300,292 min: era el estado guardado de la prueba de mayo. En `app.js`, función nueva `_dropStaleAnchor`: si lo guardado es de más de 18 h antes de la salida y el día no ha pasado, se muestra cambio 0 («POR SALIR»). Se llama al cargar de `localStorage`, al llegar el dato de Firebase y al inicio de `updateBanners`. Conserva la marca de tiempo vieja para que un dato nuevo de un editor siga entrando.

**Cómo lo probé:** `node --check app.js` y 4 casos sobre el código real (el de la captura, día pasado, dato de editor en plena procesión, editor que dejó 0 esa mañana). No probado en teléfono.

---

## 2026-12-24 — No arrastrar el cambio guardado de otro año

**Agente:** Claude (Claude Code)  **Commit:** `fdd0bd6`  **Rama:** `claude/ancla-vieja`

**Qué cambié:** pedido explícito de Javier. En `app.js`, `_deriveCambioFromAnchor` y `_deriveLiveTick`: si el último cambio guardado en `grupoActual` es de más de 18 h antes de la salida (otro año o un ensayo), ya no se usa como punto de partida. El día de la procesión se muestra 0 antes de salir y después avanza desde la hora de salida. Antes, si ningún editor abría la app ese día, los teléfonos arrancaban desde el número viejo (p. ej. 34). Funciones nuevas: `_anchorStale`, `_deriveDepartMs`. No se renombró ni borró nada.

**Cómo lo probé:** `node --check app.js` y 7 casos corriendo las funciones reales con datos simulados (dato viejo antes y después de la salida, dato de un editor el mismo día, sin dato). No probado en teléfono ni en navegador.

**Además (fuera de este repo):** en Firebase se desplegó la función `tickProcesion` (Node 22, cada minuto: avisos «tu grupo carga» desde el servidor y relevo de AHSEC) y se borró `sendGrupoPush`. Código en `Documents\procesion-sonsonate-app`. Las reglas de la base y `main` de la entrada de abajo ya están desplegados.

---

## 2026-12-24 — Preparación técnica para ~1,000 conexiones

**Agente:** Claude (Claude Code)  **Commit:** `481869b`  **Rama:** `claude/tecnico-mil-conexiones`

**Qué cambié:** pedido explícito de Javier sobre Firebase, arranque y avisos. En `app.js`:
(1) **Arranque sin Google Maps:** si Maps no carga en 7 s o su `<script>` falla, se instala un `google.maps` de relleno (`_mapsStub`) y se llama a `initMap(true)`; «En vivo» funciona y la pestaña Mapa muestra un aviso con «Reintentar mapa». Si el Maps real llega tarde, la página se recarga una sola vez por sesión. Los dos HTML llevan `onerror` en el script de Maps.
(2) **Contador de conectados:** una escritura al conectar con `onDisconnect().remove()` y borrado en `pagehide`; se quitaron el latido de 30 s y la limpieza que cada teléfono hacía bajando toda la lista. Solo los editores leen `/online`.
(3) **Relevo de AHSEC:** Santo Entierro lee la posición de `/ahsec` (nuestra base) y solo consulta directo a AHSEC si el relevo tiene más de 60 s.
(4) **Lista de editores privada:** `_loadAdminAccess()` lee solo `admins/<mi correo>`; el super-admin lee la lista completa. Antes `/admins` se leía sin sesión.
(5) **Service worker:** se registraba en `./firebase-messaging-sw.js`, que desde que las apps viven en subcarpetas da 404 (en producción también): sin caché offline ni avisos push. Ahora usa `_asset(...)`, alcance en la raíz.
(6) `?emu=1` en 127.0.0.1/localhost conecta a los emuladores de Firebase; `_emuLogin(email, clave)` entra sin Google. Inactivo en el sitio publicado.
(7) Quien inicia sesión después del arranque ya ve el contador y el mensaje a todos (`showAdminTools()` desde `applyAuthMode()`).

Fuera del repo, en `C:\Users\confe\Documents\procesion-sonsonate-app`: `database.rules.json` (reglas por nodo), `functions/` (función programada `relevoAHSEC`, grupo «relevo») y `herramientas/` (pruebas contra el emulador).

**Qué NO toqué:** rutas, cálculo de cargadas, GPS del anda, la función de avisos desplegada (`sendGrupoPush`), CSS ni imágenes. No se desplegó nada: ni reglas, ni función, ni `main`.

**Cómo lo verifiqué:** `node --check app.js`. Emuladores de base y login: 43 de 43 casos de reglas (público, cuenta no autorizada, editor, super-admin). En Chrome contra el emulador, las dos apps sin errores de consola; arranque con Maps bloqueado y con Maps llegando a los 11 s; entrada de editor, rechazo de cuenta ajena y de un editor que intenta agregar editores; contador sin marcas colgadas tras navegar; relevo con datos reales de AHSEC (0 consultas directas con relevo fresco, 4 por ciclo al vencerse); service worker activo con 18 archivos en caché.

**Pendiente / riesgos:** la base real sigue **cerrada** (`.read/.write: false` desde el 28-ago-2026), así que el sitio publicado no muestra datos en vivo hasta desplegar las reglas nuevas. La función `relevoAHSEC` no está desplegada ni se probó como función programada (solo su lógica). El inicio con Google real no se probó en local. No se probó en teléfono físico ni con mil conexiones reales. El `google.maps` de relleno cubre lo que se ejecutó en las pruebas; una función de edición de mapa usada sin mapa podría comportarse raro (solo editores).

## 2026-11-01 — Retoma y conciliación del estado documentado

**Agente:** Codex  **Commit:** `sin commit`  **Rama:** `codex/retoma-documentacion`

**Qué cambié:** agregué `.gitignore` para excluir los cinco perfiles locales de Chrome sin borrarlos. Corregí los commits y el estado de integración de las entradas de agosto. Actualicé `TRASPASO-CODEX.md` para distinguir pendientes reales de información histórica: el avance ya aparece fuera de la barra y la última regla de altura del mapa es `calc(100vh - 158px)`.

**Qué NO toqué:** código, estilos, imágenes, Firebase, rutas, GPS, notificaciones, administración ni producción. Conservé los perfiles y el archivo de traspaso existente.

**Cómo lo verifiqué:** revisión de los tres documentos, estado local de Git, diferencias del índice y del árbol de trabajo, ramas, stash e historial de los cinco commits de agosto. Sintaxis de `app.js` y `firebase-messaging-sw.js` con `node --check`; `git diff --check`; comprobación de las reglas de exclusión. No ejecuté una revisión en navegador en esta retoma documental.

**Pendiente / riesgos:** siguen pendientes la revisión visual en teléfono físico y la validación con datos en vivo. `origin/main` es la referencia local: no se consultó el remoto ni se verificó el despliegue actual de GitHub Pages. Cambios documentales sin commit.

## 2026-08-20 — Consolidación CSS y jerarquía fuera de temporada

**Agente:** Codex  **Commit:** `fccb715`  **Rama:** `codex/consolidacion-css-movil` → `main`

**Qué cambió:** consolidé en una sola sección las capas acumuladas de cabecera, selector de día, aviso de instalación, resumen de grupos y portada. `app.css` bajó de 612 a 560 líneas. Fuera de temporada se muestra únicamente el resultado principal antes de la portada; la fila secundaria y las estadísticas redundantes quedan ocultas. En vivo se conserva el detalle completo.

**Qué NO toqué:** Firebase, rutas, GPS, mapa, notificaciones, cálculos de cargadas, administración, HTML ni JavaScript.

**Cómo lo verifiqué:** `node --check` para ambos JavaScript, `git diff --check`, 524 llaves CSS balanceadas, exactamente 2 pestañas y 2 paneles por app, presencia de reglas de texto grande y 138 variantes de Santo Entierro. Vista previa local a 420×860 y 350×780.

**Pendiente / riesgos:** el cambio ya está integrado en `main`. Sigue pendiente la confirmación visual del usuario en teléfono físico; no debe confundirse con una integración pendiente.
## 2026-08-20 — Compactación móvil y portada confiable

**Agente:** Codex  **Commits:** `5d68ad3`, `dc16e46`, `c41900d`  **Rama:** `main`

**Qué cambió:** eliminé la compensación manual superior y convertí la cabecera en sticky para evitar huecos variables en teléfonos. Añadí `viewport-fit=cover` y soporte del área segura para que la barra llegue al borde superior. El resumen de grupo, cargada y avance vuelve a desplazarse con el contenido; solo quedan fijas la identidad superior y la navegación inferior. Corregí además `syncHeaderPad()` para que no reserve otra vez la altura de una cabecera sticky. El selector de días de Nazareno ahora tiene ancho suficiente y Santo Entierro oculta también su contenedor vacío. El aviso de instalación flota sin desplazar el contenido, el resumen de grupo y avance es más compacto, y ambas portadas usan una etiqueta de imagen real; esto garantiza que la foto de Jesús Nazareno no dependa solamente de un fondo CSS.

**Qué NO toqué:** Firebase, rutas, GPS, notificaciones, mapa, datos de cargadas ni administración.

**Cómo lo verifiqué:** `node --check app.js`, `git diff --check`, CSS con 582 llaves de apertura y cierre, y revisión de que ambas portadas conservan sus imágenes y las dos apps mantienen el mismo marcado funcional.

**Pendiente / riesgos:** confirmar visualmente en el teléfono físico después de que GitHub Pages y el service worker entreguen la versión nueva.
## 2026-08-19 — Selector inicial adaptable y accesibilidad táctil

**Agente:** Codex  **Commit:** `f7b725c` (20-ago-2026)  **Rama:** `codex/mejoras-ux-movil` → `main`

**Qué cambié:** `app.css`, `jesus-nazareno/index.html` y
`santo-entierro/index.html`. Convertí las tarjetas para elegir cargador o
cargadora en botones semánticos, contuve sus imágenes para evitar desbordes y
agregué texto alternativo. Incorporé objetivos táctiles mínimos, foco visible,
ajustes para pantallas angostas y soporte para la preferencia de movimiento
reducido. También diseñé una familia propia de nueve iconos SVG (mapa,
procesión, ubicación, alertas, compartir, seguimiento, menú, instalación y
configuración) y reemplacé los
emojis de la navegación y los accesos públicos principales en ambas apps. Los
iconos van integrados en cada HTML, no dependen de red y heredan el color del
tema. Rediseñé además la tarjeta generada de próxima cargada como una
credencial de turno: estado según cercanía, cambios faltantes, referencia,
hora estimada, ritmo, acceso al mapa y botones con jerarquía clara. El progreso
ahora expone cantidad y porcentaje fuera de la barra. Incorporé una portada
gráfica permanente en “En vivo”, con emblema procesional, ornamento de ruta,
mensaje público y acceso al mapa: morado ceremonial para Jesús Nazareno y una
versión independiente en negro y dorado para Santo Entierro. El estado previo
quedó preservado en
`respaldo/ux-antes-2026-08-19` (commit `09ed89b`).

En una segunda pasada convertí esa portada en una composición fotográfica,
transformé el selector inicial en galería de imágenes, conecté un indicador
“Próxima salida / Procesión en vivo / Temporada finalizada”, añadí una ruta
visual con punto de avance y simplifiqué el mapa: “Mi ubicación” queda visible
y los controles secundarios viven en “Opciones del mapa”. Todos conservan sus
IDs y llamadas existentes. Ajusté finalmente la portada para mostrar la foto
completa centrada, con una segunda capa desenfocada que llena los laterales sin
recortar la imagen principal. La foto y el título cambian según el tipo elegido:
cargador ve Jesús Nazareno o la urna del Santo Entierro; cargadora ve María
Santísima o la Virgen Dolorosa.

Tras revisar una captura real, eliminé la segunda copia desenfocada de la foto
porque producía dos recortes discordantes. La portada usa ahora una única imagen
completa con laterales gráficos. Para evitar repetir a Jesús o la urna entre el
resumen superior y la portada, oculté solamente la miniatura del resumen
principal; conservé la tarjeta secundaria de la Virgen y las estadísticas. El
aviso de temporada queda concentrado en la portada, el aviso de instalación
pasó a una sola línea y el encabezado recibió controles más sobrios.

Rediseñé después toda la franja superior como encabezado editorial: tipografía
sans-serif más limpia, selectores compactos, tarjeta principal con acento
lateral, tarjeta secundaria discreta y estadísticas agrupadas en una sola
superficie con separadores. Añadí variantes específicas de Santo Entierro y
modo de texto grande.

Convertí finalmente la barra fija del día en una cabecera de identidad: emblema
SVG, título claro, subtítulo alineado, días escritos completos y controles
compactos. Ajusté el desplazamiento del contenido, la posición del bloque
pegajoso y la altura del mapa para la nueva barra de 62 px.

Generé además `se-virgen-v2.webp` como variante aprobada para móvil: fondo rojo
extendido, sin franjas blancas, mayor definición y encuadre 720×900. Santo
Entierro ahora la usa en el selector inicial; el original `se-virgen.jpg`
permanece intacto. Generé `se-entierro-v2.webp` a 720×900 como variante vertical
de la urna y el cortejo; se usa para cargadores en portada, selector y banner,
con `se-entierro.jpg` preservado. Subí el caché offline de `v116` a `v118` para
distribuir ambas imágenes.

**Qué NO toqué:** cálculos existentes de cargadas, `routes-data.js`, Firebase,
rutas, GPS, notificaciones push ni lógica de administración. Del service worker
solo cambié `CACHE_NAME` y la imagen precargada para distribuir el nuevo WebP.
En `app.js` solo modifiqué el HTML que compone `renderLiveImpl()` y añadí un
cálculo derivado de presentación; no modifiqué funciones ni datos. Tampoco
cambié el orden o la cantidad de `.vtab` y `.pnl`.

**Cómo lo verifiqué:** servidor local y capturas de ambas apps con Chromium en
ventana de 390×844; revisión visual de los dos temas, `git diff --check`, nueve
símbolos SVG disponibles por app, y conteo de exactamente 2 pestañas y 2 paneles
en cada HTML. `node --check app.js` confirmó sintaxis válida; cada app conserva
una portada, un estado, una bandeja de mapa, 2 pestañas y 2 paneles, y el CSS
terminó con 545 llaves de apertura y cierre. También validé
`firebase-messaging-sw.js` con `node --check`. Firebase y Google Maps no
estuvieron disponibles en el entorno.

**Pendiente / riesgos:** no se probó en un teléfono físico ni con datos en vivo.
Chromium headless aplica un ancho interno mínimo distinto al de la captura, por
lo que la comprobación exacta a 390 px debe repetirse con emulación móvil o en
un dispositivo antes de publicar. La variante `se-virgen-v2.webp` es
generativa y fue aprobada visualmente; pesa unos 174 KB. Conviene vigilar la
fidelidad de sus detalles devocionales en futuras ediciones. La variante
`se-entierro-v2.webp` también es generativa (unos 144 KB) y reconstruye detalles
finos del anda y personas del cortejo; debe revisarse visualmente antes de
publicar.

## 2026-08-15 — Fase 1 UX: vista en vivo y navegación pública

**Agente:** Claude (Claude Code, terminal) · **Commit:** `feaa8d2` · **Rama:** `claude/nazareno-live-view-ux-xz6s8b` → `main`

**Qué cambié:**

- `app.css` — bloque nuevo al final del archivo, solo presentación:
  - `.hdr` semitransparente con `backdrop-filter: blur(12px)` (y su contraparte
    en `se-mode`).
  - `.vtabs` de 68 px; `.vtab` pasa a columna con icono arriba (`.vt-ic`) y
    texto abajo (`.vt-tx`); `.vtab.a` deja la línea superior y se ve como
    tarjeta redondeada con anillo interno del color del tema.
  - `.pnl` con `padding-bottom: calc(76px + safe-area)` y `#map` a
    `calc(100vh - 128px)` para compensar la barra más alta.
  - `.live-quick-actions` / `.lqa-btn`: grid de 3 columnas, 64 px de alto mínimo.
  - `.live-next` con sombra suave y número a 54 px (62 px en lectura grande).
  - `.live-progress` a 8 px de alto; `.live-progress-bar` con `font-size:0`.
  - `.live-carry` a 12 px de radio; `.current` con borde de 1 px y anillo tenue
    en vez del borde de 2 px.
  - `.mapbtn` más amplio, con sombra y blur.
  - Contrapartes `body.se-mode` con `!important` y reglas `body.big-text` para
    todo el texto nuevo.
- `jesus-nazareno/index.html` y `santo-entierro/index.html`:
  - Las dos `.vtab` ahora son `🗺️ Mapa` y `✝️ / ⚱️ En vivo`, con spans e
    `aria-label`.
  - Fila `.live-quick-actions` justo antes de `#livePanel` con tres botones:
    Ver mapa → `showView(0)`, Alertas → `openAlerts()`, Compartir →
    `shareWhatsApp()`.
  - `#editorStatus` movido de `bottom:50px` a `76px` para que la barra nueva no
    lo tape (solo posición; el modo editor no cambió).

**Qué NO toqué:** `app.js`, `routes-data.js`, Firebase, rutas, GPS,
notificaciones push ni la lógica de administración. Todo el cambio es CSS y
marcado.

**Cómo lo verifiqué:** anidamiento HTML validado en las dos páginas, llaves de
CSS balanceadas, y render en Chromium a 390×844 con servidor local. Confirmado:
barra de 68 px, `showView(n)` sigue viendo exactamente 2 `.vtab` y 2 `.pnl` en
el mismo orden, sin scroll horizontal, Santo Entierro sin morado. El panel en
vivo se probó inyectando el marcado que produce `renderLive()`, porque en el
entorno de prueba Firebase y Google Maps están bloqueados.

**Pendiente / riesgos:**

- El conteo `13/28` que `app.js` escribe **dentro** de la barra de progreso
  (`app.js:2762` y `2890`) quedó oculto con `font-size:0` para no tocar el JS en
  esta fase. Si se quiere ese dato visible, hay que moverlo fuera de la barra
  editando `app.js`.
  **Actualización 1-nov-2026:** resuelto en `f7b725c`: `.live-progress-meta`
  muestra cantidad y porcentaje fuera de la barra en ambas variantes.
- `#map` pasó a `calc(100vh - 128px)`. Si el aviso `.notice` se muestra, empuja
  el mapa y aparece un scroll corto en la vista de mapa. Ya pasaba antes; ahora
  el margen es más chico.
- No se probó en un dispositivo real ni con datos de Firebase en vivo.
