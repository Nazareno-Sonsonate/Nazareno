# Registro de cambios

Bitácora del trabajo de los agentes sobre este repositorio. **Lo más nuevo va
arriba.** El formato y las reglas están en [`AGENTS.md`](AGENTS.md), sección 7.

---

## 2027-01-02 — Menos texto para la gente

**Pedido:** la app «lo más simple, nada complejo». «Dale» a quitar dos cosas.

**Qué cambié:** `app.js`: el encabezado del espectador dice solo fecha y hora de salida (sin «21 grupos · Modo espectador»). «Cambio #N» ya no sale en la tarjeta «Próxima cargada» ni en la hoja al tocar un punto; en el editor sigue igual.

`routes-data.js`: se quitó «Última» de los 21 nombres finales del Miércoles, igual que en la base el 31-dic (`positions/day2`). Es la lista que se usa sin internet.


## 2026-12-31 — Nombres de lugares más cercanos y conocidos

**Pedido:** «Habría que ver si no se nos salta algo más cercano», «y más conocido». «Dale así y para la semana».

**Qué cambié:** `routes-data.js`: nombre de 5 puntos del Lunes (42, 50, 54, 55 y 98) y 2 del Martes (18 y 39). No se movió ningún punto.

**En la base:** 33 nombres del Santo Entierro (`positions/day4`, conservan la hora), 5 del Miércoles (56, 58, 102, 103 y 104) y 1 del Viernes (21). Copias en `respaldos/` de `procesion-sonsonate-app`, con fecha 31dic.


## 2026-12-30 — El lugar va arriba y la calle debajo en todos los puntos

**Pedido:** «Salen calles»: en muchos puntos salía arriba la calle y no un lugar. «Dale y si quitala» (la palabra «Última»).

**Qué cambié:** `app.js`: donde el punto no tiene nombre propio, `_displayRef()` pone arriba «Entre A y B» o «Cerca de A» y la calle debajo (`_withStreet()`). `autoCarryName()` ya no usa referencias que solo describen una casa ni palabras sueltas, no repite el mismo lugar y dice «e Iglesia…». En el editor el punto sigue como «Poner nombre».

**En la base:** se quitó «Última» del final de 11 referencias de `positions/refsGlobal` (copia: `respaldos/refsGlobal-antes-quitar-ultima-30dic.json` en `procesion-sonsonate-app`). En los nombres guardados del Miércoles sigue.


## 2026-12-30 — Santo Entierro: la app sigue el horario de la hermandad

**Pedido:** «Seguí con lo de Semana Santa». En el Santo Entierro cada punto mostraba dos horas distintas: la de la hermandad (en el nombre) y la calculada.

**Qué estaba mal:** la app calculaba a 5.75 minutos parejos por cambio. El horario de la hermandad no es parejo y la diferencia llegaba a 42 minutos, también en «En vivo» y en las alertas.

**Qué cambié:** `app.js`: `_horario()` y `_horarioDe()` leen la hora de cada punto; con ella trabajan `_minDeCambio()`, `_cambioEnMin()`, `_durCambio()` (nueva) y todo lo que depende de ellas. Si cambia la hora de salida, se corre todo el horario. Un punto sin hora toma la que le toca entre sus vecinos; si falta más del 40 % de las horas, vuelve a los minutos parejos. La hora ya no se repite junto al nombre y «Minutos por cambio» se esconde en el Santo Entierro. Jesús Nazareno sigue igual.

**Pendientes / notas:** el servidor de alertas lleva la misma cuenta (`functions/avisos.js`, `horarioDe()`) y se despliega aparte. Las horas son las de 2026: si la hermandad las cambia para 2027, hay que ponerlas en los puntos.


## 2026-12-30 — El acceso de administrador y «Avanzado» se esconden siempre

**Pedido:** que desaparezcan y haya que volver a activarlos cada vez que se necesiten; por ejemplo, al cerrar sesión.

**Qué cambié:** `app.js`: «Acceso administrador» ya no queda guardado en el teléfono (`_accesoVisto()`; se borra `accesoAdmin`): se esconde al cerrar el menú o la sesión. «Avanzado» se esconde al cerrar la pantalla «Administrador» (`closeAdmin()`). Los dos vuelven con 5 toques seguidos.

**Pendientes / notas:** con la sesión abierta, «Administrador» sigue en el menú.


## 2026-12-30 — «Ver la calle» de la gente se abre en Google Maps

**Pedido:** que la app no genere cobros de Google.

**Qué cambié:** `app.js`: `_calleAfuera()`; `openStreetView()` abre Google Maps para la gente y deja la foto dentro de la app solo para los editores.

**Pendientes / notas:** en la consola de Google quedó un tope de 300 aperturas del mapa por día; subirlo del 22 al 26 de marzo de 2027.


## 2026-12-30 — Administrador: lo complicado queda escondido en «Avanzado»

**Pedido:** esconder lo avanzado igual que el modo administrador: los ajustes a mano, el ensayo y todo lo complicado.

**Qué cambié:** `app.js`: la pantalla principal deja el cambio en que van (solo para verlo), el GPS, «Pausar», «Antes de salir», «Mensaje para todos», «GPS» y «Editores» (solo el dueño). «Avanzado» aparece con 5 toques seguidos en el título «Administrador» y se esconde al cerrar la app (`_avzToque()`, `window._avzVisto`); trae Mover a mano, La Virgen, Ensayo, Mapa y Últimos cambios. Un ensayo encendido o el mapa gratis puesto para todos sí salen en la principal, para poder quitarlos. Nuevo «Mapa»: Automático o Gratis para todos (`config/mapa`, `_mapaTodosOye()`, `mapaTodosPon()`).

**Pendientes / notas:** si se pierde el GPS en plena procesión, la app sigue por la hora; para corregir a mano hay que abrir «Avanzado».


## 2026-12-30 — Mapa gratis de respaldo (publicado con el «Sí, está bien» de Javier)

**Pedido:** que un mapa gratis quede de emergencia por si se acaba la cuota de Google. «Dale».

**Qué cambié:**
- `mapa-gratis.js` (nuevo): un `google.maps` con las piezas que la app usa, hecho con MapLibre 4.7.1 sobre OpenFreeMap (OpenStreetMap; sin clave ni cobro, sin garantía de servicio). Si la app usa otra pieza de Google, hay que agregarla también ahí.
- `app.js`: `_mapaGratis()` lo pone cuando Google no carga (falla o 15 s) o cuando avisa un error (`_mapaVigila()`: consola y `gm_authFailure`; `_mapaLetrero()`: letrero de error). Si fue error de Google, ese teléfono usa el gratis 3 horas (`localStorage.mapaGratisHasta`) y luego prueba otra vez. `?mapa=gratis` lo abre a propósito. MapLibre se baja de unpkg y, si no llega, de jsDelivr, con huella de seguridad.
- «Ver la calle» en el gratis abre Google Maps (no se cobra). `app.css`: `.mg-punto`, `.mg-ventana`.

**Verificación:** `guionMapaGratis` (falla, cuota, sabía) y `guionMapaGratisPeor` (sin ninguno, sin calles, arrastrar, procesador lento), más las de siempre con `GRATIS=1`. Con Google, igual que antes.

**Pendientes / notas:** el aviso de cuota se simuló; no se ha visto uno real. Falta probarlo en un teléfono con datos.


## 2026-12-30 — Viernes: el letrero de cortesías dice a qué hora llegan

**Lo que dijo Javier:** «Cortesías lo muy tarde es a las 12». El letrero decía 12:45.

**Qué estaba mal:** solo lo que se mostraba. La llegada ya estaba a las 12:00; el letrero, la lista del espectador y la hoja del punto ponían la hora en que vuelven a caminar, después de los 45 minutos.

**Qué cambié:** `app.js`: `_cortLlega()` y `_horaVer()` (nuevas). Ahora dice «Cortesías · ~12:00 PM» y abajo «Sigue el grupo #12 a las ~12:45 PM». Quien carga en ese cambio sigue viendo su hora, 12:45. No cambia ninguna otra hora ni la base.


## 2026-12-30 — Se entra directo como espectador; «Soy cargador/a»

**Pedido:** que la app abra en modo espectador, sin preguntar nada, y que el que carga entre a su vista con un botón, «como cuando te logueas». «Dale».

**Qué cambié:** `app.js`: la persona nueva ya no ve «¿Qué carga?»; entra a «En vivo» como espectador (`_espAuto`, no se guarda para no cambiar el modo de la otra app). Junto a «Ver un grupo» está «Soy cargador/a», que abre la elección de siempre; el teléfono lo recuerda. Quien ya tenía su grupo entra igual que antes. Al espectador sin grupo no se le pide el permiso de avisos ni se le activan alertas: se pide al escoger su grupo. `app.css`: los dos botones.

**Pendientes / notas:** el mapa sigue cargando solo al tocarlo (Google cobra desde 10,000 aperturas al mes). Falta poner tope diario en la consola de Google.


## 2026-12-29 — El espectador puede ver un solo grupo

**Pedido:** que el que solo mira («el modo espectador es la pantalla inicial») pueda elegir un grupo y ver solo sus puntos.

**Qué cambié:** `app.js`: en modo espectador hay un botón «Ver un grupo» en la pantalla principal («En vivo») y en el mapa; se escoge hombres o mujeres y el número, y quedan solo los puntos de ese grupo con su hora y la próxima resaltada (`vgAbrir`, `vgElige`, `vgPon`, `_vgCalcula`, `_vgPinta`). Tocarlo otra vez vuelve a mostrar todo. En «En vivo» la lista deja solo las cargadas de ese grupo (`vgIr` abre el mapa en una). No toca las alertas ni el grupo guardado. De paso, el valor de fábrica de las mujeres del Santo Entierro pasa de 6 a 14, igual que en la base. Al cargador no le cambia nada. `app.css`: la ventana para escoger.

**Pendientes / notas:** punto de regreso `4347b5e`.


## 2026-12-29 — Los 5 toques también valen en las tres rayitas ☰

**Pedido:** «Aunque intente darle 5 toques seguidos no se puede porque sale el menú flotando y de ahí se da un toque en blanco».

**Qué cambié:** `app.js`: los toques en ☰ se cuentan por el lugar, aunque el menú se abra y se cierre entre uno y otro. En el título «MENÚ» siguen valiendo.

**Pendientes / notas:** punto de regreso `8a3556e`.


## 2026-12-29 — «Acceso administrador» ya no le sale a la gente

**Pedido:** quitar la opción de administrador a las demás personas y que solo la tenga Javier y a quien él le dé acceso; «Dale dale».

**Qué cambié:** `app.js`: en el menú ☰ «Acceso administrador» solo sale en los teléfonos que ya entraron alguna vez o donde se tocó 5 veces seguidas el título «MENÚ» (`_menuTitulo`, `_accesoVisto`; se guarda en `accesoAdmin`, vale para las dos apps). `app.css`: zona de toque del título. Entrar sigue pidiendo la cuenta de Google autorizada; las reglas de la base no cambian.

**Pendientes / notas:** punto de regreso `15cad51`. El enlace con `?edit=1` sigue abriendo la entrada.


## 2026-12-29 — «Levanta» en vez de «Saca»

**Pedido:** «Levantar cuando inicia», «Asentar cuando termina la procesión»; «Dale» a cambiar la palabra.

**Qué cambié:** solo el texto que se ve, en `app.js` (en vivo y administrador) y en los dos `index.html` («Grupo que levanta»). Los nombres de funciones y datos (`daySaca`, `sacaFija`…) siguen igual.

**Pendientes / notas:** punto de regreso `459dc2c`.


## 2026-12-29 — Faltas de letra en los nombres de los puntos

**Pedido:** «Dale» a la lista de 13 faltas (Vía Férrea, Direct English, Iglesia Evangélica, El Pilar, Paúl…).

**Qué cambié:** solo la letra, en `routes-data.js` y en 22 nombres de la base (`positions`, `positions_w` y `refsGlobal`). Ningún punto se movió.

**Pendientes / notas:** copia de antes en `respaldos/positions*-antes-faltas-29dic.json`. Punto de regreso `0a1d5b0`.


## 2026-12-29 — Orden de los grupos: los días que siguen se acomodan solos

**Pedido:** «Cada año puede variar la cantidad de grupos o algún cambio en el recorrido, a eso tiene que estar adaptada la app».

**Qué cambié:** en `app.js`, si un administrador agrega o quita un cambio, cambia la cantidad de grupos de hombres, la fecha o quién levanta un día, se escribe `config/dayN/s` de los días que faltan (Lunes → Viernes). El puesto a mano queda en `config/sacaFija/dayN` y manda; «Volver al N» lo quita. Al cambiar de año se borran los puestos a mano. El día que ya salió no se toca. El teléfono recuerda quién levanta cada día (`sacaBase`) para cuando no hay señal; los valores de fábrica son los de 2027. Nota `sacaNota` en los dos `index.html`, aviso `ordenAviso` en `app.css`.

**Qué NO toqué:** el orden de las mujeres. El Santo Entierro es un solo día: no arrastra a otros.

**Verificación:** `guionOrden` (con base de mentira), `guionC`, `guionCantGrupos`, `guionAlerta` y `guionMenuSencillo` sin fallas.

**Pendientes / notas:** el servidor de avisos lleva su cambio aparte (`functions/avisos.js`). Punto de regreso `a926a8e`.


## 2026-12-29 — Aviso del grupo vigilado: cuenta desde el grupo que saca

**Pedido:** «Si y con Nazareno», a corregir el aviso y publicar.

**Causa:** en el Santo Entierro el aviso contaba siempre desde el 5, escrito fijo.

**Qué cambié:** en `app.js` (`checkVibrate`) las dos apps leen el grupo que saca del día. En la base, `config/day4/s` pasó de 5 a 20 (copia del valor anterior guardada).

**Pendientes / notas:** punto de regreso `369c441`.


## 2026-12-29 — En vivo: sin la fila de botones repetida

**Commit:** `4265439`

**Pedido:** «Tenés dos menús repetido». La fila «Ver mapa · Alertas · Compartir» repetía la pestaña «Mapa» y el menú ☰.

**Qué cambié:** se quitó esa fila en los dos `index.html` y sus estilos en `app.css`. En `app.js` solo un comentario.

**Qué NO toqué:** el menú ☰ (ahí «Alertas» dice «Activadas» con su ✓) ni el «Mapa» de la próxima cargada, que lleva a ese punto.

**Verificación:** `guionAlerta`, `guionC`, `guionMenuSencillo` (78 en cada app) y `guionF` (71) sin fallas. `guionF` fallaba a ratos porque la fecha de la base pisaba la que finge la prueba; quedó corregida la prueba.

**Pendientes / notas:** punto de regreso `d592c69`.

## 2026-12-29 — El Santo Entierro no se da por terminado antes de su hora

**Commit:** `d4496e4`

**Pedido:** «Dale dale» a que la app no diga «ASENTÓ» desde las 3:30 a. m. del sábado, cuando el Santo Entierro llega cerca de las 7:00.

**Causa:** las procesiones que pasan de medianoche terminaban siempre a las 3:30 a. m., y desde las 5:00 a. m. la app ya contaba otro día.

**Qué cambié:**
- `routes-data.js`, `isDayPast()`: termina cuando llega el último cambio más media hora, nunca antes de las 3:30 a. m.
- `routes-data.js`, `_esSuDia()` (nueva): una sola respuesta a «¿hoy es la procesión?»; de día sigue siendo la de ayer hasta que termine. La usan `detectToday()`, `_esHoyLaProcesion()`, `_daysToProcession()`, el arranque del reloj y el cambio de hora de salida.

**Qué NO toqué:** horas, rutas, ni el servidor de avisos.

**Verificación:** `guionTermina` (nueva) simula de las 12:30 a. m. a las 2:00 p. m. del sábado 27 de marzo, y la madrugada de Lunes, Martes y Miércoles. Repaso sin fallas: `guionEnsayo` 117, `guionF` 71, `guionC`, `guionMenuSencillo` 78 en cada app, `guionAlerta`.

**Pendientes / notas:** punto de regreso `e476cb8`. El servidor de avisos deja de avisar 14 horas después de la salida (7:00 a. m.): si el Santo Entierro va atrasado, los últimos grupos se quedan sin alerta.

## 2026-12-29 — Santo Entierro el Viernes Santo; cada app abre en su procesión

**Commit:** `baa9f9c`

**Pedido:** «Dale» a corregir la fecha del Santo Entierro de 2027 (viernes 26 de marzo, no sábado 27) y a que la app de Jesús Nazareno no abra en el Santo Entierro.

**Causa:** el cálculo de fechas de la app ponía el Santo Entierro en Sábado Santo, y un editor, al abrirla, guarda esas fechas en la base. Con las dos procesiones el mismo día, `detectToday()` prefería siempre el Santo Entierro.

**Qué cambié:**
- `app.js`, `_semanaSantaDayDates()`: Santo Entierro = Viernes Santo. Al arrancar, un teléfono que guardó el sábado se corrige solo.
- `routes-data.js`, `detectToday()`: la app de Jesús Nazareno mira solo los días 0 a 3 y la del Santo Entierro solo el 4.

**Qué NO toqué:** horas, rutas, sacas ni avisos.

**Verificación:** `guionMismaFecha` (nueva) simula el 26 de marzo a las 6:30 a. m., 2:30, 6:00 y 11:00 p. m., y el sábado 27, en las dos apps. Repaso: `guionF`, `guionC`, `guionMenuSencillo` y `guionAlerta` sin fallas; `guionEnsayo`, 114 bien y 3 de la propia prueba (dos comparan con la base, que aún decía 27; otra leyó los minutos antes de que llegaran).

**Pendientes / notas:** punto de regreso `3f467b3`. Si nadie lleva el avance, la app da por terminado el Santo Entierro a las 3:30 a. m. del sábado, aunque termina cerca de las 7:00 (ya pasaba antes).

## 2026-12-29 — La conexión que vuelve muda se reconecta sola

**Commit:** `168577e`

**Pedido:** «Dale» a arreglar dos fallas viejas: «Últimos cambios» pegado en «Cargando…» y el espectador que veía «Su cargada 2 de 5».

**Causa de la primera:** tras un corte, Firebase puede decir que está conectado sin que llegue ningún dato. No era de esa lista: ninguna lectura contestaba, hasta cortar y volver a conectar.

**Qué cambié** (`app.js`):
- `_pulso()`: al conectar se lee `config/pulso` (no existe; solo importa que contesten). Si no hay respuesta en 8 s, se reconecta; los intentos siguientes esperan 12, 18, 25 y 40 s para no cortar a quien tiene la señal lenta.
- `_verPon()`: al espectador le dice «Grupo #…», no «Su cargada».

**Qué NO toqué:** lo que se guarda ni las reglas de la base. No detecta una conexión que se queda muda sin haberse cortado antes.

**Verificación:** `guionMudo` (nueva): conexión muda, la publicada no recibió nada en 45 s y la corregida se recuperó en 10 s (28 s si queda muda dos veces); con 5 s de atraso por mensaje no se reconecta de más. `guionCorte` (nueva), `guionFlechas`, `guionC`, `guionF`, `guionMenuSencillo`, `guionEnsayo` y `guionAlerta`.

**Pendientes / notas:** punto de regreso `cc87b96`.

## 2026-12-29 — Mapa: sin el menú «Opciones del mapa»

**Commit:** `80163d9`

**Pedido:** «Dale con lo tuyo», sobre los botones repetidos del mapa. Después: que ese cambio «se aplique en el navegador también cuando estás pasando grupo por grupo» y que las opciones que salen se puedan minimizar.

**Qué cambié** (las dos apps):
- Se quitó el menú. Queda un botón directo, «Solo cargadas del grupo» (`#bAll`), azul cuando está encendido. Antes decía «Ver otros grupos» cuando los otros grupos ya se veían.
- El espectador no lo ve, porque no tiene grupo (`_botonDelGrupo()`).
- «Ver la calle» salió del menú: ya está al tocar un punto.
- Salieron «Anda Jesús» y «Anda Virgen», que nunca aparecían; el GPS del anda lo manda la aplicación aparte. Las funciones siguen en el código. Un teléfono que hubiera quedado mandando su GPS de antes ya no se reanuda, porque no habría botón para apagarlo.
- Las flechas ◀ ▶ de la hoja del punto obedecen ese botón (`_verVecino()`): encendido, van de cargada en cargada del grupo; apagado, de cambio en cambio. Con la hoja abierta el botón sigue a la vista.
- Al elegir una cargada de la lista se enciende solo y al cerrar la hoja vuelve a como estaba (`_soloDesdeLista()`, `_soloPon()`).
- La hoja de la gente y la del editor se achican a un renglón con ▾ y vuelven con ▴ (`hojaMini()`); queda guardado en el teléfono (`hojaMini`).
- `app.css`: fuera las reglas de `.map-options`; nuevas `.mini`.

**Qué NO toqué:** «Ubicación», «Procesión», las herramientas de edición; en el editor las flechas siguen de cambio en cambio.

**Verificación:** `guionOpciones` y `guionFlechas` (nuevas), `guionNombres`, `guionHojaVer`, `guionMenuSencillo`, `guionC`, `guionGpsVirgen` y `guionHojaEditor`.

**Pendientes / notas:** punto de regreso `3c5008f`.

## 2026-12-29 — Alertas: un solo registro por teléfono

**Commit:** `a2fde4d`

**Pedido:** al probar una alerta real, el teléfono de Javier salió dos veces en la lista de avisos. «Dale» a corregirlo.

**Qué cambié** (`app.js`): al recibir un registro nuevo se borra el anterior (`_quitaRegistroViejo()`), y al abrir la app con las alertas puestas se revisa si el teléfono lo renovó (`_renuevaRegistro()`); antes se seguía usando el viejo y las alertas podían dejar de llegar.

**Servidor** (`procesion-sonsonate-app/functions/avisos.js`): si un teléfono está repetido en el mismo día, avisa solo al registro más reciente (`unoPorTelefono()`). Se sube aparte.

**Qué NO toqué:** la ventana de alertas, qué se guarda ni cuándo avisa.

**Verificación:** `guionRegistro` (nueva), `guionAlerta`, `guionC` y `probar-avisos.js`.

**Pendientes / notas:** punto de regreso `f1063fd`.

## 2026-12-28 — «Alertas»: un solo interruptor

**Commit:** `573c929`

**Pedido:** Javier dijo «Dale» a dejar «Alertas» en un solo aviso, más sencillo.

**Qué cambié**
- La ventana tenía dos alertas (app abierta y app cerrada), cada una con su «cuántos cambios antes». Queda un interruptor, «Avisar antes de cargar», con su grupo debajo; encendido, enseña «Cuántos cambios antes» (1, 2, 3 o 5). Idea de Javier: «un simple interruptor sería lo ideal, y con una ventana que diga cuántos cambios antes». El grupo no se vuelve a preguntar (Javier: ya se eligió al entrar); solo el espectador, que no tiene, escoge uno. Un «Vigilar grupo» guardado de antes deja de contar para los cargadores. Se quitó `#vibrateCfg`.
- Sin ventanas de más: el botón pasa directo al permiso del navegador y el interruptor queda encendido (`subscribePush()`, `updatePushUI()`). `showPushPreDialog()` queda sin uso, no se borró.
- Si el navegador no permite avisos con la app cerrada, queda con la app abierta y lo dice (`_alertaSoloAbierta()`). Ese aviso ahora también sigue el avance que calcula el teléfono (`_deriveLiveTick()`), sale una vez por cargada, y no se repite si ya avisa el servidor (`checkVibrate()`).
- **Falla corregida:** al reabrir la app se perdían los cambios antes elegidos (volvían a 3). Ahora mandan los guardados (`_alertaAntes()`, `_alertaGrupo()`, `alertasGuarda()`).
- Si el registro no contesta en 25 s, avisa y el interruptor vuelve a apagado (antes no había límite).
- Menú: la fila dice «Alertas».

**Qué NO toqué:** el servidor de avisos, el registro en la base (mismos campos) y el permiso que el navegador pide al primer toque.

**Verificación:** `guionAlerta` (nueva), las dos apps, claro y oscuro, y el repaso. Con dobles: falta probar un aviso real en un teléfono.

**Pendientes / notas:** punto de regreso `4d094ae`.

## 2026-12-28 — Viernes: la Virgen y Jesús llegan al encuentro a la misma hora

**Commit:** `42ac46b`

**Lo que dijo Javier (28-dic):** la Virgen no llega después; ella es quien espera, porque Jesús lleva un ritmo muy lento. Llegan a la Alcaldía a las 12:00.

**Qué estaba mal:** la lista de las cargadoras usaba los minutos por cambio de Jesús. Como ella hace 6 cambios más, su salida del encuentro quedaba a la 1:30 y la de él a las 12:36. Y en vivo la cuenta de ella acababa en el 44 de 50.

**Qué cambié** (solo Viernes y solo si la Virgen tiene ruta propia: `_vProp()`)
- Igual que Jesús hasta donde se separan (cambio 32, Ermita). De ahí el tiempo se reparte entre sus cambios para llegar cuando él llega; misma pausa, salen y terminan juntos (`_minDeV()`, `calcTime()`).
- En vivo, el cambio de ella sale del de Jesús por esa misma tabla (`_vDeJ()`, `_vDeJx()`, `_jDeV()`): tarjeta, lista, vibración, GPS, imagen en el mapa y registro del aviso. Si va atrás, la distancia se cierra antes del encuentro.
- Aviso con la app cerrada: el registro va sin `nGrp` y el servidor usa `allCambios` (no hizo falta desplegar).
- `getEstimate()`: la hora estimada en vivo cuenta la pausa del Viernes (también para los hombres) y, para las cargadoras de cualquier día, la distancia de la Virgen.
- Dato: `config/day3/mn` de 9 a 9.23 para que Jesús llegue a las 12:00 (con 9 llegaba a las 11:51).

**Qué NO toqué:** los otros días (salvo la distancia en la hora estimada), Santo Entierro, servidor, rutas.

**Verificación:** `guionEncuentro` (nueva), `guionListaVirgen` con las horas nuevas y el repaso.

**Pendientes / notas:** supuesto sin confirmar: ella va al paso de Jesús hasta la Ermita. Punto de regreso `28abb34` y `mn`=9.

## 2026-12-28 — Santo Entierro: un punto viejo del GPS oficial ya no mueve las imágenes

**Commit:** `143bafa`

**Qué encontré:** el botón «Procesión» parecía centrar mal a veces en Santo Entierro. El mapa sí centraba exacto: cada 10 segundos `fetchAHSECGPS()` ponía las imágenes en el último punto del GPS de la hermandad, aunque el aparato llevara meses quieto (ese GPS no trae la hora). El día de la procesión, con el aparato apagado, brincarían entre ese punto y donde van por la hora.

**Qué cambié**
- `_ahsecViva(tipo)` (nueva): el GPS oficial solo cuenta si este teléfono lo vio moverse hace menos de 2 minutos, y nunca en un ensayo privado. Sin eso no dibuja ni mueve la imagen, ni alimenta la cuenta de la Virgen.
- Cuando sí se mueve, manda él: la posición por la hora ya no lo contradice (`listenAnda()`).
- Al abrir la app con el GPS oficial en marcha, la imagen puede tardar unos 10 a 20 segundos en pasar al GPS (hacen falta dos lecturas); mientras, va por la hora.

**Qué NO toqué:** Jesús Nazareno, GPS de la aplicación del teléfono, cuentas, base de datos.

**Verificación:** `guionCentraMide` (antes, de 1 a 2 de cada 10 corridos, hasta 471 px; ahora 20 de 20 exactos), `guionGpsOficial` (nueva) y el repaso de GPS, mapa y ensayo.

**Pendientes / notas:** no se puede probar con el GPS oficial de verdad en marcha hasta que la hermandad lo encienda. Punto de regreso `caed27b`.

## 2026-12-28 — Hoja de abajo para la gente y «En vivo» corta también caminando

**Commit:** `c6846c7`

**Qué cambié** (pedidos de Javier con captura)
- **Mapa:** al tocar un punto o elegir una cargada (menú, «En vivo», lista del espectador) ya no sale el cuadro blanco: sale abajo una hoja como la del editor (`#verNav`, `_verPon()`), con lugar, calle, hora, ◀ ▶, «Cómo llegar», «Ver la calle» y ✕. El administrador tiene además «Editar este cambio». El punto queda a la vista, con aro amarillo; mientras tanto se guardan los botones del mapa (`body.viendo-punto`).
- En una cargada propia ◀ ▶ pasan a sus otras cargadas; en otro punto, al cambio de al lado. Con la foto de la calle abierta, la foto también pasa y el botón dice «Ver el mapa».
- `zoomTo()` abre el cambio exacto; antes abría el primer punto cercano, que podía ser otro donde el recorrido pasa dos veces.
- Abrir la hoja deja de seguir al anda (si no, el mapa se iba). Las andas y las referencias siguen con su ventanita.
- **«En vivo» caminando:** «Faltan N cambios» va en la esquina de la tarjeta (en ámbar con 3 o menos; reemplaza «PREPARATE» y «MUY PRONTO»). Se quitó «Posición estimada» (la pastilla dice «ESTIMADO»), «Última actualización», la calle entre paréntesis en «Va por» y el texto cortado de la fila chica. La próxima cargada no se repite en la lista. Tampoco se repite la hora en «Salida (5:00 p.m.)».

**Qué NO toqué:** cálculo de turnos y horas, GPS, base de datos, hoja del editor.

**Verificación:** `guionHojaVer` (nueva) y `guionSimple`, en las dos apps, cargador y cargadora, tema claro y oscuro, letra normal y grande.

**Pendientes / notas:** falta verla en un teléfono real. Punto de regreso `5be1b6d`.

## 2026-12-28 — «En vivo» más sencilla, sin datos repetidos

**Commit:** `13a99b5`

**Qué cambié** (pedido de Javier con captura)
- **Cabecera:** el administrador ve la misma línea que la gente («24 de marzo · Sale 3:00 PM · Grupo #5», con su color si es cargadora). Los minutos y la saca siguen en «Configuración». Los conectados pasan a la derecha de esa línea («👥 2»).
- **Próxima cargada:** se quitó «PRÓXIMA»; en su lugar van los días que faltan (antes, en otro renglón). «Mapa» va junto a la hora y lo que carga, junto al cambio. El color de la cargadora queda en la raya izquierda, sin marco completo. El día de la procesión siguen «MUY PRONTO» y «PREPARATE».
- **Antes de salir** (`body.antes-salida`, en `updateBanners()`): las dos andas van en una fila con «Saca #n»; sin «POR SALIR» ni «Esperando inicio». Al caminar vuelven las tarjetas completas.
- **Lista (menos texto, segundo pedido de Javier):** cada renglón lleva solo lugar y hora; la cargadora ve 👑 y el color del Santo como dibujo. La dirección y el número de cambio salen en la tarjeta y al tocar (mapa). Sin cargadas hechas no hay barra en 0% y la primera, que ya está en la tarjeta, no se repite: la lista se titula «Después» (`.en-tarjeta`).
- «Asienta el grupo #n» va debajo de la lista; se quitó «5×2 cambios» y el grupo repetido.

**Qué NO toqué:** cálculo de turnos y horas, GPS, base de datos, avisos.

**Verificación:** `guionSimple` (nueva), en las dos apps, cargador y cargadora, letra normal y grande, antes de salir y caminando; `guionMensaje`, `guionMenuSencillo`, `guionF`, `guionEnsayo`, `guionGpsVirgen`, `guionListaVirgen`.

**Pendientes / notas:** punto de regreso `2690274`.

## 2026-12-28 — «Ver la calle» sigue a las flechas y mira al punto

**Commit:** `b0dcdd3`

**Qué cambié**
- En el editor, con la foto de la calle abierta, ◀ ▶ (e «Ir a otro cambio») pasan también la foto (`openPointInfo()`). Tocando rápido vale solo la última (`_svPedido`).
- La cámara ya no abre siempre al norte: mira al punto; si la foto se tomó a menos de 3 m, mira hacia donde sigue la ruta (`_svMira()`). Flecha amarilla en el lugar del punto (`_svMarca`).
- La hoja avisa «Foto en el mismo punto» o «Foto a N m del punto» (más de 20 m).
- «Mover punto» cierra la foto y vuelve al mapa; al cerrarla, el mapa queda en ese cambio.
- Se reusa el mismo visor: Google cobra por visor creado.

**Verificación:** `guionCalle` (nueva) en las dos apps; `guionCerrar`, `guionHojaEditor`, `guionMapa3`.

**Pendientes / notas:** las fotos son de Google (casi todas de agosto de 2023) y algunas vienen inclinadas. Punto de regreso `22e6faa`.

## 2026-12-28 — La ventanita de un cambio se puede cerrar en tema oscuro y lleva a editar

**Commit:** `1883878`

**Qué cambié**
- En tema oscuro la ✕ de Google salía blanca sobre blanco y la calle casi no se leía (`app.css`). Como la ventanita esconde los botones del mapa, tampoco se llegaba a «Editar».
- Tocar el mapa cierra la ventanita.
- Administradores: botón «Editar este cambio» (`editarCambio()`) en la ventanita; abre la hoja del editor en ese cambio.

**Verificación:** `guionCerrar` (nueva), en las dos apps y los dos temas; `guionHojaEditor`, `guionMapa3`.

**Pendientes / notas:** punto de regreso `e7bb342`.

## 2026-12-28 — Los nombres de los lugares van arriba y hoja nueva para editar cada cambio

**Commit:** `4b7406e`

**Qué cambié**
- **Nombre primero, calle debajo** (`_displayRef()`, `_withStreet()`): manda el nombre fijado por un editor; si no, el que trae el punto; si no, el de la referencia que está a 25 m o menos (`_refEnElPunto()`). Los que no dicen qué lugar es («Poste», «Esquina», «Cruz calle», «Punto 5»: `_nombreSuelto()`) y las 48 referencias que solo describen una casa (`REF_DESCRIPTIVAS`, en `routes-data.js`) no suben: ahí la calle sigue arriba. Salida, Regreso y Cortesías quedan igual.
- **Hoja de abajo del editor** (`_edNavPon()`): reemplaza la ventanita y el navegador en modo editor. ◀ nombre ▶; tocar el nombre lo cambia; «Mover punto» y «Más opciones» (hora oficial, agregar, ver la calle, ir a otro cambio, eliminar). Aro amarillo en el punto; el mapa se acerca y lo deja a la vista. Va fija a la pantalla: antes quedaba detrás de las pestañas cuando el letrero de arriba crecía.
- **Cambiar nombre** (`renameChange()`): guardar sin cambios no escribe; la hora oficial del Santo Entierro se conserva.
- «Mover punto» se puede cancelar.
- **«Guardar y seguir»** (`_sinNombreSig()`, tercer botón de `_customDialog()`): guarda y abre el siguiente cambio sin nombre; vacío lo salta.
- «Editar» abre de una vez la hoja en el cambio en que va la procesión, con el mapa cerca.
- Lunes, cambio 7: «Selim» pasa a «Casa Blanca» (lo decidió Javier).

**Qué NO toqué:** la base de datos (ningún nombre se reescribió), GPS, avance, avisos. En «Ruta mujeres» la hoja no sale.

**Verificación** (390×844, las dos apps, con dobles): `guionHojaEditor` (nueva) 19 por día en Miércoles, Viernes y Santo Entierro, y el juego completo de repaso. `guionMapa3` se puso al día con la hoja. Corriendo tres filas a la vez fallaron por tiempo `guionMapaSigue`, `guionMensaje`, `guionD` y `guionG`; se repitieron solas.

**Pendientes / notas**
- Falla que va y viene, también en la versión anterior: en Santo Entierro el botón «Procesión» a veces no centra bien las dos andas (`guionMapa3`).
- Sin probar en un teléfono de verdad. Punto de regreso: `c12aa20`.

## 2026-12-27 — Mapa: centrar bien la procesión, información al tocar el anda, editor punto por punto y estado del GPS

**Commit:** `0349272`

**Qué cambié**
- **Botón «Procesión» (centrar):** `centrarProcesion()` y `_sigueAndaMueve()` usan `_vistaAndas()` y `_centroLibre()` (nuevas). El anda queda en medio de la parte libre del mapa (60 px más abajo, porque los botones tapan arriba). Si las dos andas van a 400 m o menos, se muestran las dos (a media distancia, acercamiento 17 o 16) y al seguir se mantienen las dos a la vista; si van lejos, solo la principal.
- **Tocar la imagen del anda** abre su ventanita (`andaInfo()`, `_andaLugar()`): nombre, grupo que carga, cambio «N de total», por dónde va y si la posición es «por GPS» o «estimada por la hora», con «Cómo llegar» y «Ver la calle». También en las andas del GPS oficial de Santo Entierro.
- **Editor del mapa:** navegador fijo abajo «◀ Cambio N de total ▶» (`_edNavPon()`, `edIr()`, `edIrA()` para ir a un número); entra en el cambio en que va la procesión. En la ventanita del punto: «Mover punto» (`moverPunto()`: se arrastra solo ese y al soltarlo se guarda) y «Agregar cambio después» (`agregarDespues()`: lo pone a media distancia del siguiente). Se quitaron de la ventanita «Anterior / Siguiente» (los reemplaza el navegador). «Herramientas» queda igual, plegado.
- **Ventanitas del mapa:** mientras hay una abierta se guardan los botones del mapa (`.map-wrap:has(.iw)` en `app.css`), que la tapaban y tapaban su ✕.
- **Administrador → GPS:** el renglón dice «Con señal: Jesús y Virgen» o «Sin señal» (`_gpsResumen()`), y la pantalla trae arriba el estado de cada anda con hace cuántos segundos llegó y la precisión (`_gpsEstado()`, `_gpsEstadoPon()`, se refresca cada 3 s). La posición calculada por la hora no cuenta como señal.
- **«Conectar aplicación» sin la aplicación instalada:** el enlace lleva `S.browser_fallback_url`; el teléfono vuelve a la app con `?gps=falta` y sale el aviso «Falta instalar la aplicación…» en vez de abrir la tienda.

**Verificación** (390×844, las dos apps, con dobles: nada escrito en la base)
- `guionMapa3` 21 + 5 por app, `guionGpsEstado` 8 por app, `guionMapaSigue` 36, `guionBuscar` 28, `guionGpsFila` 14 por app, `guionMenuSencillo` 78 por app, `guionF` 71, `guionG` 54, `guionEnsayo` 117, `guionGpsVirgen` 60 por app, `guionFiltroGps` 17 por app, `guionTresMejoras` 24 y 23, `guionNombres` 40, `guionMensaje` 29 por app, `guionChip` 9+1 por app, `guionC`, `guionD`: sin fallas.
- Puestas al día porque esperaban el centrado de antes: `guionMapaSigue`, `guionBuscar`, `guionGpsFila`.

**Pendientes / notas**
- Sin probar en un teléfono de verdad: el aviso «Falta instalar la aplicación» (hace falta un teléfono sin la APK) y el arrastre con el dedo de «Mover punto».
- «Mover punto» y «Agregar cambio después» no salen al editar la ruta de la Virgen («Ruta mujeres»): ahí sigue «Mover puntos» de Herramientas.
- `:has()` no existe en navegadores de antes de 2022: en esos los botones siguen tapando la ventanita, como antes.
- Punto de regreso: `9ce01dd`.

## 2026-12-27 — La gente ve la misma cuenta que el administrador (ajuste del reloj)

**Commit:** `48acca5`

**Qué cambié**
- `app.js`: `loadAutoState()` guarda el último ajuste del reloj que llegó de la base (`window._autoCfg`) y `_offsetDeBase()` (nueva) lo vuelve a poner en el teléfono de la gente al empezar `autoTimeStep()` y `forceAndaPosition()`. Antes, al arrancar la app se le borraba ese ajuste; si el teléfono del administrador se dormía más de 30 s, la gente saltaba a la cuenta sin ajuste (en el ensayo de hoy: cambio 84 en vez de 68) y volvía cuando el administrador regresaba: el banner cambiaba de grupo y de calle.

**Verificación**
- Como persona sin sesión dentro del ensayo compartido (390×844): antes «Cambio 84», después «Cambio 69», igual que el administrador (`guionBanner.js`, `guionBannerAdm.js`).
- Sin fallas: `guionEnsayo` 117, `guionGpsVirgen` 60 por app, `guionMenuSencillo` 78 por app, `guionF` 71, `guionG` 54.

**Pendientes / notas**
- Sin probar con dos teléfonos de verdad (uno de administrador que se duerme y otro de la gente).
- Punto de regreso: `c401e44`.

## 2026-12-27 — El anda ya no parpadea en el mapa de quien no es administrador

**Commit:** `5c775a0`

**Qué cambié**
- `app.js`, `_ponerAnda()`: el teléfono que no es de administrador ya no intenta escribir la posición calculada del anda en la base (la base lo rechazaba y, con cada rechazo, la imagen del anda se borraba y volvía a salir a los 3 segundos). Ahora la dibuja solo en su pantalla, igual que en el ensayo de un solo teléfono. Si llega un dato de la base (GPS o administrador), ese manda durante 20 s.

**Verificación**
- Entrando al ensayo compartido como persona sin sesión (390×844): antes, las imágenes de Jesús y la Virgen aparecían medio segundo y desaparecían; después, 75 s seguidos fijas y avanzando parejo (`guionParpadeo.js`).
- Sin fallas: `guionEnsayo` 117, `guionGpsVirgen` 60 por app, `guionFiltroGps` 17 por app, `guionMapaSigue` 36, `guionF` 71.

**Pendientes / notas**
- Sin probar con un administrador moviendo el anda al mismo tiempo que la gente mira.
- Punto de regreso: `bcfc5a8`.

## 2026-12-27 — Renglón «GPS» en «Administrador»: bajar la aplicación para el teléfono del anda

**Agente:** Claude (Claude Code)  **Commit:** `2c69686`  **Rama:** `claude/ensayo-cualquier-dia`

**Qué cambié:** Pedido de Javier: una aplicación Android opcional para que un teléfono haga de GPS del anda con la pantalla apagada, «que se baje desde la misma app». Regreso: `a1bfc7e`. No se borró ni se renombró ninguna función.

- Archivo nuevo `gps-procesion.apk` en la raíz (21 KB). Su código y el guion de armado están fuera de este repo, en `procesion-sonsonate-app\gps-android\` (la firma también; no se sube).
- Renglón «GPS» en «Administrador» (después de «Mensaje para todos») que abre la pantalla `#admVGps` con el enlace «Descargar aplicación» (`../gps-procesion.apk`). `_ADM_TIT`, `admVista()` y `_admInicioHtml()` en `app.js`; la pantalla en los dos `index.html`.
- `app.css`: `a.adm-link` y los renglones de «Administrador» un poco más bajos (60 px) para que los seis quepan sin bajar.
- La aplicación no pide contraseña: el botón «Conectar aplicación» (`gpsConectar()`, `_gpsEnlace()`) la abre en ese mismo teléfono ya con la sesión del editor. Escribe en los nodos `jesus` / `virgen`; no cambia reglas ni servidor.

**Verificación:** `node --check app.js` bien. A 390×844, las dos apps, sin escribir en la base: `guionGpsFila.js` (nueva) 11 comprobaciones en cada app, 0 fallas; `guionMenuSencillo.js` 78 en cada app; `guionMensaje.js` 29 en cada app; `guionF.js` 71. La APK arma y queda firmada (`apksigner verify`).

**Pendientes / notas:**
- **Probado en el teléfono de Javier (Xiaomi 15T, 27-dic noche):** «Conectar aplicación» abre la aplicación con la cuenta, sin contraseña; «Empezar» manda la ubicación (±1 a 2 m) al nodo `jesus`; con la pantalla apagada siguió mandando cada 12 s durante 2,5 minutos; «Parar» borra el nodo. La primera APK publicada (1.1) no mandaba: la clave de la app solo acepta pedidos con la página de la procesión como origen; la **1.2** ya lo indica (commit siguiente a este).
- Los botones «Anda Jesús / Anda Virgen» de «Opciones del mapa» siguen con su falla (no salen si la sesión se reconoce después de arrancar); no se tocaron.
- Respaldo en `procesion-sonsonate-app\referencias\filtro-gps-y-renglon-gps.patch`.

---

## 2026-12-27 — Filtro del GPS: el anda no se despega del recorrido ni da brincos

**Agente:** Claude (Claude Code)  **Commit:** `2c69686`  **Rama:** `claude/ensayo-cualquier-dia`

**Qué cambié:** Pedido de Javier («Dale»): que una lectura de GPS disparada no saque el anda del recorrido. Solo `app.js`. Regreso: `a1bfc7e`. No se borró ni se renombró ninguna función.

- Funciones nuevas `_gpsRuta()`, `_gpsProyecta()` y `_gpsFiltra()` (antes de `findNearestCambio`). Toda lectura de GPS de verdad (las que no traen `sim`) pasa por el filtro en `listenAnda`: se pega al recorrido cerca del cambio en que van; no se usa si cae a más de 60 m del recorrido, si es un brinco (más de 40 m + 3 m por segundo desde la última buena) o si retrocede más de 25 m; un pasito atrás deja el anda donde estaba. A los 2 minutos sin lectura buena, o al cambiar de día, se empieza de nuevo.
- Una lectura que no se usa deja el anda donde estaba, no mueve el cambio y **no cuenta como señal** (a los 2 minutos la app dice «Sin señal de GPS» y avanza por la hora).
- Ahora el anda se dibuja pegada al recorrido en **todos** los teléfonos; antes solo en los de administrador (la gente veía el punto crudo).
- La Virgen se compara con su propia ruta cuando la tiene (`positionsW`) y su cambio usa la lectura ya filtrada.
- El administrador sigue viendo el puntito amarillo de la lectura cruda, también cuando se rechaza.

**Verificación:** `node --check app.js` bien. A 390×844, las dos apps, con dobles (nada se escribió en la base): `guionFiltroGps.js` (nueva) 17 comprobaciones en cada app, 0 fallas; `guionGpsVirgen.js` 60 en cada app; `guionMenuSencillo.js` 78 en cada app; `guionMapaSigue.js` 36; `guionBuscar.js` 28; `guionEnsayo.js` 117; `guionF.js` 71. Tres pruebas viejas daban brincos de varias cuadras en un instante: ahora empiezan cada señal sin lectura anterior.

**Pendientes / notas:**
- Sin probar con un GPS de verdad caminando el recorrido. Los números (60 m, 40 m, 3 m/s, 25 m) son de partida y se afinan con esa prueba.
- Fuera del recorrido (por ejemplo probando desde una casa) el anda ya no se dibuja.
- Falla hallada, sin arreglar: `showUrnaButton()` solo corre al arrancar el mapa; si la sesión de administrador se reconoce después, «Anda Jesús» / «Anda Virgen» nunca salen en «Opciones del mapa». Propuesto a Javier: renglón «GPS de este teléfono» en «Administrador».
- Respaldo en `procesion-sonsonate-app\referencias\filtro-gps.patch`.

---

## 2026-12-27 — El letrero «Ensayo» ya no tapa el título y Santo Entierro ya no enseña «GPS oficial — inactivo»

**Agente:** Claude (Claude Code)  **Commit:** `c44d9b1`  **Rama:** `claude/ensayo-cualquier-dia`

**Qué cambié:** Dos arreglos que Javier pidió al ver su teléfono («Dale»). Regreso: `8df4b15`. No se borró ni se renombró ninguna función.

- **Letrero «Ensayo»:** con el ensayo encendido el cuerpo lleva la clase `en-ensayo` y la cabecera baja 30 px (`app.css`), así el letrero queda arriba del título y no encima. `_renderAppModeChip()` pone y quita la clase y respeta el borde de arriba del teléfono.
- **Santo Entierro:** `#ahsecStatus` («GPS oficial — Jesús inactivo · Virgen inactivo») ya no se enseña: perdió la clase `adminOnly` y queda escondido. Repetía con otras palabras lo que dice «Administrador» («Va con GPS» / «Sin señal de GPS»). `fetchAHSECGPS()` sigue leyendo el GPS de la hermandad igual.

**Verificación:** `node --check app.js` bien. A 390×844, las dos apps, sin escribir en la base: `guionChip.js` (nueva) 10 comprobaciones en cada app, 0 fallas (el letrero no toca el título ni los botones, también con letra grande; sin letrero del GPS oficial); `guionMenuSencillo.js` 78 en cada app; `guionEnsayo.js` 117.

**Pendientes / notas:**
- Sin probar en teléfono de verdad.
- Respaldo en `procesion-sonsonate-app\referencias\ensayo-y-gps-oficial.patch`.

---

## 2026-12-27 — «Mensaje para todos» pasa a «Administrador» y «En vivo» ya no repite el − y +

**Agente:** Claude (Claude Code)  **Commit:** `ecdc226`  **Rama:** `claude/ensayo-cualquier-dia`

**Qué cambié:** Dos cosas de la auditoría del menú que Javier aprobó preparar («Sí»). Regreso: `b3d4b7b`. En `app.js`, `app.css` y los dos `index.html`. No se borró ni se renombró ninguna función.

- **«En vivo» ya no trae «Carga: − #N +»** para el administrador: repetía el − y + de «Administrador» y salía aunque hubiera GPS. `advanceGrupo()` y `setGrupoManual()` siguen igual; el cambio se mueve desde «Administrador». Se quitaron las reglas `.si-admin` de `app.css`.
- **«Mensaje para todos» ya no ocupa la parte de arriba de la pantalla.** Ahora es un renglón de «Administrador» (después de «La Virgen») que dice «Sin mensaje puesto» o «Puesto: «…»» y abre su pantalla: dónde sale, el mensaje puesto, la caja, «Enviar» y «Quitar mensaje» (este solo si hay uno puesto). Los `id` `broadcastInput` y `broadcastMsg` se conservan, ahora dentro de `#admVMensaje`; `sendBroadcast()` y `clearBroadcast()` no cambian. El oyente de `broadcast` anota el texto en `window._msgTodos` para que el panel lo enseñe (`_admMsgPon()`), escapado con `_escapeHtml()`. Se quitaron las reglas `.admin-broadcast`.

**Verificación:** `node --check app.js` bien; `app.js` y los `index.html` siguen en CRLF. A 390×844, las dos apps, `HORA=14:15`, con dobles (nada se escribió en la base): `guionMensaje.js` (nueva) 29 comprobaciones en cada app, 0 fallas; `guionMenuSencillo.js` (puesta al día: 5 renglones) 78 en cada app; `guionF.js` 71 (incluye que el mensaje pregunta antes de mandarse); `guionG.js` 54; `guionGpsVirgen.js` 60 en cada app; `guionEnsayo.js` 117; `guionNombres.js` 40; `guionB.js` sin errores; `guionC.js` y `guionD.js` «todo como se esperaba».

**Pendientes / notas:**
- Sin señal de GPS, corregir el cambio pide ahora abrir el menú y «Administrador» (antes el − y + estaba a la mano en «En vivo»). Dicho a Javier.
- Sin probar: teléfono de verdad y cuenta real de administrador.
- `guionE.js` (auditoría vieja de los encargados) todavía busca la caja del mensaje en la pantalla; no se puso al día.
- Respaldos en `procesion-sonsonate-app\referencias`: `mensaje-en-administrador.patch` y la copia `base-antes-mensaje\`.

---

## 2026-12-27 — Menú sencillo: ventana «Administrador» aparte, solo «Va con GPS» o «Sin señal de GPS», y botón «Procesión» en el mapa

**Agente:** Claude (Claude Code)  **Commit:** `73033a9`  **Rama:** `claude/ensayo-cualquier-dia`

**Qué cambié:** Javier: «yo lo siento muy complicado»; «para mí sería va con GPS o sin señal de GPS, esas son las dos opciones nada más»; lo que se mueva a mano se refleja a todos. Y para el mapa: «un botón de centrar la procesión en lugar de todo eso». Regreso: `e53857e`. En `app.js`, `app.css` y los dos `index.html`. No se borró ni se renombró ninguna función.

**1. «Configuración» queda solo con lo de cada quien.** Grupo (y color, solo cargadoras), apariencia, tamaño de letra y un renglón «Actualizar la app» (antes guardado en «Avanzado»). Cabe en una pantalla.

**2. Ventana nueva «Administrador»** (primer renglón del menú, solo para administradores; `openAdmin()`, `closeAdmin()`, `admVista()`). Arriba va lo único que se usa en plena procesión y lo demás son renglones que abren cada uno su pantalla, con flecha para volver:

| Pantalla | Qué trae |
|---|---|
| Principal | Cambio en que van, «Va con GPS» o «Sin señal de GPS», − y +, Pausar / Continuar |
| Antes de salir | Grupo que saca, minutos por cambio, cantidad de grupos, fecha, hora y cortesías (lo mismo de antes) |
| La Virgen | Si va con GPS o sin señal, cambios atrás de Jesús, cuadra larga / corta, sus minutos |
| Ensayo | Tipo de ensayo (Privado / Compartido), «Empieza en» y «Empezar ensayo»; encendido, solo cómo salir |
| Últimos cambios | Registro de ajustes de los administradores |
| Editores | Solo el administrador principal |

**3. Solo dos estados de GPS, sin interruptores.**
- Con señal: dice «📡 Va con GPS», el cambio avanza solo y − y + quedan guardados en «Mover a mano» (abierto, el botón dice «Ocultar»).
- Sin señal: dice «Sin señal de GPS · avanza por la hora» y − y + van a la vista. Lo que se mueve a mano se manda a la base y les llega a todos (igual que antes).
- Ya no hay botón «Seguir el GPS del anda»: viene encendido (`autoAdvanceGPS` ahora sale de `localStorage.gpsNoSeguir!=='1'`; la llave vieja ya no se lee). `toggleAutoGPS()` sigue existiendo, sin botón.
- Ya no hay botón «Reloj automático» ni atrasar / adelantar / hora exacta: el reloj se enciende solo (`startAutoIfNeeded()` cada 60 s en el teléfono de un administrador). `toggleAutoTime()`, `adjustAutoTime()` y `syncAutoToRealTime()` siguen existiendo, sin botón.
- Dos seguros nuevos, porque el GPS ya no se puede apagar a mano: el GPS solo mueve el cambio el día de la procesión o en ensayo (`_esHoyLaProcesion()`), y en el Santo Entierro el GPS oficial de la hermandad solo cuenta si se movió hace menos de 2 minutos (antes un punto viejo guardado a menos de 80 m de la ruta podía fijar el cambio).

**4. El menú ya no se cierra ni se desarma solo.**
- El aviso de versión nueva no se aplica mientras hay un menú abierto (`_menuAbierto()`).
- Jalar hacia abajo dentro de un menú ya no arma «Suelte para refrescar».
- Con una lista abierta el panel no se rearma (se pinta al soltarla) y «Últimos cambios» ya no se borra con cada dato en vivo.

**5. Ensayo más claro.** Javier corrigió las palabras tres veces el mismo día: sin primera persona («Solo yo»), sin frases armadas («Quien reciba el enlace», «Entrar a ese ensayo») y sin preguntas («¿Quién lo ve?»). Quedó el rótulo «Tipo de ensayo» con «Privado» (solo se ve en este teléfono) y «Compartido» (lo ven los demás administradores y quien abra el enlace), «Empieza en» y «Empezar ensayo». Si otro administrador tiene uno compartido: «Entrar al ensayo». Encendido: «Apagar el ensayo», o «Compartir enlace», «Salir del ensayo» y «Terminar para todos». Al empezar o entrar, un aviso corto dice que es un ensayo y dónde se mueve.

**6. Mapa: botón «Procesión»** en lugar de la lista «Buscar» (`centrarProcesion()`): lleva a donde va el anda y la sigue; dice «Siguiendo» mientras la sigue. `irEnMapa()` y `buscarAnda()` siguen existiendo.

**Verificación:** `node --check app.js` bien; `app.js` y los `index.html` siguen en CRLF. A 390×844, las dos apps, `HORA=14:15`, con dobles (nada se escribió en la base): `guionMenuSencillo.js` (nueva) 78 comprobaciones en cada app, 0 fallas; `guionGpsVirgen.js` (puesta al día) 60 en cada app; `guionEnsayo.js` 117; `guionEnsayoComp.js` 62 (con base de mentira); `guionF.js` 71; `guionG.js` 54; `guionCantGrupos.js` 42 y 8; `guionNombres.js` 40. Antes del último cambio de palabras del Ensayo (no las tocan): `guionBuscar.js` 28, `guionMapaSigue.js` 36, `guionTresMejoras.js` 24 y 23, `guionListaVirgen.js` 45 y 2, `guionB.js` sin errores, `guionC.js` y `guionD.js` «todo como se esperaba». Las pruebas viejas que leían el panel dentro de «Configuración» se pusieron al día; `guionManualEscondido.js` y `guionAuditCfg.js` quedan retiradas (las reemplaza `guionMenuSencillo.js`).

**Pendientes / notas:**
- Sin probar: teléfono de verdad, GPS de verdad, cuenta real de administrador, y el aviso de versión nueva funcionando (solo se probó que detecta un menú abierto).
- Si algún día un GPS manda mal, hoy no hay botón para apagarlo: se corrige con «Mover a mano». Cuando exista el aparato conviene un apagado compartido en la base (hay que diseñarlo con el «puente»).
- En «En vivo» el administrador sigue viendo «Carga: − #N +», que repite el − y + de «Administrador», y la caja «Mensaje para todos…» ocupa la parte de arriba todo el tiempo. Propuesto a Javier, sin tocar.
- Funciones que quedaron sin botón (no se borran): `toggleAutoTime`, `adjustAutoTime`, `syncAutoToRealTime`, `toggleAutoGPS`, `toggleAjustesVirgen`, `toggleAdvanced`, `renderAdvancedBody`, `_gpsSenalTxt`, `_gpsSenalVTxt`.
- Respaldos en la carpeta `procesion-sonsonate-app\referencias`: `boton-procesion.patch` (solo el botón), `menu-sencillo-y-procesion.patch` (todo junto) y la copia `base-antes-menu-sencillo\` (con el botón y antes del menú).

---

## 2026-12-27 — Nombres cortos, trato de usted y botones sin primera persona

**Agente:** Claude (Claude Code)  **Commit:** `c9a39a8`  **Rama:** `claude/ensayo-cualquier-dia`

**Qué cambié:** Dos pedidos de Javier sobre los textos. Solo textos visibles; ninguna función ni `id` cambia. Regreso: `0b1afbe`. En `app.js` y en los dos `index.html`.

**1. Nombres cortos.** Javier: «esos nombres tan obvios como “cómo llegar a pie” son demasiados». Regla: nombres cortos, como uno los dice, sin paréntesis ni aclaraciones.

| Antes | Ahora |
|---|---|
| Cómo llegar a pie | Cómo llegar |
| Ver la calle (Street View) | Ver la calle |
| ✕ Cerrar Street View | ✕ Cerrar |
| Buscar en el mapa | Buscar |
| Dejar de seguir el anda | Dejar de seguir |
| Solo quiero seguir la procesión | Espectador |
| Alerta para mi cargada (app abierta) | Alerta de cargada |
| Avisar con anticipación | Avisar antes |
| ⏸ Pausar la procesión | ⏸ Pausar |
| ▶ Continuar la procesión | ▶ Continuar |
| Abrir el control manual | Control manual |
| Volver a la hora exacta | Hora exacta |
| Compartir el enlace del ensayo | Compartir enlace |
| Terminar el ensayo para todos | Terminar ensayo |
| Otros teléfonos también | Varios teléfonos |

Las preguntas de confirmación («¿Pausar la procesión?», «¿Terminar el ensayo para todos?») se quedan largas a propósito: ahí sí hace falta la explicación.

**2. De usted y sin primera persona.** Javier: «no me gusta que te hable de vos, como que fuera una primera persona». La app le habla de usted a la gente y los botones van neutros, sin «soy / mi / mis». **Las oraciones y meditaciones (vía crucis, siete palabras, jaculatorias) no se tocan:** Javier confirmó que así están bien.

| Antes | Ahora |
|---|---|
| Soy espectador | Espectador |
| Mi grupo (opción de «Vigilar grupo») | Grupo elegido |
| Cambiar mi grupo | Cambiar grupo |
| Mis cargadas | Cargadas |
| Solo mis cargadas | Solo cargadas del grupo |
| Mi ubicación | Ubicación |
| Tu grupo / Tu color (Configuración) | Grupo / Color |
| ¿Qué cargás? · ¿Tu color? · ¿Tu grupo? | ¿Qué carga? · ¿Qué color? · ¿Qué grupo? |
| Tu próxima cargada | Próxima cargada |
| Tu cargada · Es tu turno | Su cargada · Es su turno |

- Mensajes (unos 60 textos): los verbos pasan de vos a usted. «Elegí tu grupo para ver tus cargadas» → «Elija su grupo para ver sus cargadas»; «Revisá tu internet» → «Revise su internet»; «Tocá…» → «Toque…»; «lo que toqués» → «lo que toque»; «¡Prepárate!» → «¡Prepárese!».
- Donde se pudo quedó impersonal: «Tu navegador no soporta…» → «Este navegador no soporta…»; «Te avisamos cuando tu grupo…» → «La app le avisa cuando su grupo…»; «mandámelo por WhatsApp» → «envíelo por WhatsApp»; «lo corregís con − y +» → «se corrige con − y +».
- El `aria-label` del buscador pasó a «Buscar en el mapa: las andas y las cargadas del grupo».
- La lista completa, texto por texto, está en el respaldo `referencias\usted-sin-primera-persona.patch` (carpeta `procesion-sonsonate-app`).

**Verificación:** `node --check app.js` bien. Repaso del código: fuera de las oraciones no queda ningún verbo de vos ni «tu / mi / mis» en los textos. A 390×844, las dos apps, `HORA=14:15`: `guionNombres.js` (ampliada) 40 comprobaciones, 0 fallas; `guionMapaSigue.js` 36; `guionBuscar.js` 25; `guionEnsayo.js` 111; `guionEnsayoComp.js` 62; `guionG.js` 54; `guionGpsVirgen.js` 65 y 65; `guionManualEscondido.js` 50 y 50; `guionF.js` 69; `guionCantGrupos.js` 42 y 8; `guionListaVirgen.js` 45 y 2; `guionTresMejoras.js` 24 y 23; `guionC.js` y `guionD.js` «todo como se esperaba»; `guionB.js` y `guionSeSale2.js` leen bien «Próxima cargada» y «Cargadas». Las pruebas que buscaban los textos viejos se pusieron al día. Capturas vistas: entrada, «En vivo», mapa y alertas de Nazareno.

**Pendientes / notas:**
- Los avisos que manda el servidor con la app cerrada siguen diciendo «¡Preparate!» y «¡Tu grupo carga AHORA!» (`functions/avisos.js`, en la carpeta `procesion-sonsonate-app`). Cambiarlos pide subir ese programa al servidor, con el «dale» de Javier.
- Bajo el botón «Espectador» queda el texto «Modo espectador · sin grupo» (algo repetido).
- Quedan largos y sin tocar: «Salir del ensayo · solo este teléfono», «Ver los últimos cambios», «Quitar la última hora anotada», «Borrar las horas anotadas», «Control manual · solo si falla el GPS».
- Nombres que pueden sonar raros y Javier no ha decidido: «Mapa libre», «Ver: todo», «Vigilar grupo», «Cambio (H)», «Cambio (M)».

---

## 2026-12-27 — «Cómo llegar a pie» con Google Maps

**Agente:** Claude (Claude Code)  **Commit:** `fea14e6`  **Rama:** `claude/ensayo-cualquier-dia`

**Qué cambié:** Javier: «¿no era mejor con Maps, porque la mayoría anda a pie?». Waze solo sirve para manejar. Regreso: `81d3957`. Solo `app.js`.

- El botón de la ventanita de un cambio ahora dice «Cómo llegar a pie» (antes «Cómo llegar (Waze)») y abre Google Maps con la ruta caminando hasta ese punto (`…/maps/dir/?api=1&destination=lat,lng&travelmode=walking`). La función sigue llamándose `comoLlegar(lat,lng)`.

**Verificación:** `node --check app.js` bien. A 390×844, las dos apps, `HORA=14:15`: `guionMapaSigue.js` (puesta al día) 36 comprobaciones, 0 fallas; `guionBuscar.js` 25.

**Pendientes / notas:**
- No probado en un teléfono de verdad (que abra la app de Google Maps ya en modo a pie).

---

## 2026-12-27 — El guardián ya no se queda esperando con señal mala

**Agente:** Claude (Claude Code)  **Commit:** `65b1bf2`  **Rama:** `claude/ensayo-cualquier-dia`

**Qué cambié:** Javier preguntó si la app funciona sin señal. Probado sobre la app publicada (`pruebaSinSenal.js`): sin internet abre en 1 s con las cargadas y sus horas (el mapa no carga); pero con señal a medias (el teléfono conecta y nada contesta) tardó 28 s en abrir, porque el guardián iba «primero internet» sin límite de espera. Regreso: `d0ea703`. Solo `firebase-messaging-sw.js`.

- `redConLimite(event)`: la página, `app.js`, `app.css` y `routes-data.js` siguen yendo «primero internet», pero si en 3 s (`ESPERA_RED_MS`) no hay respuesta y existe copia guardada, se entrega la copia. Lo de internet sigue por detrás (`event.waitUntil`) y deja guardada la versión nueva para la próxima vez.
- Tras un tropiezo, durante 20 s (`RED_LENTA_MS`) las demás piezas salen de la copia sin esperar: así no se suman 3 s por archivo ni se mezclan versiones. En cuanto internet contesta, se vuelve a lo normal.
- Sin copia guardada (primera visita) se espera a internet, como antes. Imágenes y manifiestos, sin cambios. `CACHE_NAME` no se tocó (no se reemplazó ninguna imagen).

**Verificación:** `node --check firebase-messaging-sw.js` bien. `pruebaGuardian.js` (nueva): sirve la copia de prueba desde la computadora con el guardián de verdad encendido y cuelga, atrasa o corta la conexión. Tiempo hasta que la app sirve:

| Situación | Guardián publicado | Guardián nuevo |
|---|---|---|
| Señal colgada (nada contesta) | no abrió en 40 s | 3.4 s |
| Señal lenta (contesta a los 6 s) y hay versión nueva | 12.2 s | 3.4 s con la guardada; la nueva queda para la próxima |
| Buena señal y hay versión nueva | 0.36 s, se ve la nueva | igual |
| Sin internet | 0.36 s | igual |

El guardián nuevo se midió en las dos apps (mismos tiempos); el publicado, solo en Nazareno. Las pruebas generales (`cdp-prueba.js`) apagan el guardián, así que este cambio no las toca.

Un primer intento tenía un error: a los 3 s de cualquier carga marcaba «señal lenta» aunque internet ya hubiera contestado. Se notó en la prueba (abría en 0.36 s con la señal colgada, sin esperar los 3 s) y se corrigió con la marca `contesto`.

**Pendientes / notas:**
- No probado en un teléfono de verdad ni con la red de una multitud.
- Con señal lenta justo después de publicar algo, en esa carga puede llegar la página nueva con el programa guardado (o al revés); la siguiente ya queda pareja. Antes también pasaba si internet se caía a media carga.
- Al publicarlo, cada teléfono recibe el guardián nuevo solo la próxima vez que abra la app, sin recargar (`skipWaiting` + `clients.claim`).

---

## 2026-12-27 — Mapa: seguir al anda y «Cómo llegar»

**Agente:** Claude (Claude Code)  **Commit:** `30682bf`  **Rama:** `claude/ensayo-cualquier-dia`

**Qué cambié:** dos de las mejoras del mapa que Javier dio por válidas el 27-dic. Regreso: `18b9db2`. Solo `app.js` (compartido por las dos apps).

- **Seguir al anda.** Al escoger un anda en «Buscar en el mapa», el mapa va a ella y la sigue: el botón pasa a decir «Siguiendo el anda» y la lista ofrece arriba «Dejar de seguir el anda». Deja de seguirla sola si se mueve el mapa con el dedo (`dragstart`) o si se escoge una cargada. `_sigueAnda`, `_sigueAndaPon(tipo)`, `_sigueAndaMueve(tipo,ll)`; se llama desde `smoothMove` y desde los dos `setPosition` del GPS oficial. No guarda nada: al recargar empieza apagado.
- **«Cómo llegar (Waze)».** Botón nuevo en la ventanita de un cambio (`openPointInfo`), arriba de «Ver la calle (Street View)»; abre Waze con la ruta hasta ese punto (`comoLlegar(lat,lng)`). En modo editor no sale.
- Sin estilos nuevos: usa `.iw-btn` y el botón `.map-ir` que ya estaban.

**Verificación:** `node --check app.js` bien. A 390×844, las dos apps, `HORA=14:15`: `guionMapaSigue.js` (nueva) 36 comprobaciones, 0 fallas; `guionBuscar.js` 25; `guionEnsayo.js` 111; `guionEnsayoComp.js` 62; `guionTresMejoras.js` 24 y 23; `guionGpsVirgen.js` 65 y 65; `guionManualEscondido.js` 50 y 50 (en Santo Entierro una comprobación, «el + sí mueve el cambio», falló la primera vez y pasó al repetirla; es del panel del administrador, que este cambio no toca); `guionG.js` 54; `guionF.js` 69; `guionCantGrupos.js` 42 y 8; `guionListaVirgen.js` 45 y 2; `guionD.js` bien; 0 navegadores de prueba abiertos. Capturas `caps\sig-*`.

**Pendientes / notas:**
- No probado en un teléfono de verdad (que Waze abra la app instalada) ni con un GPS real moviendo el anda.
- Faltan de la misma lista: lo ya caminado apagado, escoger otro grupo en el buscador y el croquis de respaldo sin señal.

---

## 2026-12-27 — Ensayo con otros teléfonos

**Agente:** Claude (Claude Code)  **Commit:** `3a16454`  **Rama:** `claude/ensayo-cualquier-dia`

**Qué cambié:** Javier: «el ensayo entre varios teléfonos sería lo ideal», y que el ensayo pruebe «el mismo código original del que va a funcionar dentro de la Semana Santa», con GPS o con los botones manuales. Regreso: `761a4a2`. En `app.js` y `app.css`.

- **Mismo código, otro rincón.** `_dbref` es la única puerta a la base. En ensayo con otros teléfonos (`window._ensComp`, marca `ensayoComp_v1`), lo «en vivo» (`grupoActual`, `jesus`, `virgen`, `broadcast`, `config/pausa`, `config/auto`, `config/registro`) se lee y se escribe en `ensayo/<la misma ruta>` (`_ensayoRuta`). Lo demás (rutas, cantidad de grupos, horas, administradores) se lee de verdad y sigue sin escribirse. El avance, la pausa, el reloj compartido entre administradores, el GPS desde un teléfono y las andas pasan por las mismas funciones que el día de la procesión.
- **Ficha del ensayo** `ensayo/estado` = `{id, dia, desde, adel}`, sin nombres ni correos. Empezarlo deja el rincón limpio (`ensayoEmpezarComp`); terminarlo para todos lo borra (`ensayoTerminar`, que pregunta antes).
- **Quién entra:** a los administradores les sale en su panel «Hay un ensayo con otros teléfonos en marcha» y «Entrar al ensayo»; cualquier otra persona entra abriendo el enlace del ensayo (`…/?ensayo=1`, botón «Compartir el enlace del ensayo»). Quien no entra no ve nada distinto ni escucha ese rincón. `_ensayoVigilar`, `_ensayoEntrar`, `ensayoSalir`, `_ensayoVale` (12 horas; Nazareno días 0 a 3, Santo Entierro día 4).
- **Panel:** el apartado se llama «Probar la app»; selector nuevo «¿Quién lo ve?» («Solo este teléfono» / «Otros teléfonos también»); el botón «Practicar sin afectar a nadie (ensayo)» ahora dice «Empezar el ensayo». Dentro del ensayo compartido: «Salir del ensayo · solo este teléfono», «Compartir el enlace del ensayo» y «Terminar el ensayo para todos».
- Las escuchas que el ensayo de un teléfono apaga (`if(_isolated()) return;`) ahora preguntan `_ensayoSolo()`: en el compartido sí oyen. `_ponerAnda` y `loadAutoState`, igual. El ensayo de un teléfono no cambia.
- `.ens-aviso`: aviso corto abajo («El ensayo terminó.», «No hay ningún ensayo en marcha.»).

**Verificación:** `node --check app.js`, finales de línea parejos. A 390×844, con `HORA=14:15`; nada se escribió en la base.
- `guionEnsayoComp.js` (nuevo) con `base-falsa.js` (nuevo: el rincón `ensayo/` vive en el navegador y toda escritura a la base de verdad queda atajada y contada): 62 comprobaciones, 0 fallas. Empezar, reloj, a mano, pausa y panel; otro teléfono entra con el enlace y ve el avance, el anda y la pausa sin escribir nada; terminar para todos; enlace sin ensayo; aviso al administrador (no ofrece uno vencido ni uno de la otra procesión); Santo Entierro.
- `cdp-prueba.js`: `st.antes`, `st.transforma` y `st.relojFijo` (opcionales; las demás pruebas corren igual).
- Repasos: `guionEnsayo.js` 111, `guionBuscar.js` 25, `guionGpsVirgen.js` 65 y 65, `guionManualEscondido.js` 50 y 50, `guionG.js` 54, `guionF.js` 69 (puesto al día el nombre del botón), `guionCantGrupos.js` 42 y 8, `guionListaVirgen.js` 45 y 2, `guionD.js`, `guionTresMejoras.js` 23 y 24. Todo bien.
- Capturas vistas: `caps\comp-jn-selector.png`, `caps\comp-jn-panel.png`, `caps\comp-jn-otro-telefono.png`.

**Pendiente / ojo:**
- **El permiso ya está en la base** (27-dic, con el «dale» de Javier): regla `ensayo` (`.read: true`; `.write` con la misma condición de administrador que `grupoActual`) en `database.rules.json` del proyecto `procesion-sonsonate-app`, subida con `firebase deploy --only database`. Copia de las reglas de antes en `respaldos\reglas-en-vivo-2026-12-27-antes-ensayo.json`. Regreso: quitar ese bloque y volver a subir. Comprobado: `ensayo/estado` se lee sin sesión y la raíz sigue negada.
- **Prueba de verdad** (27-dic, con el «dale» de Javier; `guionEnsayoCompVivo.js`, sobre la app publicada y la base real, escribiendo solo en `ensayo/` desde la consola de Firebase como administrador): 17 comprobaciones, 0 fallas. Un navegador sin sesión abre el enlace, entra, ve el avance y el anda que pone el administrador, la base le niega escribir (`PERMISSION_DENIED`), sale solo al terminarlo; lo de verdad (`grupoActual`, `jesus`, pausa) quedó igual y el rincón vacío. Respaldo completo de la base antes: `respaldos\base-completa-2026-12-27-antes-ensayo-compartido.json`. En vivo, además: `guionEnsayo.js` 111 y `guionBuscar.js` 25.
- Falta probarlo con una sesión real de administrador en un teléfono (empezar el ensayo desde el panel) y entre dos teléfonos de verdad.
- Ningún ensayo prueba los avisos con la app cerrada (el servidor mira solo lo de verdad) ni un rastreador GPS que no sea un teléfono (escribiría en `jesus` de verdad).
- El ensayo rápido (acelerar el reloj) no se hizo: va en contra de probar el mismo código de producción.

---

## 2026-12-27 — Ensayo que sirve cualquier día y buscador en el mapa

**Agente:** Claude (Claude Code)  **Commit:** `2702afe`  **Rama:** `claude/ensayo-cualquier-dia`

**Qué cambié:** dos pedidos de Javier. Regreso: `b04b46a`.

**1. El modo de ensayo sirve cualquier día** («para probar la aplicación un día con el GPS incluido, o si no de la forma manual»; «que se active en una hora específica simulada o que va a empezar la procesión el lunes en ese momento»; «le podemos poner un selector para elegir también»). En `app.js`.
- Antes no servía fuera de Semana Santa: la app daba por viejo todo cambio marcado más de 18 h antes de la salida (fecha del año que viene) y lo volvía a «por salir»; el reloj antes de la hora ponía 0; y las andas no se veían porque en ensayo no se escribe en la base.
- Ahora, al encender el ensayo se guarda el día que se está viendo (`ensayoDia_v1`) y la hora simulada escogida (`ensayoAdel_v1`, minutos de camino). Mientras dura, ese día lleva en memoria la fecha de hoy y una hora de salida corrida para que «ahora» sea esa hora simulada (`_ensayoPoner`, `_ensayoSalida`, `_ensayoAqui`, `window._ensayoReal`). La app se porta como el día de la procesión: «Procesión en vivo», reloj automático que arranca solo, + y − a mano, y avance por GPS con «Seguir el GPS» en Sí.
- **Selector «Hora simulada con que arranca»** junto al botón del ensayo (`#ensHora`): «La salida» o cada media hora del recorrido.
- **Las andas se ven en el teléfono** (`_ponerAnda`, `_andaBaseT`): en ensayo la posición del reloj o del GPS del propio teléfono se le da directo al mapa; si está llegando una de verdad desde la base, se respeta esa.
- **Nada del ensayo se guarda como real:** lo que se guarda en el teléfono lleva la fecha y la hora de verdad (`_ensayoGuardar` en `saveAll`); la base no le cambia al ensayo la hora, la fecha ni el reloj (`config/dayN`, `config/dates`, `config/auto`); al apagarlo se borran las claves del ensayo y el avance local. La página que se abrió en ensayo sigue aislada hasta recargar aunque venza (`_isolated`), y se recarga sola al vencer.
- `parseTimeStr`: la hora «00:xx» se leía como las 3 p. m. (`||15`); ahora las 12 a. m. valen. Solo se notaba al ensayar pasada la medianoche.
- `toggleEnsayoMode`, `_esHoyLaProcesion`, `startAutoIfNeeded`, `_anchorStale`, `_daysToProcession`, `forceAndaPosition`: en ensayo cuentan el día ensayado como hoy. Fuera de ensayo no cambia nada.

**2. Buscador en el mapa** («un selector de cambios de mi grupo o uno que encuentre a la anda, todo en el mapa»). `app.js`, `app.css` y los dos `index.html`.
- Botón nuevo «Buscar en el mapa» bajo «Mi ubicación» (`#mapIr`: un `select` invisible sobre el botón, para que salga la lista del teléfono). Trae «¿Dónde va el anda?» (Jesús Nazareno y María Santísima; en Santo Entierro, Santo Entierro y Virgen Dolorosa; apagadas y con «aún no va en camino» si no están en el mapa) y «Mis cargadas · grupo N» (número, hora y lugar de cada una).
- `_irLlenar()` arma la lista (al tocar y al recalcular); `irEnMapa(sel)` lleva el mapa al anda o abre la ventanita de esa cargada, acerca a 17 y baja el mapa lo necesario para que los botones no tapen la ventanita.

**No va en este cambio:** los listados 2026 de la Hermandad como «registro anterior» (Menú → «Listados 2026», 36 hojas) se armaron en la copia de prueba y se dejaron fuera antes de publicar. Javier: «era una idea solo para ver cómo quedaba». El trabajo queda guardado fuera del repositorio.

**Verificación:** `node --check app.js`, finales de línea parejos. A 390×844, las dos apps; nada se escribió en la base.
- `guionEnsayo.js` (nuevo): 111 comprobaciones, 0 fallas, encendiéndolo a medianoche y a las 2 p. m.; Lunes desde la salida, Viernes como si llevara una hora, y Santo Entierro.
- `guionBuscar.js` (nuevo): 25 comprobaciones, 0 fallas (el buscador en las dos apps, y que no quede nada de los listados).
- Capturas vistas: `caps\ens-jn-selector.png`, `caps\bl-jn-buscador.png`.
- Repasos (con `HORA=14:15`): `guionGpsVirgen.js` 65 y 65, `guionManualEscondido.js` 50 y 50, `guionG.js` 54, `guionF.js` 69, `guionCantGrupos.js` 42 y 8, `guionListaVirgen.js` 45 y 2, `guionD.js`, `guionTresMejoras.js` 23 y 24. Todo bien.

**Pendiente / ojo:**
- El panel del administrador cambia en el pie (rótulo «Ensayo» y el selector de hora): su huella ya no es la publicada, a propósito.
- Las pruebas generales fallan si se corren entre las 12 y las 5 a. m. (la app cuenta ese rato como el día anterior y los guiones ponen la fecha de hoy): correrlas con `HORA=14:00`.
- Sin probar en teléfono real ni con un GPS de verdad.

---

## 2026-12-26 — GPS primero: la Virgen avanza con su GPS y la posición del reloj va marcada como simulada

**Agente:** Claude (Claude Code)  **Commit:** `adc0cba`  **Rama:** `claude/gps-virgen-contingencia`

**Qué cambié:** Javier: lo primordial este año es el GPS; «la Virgen iría por GPS y lo manual de la Virgen iría aparte». Todo en `app.js`.

- **La posición que calcula el reloj va marcada (`sim:1`).** Las seis escrituras de `forceAndaPosition` y `autoTimeStep` a `jesus` y `virgen`. `listenAnda` solo toma como GPS lo que no viene marcado. Corrige un defecto del panel publicado en `c574bc5`: decía «Llega la señal del GPS del anda» cuando lo que llegaba era la posición del reloj (de otro teléfono o del mismo), y guardaba lo manual sin haber GPS.
- **La Virgen avanza con su propio GPS.** `findNearestCambioV`, `_virgenPorGps`, `_gpsVViva`, `_cambioVirgenAhora` (nuevas) y un bloque para `tipo==='virgen'` en `listenAnda`. Igual que Jesús: punto de cambio más cercano de su ruta (la propia del Viernes si la hay), a 50 m o menos, solo hacia adelante, con 3 lecturas seguidas. La app sigue guardando «cuántos cambios va atrás de Jesús»: lo que mueve el GPS es ese número, y se escribe solo ese dato (`grupoActual/dayN/desfase`) para no pisar el cambio de Jesús. Mientras su GPS llega, el avance de Jesús por GPS no la arrastra. `changeDesfase` ahora delega en `_ponerDesfase(d,porGps)`; a mano hace lo mismo que antes. Lo que mueve el GPS no se anota en el registro de administradores.
- **Panel «Durante la procesión» con el ajuste en Sí:** el cambio y el grupo, sin tocar; si llega la señal del anda; «La Virgen: va N cambios atrás de Jesús» y si llega su señal. Abajo, dos apartados cerrados: «Ajustes a mano de la Virgen» (`toggleAjustesVirgen`, `#admVirgen`, nuevos: distancia, cuadra larga / corta, minutos) y «Control manual · solo si falla el GPS» (`toggleManual`, `#admManual`, igual que estaba publicado: − y +, escribir el cambio, reloj). Antes los ajustes de la Virgen estaban a la vista.
- **Santo Entierro.** Allí el cambio lo mueve el GPS oficial de la hermandad (bloque AHSEC), por otro camino. Ahora ese GPS cuenta como señal en el panel si este teléfono lo vio moverse en los últimos 2 minutos (`window._ahsecJMov`); antes el panel decía «sin señal» aunque ese GPS estuviera moviendo el cambio.
- **Sin plan de contingencia.** Se armó en la copia de prueba como un modo y se quitó antes de publicar (Javier: «Dale pero no le pongas contingencia»). Para que un teléfono deje de seguir el GPS basta poner «Seguir el GPS del anda» en No: vuelve todo lo manual a la vista.
- Con «Seguir el GPS del anda» en No, el panel queda idéntico al publicado.

**Verificación:** `node --check app.js`, finales de línea parejos. A 390×844, las dos apps, con dobles (nada se escribió en la base); las señales de GPS se le dieron a mano a la app:
- `guionGpsVirgen.js` (nuevo): 65 comprobaciones en Jesús Nazareno y 65 en Santo Entierro. La posición del reloj no cuenta como señal ni avanza el cambio, y lo que escribe el reloj va marcado; el GPS de verdad avanza a la 3.ª lectura; la Virgen pasa del cambio 8 al 9 con su GPS (queda 4 atrás), se manda solo ese dato, no retrocede, no avanza si está a más de 50 m de la ruta y no pasa delante de Jesús; Jesús avanza y ella se queda en su cambio; sin GPS de ella, avanza junto con Jesús como siempre; el panel con el ajuste en Sí no muestra nada manual a la vista ni la palabra «contingencia»; los dos apartados se abren, funcionan y se cierran cada uno por su lado; sin señal avisa hace cuánto y ofrece «Abrir el control manual»; letra grande sin salirse; el panel se entera solo de la señal de la Virgen; con el ajuste en No no sigue ningún GPS.
- Panel con el ajuste en No, por salir y en plena procesión, las dos apps: misma huella que la app publicada (`eab3efe`).
- Captura vista: `caps\gv-jn-modo-gps.png`.
- Repasos: `guionManualEscondido.js` 50 y 50 (con su comprobación de la Virgen puesta al día), `guionG.js` 54, `guionF.js` 69, `guionCantGrupos.js` 42 y 8, `guionListaVirgen.js` 45 y 2, `guionD.js`, `guionTresMejoras.js` 23 y 24.

**Pendiente / ojo:**
- Sin probar con un GPS de verdad, ni en teléfono real, ni con cuenta real de administrador.
- Límites de la Virgen por GPS: no pasa delante de Jesús ni de su último cambio, así que en el Viernes (ruta propia de 50) sus cambios 45 a 50 siguen sin cuenta en vivo. «Cuadra larga / corta» sigue siendo a mano: el GPS no sabe qué grupo carga.
- Solo el avance de Jesús por GPS deja quieta a la Virgen. Si Jesús se mueve a mano o por reloj, la arrastra como siempre y su GPS solo la adelanta; si queda de más, se corrige en «Ajustes a mano de la Virgen».
- El avance por GPS (de Jesús y de la Virgen) lo calcula un teléfono de administrador con la app abierta y el ajuste en Sí; el servidor sigue yendo por reloj.
- Dato nuevo en la base: el campo `sim:1` en `jesus` y `virgen` cuando escribe el reloj. Un teléfono con la versión vieja en caché sigue escribiendo sin marca hasta que se actualice.
- `guionManualEscondido.js` (del cambio anterior) queda viejo en lo de la Virgen a la vista; lo cubre `guionGpsVirgen.js`.
- Hallazgo anterior a este cambio, sin tocar: en Santo Entierro, con «Seguir el GPS» en Sí y el mapa abierto, la app toma la última posición del GPS oficial aunque sea vieja; si cae a 80 m o menos de la ruta marca ese cambio y lo escribe en `grupoActual/day4`. En la prueba marcó el 146 de 147 (fue a un doble).
- No se tocó el renglón «…el teléfono que lleva el anda» del ajuste.

---

## 2026-12-26 — Administrador: con «Seguir el GPS del anda» en Sí, lo manual queda guardado al final

**Agente:** Claude (Claude Code)  **Commit:** `c574bc5`  **Rama:** `claude/manual-escondido`

**Qué cambié:** Javier quiere lo manual escondido, solo como última opción, porque este año lo primordial es el GPS del anda. Solo el panel «Durante la procesión» del administrador (`updateAdminLiveControls` en `app.js`); no se tocó el GPS, la base, las rutas ni los avisos.

- **Con «Seguir el GPS del anda» en No:** el panel queda idéntico al de antes, letra por letra.
- **Con el ajuste en Sí:** arriba se ve solo en qué cambio van (sin poder tocarlo), qué grupo carga y si llega la señal (`#admGpsEstado`). El − y +, escribir el cambio y el «Reloj automático» con sus botones pasan a un apartado cerrado al final (`#admManual`, botón «Control manual · solo si falla el GPS»), antes del ensayo. Abierto, el control se llama «Mover el cambio a mano» para no repetir el rótulo de arriba.
- **Si la señal no llega** (más de 2 minutos, el mismo `GPS_TIMEOUT` de siempre): aviso «Sin señal del GPS del anda hace N min. Mientras vuelve, la app sigue por la hora.» y botón «Abrir el control manual». Antes de salir dice solo «Esperando la señal del GPS del anda», sin alarma.
- **Se quedan a la vista:** la pausa (la decide una persona, no el GPS), el propio ajuste «Seguir el GPS del anda» y los ajustes de la Virgen (atrás de Jesús, turnos de las cargadoras, minutos por cambio), porque el GPS que avanza el cambio es el del anda de Jesús.
- Funciones nuevas: `_gpsSenal()`, `_gpsSenalTxt()`, `toggleManual(abrir)`, y un reloj de 10 s que vuelve a armar el panel cuando la señal llega o se pierde (nadie más lo avisa). `toggleAutoGPS` deja lo manual cerrado cada vez que se cambia el ajuste. `app.css`: `.adm-val-fijo` (el número sin raya de «se puede tocar»).

**Verificación:** `node --check app.js`, finales de línea parejos. A 390×844, las dos apps, con dobles (nada se escribió en la base):
- `guionManualEscondido.js` (nuevo): 50 comprobaciones en Jesús Nazareno y 50 en Santo Entierro. Con el ajuste en No todo a la vista; en Sí desaparecen de la vista el − y +, el número deja de ser tocable y el reloj se guarda; el apartado va al final, cerrado, con botón de 44 de alto; con señal lo dice sin alarma y no ofrece lo manual; al abrir el apartado están dentro el − y +, el número y el reloj, y el + sí mueve el cambio y lo manda a la base; al perder la señal avisa hace cuánto y ofrece abrirlo; con letra grande nada se sale; sin tocar nada el panel se entera de que la señal se perdió, pone al día los minutos y avisa cuando vuelve; al apagar el ajuste el panel queda idéntico al del principio; encenderlo o apagarlo no escribe en la base.
- Panel con el ajuste en No comparado con la app publicada (`SIN_LOCAL=1 SOLO_HUELLA=1`), por salir y en plena procesión, las dos apps: mismo largo y misma huella en los cuatro casos.
- Capturas vistas: `caps\me-jn-con-senal.png` y `caps\me-jn-manual-abierto.png`.
- Repasos: `guionG.js` 54, `guionF.js` 69, `guionCantGrupos.js` 42 y 8, `guionListaVirgen.js` 45 y 2, `guionD.js`.

**Pendiente / ojo:**
- Publicado el 26-dic-2026. Regreso: `33425f5`.
- Sin probar: con un GPS de verdad mandando señal (se simuló poniendo la hora de la última señal), teléfono real y cuenta real de administrador.
- El ajuste «Seguir el GPS del anda» se guarda en cada teléfono: lo manual se guarda solo en los teléfonos de administrador que lo tengan en Sí.
- «Llega la señal» quiere decir que a este teléfono le llegó una posición fresca del anda de Jesús en los últimos 2 minutos; el panel tarda hasta 10 s en enterarse de un cambio.
- Javier (26-dic): la Virgen también llevaría GPS y lo manual de ella iría aparte. Eso queda para otro cambio; aquí sus ajustes siguen a la vista.

---

## 2026-12-26 — Mapa: herramientas del editor plegadas, flechitas en el recorrido y nombres de referencia como imagen

**Agente:** Claude (Claude Code)  **Commit:** `9f51129`  **Rama:** `claude/mapa-tres-mejoras`

**Qué cambié:** Las tres mejoras del mapa que pidió Javier («Sí, hacerlas»).

- **Herramientas del editor plegadas.** En modo editor los ocho botones tapaban casi la mitad del mapa. `jesus-nazareno/index.html` y `santo-entierro/index.html`: `#mapEditTools` arranca con la clase `plegado`, botón nuevo `bEditMore` («🧰 Herramientas», llama a `toggleEditTools()`) y las siete herramientas llevan la clase `map-tool`. `app.js`: `toggleEditTools(abrir)` (nueva) pliega o despliega y cambia el letrero («🔼 Ocultar» cuando están abiertas); `toggleEdit` las pliega al entrar. `app.css`: plegadas se ven solo «Terminar», «Herramientas» y las que están encendidas (`#mapEditTools.plegado .map-tool:not([style*="background"])`).
- **Flechitas en la línea del recorrido.** `app.js`: `_routeArrows()` (nueva) y `drawRouteLine`: la línea del recorrido lleva una flecha blanca con borde oscuro cada 110 px, hacia donde va la procesión. Van dibujadas en la misma línea, no son piezas sueltas. No salen en la línea de mujeres ni mientras se edita la ruta de mujeres.
- **Nombres de las referencias como imagen.** `app.js`: `_refNombreImg(txt)` reemplaza a `_refSinPunto` (que se quita; era de hoy y nadie más la usa): cada nombre es una imagen con la misma letra, tamaño y borde de luz que daba `.ref-label`, guardada por texto y por tema. Va con `zIndex` 30, así que los nombres vuelven a quedar debajo de los circulitos como hasta `138826b` (desde `c97077c` quedaban encima). `_refNomCalentar` (nueva) los va dibujando de a pocos en los ratos libres desde que salen los puntos (acercamiento 17), para que al llegar a 18 ya estén hechos. La firma de `renderWPmarkers` incluye el tema y `_applyMapTheme` la llama, para que cambien de color al pasar a modo oscuro.
- **Letra del mapa.** `app.js`: `_letraLista`, `_pedirLetra` y `_repintarTextos` (nuevas). La letra Roboto negrita la trae Google aparte; lo que se dibuje antes de que llegue (números de los circulitos y nombres) sale con la letra de reserva del teléfono y se vuelve a pintar una vez cuando llega. Corrige de paso que desde `c97077c` los números de los circulitos podían quedarse con la letra de reserva.

**Verificación:** `node --check app.js`, finales de línea parejos. A 390×844, las dos apps:
- `guionTresMejoras.js` (nuevo): 24 comprobaciones en Santo Entierro y 23 en Jesús Nazareno. La línea lleva flechas y la de mujeres no; a 18 cada nombre es imagen sin letrero suelto, centrado a la altura de siempre, debajo de los circulitos; en tema oscuro se rehacen con otro color y al volver quedan igual; lo pintado es igual a lo rehecho con la letra ya lista; muy de cerca el mapa baja de 930 a 326 piezas (Santo Entierro) y de 635 a 284 (Viernes); al entrar al editor se ven solo «Terminar» y «Herramientas» (dos botones de 44 de alto, 130 de ancho, sin pisar «Opciones del mapa»); al tocarlo salen las nueve; «Mover puntos», el filtro «Ver», «Ruta mujeres» y «Mapa fijo» se quedan a la vista mientras están encendidos; al terminar y volver a entrar están plegadas; Santo Entierro sin morado ni verde; nada se sale de la pantalla.
- Capturas comparadas con la versión publicada (`caps\tmAntes-*` contra `caps\tm-*`): los nombres quedan a la misma altura, con la misma letra y borde, en claro y en oscuro.
- Llegar a acercamiento 18 con el procesador 4 veces más lento (`guionNombresAdelanto.js`, cuatro veces cada caso): publicada, peor cuadro 256 a 423 ms; con los nombres ya adelantados, 80 a 390 ms; si no dio tiempo de adelantarlos, 279 a 549 ms.
- Fluidez (`guionFluidez.js`, procesador 4 veces más lento), corridas alternadas con la versión publicada porque en este rato la máquina de pruebas metía tirones propios de unos 450 ms en todas (también en la publicada, que una hora antes daba cero): pellizcar 46 a 53 cuadros por segundo contra 48 a 52; arrastrar a 16, 47 a 52 contra 49 a 54; arrastrar a 17, 45 a 52 contra 45 a 49; muy de cerca 47 a 53 contra 45 a 46, y el trabajo seguido del programa ahí baja de 1.2 a 1.4 s a 0.1 a 0.2 s. Una corrida sin flechas dio lo mismo que con flechas.
- Repasos: `guionMapaFluido.js` 30, 30 y 30 (puesto al día: los nombres ya no son letreros); `guionEditor.js` en las dos apps; `guionCantGrupos.js` 42 y 8; `guionListaVirgen.js` 45 y 2; `guionF.js` 69 (puesta al día la comprobación de los botones del editor: ahora son nueve y se miden desplegados); `guionG.js` 54; `guionD.js`.

**Pendiente / ojo:**
- Publicado el 26-dic-2026. Regreso: `e390cb0`.
- Sin probar: teléfono real y cuenta real de administrador.
- `guionG.js` falló una vez de tres (Santo Entierro, reloj automático en pausa: «reloj 0» donde esperaba 11) y las dos siguientes pasó completa. Es la falla a ratos del reloj ya anotada, causa sin hallar; no se ve relación con este cambio.
- La regla de «plegadas se ven las encendidas» depende de que `toggleDrag`, `toggleMapLock`, `toggleEditWomen` y `_applyLayer` le pongan fondo en línea al botón encendido y se lo quiten al apagarlo. Si alguien cambia cómo se marca un botón encendido, hay que cambiar también esa regla de `app.css`.
- La línea de la Virgen (azul) no lleva flechas; se dejó así para no encimar flechas donde las dos líneas van juntas.
- `.ref-label` queda en `app.css` sin uso.
- Los nombres largos pasan por debajo de los circulitos vecinos (como hasta ayer); el número del cambio siempre queda a la vista.

---

## 2026-12-26 — Modo editor: los números vuelven a verse; marco de «Tu próxima cargada» cerrado a la derecha

**Agente:** Claude (Claude Code)  **Commit:** `b3e96e0`  **Rama:** `claude/mapa-editor-y-marco`

**Qué cambié:** Dos cosas que vio Javier en su teléfono.

- `app.js`, `renderWPmarkers` (vista del editor): el punto de referencia de colores pasa a ser imagen (`_circImg`, mismos tamaños 9 y 16, mismos colores). Con el cambio del mapa más fluido (`c97077c`) los circulitos quedaron como imagen y estos puntos seguían como dibujo suelto, y Google pinta los dibujos sueltos encima de las imágenes sin mirar el `zIndex`: en modo editor los puntos de referencia tapaban el número de cada cambio. Fue un error de ese cambio, que no revisó la vista del editor. «Mover puntos» queda igual que siempre (ahí las referencias van encima a propósito).
- `app.css`: `.live-next-card.has-color` pasa de `border-width:2px 0 2px 6px` a `2px 2px 2px 6px`. El marco del color del grupo no tenía raya a la derecha y parecía que la tarjeta se salía de la pantalla.

**Verificación:** `node --check app.js`. A 390×844 y también a 360 y 393 de ancho:
- `guionEditor.js` en las dos apps: en modo editor las 47 y 77 referencias son imagen, `zIndex` 40, 22 px; en «Mover puntos» 36 px, `zIndex` 6000, arrastrables ellas y los circulitos; al dejar de mover y al salir del editor vuelven a su tamaño. Capturas comparadas con la versión anterior al mapa fluido (`138826b`): modo editor igual (números a la vista) y «Mover puntos» igual. En modo editor el mapa baja de 95 a 14 lienzos.
- `guionMarco.js`: cargadora del grupo 5 en modo oscuro, y con letra grande: bordes `2px 2px 2px 6px`, los cuatro del mismo color, nada se sale. Las tarjetas sin color (cargador sin color de grupo, Santo Entierro) quedan como estaban.
- Repasos: `guionMapaFluido.js` 30, 30 y 30; `guionCantGrupos.js` 42 y 8; `guionListaVirgen.js` 45 y 2; `guionG.js` 54; `guionF.js` 69; `guionD.js`; todos sin fallas.

**Pendiente / ojo:**
- Publicado el 26-dic-2026. Regreso: `af8e7b0`.
- Sin probar: teléfono real y cuenta real de administrador (en la prueba el administrador es de mentira).
- Los puntos de la ruta de mujeres en edición (`renderMarkersW`) y el punto azul de «Mi ubicación» siguen como dibujo suelto; ya iban encima de los circulitos antes, no cambian.
- Regla para el que siga: todo lo que deba quedar DEBAJO de los circulitos tiene que ser imagen con `optimized:true`; un dibujo (`SymbolPath`) o una pieza con `label` queda siempre encima.

---

## 2026-12-26 — Mapa más fluido: circulitos y puntos de referencia como imagen

**Agente:** Claude (Claude Code)  **Commit:** `c97077c`  **Rama:** `claude/mapa-fluido`

**Qué cambié:** Javier dijo que el mapa se traba al acercarlo y moverlo para ver dónde están los cambios. Cada circulito era un dibujo suelto (`SymbolPath.CIRCLE`) al que Google le hacía un lienzo propio, y su número otra pieza: con el recorrido a la vista el mapa movía de 700 a más de 1,000 piezas en cada gesto. Solo `app.js`; no cambia lo que se ve.

- `_circImg(o)` (nueva, con `_circLado`): dibuja una vez cada circulito distinto (tamaño, color, borde y número adentro) y lo guarda (`_circCache`). Con el mapa de relleno (`window._gmapsStubbed`) no dibuja ni guarda nada: si guardaba, las medidas eran del mapa de relleno y el de Google las rechazaba.
- `renderMarkers`: `_iconFor(m, fc, labeled, grp, big)` devuelve esa imagen; ya no se usa `setLabel`. Mismos tamaños y colores (mío 14 de radio, otros 10; puntos 9 y 6; para arrastrar 20 y 14). `zIndex` pasa a `(m?3000:100)+ci`: donde el recorrido pasa dos veces por la misma esquina queda arriba, siempre, el cambio más nuevo (pintados juntos, el orden ya no salía solo).
- `_createMap`: se quitó el oyente de `zoom_changed` que sacaba todos los circulitos del mapa al acercar o alejar (volvían al soltar). Queda el de `idle`, que los acomoda al acercamiento nuevo. El recorte de los que quedan fuera de la pantalla sigue igual (medido sin él: no cambia nada).
- `renderWPmarkers` (vista de todos): el punto gris es una sola imagen (`_refIcon`) con `optimized:true`, para que se pinte con los circulitos y debajo de ellos. De cerca (acercamiento 18+) el nombre va en una pieza aparte sin dibujo (`_refSinPunto`, 17 px debajo, sin toque): si iba en la misma pieza, Google sacaba el punto de la pintura común y quedaba encima de los circulitos tapando el número. La vista del editor (referencias de colores, arrastrables) no se tocó; tampoco `renderMarkersW`.

**Verificación:** `node --check app.js`, finales de línea parejos. A 390×844:
- Fluidez (`guionFluidez.js`): toques de dedos mandados uno por uno, procesador 4 veces más lento, cuadros por segundo y trabas de más de un cuarto de segundo. Santo Entierro (147 cambios), publicada → copia de prueba: pellizcar entre 16 y 17, 6-7 → 39-41 cuadros por segundo y 26 → 1 trabas; arrastrar a 16, 28-31 → 56 y 1-4 → 0; arrastrar a 17, 23-24 → 54-55 y 5-8 → 0; muy de cerca (18 y 19), 27-28 → 43-44 y 7-10 → 1 (dos corridas de «antes», tres de «después»). Miércoles del Nazareno (129 cambios): 15 → 46, 48 → 55, 36 → 56, 32 → 45; trabas 16, 0, 5, 6 → 1, 0, 0, 0.
- Piezas del mapa (`guionMapaVista.js`): Santo Entierro 707 → 308 a 16 y 1,053 → 304 a 17; Viernes 461 → 287 y 813 → 279. A 18 baja poco (1,108 → 889; 808 → 652) porque los nombres de las referencias siguen siendo texto suelto.
- `guionMapaFluido.js`: 30 comprobaciones bien en Santo Entierro, en el Viernes con cargadora (lista de la Virgen) y en el Miércoles (cada circulito lleva el número de su grupo; los míos son los de mi grupo; tamaños de siempre; al acercar se quedan; a 17 salen las referencias sin nombre y a 18 con nombre, cada nombre debajo de su punto; «Solo mis cargadas» y «Ver otros grupos»; tocar un circulito abre su ficha; de lejos solo los míos; el administrador los arrastra en grande y vuelven a su tamaño; Santo Entierro sin morado ni verde; nada se sale de la pantalla).
- Capturas de antes y después a 16, 17 y 18 en las dos apps (`caps\mf-antes-*.png`, `mf-despues2-*.png`, `mf-despues-se-17-orden.png`): se ven iguales.
- Repasos sobre el código final: `guionCantGrupos.js` 42 y 8, `guionListaVirgen.js` 45 y 2, `guionG.js` 54, `guionF.js` 69, `guionD.js`, todos sin fallas.

**Pendiente / ojo:**
- Publicado el 26-dic-2026. Regreso: `138826b`.
- Sin probar en un teléfono de verdad: la medición es en la PC con el procesador frenado 4 veces.
- Muy de cerca (18 y 19) mejora menos porque los nombres de las referencias siguen como texto suelto (unas 600 piezas). Meter el nombre en una imagen lo dejaría como los otros acercamientos, pero cambia un poco cómo se dibuja la letra y hay que rehacerla al pasar a modo oscuro: solo si Javier lo pide.
- `guionListaVirgen.js` falló 2 de 4 veces en la copia de prueba porque la ruta de la Virgen no llegó de la base en esa corrida (el mismo fallo a ratos de conexión anotado antes); mirado directo, la ruta llega a los 3 segundos, y las corridas siguientes pasaron completas (también en vivo).
- Arnés de pruebas (`cdp-prueba.js`): opciones nuevas `LENTO=4` (procesador más lento) y `CON_VENTANA=1`; `T.send`; Edge de prueba sin extensiones; y al terminar cierra todos los procesos de su navegador (antes se quedaban abiertos y se juntaban: una medición con 135 abiertos dio 1 cuadro por segundo).

---

## 2026-12-26 — Ajuste de administrador «Cantidad de grupos» (hombres y mujeres, por procesión)

**Agente:** Claude (Claude Code)  **Commit:** `80d9fb5`  **Rama:** `claude/pausa-y-movidos`

**Qué cambié:** La cantidad de grupos estaba fija en el programa (21 y 27; Santo Entierro 22 y 23) y Javier dice que cada año cambia. Ahora la pone un administrador y les llega a todos.

- `app.js`: `getHomCount()` / `getMujCount()` leen `gruposCfg` (lo que trae la base en `config/grupos`: `jnH`, `jnM`, `seH`, `seM`); sin dato valen las de siempre (`GRUPOS_DEF`). Solo se aceptan enteros de 2 a 60 (`_nGruposOk`). Lo último recibido se recuerda en el teléfono (`localStorage.gruposCfg`).
- Oyente de `config/grupos` puesto una sola vez al arrancar (`window._gruposRef`, en `initMap`); `_takeGrupos(d)` toma lo que llega y, si cambió, `_alCambiarGrupos()` rehace letreros, lista, mapa, lo que está en vivo y el registro del aviso.
- `changeGroupCount(cual,val)` (nueva, la llaman las dos cajas del panel): solo administradores; cambia la cantidad de la procesión que se está viendo (Nazareno o Santo Entierro), la escribe en `config/grupos/<clave>`, la anota en el registro de administradores y, si es la de hombres y la procesión va en camino, vuelve a sacar el grupo que va cargando (`grupoActual`). En plena procesión pregunta antes.
- Letreros: `_pintaCantGrupos()` cambia solo el número en el selector «Cargadores de», en las tarjetas de entrada («N grupos») y en las cajas del panel. Los textos que traían el número escrito (tarjetas y opciones del Santo Entierro, opciones al cambiar de día) ahora lo toman de `_nGrupos()`.
- `showGroupGrid`: la cuadrícula para escoger grupo tiene tantos botones como grupos hay. `getLastGroup` y la saca automática del día siguiente usan `_cantGruposTipo()` (da lo mismo que antes con las cantidades de siempre).
- `renderLiveImpl`: a quien le quedó guardado un grupo mayor que la cantidad se le pide escogerlo («Elegí tu grupo para ver tus cargadas») con el botón «Cambiar mi grupo» (`openCfg()`), y se quita el renglón viejo de su grupo. Javier pidió que ese aviso no hable de años ni de cuántos grupos hay.
- `jesus-nazareno/index.html` y `santo-entierro/index.html`: en «Administrador · Antes de salir», debajo de «Grupo que saca / Minutos por cambio», las cajas «Grupos de hombres» y «Grupos de mujeres» con su explicación.

**Verificación:** `node --check app.js`. A 390×844, con las escrituras a un doble, `guionCantGrupos.js`: 42 comprobaciones bien en Jesús Nazareno y 8 en Santo Entierro (de fábrica 21/27 y 22/23; un visitante no puede cambiarla; el administrador sube las mujeres a 30 y se escribe `config/grupos/jnM`, queda en el registro, cambian letreros, lista de 50 en orden y cuadrícula de 30; un número que no vale no cambia nada y avisa; al llegar 19 y 24 de la base cambian todos y al del grupo que ya no existe se le pide escogerlo; sin dato vuelven las de siempre; en plena procesión pregunta, con «No» no escribe y con «Sí» vuelve a sacar el grupo que va cargando; las cajas miden 48 de alto y nada se sale; en Santo Entierro cambia `seH` sin tocar la del Nazareno y sin morado ni verde). Repasos después del cambio: `guionListaVirgen.js` 45 y 2, `guionG.js` 54, `guionF.js` 69, `guionD.js`, todos sin fallas. Capturas: `cg1-panel-cantidad-grupos.png`, `cg2-grupo-no-existe.png`.

**Pendiente / ojo:**
- Publicado el 26-dic-2026 junto con la pausa, los turnos y los cambios de la Virgen (un solo commit).
- Sin probar: que el cambio de un administrador les llegue a otros teléfonos de verdad (en la prueba la llegada de la base se imitó llamando a `_takeGrupos`), teléfono real y cuenta real de administrador.
- Si se bajan los grupos y el «Grupo que saca» de algún día queda mayor que la cantidad, la app no avisa: hay que revisar las sacas de cada día.
- Los avisos con la app cerrada usan la cantidad que el teléfono registró: quien no abra la app después del cambio sigue con la cantidad anterior hasta que la abra.
- El arnés de pruebas ganó la opción `HORA=12:45` (la página cree que es esa hora de hoy).

---

## 2026-12-26 — Las cargadoras ven los cambios de la Virgen (lista, mapa y tarjeta) cuando ella tiene ruta propia

**Agente:** Claude (Claude Code)  **Commit:** `80d9fb5`  **Rama:** `claude/pausa-y-movidos`

**Qué cambié:** El 26-dic se guardó en la base la ruta de la Virgen del Viernes por la mañana (`positions_w/day3`, 50 cambios: 32 iguales al Nazareno y 18 propios, con el «dale» de Javier). Javier vio el mapa y preguntó «¿No lleva cambios?»: la app solo dibujaba la línea azul; la lista y los circulitos salían siempre de los cambios del Nazareno. Pidió prepararlo en copia de prueba. Solo `app.js`. Ninguna función se renombró ni se borró. No se tocó el registro del aviso ni el servidor.

- `_rutaLista(c)`: la lista (`changes`) de las cargadoras sale de `positionsW` cuando ese día hay ruta de mujeres (2 puntos o más); para los demás, y siempre dentro del editor del mapa, sigue saliendo de `positions`. `calc()` usa esa ruta para los cambios, el total, los kilómetros y la hora de llegada.
- Cada cambio de esa lista lleva `w:true`. `autoCarryName`: el «Regreso» de la Virgen es su último cambio y sus «Cortesías» son las del «Cambio (M)» del panel (`VIER_CORTESIAS_CHANGE_M`, `config/day3/cortM`); en el letrero de cortesías el grupo es el de los hombres en el cambio del Nazareno (antes se calculaba con el cambio de mujeres), y en la tarjeta de Jesús el «Próximo cambio» sale de su horario cuando la lista en pantalla es la de la Virgen. `getCortesiasChange()`: si el «Cambio (M)» es mayor que los cambios del Nazareno y la ruta de la Virgen no está en pantalla, valen las cortesías del Nazareno. `_streetRef`: en el tramo propio de la Virgen, si la tabla de calles de ese día no tiene el punto, se toma de la tabla de otro día que pase por ahí (a menos de 12 m).
- Mapa: los circulitos se hacen con esa lista y `openPointInfo` toma el punto de la misma ruta. Los circulitos se rehacen cuando cambia la lista (`window._marcRehacer`) y también cuando cambia el grupo, el tipo, la saca o los turnos corridos (`window._marcFirma`): antes se quedaban con el grupo y el «mi cargada» de cuando se crearon.
- Tarjeta de la Virgen (`updateBanners`): «Va por» y su total salen de su ruta (`_whereNow(n,R)`).
- Oyente de `positions_w`: al llegar, cambiar o vaciarse la ruta se rehace la lista de las cargadoras. `toggleEdit`: al entrar o salir del editor se rehace la lista.
- `_nomCambioJ(n)`: el nombre del cambio de Jesús que escriben los administradores (`advanceGrupo`, `setGrupoManual`, reloj automático, GPS, continuar la pausa) sale siempre de `positions`, no de la lista en pantalla; el total de − / + y de «escribir el cambio» es el de Jesús.

**Verificación:** `node --check app.js`. A 390×844, con la ruta leída de la base real y las escrituras a un doble, `guionListaVirgen.js`: 45 comprobaciones bien en Jesús Nazareno (hombre: 44 cambios, «Cortesías» en el 40 y «Regreso» en el 44; cargadora: 50 cambios, los 32 primeros iguales, del 33 al 50 con calle y referencia, «Regreso» en el 50; con el «Cambio (M)» en 46 puesto solo en la página de prueba: «Cortesías» en su 46, la pausa de 45 min entre el 45 y el 46, el letrero con el grupo de hombres del cambio 40 y la tarjeta de Jesús con su próximo cambio a las 12:36; mapa con 50 circulitos y resaltadas = mis cargadas, también al cambiar de grupo; ventanita de los cambios 46 y 50; tarjeta de la Virgen «Va por: 6.ª Calle Ote. y Av. Flavián Mucci (ELIM)» con Jesús en el 39 y la Virgen 5 atrás; administrador + cargadora: − / + escribe el cambio 35 del Nazareno con total 44, en el editor la lista vuelve a 44 y al salir a 50; Miércoles 129; de vuelta a hombre 44) y 2 en Santo Entierro (sin ruta de mujeres, lista de siempre). Sin errores de consola. Repasos: `guionG.js` 54, `guionF.js` 69 y `guionD.js` sin fallas. Finales de línea sin cambio (CRLF). `CACHE_NAME` sigue en `semana-santa-v119`.

**Pendiente / ojo:**
- Publicado el 26-dic-2026 junto con la pausa, los turnos y la cantidad de grupos (un solo commit).
- En vivo, la cuenta de la Virgen sigue amarrada a la de Jesús («va N cambios atrás») y la app da la procesión por terminada cuando Jesús asienta: los últimos cambios de la Virgen (el Viernes, del 40 al 50 con 5 de distancia) no se marcan en vivo. Falta decidir cómo llevar la cuenta de ella en ese tramo.
- Cortesías: Javier (26-dic) dijo que son enfrente de la Alcaldía (Av. Claudia Lars, a la par del parque; es el cambio 40 del Nazareno). El cambio de la Virgen más cercano es el 46 (esquina del parque, a unos 55 m). En la base `config/day3/cortM` sigue en 40: falta ponerlo en 46 (con su «dale», o desde el panel: «Cortesías del Viernes · Cambio (M)») Javier confirmó que ella se queda en la esquina del parque: un solo grupo aguanta las cortesías y cambian justo después (así queda con M=46: el grupo del cambio 45 llega y espera; el 46 entra al terminar). **Ojo:** poner `cortM`=46 en la base solo JUNTO con esta publicación; en la versión publicada hoy la lista de las cargadoras tiene 44 cambios y con 46 se quedarían sin el letrero ni la pausa de cortesías.
- Cantidad de grupos: está fija en el programa (`getHomCount`/`getMujCount`: 21 y 27; Santo Entierro 22 y 23) y el valor del tipo (`cType` 21/27) hace de identificador y de cantidad a la vez. Simulado en la página de prueba (`guionGrupos.js`, mujeres 30 y 24, hombres 23 y 19): el orden de los grupos, las cargadas, el mapa y las tarjetas en vivo siguen la cantidad nueva; NO la siguen los letreros «21 grupos / 27 grupos», la cuadrícula para escoger grupo al entrar (`showGroupGrid`), la saca automática del día siguiente (`getLastGroup` usa el valor del tipo) y quien tenga guardado un grupo que ya no existe se queda con la lista vacía y sin aviso. Javier dice que cada año cambia: hecho el ajuste de administrador (entrada de arriba).
- **Antes de publicar, revisar:** el repaso `guionF.js` (reloj y panel de administradores, 69 comprobaciones) el 26-dic después del mediodía falló a ratos en esta copia (2 corridas buenas de 9; cada vez fallan comprobaciones distintas del reloj, con la pantalla en 0) y pasó 3 de 3 contra la app publicada. No es por el ajuste de las cortesías (quitándolo falla igual). Solo falló entre las 12:35 y la 1:00 p. m.: después de esa hora pasó 9 de 9. Descartado con pruebas: el ajuste de las cortesías, la hora del día (con `HORA=12:45` pasa) y que la base conteste tarde lo de la pausa (contestándola 3 s tarde pasa). Queda como sospecha la conexión con la base en ese rato (en una corrida de esa hora tampoco llegó `positions_w`). Si vuelve a fallar, anotar la hora y repetir contra la app publicada.
- Las horas de la lista de ella usan los minutos por cambio del Nazareno: como hace 6 cambios más antes del encuentro, la lista la pone ahí unos 54 min después que él.
- El registro del aviso (`updatePushToken`) y el servidor siguen contando los 44 cambios de Jesús: las cargadas de ella en los cambios 45 a 50 no tienen aviso con la app cerrada.
- Para los demás (hombres, espectadores) el tramo propio de la Virgen sigue viéndose solo como línea azul.
- Sin probar: teléfono real y cuenta real de administrador.

---

## 2026-12-25 — Pausa de la procesión y turnos de las cargadoras («cuadra larga / cuadra corta»)

**Agente:** Claude (Claude Code)  **Commit:** `80d9fb5`  **Rama:** `claude/pausa-y-movidos`

**Qué cambié:** Javier aprobó el botón de pausa y explicó para qué es «Movidos»: «la Virgen hace cambios raros, a veces una cuadra larga o una cuadra corta, diferente a los cambios del Nazareno». Archivos: `app.js`, `app.css` y `routes-data.js`. Ninguna función se renombró ni se borró.

*Pausa*
- `pausarProcesion()` (pregunta antes) y `continuarProcesion()`, con sus botones en el panel del administrador. La pausa vive en `config/pausa/dayN` `{desde,t}` (ruta propia, para que el `syncConfig()` de otro administrador no la pise) y la oyen todos los teléfonos.
- Cómo funciona: mientras dura, la «hora de la procesión» (`_tiempoProc()`) se queda quieta en el momento de la pausa, la misma para todos. La usan `_deriveCambioFromAnchor`, el reloj automático, − / +, escribir el cambio, el contador «Este grupo lleva» y la estimación de la próxima cargada. Nadie avanza y `autoTimeStep` no escribe.
- Al continuar, en este orden: se escribe el avance con el mismo cambio y su hora corrida lo que duró la pausa (lleva la marca `rea`, que el oyente acepta aunque esa hora sea más vieja que la del teléfono); el ajuste del reloj se calcula de cero para que el reloj quede justo en ese cambio (la procesión queda «N min atrasada», lo que duró la pausa); y al final se quita la pausa.
- Letreros «EN PAUSA» y «Procesión en pausa»; en el panel, aviso grande y «▶ Continuar la procesión».
- `_pausaVigente()`: no cuenta una pausa anterior a la salida ni una de más de 12 horas (olvidada).
- Recién abierta la app, el reloj automático espera hasta 8 s a saber si hay pausa (`_pausaSabida`): un administrador que entra en plena pausa no adelanta a todos.
- El avance que calcula cada teléfono lleva la marca `der:1`. Si un teléfono con el reloj adelantado ya había pasado solo al cambio siguiente, la pausa lo devuelve; un cambio marcado por un administrador se respeta.
- `isDayPast` (`routes-data.js`): la procesión de hoy no se da por terminada mientras esté en pausa o el avance marcado no llegue al final. Antes, 30 minutos después de la hora programada de llegada la app decía «asentó» aunque la procesión fuera atrasada.

*Turnos de las cargadoras (antes «Movidos»)*
- En el panel: «Turnos de las cargadoras», con «Cuadra larga» (+1: un grupo cargó dos cambios seguidos, los turnos se atrasan uno) y «Cuadra corta» (−1: entraron dos grupos en un mismo cambio), y el estado en palabras («Van 1 turno atrasadas»).
- Ahora sí mueve todo: `_virgenMov()` y `_grupoMujEn(c,saca)` corren el orden de las mujeres en la lista (`calc()`), el letrero de la Virgen usa el mismo orden y el registro del aviso se rehace (`updatePushToken`, `_pushResync`). `getCarryRef` ya no corre la referencia por su cuenta (lo hacía con el signo al revés).
- `changeMovidos` guarda siempre (también antes de salir), rehace la lista y anota en el registro. A las cargadoras les llega por el oyente del avance, también cuando el dato que lo trae es más viejo que el suyo (`_takeVirgenSettings`).
- El registro del aviso guarda además `mov`, `saca`, `nGrp` y `tot`, para que el servidor pueda rehacer las cargadas con la app cerrada.

**Verificación:** `node --check` en `app.js` y `routes-data.js`. A 390×844, las dos apps, modo administrador con dobles (nada se escribió en la base), `guionG.js`: 54 comprobaciones bien (pausar con «No» y con «Sí», letreros, panel, tiempo detenido con y sin cambio marcado, continuar con lo que ya llevaba el cambio, orden de las escrituras, reloj automático, administrador que abre la app en plena pausa, − / + en la pausa, contador del grupo, teléfono con el reloj adelantado, pausa vieja, procesión atrasada; cuadra larga y corta en la lista, el letrero, el aviso y a otra cargadora; hombres sin cambio). Repasos: `guionF.js` 69, `guionD.js` 22, `guionC.js` 56 de 56 y `guionVivo.js` sin errores. Finales de línea sin cambio. `CACHE_NAME` sigue en `semana-santa-v119`.

**Pendientes / ojo:**
- Servidor (`procesion-sonsonate-app/functions/avisos.js`, fuera de este repo): preparado y probado (`node herramientas/probar-avisos.js`, 39 bien), SIN desplegar. Respeta la pausa (`config/pausa/dayN`) y rehace las cargadas de las cargadoras con la distancia y los turnos que hay en la base (`cargadasDe`). Mientras no se despliegue, durante una pausa el servidor sigue contando y puede mandar avisos adelantados a quien tiene la app cerrada.
- Los turnos corridos son un solo número para toda la procesión: en la lista también se corren las cargadas que ya pasaron (no afecta los avisos).
- Con «Seguir el GPS del anda» en «Sí», si el GPS marca un cambio nuevo durante la pausa, ese cambio se toma.
- Las horas de la lista siguen siendo las programadas; el atraso se ve en la estimación de la próxima cargada, no en cada renglón.
- Sin probar: cuenta real de administrador, teléfono real y dos administradores a la vez.
- Punto de regreso si algo sale mal: `17b9bd3`.

---

## 2026-12-25 — Administradores: panel simple y un solo horario para el avance

**Agente:** Claude (Claude Code)  **Commit:** `ecf3372`  **Rama:** `claude/encargados-simple`

**Qué cambié:** Javier pidió arreglar todo lo que salió en la auditoría de administradores, «simple y práctico pero que funcione». Archivos: `app.js`, `app.css`, `routes-data.js` y las dos `index.html` (a la par). Ninguna función se renombró ni se borró.

*El avance (motor de tiempos)*
- Un solo horario para todo: `_minDeCambio(C,mn)` y `_cambioEnMin(e,mn)` (nuevas) siguen el horario de la lista (`calcTime`): el cambio 1 empieza al salir y el Viernes cuenta la pausa de cortesías. Los usan el avance de cada teléfono, el reloj automático, los botones − / +, escribir el cambio, `updateStartTime` y `forceAndaPosition`.
- `_deriveCambioFromAnchor`: sin nada marcado ya no va un cambio atrás de la lista (daba `floor(transcurrido/mn)`: «por salir» hasta 6 min después de salir); con un cambio marcado ya no vuelve a sumar el ajuste del reloj. `_deriveLiveTick` sella el cambio con la hora en que empezó (`window._derivT`), no con «ahora» (se iba acumulando atraso).
- `advanceGrupo`, `setGrupoManual` y `toggleAutoTime` parten del cambio que se ve (`_syncCambioShown()`), no de `currentGrupoActual`, que no seguía al avance calculado: viendo el 10, «+» mandaba a todos al 1, y encender el reloj podía regresarlos. El ajuste se calcula con `Math.ceil` y `syncConfig()` va después, para que `config/dayN.autoOffset` y `config/auto/dayN.offset` queden iguales.
- `_offsetVigente(off,t)`: un ajuste del reloj guardado más de 18 h antes de la salida no cuenta (así se quedó el −9 del Lunes; además se puso en 0 en la base, con el «dale» de Javier).
- El oyente del avance ya no reinicia a 0 el final real de la procesión; solo un «terminó» anterior a la salida de hoy.
- `isDayPast` (`routes-data.js`): el Viernes suma la pausa de cortesías; sin eso el día se daba por terminado antes de que acabara.
- `changeDesfase`: la distancia de la Virgen baja hasta 0 (antes mínimo 1) y se guarda también antes de la salida.

*El panel*
- `updateAdminLiveControls()` reescrita con palabras completas: «Cambio en que van» (− «N de T» +), «Reloj automático» Encendido/Apagado con su explicación, «La procesión va N min atrasada/adelantada» con «Atrasar/Adelantar 1 y 5 min» y «Volver a la hora exacta», «Seguir el GPS del anda» Sí/No, «La Virgen va atrás de Jesús». «Movidos» solo aparece si no está en 0 (para devolverlo). En plena procesión los datos de salida se guardan detrás de «Cambiar datos de salida» (`toggleAntesSalir`).
- Cortesías del Viernes: las casillas ahora sí les llegan a todos (`syncConfig()`); se quitaron los botones ± duplicados.
- Modo ensayo: botón en el panel, sirve todo el año y se apaga solo a las 12 h (`ENSAYO_HORAS`).
- «Ver los últimos cambios»: `_logAdmin(txt)` anota en `config/registro/dayN` (últimos 20 por día: hora, qué se movió e iniciales; sin nombre ni correo, porque esa parte de la base es de lectura pública).
- Clases nuevas en `app.css`: `.adm-title`, `.adm-cap`, `.adm-row`, `.adm-tog`, `.adm-sub`, `.adm-pie`, `.adm-mt`, `.adm-reg`. Usan las variables de cada app (Santo Entierro sigue sin morado ni verde).

*Lo que ahora pregunta antes*
- Borrar un cambio (siempre), agregar un cambio en el mapa el día de la procesión, cambiar la fecha (siempre), cambiar la hora de salida en plena procesión y mandar el mensaje para todos. `deleteChange`, `insertAtPosition`, `changeDayDate`, `updateStartTime` y `sendBroadcast` pasaron a `async`; conservan su nombre.
- `changeDayDate` viendo mujeres ya no recalcula las sacas con la regla de los hombres. El `onchange` de `cS` usa `_dbref` (respeta el ensayo).

*El mapa al editar*
- Botones con fondo firme (se leían mal sobre el mapa); «Editando» → «✅ Terminar»; «Mover puntos», «Referencia»; se quitó el botón «Auto-ref» de la barra (la función `generateRefsFromNames` queda).

**Verificación:** `node --check` en `app.js` y `routes-data.js`. A 390×844, las dos apps, modo administrador con dobles (nada se escribió en la base), `guionF.js`: 69 comprobaciones bien (avance sin nadie marcando, − / +, reloj automático, ajuste viejo, distancia de la Virgen, fin de la procesión, ensayo, panel con botones de 44 o más y nada fuera de pantalla, las cinco preguntas con «No» y con «Sí», mapa, Viernes con cortesías). Repasos: `guionC.js` 56 de 56, `guionD.js` 22 (se le actualizó lo esperado al horario nuevo: a los 62 min es el cambio 11, no el 10) y `guionVivo.js` sin errores. Finales de línea sin cambio (`app.js`, `routes-data.js` y HTML en CRLF; `app.css` en LF). `CACHE_NAME` sigue en `semana-santa-v119` (no se reemplazó ninguna imagen).

**Pendientes / ojo:**
- Servidor (`procesion-sonsonate-app/functions/avisos.js`, fuera de este repo): el mismo horario está preparado y probado (`node herramientas/probar-avisos.js`, 26 bien) pero SIN desplegar. Mientras no se despliegue, sin nadie marcando el aviso «AHORA» del servidor sale un cambio tarde y el Viernes no cuenta la pausa.
- «Reloj automático: Apagado» no detiene el avance (cada teléfono sigue calculando por la hora). No hay botón de pausa: idea para proponer, sin construir.
- «Movidos» sigue a medias (el letrero de la Virgen y la tarjeta de la cargadora lo cuentan con signo contrario; la lista y los avisos lo ignoran). Por eso se sacó del panel.
- Sin probar: cuenta real de administrador, teléfono real y GPS del anda.
- Punto de regreso si algo sale mal: `12400cd`.

---

## 2026-12-25 — La distancia de la Virgen les llega a todos los teléfonos

**Agente:** Claude (Claude Code)  **Commit:** `c38e1f3`  **Rama:** `claude/distancia-virgen-en-vivo`

**Qué cambié:** Javier preguntó si lo que mueven los encargados llega en vivo. Llega todo menos una cosa: el oyente de `grupoActual/dayN` descarta el dato que trae una hora (`t`) más vieja que la del teléfono, y la distancia de la Virgen, «movidos», su ritmo y la saca de mujeres se escriben sin renovar esa hora (`changeDesfase`, `changeMovidos`, `changeVirgenMn`, `onchange` de `cS`). Como cada teléfono pone su propia hora al calcular el avance (`_deriveLiveTick`), a los que calcularon unos segundos después que el encargado no les llegaba el cambio. Solo `app.js`:
- `_takeVirgenSettings(d)` (nueva): toma del dato de la base la distancia, «movidos», el ritmo de la Virgen y la saca de mujeres; si algo cambió, actualiza la lista, los letreros y el registro del aviso.
- En el oyente del avance, cuando el dato se descarta por viejo, se llama a esa función antes de salir. El avance viejo sigue sin usarse.
- No se cambió la hora que llevan esas escrituras (moverla correría el ancla del avance).

**Verificación:** `node --check app.js`. A 390×844, las dos apps, con dobles (nada se escribió en la base), `guionD.js`: 22 comprobaciones bien. Teléfono en plena procesión con su avance calculado: distancia y «movidos» con hora 4 s más vieja → ahora llegan y el avance viejo no se usa; con hora más nueva y corrección a mano del avance → igual que antes; cargadora: su lista cuenta a la Virgen con la distancia nueva y el aviso se vuelve a registrar una sola vez; cambio de saca de mujeres → la lista se rehace. Repaso `guionC.js`: 56 de 56. **Sin teléfono real.**

**Pendientes / ojo (de la auditoría de encargados del mismo día, sin tocar):**
- Con el reloj automático apagado, los botones «−/+» del avance parten de `currentGrupoActual`, que no sigue al avance calculado: viendo el cambio 10, «+» manda a todos al cambio 1 (probado en simulación).
- En la base quedó `config/day0/autoOffset = -9` (y `config/auto/day0/offset`): el Lunes todos los teléfonos irían 9 minutos atrasados. `_deriveCambioFromAnchor` dice que el ajuste es solo del encargado, pero el oyente de `config` se lo pone a todos.
- Editar el mapa: un toque agrega un cambio y «Eliminar» borra sin preguntar, para todos.
- `changeDayDate` viendo mujeres recalcula `daySacaMuj` de martes a viernes con la regla de los hombres.
- El `onchange` de `cS` escribe con `db.ref` directo y se salta el modo ensayo.
- Punto de regreso si algo sale mal: `ff0e1ce`.

---

## 2026-12-25 — Cargadoras: su lista y sus avisos con el orden de las mujeres

**Agente:** Claude (Claude Code)  **Commit:** `4600102`  **Rama:** `claude/avisos-cargadoras`

**Qué cambié:** Javier preguntó «¿Se puede corregir lo de la Virgen?» (los avisos de las cargadoras). Al revisarlo salió una falla más grande que la del aviso, y se corrigió todo junto, solo en `app.js`:
- **La lista de la cargadora salía con el orden de los hombres.** El oyente de `config/dayN` ponía en «Sale grupo» (`cS`) el dato `s`, que es la saca de los hombres, a todo el mundo. A una cargadora con su grupo guardado le armaba toda la lista (cambios, horas y lugares) con ese orden el martes (17 en vez de 27), el viernes (16 en vez de 22) y el Santo Entierro (5 en vez de 6), aunque el letrero de la Virgen sí decía el grupo correcto. Ahora `s` solo mueve `cS` a quien está viendo a los hombres; viendo a las mujeres solo actualiza `daySaca`.
- **El orden de las mujeres llega de la base.** En el oyente de `grupoActual/dayN`, si la persona ve a las mujeres y `sacaMuj` no coincide con `cS`, se pone y se recalcula (salvo que la persona esté escribiendo en esa casilla). Así su lista sigue lo que pongan los encargados (como la de los hombres sigue `config`) y se corrige sola en los teléfonos que guardaron el orden equivocado.
- **`syncConfig()`**: un encargado que está viendo a las mujeres ya no escribe la saca de ellas en `s` (pisaba la de los hombres para todos); manda `daySaca[currentDay]`.
- **Avisos con la app cerrada (`updatePushToken`)**: para cargadoras usa `daySacaMuj` y suma la distancia de la Virgen (`_virgenDesf()`, el mismo dato de `getEffCambio`), porque el servidor cuenta los cambios de Jesús. El registro lleva además `desf`. Tope: una cargada que cae cuando Jesús ya asentó se anota de modo que «Preparate» salga a más tardar al asentar Jesús (el servidor no cuenta más allá del total).
- **`_pushResync()`**: se rehace el registro cuando cambia la distancia o el orden de las mujeres, pero solo estando en el día del registro (`_pushRegBase`, `_pushRegDay`): mirar otro día no pasa el aviso a ese día.
- **Alerta con la app abierta (`checkVibrate`)**: para cargadoras resta la distancia de la Virgen.
- Funciones nuevas: `_virgenDesf`. Ninguna renombrada ni borrada. No se tocó la base, el servidor, el diseño ni `CACHE_NAME`. Para los hombres todo queda igual.

**Verificación:** `node --check app.js`. A 390×844, las dos apps, con estos archivos servidos sobre el sitio publicado (Edge sin ventana) y con dobles de prueba (nada se escribió en la base): 56 comprobaciones, todas bien, sin errores.
- Confirmado primero en la app publicada: cargadora del grupo 5, martes → veía los cambios 16, 43 y 70; los suyos son 6, 33 y 60. Santo Entierro → veía 1, 24, 47…; son 23, 46, 69…
- Con el cambio: lista con el orden de las mujeres en los cinco días; registro del aviso = su lista + distancia; pasado por el programa real del servidor (`functions/avisos.js`), «AHORA» sale justo cuando la Virgen llega a su cambio y «Preparate» tres antes; la distancia cambia → se registra una sola vez; orden equivocado guardado → se corrige al llegar el avance; encargado viendo mujeres → en `config` va la saca de los hombres; hombres sin cambio.
- Repaso de alertas marcadas y «Anotar hora»: igual que antes.
- **No probado en un teléfono real, ni con un aviso de verdad, ni en una procesión.**

**Pendientes / ojo:**
- La distancia de la Virgen hoy está en 0 en la base (`grupoActual/dayN.desfase`; los reinicios la dejan en 0) y la mueven los encargados durante la procesión. Con la app cerrada el teléfono se queda con la distancia de la última vez que se abrió: para que sea exacto falta que el servidor (`tickProcesion`) lea la distancia al mandar. Es aparte y pide desplegar la función.
- Las cargadas de la Virgen que caen cuando Jesús ya asentó no tienen aviso «AHORA» (ni la app ni el servidor cuentan más allá del total si un encargado no lo empuja).
- «Movidos Virgen» solo cambia el letrero, no la lista ni los avisos. Sin tocar.
- `checkVibrate` (alerta con la app abierta) solo corre cuando llega un avance escrito por un encargado, no con el avance calculado. Sin tocar.
- El oyente del avance descarta lo que trae una hora más vieja que la del teléfono: un cambio de distancia puede no llegar a un teléfono que acaba de calcular su avance. Sin tocar.
- Corrección a la entrada de abajo: los avisos con la app cerrada **ya no** dependen de un encargado conectado; desde el 24-dic los manda `tickProcesion` cada minuto.
- Punto de regreso si algo sale mal: `ab0430e`.

---

## 2026-12-25 — Alertas que quedan marcadas y «Registrar cargada» sin botón grande

**Agente:** Claude (Claude Code)  **Commit:** `b3bf604`  **Rama:** `claude/alertas-marcadas`

**Qué cambié:** dos pedidos de Javier el mismo día. «Revisa los avisos popup y las alertas; cuando se activa, el menú debe quedar marcado», y sobre «Registrar cargada» preguntó qué lógica tenía y si era práctico; de tres opciones eligió la recomendada. Vio capturas de las dos cosas en la copia de prueba y dio «Dale» a publicarlas.
- **Alertas (`app.js`, sección de push; `app.css`; los dos `index.html`).**
  - La falla: al primer toque la app pide el permiso del navegador, pero aceptar no registraba nada y el menú seguía en «Activar notificaciones». Ahora, si la persona acepta, `_pushAuto('aviso')` termina de activar y sale un aviso corto arriba (`_pushNote`, en el recuadro `#pushNotiBanner` que ya existía). Si el permiso ya estaba dado de antes y no había registro, se activa callada al abrir (`_pushAuto('callado')`).
  - `_alertsOn()` y `_alertsMark()`: el botón «Alertas» de «En vivo» queda marcado (clase `on`, palomita) y la fila «Alertas y avisos» del menú también (`mm-on`, «Activadas para tu grupo»), con los avisos de app cerrada o con la alerta de «mi cargada» encendida. El recuadro de la ventana dice «Alertas activadas · …» (decía «Push activo»).
  - «Desactivar» se respeta: guarda `pushOff` en el teléfono y no se reactivan solas.
  - `_pushResync()`: el registro del aviso se refresca al abrir la app (queda para la procesión del día) y cuando la persona cambia de grupo; no escribe de más (`_pushRegKey`).
  - `getPushToken(modo)` acepta el modo (ventana, aviso corto o callado); `initPush()` ya no se repite; el error deja de salir en inglés.
- **«Registrar cargada» (`app.js`: `renderLiveImpl`, `markDoneWithTime`, `confirmTimePick`, `resetLive`, `initMap`; `app.css`: `.lc-note`, `.live-next`).**
  - Fuera el botón grande «Registrar cargada» y «Registrar con otra hora» de la tarjeta principal. Las cargadas se siguen marcando solas con el avance, como ya pasaba.
  - El día de la procesión, la cargada que ya pasó trae «Anotar hora» (`.lc-note`) para quien quiera guardar su hora real; abre el selector de siempre, ahora como ventana (`dlg-overlay`) y no dentro de la lista, que se redibuja y se lo llevaba.
  - «Quitar la última hora anotada» y «Borrar las horas anotadas» solo salen si la persona anotó alguna.
  - `_dropOldCarryTimes()`: lo anotado fuera de la fecha de esa procesión (de un día antes a dos después) se borra solo. Corre en `initMap` cuando las fechas del año ya están puestas (`window._datesReady`). Antes no caducaba: una prueba o lo del año pasado salía como hecho, hasta «¡Completaste todas tus cargadas!» a 87 días.
- Ninguna función renombrada ni borrada (`markDone` queda definida, sin botón). No se tocó la base de Firebase ni `CACHE_NAME` (no cambió ninguna imagen).

**Verificación:** `node --check app.js`. A 390×844, las dos apps, claro, oscuro y letra grande, con estos archivos servidos sobre el sitio publicado (Edge sin ventana), sin errores y sin nada fuera de pantalla:
- Alertas, con dobles de prueba (no se escribió en la base ni se pidió un registro real): se marca al aceptar el permiso; menú y ventana marcados; cambiar de grupo actualiza el registro una sola vez; «Desactivar» se respeta al reabrir; permiso dado de antes activa callado; marcado desde que abre; la alerta de «mi cargada» también marca; ventanas de pregunta, bloqueadas y falla.
- Registrar: hoy no sale ningún botón; cinco registros del año pasado se borran solos; registros del 22-mar-2027 se conservan; simulando el día con el avance en el cambio 30, las dos que pasaron quedan marcadas con «Anotar hora» (78×44), la ventana no manda al mapa y anotar, quitar y borrar funcionan.
- Repaso del mapa: «Ver en el mapa» y la pestaña «Mapa» siguen bien en las dos apps.
- **No probado en un teléfono real, ni con un aviso de verdad llegando, ni en una procesión.**

**Pendientes / ojo:**
- El registro del aviso lleva el día: queda para la procesión del día en que se abre la app. Quien no la abra ese día no recibe aviso con la app cerrada.
- Para cargadoras, `updatePushToken` calcula con la saca de hombres (`daySaca`) y no con `daySacaMuj`: martes, viernes y Santo Entierro pueden avisar a destiempo. Sin tocar.
- ~~Los avisos con la app cerrada siguen dependiendo de que un encargado escriba el avance.~~ Error de esta entrada: desde el 24-dic los manda `tickProcesion` cada minuto, sin encargado.
- Código sin uso que no se tocó: `triggerAlert`/`alertBanner`, `watchGrpCfg`, `markDone`, estilos `.live-register-*` y `.time-picker`.
- Punto de regreso si algo sale mal: `e2538f3`.

---

## 2026-12-25 — Siete mejoras, fotos livianas, mapa que carga al tocarlo y urna sin recuadro negro

**Agente:** Claude (Claude Code)  **Commit:** `f80d968`  **Rama:** `claude/mejoras-en-vivo`

**Qué cambié:** tres pedidos explícitos de Javier («Dale a todas» a las mejoras; «Dale» a las fotos livianas y al mapa que carga al tocarlo; «Dale» a publicar y a arreglar el recuadro de la urna). Vio capturas de todo en la copia de prueba antes de publicar.
- **«Va por…» arriba y en grande** (`app.js`, dentro de `updateBanners`: `_whereNow`, `_setProg`; `app.css`: `.gb-where`, `.gb-rest`): con la procesión caminando, la tarjeta de quién carga dice «Va por: calle (referencia)». En la salida, el regreso y las cortesías antepone la calle. Sin calle queda el texto de antes. De paso la tarjeta ya no se ensancha con textos largos (`#bannersContainer`, `.gb{min-width:0}`).
- **Santo Entierro sin morado en el mapa** (`_routeColor`): línea gris oscuro en claro y dorada en oscuro; puntos de «mis cargadas» dorados y referencias en gris.
- **Mapa oscuro en modo oscuro** (`_isDarkTheme`, `_mapStyles`, `_applyMapTheme` llamada desde `applyTheme`); los rótulos del mapa se leen en oscuro (`.ref-label`).
- **Nombres de avenidas más cortos** en `CALLES_REF` (`routes-data.js`, regenerada fuera del repo con `referencias\calles\nombrar.js`): Av. Ramírez de Quiñónez, Av. Flavián Mucci, Av. Langenegger, Av. Morazán, Av. Claudia Lars. **Elegidos por el agente; falta que Javier los confirme.**
- **«Grupo 16 (6:45 p.m.)»** en vez de «18:45 p.m.» (`routes-data.js`).
- **Pantallas de encargados con los colores del tema:** `updateAdminLiveControls`, `renderAdminList`, `_showGoogleLoginModal`, el epílogo y `showOffSeasonBanner` dejan los colores escritos en línea y usan clases (`.adm-*`, `.login-box`, `.off-season`, `.sp-epilogo`, sección 9 de `app.css`).
- **Fotos livianas, mismo nombre:** `jesus.jpg` 273→113 KB, `maria.jpg` 226→97, `se-entierro-v2.webp` 141→90, `se-virgen-v2.webp` 170→90 (600 px de ancho, calidad 80).
- **Urna sin recuadro negro:** `se-entierro-marker.png` y `se-virgen-marker.png` traían un cuadro negro opaco detrás del círculo; ahora es transparente. No se cambió el dibujo ni el color del aro.
- **`CACHE_NAME` → `semana-santa-v119`** (`firebase-messaging-sw.js`), porque se reemplazaron seis imágenes.
- **Mapa que carga al tocarlo.** Las dos páginas ya no traen la etiqueta de Google Maps: dejan `window._MAPS_URL` (misma llave). `app.js`:
  - `_bootLazy()` arranca la app en `DOMContentLoaded` con el mapa de relleno que ya existía (`_mapsStub`) y `initMap(true)`.
  - `showView(0)` llama `_needMap()` → `_mapStartLoad()` pide el programa de Google con `callback=_mapsArrived`. `_mapsArrived()` suelta lo dibujado sobre el relleno, crea el mapa (`_createMap()`, sacada de `initMap` sin cambiar lo que hace), redibuja el día, repite el último dato de las andas (`_andaCb`, `_andaLast`) y corre la acción que quedó en cola (`_mapPend`, `_whenAnda`) cuando el mapa avisa `idle`.
  - Mientras carga: «Cargando mapa…». Si falla o pasan 15 s: aviso «El mapa no cargó por la señal…» con «Reintentar mapa» (`_mapMsg`, `_mapLoadFailed`, `_mapRetry`; `.map-msg` en `app.css`). «En vivo» sigue funcionando.
  - `window._mapsGap`: mientras el programa de Google está a medias, las funciones que dibujan solas (`drawRouteLine`, `fitBounds`, `renderMarkers`, `renderMarkersW`, `renderWPmarkers`, GPS, `listenAnda`, AHSEC) no tocan el mapa.
  - El teléfono que ya abrió el mapa alguna vez (`localStorage.mapUsed`) lo deja preparándose solo 3 s después de arrancar, salvo con «ahorro de datos».
  - Una página vieja guardada (con la etiqueta de Maps) más este `app.js` sigue funcionando como antes: sin `_MAPS_URL` no se activa nada de esto.
- **Arreglo de una falla que ya estaba publicada:** la primera vez que se tocaba «Ver en el mapa» desde «En vivo», el mapa quedaba en la vista general en vez de acercarse a la cargada. Google guarda el `fitBounds` pedido con el mapa escondido y lo aplica al mostrarse, después del acercamiento. Ahora `fitBounds()` lo anota (`_fitPend`) si el mapa está escondido y `showView(0)` lo aplica (`_fitLater`); `zoomTo`, `zoomChange` y `buscarAnda` mandan sobre él.
- Ninguna función renombrada ni borrada (287 → 304). No se tocó la base de Firebase.

**Verificación:** `node --check` en `app.js`, `routes-data.js` y `firebase-messaging-sw.js`. A 390×844, las dos apps:
- Mejoras: en local con el emulador, todos los cambios del Lunes (103) y del Santo Entierro (147) con la procesión caminando, letra normal y grande, claro y oscuro: nada se sale y sin errores. Controles de encargado: 13 botones de 48 px o más, sin colores escritos.
- Mapa: con estos archivos servidos sobre el sitio publicado (Edge sin ventana), sin errores: al abrir no se pide nada del mapa a Google; al tocar «Mapa» salen todos los puntos y la línea en los cuatro días; «Ver en el mapa» quedó acercado a la cargada 8 de 8 veces (primera vez y con el mapa ya preparado); cambio de la lista y buscar anda; sin señal sale el aviso y «Reintentar» lo trae; señal lenta; página vieja con programa nuevo.
- Peso de la primera visita, 12 s en «En vivo» sin abrir el mapa: Nazareno 1,120 → 549 KB; Santo Entierro 997 → 521 KB.
- **No probado en un teléfono real.**

**Pendientes / ojo:**
- Mejora que quedó fuera: probar un aviso de verdad en el teléfono de Javier (necesita su teléfono y revisar cómo mandarlo solo a él).
- Los nombres cortos de avenidas esperan la confirmación de Javier.
- Con señal lenta, el mapa puede quedar unos segundos en blanco después de «Cargando mapa…» mientras bajan sus piezas; igual pasaba antes.
- Quedan 106 KB de Google al abrir que no son del mapa: el inicio de sesión de encargados (`accounts.google.com/gsi/client`).
- Los íconos (`icon-512.png` 316 KB, `icon-192.png` y `se-icon-192.png` 65 KB cada uno) siguen pesando 446 KB de la precarga.
- Punto de regreso si algo sale mal: `8fc616a`.

---

## 2026-12-24 — Referencias por calles en cada cambio (y arreglo del mapa fijo del Martes)

**Agente:** Claude (Claude Code)  **Commit:** `0d97f9b`  **Rama:** `claude/referencias-por-calles`

**Qué cambié:** pedido explícito de Javier. Las referencias de «casa + color» no le funcionan («hay muchas casas») y pidió que todos los cambios de todas las procesiones lleven una referencia por calles, dejando la anterior entre paréntesis. Vio la lista de los 503 cambios y las capturas en local antes de publicar.
- `routes-data.js`: tabla nueva `CALLES_REF` al final del archivo. Por día (0 Lunes, 1 Martes, 2 Miércoles, 3 Viernes, 4 Santo Entierro), una fila `[lat, lng, texto]` por cambio, en el orden de la ruta. El texto es la calle por donde va la procesión y con cuál hace esquina («Av. Rafael Campo y 4.ª Calle») o entre cuáles queda, en el orden en que camina («Av. Rafael Campo, entre 4.ª y 6.ª Calle»). Cuando caen varios cambios en la misma cuadra sin otra seña, va por metros («1.ª Calle Ote., 40 m después de la 8.ª Av. Nte.»). Texto vacío = la calle no tiene nombre en el mapa o el punto está dentro del atrio.
- Los nombres salen de OpenStreetMap (no de Catastro ni del CNR). La tabla se genera fuera del repo, en `Documents\procesion-sonsonate-app\referencias\calles\` (`puntos.js` → `calcular2.js` → `nombrar.js`); la lista para revisar es `referencias\calles-propuesta.html`.
- `app.js`, tres funciones nuevas (ninguna renombrada ni borrada): `_streetRef(mc)` busca la calle del cambio por su número y la comprueba con la coordenada (si el punto se movió, toma la más cercana a menos de 12 m; si no hay, devuelve vacío y todo queda como antes); `_withStreet(nombre, mc)` arma «calle (referencia)»; `_refHtml(texto)` lo parte en dos renglones para las tarjetas.
- `_displayRef` pasa por `_withStreet`: «Entre A y B» y «Cerca de A» se cambian por la calle sola; un nombre propio queda entre paréntesis; Salida, Regreso y Cortesías no cambian; la hora oficial del Santo Entierro se conserva. Los avisos y textos planos reciben «calle (referencia)» en una sola línea.
- En pantalla (`renderLiveImpl`, `renderSpectatorView`, `renderTable`, `openPointInfo`) la calle va arriba en letra fuerte y lo del paréntesis debajo, más pequeño (`.ref-st` / `.ref-lm` en `app.css`; en la tarjeta grande los nombres largos bajan un tamaño con `.ref-long`).
- **No se tocó la base:** las 216 referencias de `positions/refsGlobal` y los rótulos del mapa quedan igual.
- **Arreglo aparte, con el visto bueno de Javier:** `restoreMapView` fallaba (`sv.bounds.north`) cuando el encuadre guardado del día no trae `bounds`; es el caso de `config/day1/mapLock` en la base. Pasaba al volver al Martes por segunda vez y cortaba `switchDay` antes de reiniciar los escuchas del día. Ahora, sin `bounds`, fija centro y zoom y no cerca el mapa.

**Verificación:** `node --check` en `app.js` y `routes-data.js`. En local a 390×844 con el emulador, las dos apps: las cinco procesiones muestran la calle en 102/79/128/43/144 cambios (lo esperado), no queda ningún «Entre…» y solo un «Cerca de…» (Santo Entierro 117, calle sin nombre); nada se sale de la pantalla con letra normal ni grande; sin errores de la app en consola; ida y vuelta al Martes cinco veces sin error. No probado en local: la ventanita del mapa (Google Maps no carga en localhost) ni un teléfono real.

**Pendientes / ojo:**
- Calles sin nombre en el mapa (quedan con la referencia de antes): zona «Rutilio Durán» (Miércoles 102, 104 y 105; Santo Entierro 114, 115 y 117), Lunes 89, Martes 1-2 y Santo Entierro 76. Falta que Javier diga cómo se llaman.
- En el cruce del centro el mapa trae dos nombres para la misma calle («Calle a San Antonio» y «Calle Obispo Marroquín»); se usó el de la calle por donde pasa la procesión. Falta confirmar cuál usa la gente.
- «5a Calle Sur» del mapa se puso como «5.ª Av. Sur» (corre como avenida). Falta confirmar.
- Si se mueve un cambio más de 12 m o se cambia la ruta, ese cambio pierde la calle hasta regenerar `CALLES_REF`.
- Los nombres largos («Av. Oidor Pedro Ramírez de Quiñónez») ocupan hasta tres renglones.

---

## 2026-12-24 — Rediseño visual completo: fondo claro, modo oscuro, íconos nuevos

**Agente:** Claude (Claude Code)  **Commit:** `7556a0f`  **Rama:** `claude/rediseno-visual`

**Qué cambié:** pedido explícito de Javier («que se vea simple, sencilla, con buen tamaño… una ingeniería completa al diseño»). Una primera versión que solo agrandaba la letra no le convenció («no le veo mucha diferencia»); eligió entre tres maquetas: **fondo claro, y oscuro cuando el teléfono está en modo oscuro**, con íconos mejores.
- **Dos temas.** Claro de fábrica; oscuro cuando el teléfono está en modo oscuro o cuando la persona lo fija en Configuración → Apariencia (Automático / Claro / Oscuro, se guarda en `localStorage.procTheme`). El `<html>` lleva `data-theme="light|dark"`: lo pone un script corto en el `<head>` de las tres páginas (antes de pintar, sin parpadeo) y lo mantiene `applyTheme()` en `app.js`, que también sigue al teléfono si cambia de modo con la app abierta. Funciones nuevas: `applyTheme`, `setTheme`, `renderThemeButtons`, `_systemDark`.
- `app.css` reescrito (antes ≈560 líneas de capas encimadas). Todos los colores salen de variables en cuatro bloques: `:root` (claro), `:root[data-theme="dark"]`, `body.se-mode` y `:root[data-theme="dark"] body.se-mode`. Santo Entierro solo cambia variables (negro, gris, blanco y dorado). Ninguna letra baja de 13 px (antes había de 7 a 12 px); lo que se toca mide 48 px o más.
- **«En vivo» reordenado** (el HTML no cambia de orden: lo acomoda `order` en `app.css`, con `#livePanel` y `.live-sticky` en `display:contents`): 1) mi próxima cargada, en una sola tarjeta con el lugar y la hora en grande y el botón «Registrar cargada» adentro; 2) avisos del día; 3) quién carga ahora, una tarjeta por imagen con su foto; 4) reloj del grupo; 5) resumen de mi grupo; 6) avance; 7) lista; 8) deshacer / reiniciar; 9) accesos rápidos. La portada con foto (`.procession-hero`) sigue en la página pero oculta: la foto pasó a las tarjetas de «quién carga ahora».
- **Listas:** el lugar a la izquierda, la hora a la derecha y el número de cargada (o de cambio, en modo espectador) en un círculo; las ya hechas llevan un visto bueno.
- **Íconos:** juego nuevo de íconos de trazo en el bloque `<svg class="ui-symbols">` de las dos apps (mapa, cruz, ubicación, campana, compartir, ojo, menú, instalar, ajustes, visto bueno, flecha, deshacer, libro, llave, salir). Se quitaron los emojis de lo que ve todo el mundo (títulos, avisos, menú, Vía Crucis, ventanita del mapa). Quedan los círculos de color de las cargadoras y los de las herramientas de editor.
- `jesus-nazareno/index.html` y `santo-entierro/index.html`: el cuerpo se rehízo con el mismo molde para las dos; 124 estilos en línea → 24 (los que quedan son `display:none` que maneja el JS). Se conservan todos los `id` y todos los `onclick`/`onchange`.
- `app.js`, solo plantillas de presentación (ninguna función renombrada ni borrada): `updateBanners`, `renderLiveImpl`, `renderSpectatorView`, `updateCountdown`, `updateCrono`, `openPointInfo`, `renderWPmarkers`, `openCfg`, `renderAdvancedBody`, `renderModeButtons`, `renderTextSizeButtons`, `showGroupGrid`, `customAlert`, `_customDialog`, `markDoneWithTime`, `showPushPreDialog`, `updatePushUI`, `toggleGps`, `toggleAll`, `ensureSpectatorButton`, `openMainMenu`, `renderSpiritual`, el aviso de versión nueva y el selector inicial del Santo Entierro en `readParams`.
- **Referencias visibles para todos en el mapa:** antes solo se dibujaban en modo edición. Ahora cualquiera ve un punto gris al acercar (zoom ≥ `REF_DOT_ZOOM` = 17) y el nombre debajo desde zoom ≥ `REF_LABEL_ZOOM` = 18; no se pueden arrastrar y un mismo nombre a menos de 60 m se rotula una sola vez. En modo edición todo sigue igual.
- **Ventanita del mapa:** abre con el nombre del lugar en grande, debajo «Grupo · Cambio» y la hora, y un botón ancho «Ver la calle (Street View)».
- El selector de «otra hora» se abre dentro de la tarjeta de la cargada (buscaba `.live-btn-done`, que ya no existía, y caía al final de la lista).
- El aviso de instalar la app pasó de flotar arriba a una barra sobre las pestañas de abajo.
- `index.html` (elegir procesión): mismos dos temas; solo cambió su `<style>`, el script del tema y dos títulos.
- Textos tocados: «OK» → «Entendido»/«Aceptar», «Registrar cargada #n» → «Registrar cargada», «Hora» → «Registrar con otra hora», «Deshacer última» → «Deshacer la última», «Forzar actualización ahora» → «Actualizar ahora», «Street View» → «Ver la calle (Street View)», «Push (app cerrada)» → «Avisos con la app cerrada».
- **Ajustes tras verlo Javier (24-dic, noche):** (1) se quitó la fila de cuatro números del resumen, que repetía la cabecera y «Mis cargadas»; queda una línea «Asienta el grupo #n» (las cargadoras ven además su color y «n×2 cambios»). (2) El reloj «Este grupo lleva» va oculto hasta que la procesión camina (`hidden` en `.live-crono`; lo pone `renderLiveImpl` y lo mantiene `updateCrono`). (3) Fuera del día de la procesión la tarjeta ya no dice «Cargada en curso» ni «MUY PRONTO» (salían cualquier tarde del año porque la hora se comparaba con el reloj de hoy): dice «Faltan N días para la procesión». Función nueva `_daysToProcession()`, usada en `renderLiveImpl` y `updateCountdown`; el propio día todo se comporta como antes. (4) La fecha de la cabecera dice «22 de marzo» («22 mar» en modo espectador y en la línea del editor, para que quepa). (5) La foto de «quién carga ahora» pasó de círculo de 56 px a estampa de 76×96 px (52×64 la segunda).
- **Compacto y de orilla a orilla (pedido de Javier: «más compacto, sin tanto margen»):** en «En vivo» las piezas dejaron de ser tarjetas sueltas y son franjas que van de orilla a orilla (sin margen a los lados ni esquinas redondas; el texto guarda `--pad` por dentro y `#v1.a` ya no lleva relleno lateral). «Quién carga ahora» y la lista van como filas seguidas separadas por una línea; la fila que toca se marca con fondo suave y una raya a la izquierda. Cabecera con controles de 44 px; barra inferior de orilla a orilla (52 px, la pestaña activa con una raya arriba); accesos rápidos en una sola fila de 52 px con el ícono junto al texto; botón «Registrar cargada» de 52 px. Fotos de 60×76 y 44×54. `--hdr-h` = 83 px (85 con letra grande) y `--tabs-h` = 53 px, medidos.

**Qué NO toqué:** Firebase, reglas, rutas, cálculo de turnos y horas, GPS, push, acceso de administrador, `routes-data.js`, service workers, imágenes. `showView(n)` sigue con 2 `.vtab` y 2 `.pnl` en el mismo orden. Las pantallas de administración (`updateAdminLiveControls`, `renderAdminList`, login de Google, pantalla negra, botones de edición del mapa) conservan sus colores en línea, pensados para fondo oscuro: los dos primeros van dentro de un recuadro oscuro (`#adminLiveControls`, `#adminListContainer` en `app.css`) para que se lean en los dos temas. Los botones sobre el mapa quedan oscuros en los dos temas.

**Cómo lo verifiqué:** `node --check app.js`. Servidor local + emuladores de Firebase con copia de los datos, a 390×844, las dos apps en claro y en oscuro: sin errores en consola; las pestañas alternan; Ver mapa / Alertas / Compartir responden; sin scroll horizontal (390/390), también con letra grande; Santo Entierro sin morado ni verde en ninguno de los dos temas (barrido de colores calculados de todos los elementos: 0); cabecera y barra inferior miden lo que dicen las variables (93 y 73 px; 95 con letra grande). Se abrieron configuración (con Apariencia), alertas, menú, selector inicial, colores, cuadrícula de grupos, modo espectador y selector de hora. Todos los `id` y manejadores del HTML anterior siguen presentes. Los ajustes se comprobaron con la fecha de hoy (faltan 88 y 93 días) y simulando el día de la procesión con la procesión caminando (vuelven «Faltan 5 cambios», la cuenta por reloj y el reloj del grupo); también con una cargadora (su color sale en la línea). El diseño compacto se midió a 390×844 en las dos apps, como cargador y como espectador, con letra normal y grande: sin desbordes, nada que se toque mide menos de 44 px, el mapa ocupa 708 px sin mover la página y no hay errores en consola.
El mapa de Google **no carga en local** (la llave no acepta `localhost`): la ventanita y las referencias se probaron cargando las dos funciones nuevas sobre la app publicada, solo en el navegador de prueba (Viernes: 47 puntos, 44 con nombre a zoom 18; desaparecen al alejar).

**Pendiente / riesgos:** no probado en un teléfono real ni con sesión de editor. El mapa de Google no tiene versión oscura (sigue claro en modo oscuro). La línea de la ruta en el mapa sigue morada también en Santo Entierro (`strokeColor:'#9333ea'` en `app.js`, viene de antes; no se tocó por ser código del mapa). El selector de día dice «Lun / Mar…» porque así lo escribe `routes-data.js`. Etapa 2: pasar a clases las pantallas de administración.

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
