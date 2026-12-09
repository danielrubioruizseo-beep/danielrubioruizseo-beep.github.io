# Madriz Gamberro

Prototipo de juego de mundo abierto con seis ciudades de trazado real: Madrid (de Sol a la M-40),
Nueva York, París, Londres, Roma y Tokio. La ciudad se elige en la portada o desde la pausa.
Estética de maqueta: edificios con volumen, fachadas con ventanas y sombras, y un ciclo de día y noche con farolas,
faros, ventanas encendidas y neones. Tono gamberro con acción de dibujos animados: hay disparos y cohetes contra los coches,
pero nunca sangre ni daño a las personas.

- Sin dependencias ni compilación: `index.html` carga los archivos de `js/` en orden.
- Para probarlo en local: `python3 -m http.server` en la raíz del repo y abrir `/madriz/`.
- Todo el arte se dibuja por código (canvas 2D y WebGL); no hay imágenes ni audios.

## Controles

En el móvil se juega **siempre en horizontal**, con un pulgar a cada lado. Al pulsar «¡A la calle!» se pide
pantalla completa y se fija la orientación donde el navegador lo permite (Android; se puede quitar en Pausa →
«Pantalla completa»). Donde no se puede fijar (iPhone, giro automático bloqueado, visor incrustado) y la pantalla
sigue en vertical, el juego entero se dibuja girado 90°: hay que coger el móvil de lado, con la parte de arriba a
la izquierda. En horizontal los menús van a dos columnas y el mapa se coloca apaisado; el panel de la misión y las
pistas van arriba, entre los marcadores y el minimapa, para no tapar el coche ni las zonas de los pulgares, y la
placa con el nombre de la calle sale abajo.

Antes de la primera partida se muestra un **mini tutorial** de cuatro pantallas (conducir, a pie, armas, misiones y
policía). Se puede repasar desde la portada o desde Pausa con «Cómo se juega». Con teclado enseña las teclas.

A pie: mantén el dedo en la pantalla y el personaje camina hacia él; toca un vehículo para subirte.

Al volante, por defecto, se conduce con **dos pulgares**:

| Pulsación | Qué hace |
|---|---|
| Mitad izquierda de la pantalla | Gira a la izquierda mientras pulsas (un toque corto corrige poco) |
| Mitad derecha | Gira a la derecha |
| Nada | El coche acelera y sigue la calle solo; en los cruces sigue recto |
| Las dos mitades a la vez | Frena; si se mantiene, marcha atrás. Al soltar se queda parado hasta el siguiente toque |

Al subir al coche espera parado hasta el primer toque. Dos flechas en los bordes marcan las zonas y se
iluminan al pulsar. Funciona igual en la vista aérea y en la 3D.

En Pausa → «Conducción» se puede cambiar a **sigue al dedo** (mantén el dedo sobre la calle a la que
quieras ir y el coche busca la ruta) y a los otros dos modos, que a su vez se alternan con el
botón «IR POR LIBRE / IR GUIADO»:

| Gesto | Por gestos | Por libre |
|---|---|---|
| Dedo puesto | Acelera; el coche sigue su carril solo | — |
| Soltar | Frena | Frena |
| Deslizar a un lado | Girará en el próximo cruce (el gesto contrario lo cancela) | Arrastrar: el coche gira y acelera hacia ahí |
| Deslizar abajo | Frenazo; parado, media vuelta | — |
| Deslizar arriba | Adelantar | — |
| Toque corto | Pitar | Pitar |
| Segundo dedo | Freno de mano (pasa a control libre) | Freno de mano |

Fuera de la calzada (plazas, parques) el control por gestos pasa a libre automáticamente.

El botón con el nombre del arma la dispara (o la salva del tanque). «CAMBIAR ARMA» pasa a la siguiente con
munición. Se empieza con un poco de las tres: huevos, aceite y cohetes.

Teclado: flechas o WASD (con dos pulgares: izquierda y derecha giran, abajo frena y da marcha atrás;
en los modos guiados, arriba acelera e izquierda y derecha piden giro), `Q` adelantar, `E` acción,
`H` pitar, `F` arma, `R` cambiar de arma, `C` cámara, `Mayús` freno de mano, `M` mapa, `Esc` pausa.

## Qué hay

- **Día y noche**: diez minutos de día y diez de noche, empezando de día. En la pausa, «Luz» permite
  dejarlo en ciclo, siempre de día o siempre de noche. Con «Gráficos: ligeros» (se activa solo si el móvil va justo) no hay
  noche ni ventanas, para ahorrar.
- Seis ciudades con su callejero real (OpenStreetMap): calles con su nombre y su curva, parques, ríos,
  plazas, costa y estaciones de metro. Londres y Tokio se conducen por la izquierda.
- En cada ciudad: monumentos dibujados, metro para viajar, talleres, recintos deportivos con tres
  minijuegos, cajas de petardos, baches, resaltos, socavones y rampas.
- 16 tipos de vehículo con forma, manejo, motor y claxon distintos, incluidos el autobús (se coge del
  tráfico o se compra) y el tanque de desfile, que dispara salvas de fogueo y apenas sufre daños.
- Tres armas, siempre contra coches y sin daño a personas (el conductor se baja por su pie):
  - **Huevos**: tapan el parabrisas; el coche hace eses hasta chocar. Al segundo huevazo queda siniestro.
  - **Aceite**: charco detrás de ti; quien te persigue derrapa y hace un trompo.
  - **Cohetes**: el coche sale por los aires y se queda ardiendo.
  Se consiguen en las cajas de petardos y en las tiendas de bromas (🎭). Las armas de partidas
  anteriores (tomates, confeti, pompas, bafles) se canjean por huevos al cargar.
- Tres casas por ciudad (🏠, 600 €, 2.000 € y 5.000 €) con garaje de 2, 4 y 8 plazas: guardan los
  coches con sus mejoras y sirven para esconderse de la policía.
- En el taller (🔧): reparar, repintar, mejorar motor, neumáticos y blindaje (tres niveles cada uno)
  y comprar vehículos. Las mejoras van con el coche: si no se guarda en un garaje, se pierden con él.
- Policía con cuatro niveles: persecución, disparos al coche y helicóptero con cohetes.
- Misiones propias en cada ciudad (34 en Madrid), con requisitos para empezarlas y decisiones dentro.
- El dinero y los seguidores se comparten entre ciudades; las misiones superadas se guardan por ciudad.

## Archivos

| Archivo | Contenido |
|---|---|
| `js/util.js` | Utilidades y espacio de nombres `M`. |
| `datos/<ciudad>.js` | Callejero de cada ciudad, generado desde OpenStreetMap. Se descarga al elegirla. |
| `tools/osm_ciudad.py` | Conversor de un extracto `.osm.pbf` al formato de `datos/` (requiere `pyosmium`). |
| `tools/android/` | Envoltorio Android de pruebas (WebView con el juego dentro) y su script de compilación. |
| `js/mapa.js` | Motor de mapa: grafo de calles, colisiones por campo de distancias, carriles, rutas y sectores. |
| `js/ciudades.js` | Lugares, monumentos y misiones de Madrid, y montaje del contenido sobre el mapa. |
| `js/ciudades_mundo.js` | Lugares, monumentos y misiones de Nueva York, París, Londres, Roma y Tokio. |
| `js/arte.js` | Vehículos, mobiliario, árboles y monumentos dibujados por código. |
| `js/render.js` | Vista aérea: suelo en trozos cacheados, edificios levantados en perspectiva, luz de día y noche y dibujo de entidades. |
| `js/vista3d.js` | Vista trasera en WebGL para conducir. |
| `js/entidades.js` | Físicas, ayudas de conducción, tráfico, peatones, policía, daños y obstáculos. |
| `js/input.js` | Entrada táctil (dos pulgares, dedo y gestos) y teclado. |
| `js/audio.js` | Sonido sintetizado con WebAudio. |
| `js/deportes.js` | Minijuegos de fútbol, baloncesto y tenis. |
| `js/misiones.js` | Misiones, requisitos, decisiones y puntos de interacción. |
| `js/hud.js` | Marcadores, minimapa, mapa grande, menús y avisos. |
| `js/extras.js` | Armas de broma, tiendas, casas con garaje, mejoras del taller y compra de vehículos. |
| `js/main.js` | Arranque, bucle principal, guardado, metro, taller y deporte. |

## Regenerar un callejero

```
pip install osmium
python3 tools/osm_ciudad.py madrid Madrid.osm.pbf datos/madrid.js
```

El recorte, el centro y el sentido de circulación de cada ciudad están en `CIUDADES`, al principio del conversor.

## App Android de pruebas

`tools/android/construir.sh` genera `tools/android/salida/madriz-gamberro-pruebas.apk`: una app mínima con un WebView
que lleva el juego entero dentro (funciona sin conexión), siempre en horizontal y a pantalla completa. El botón Atrás
pausa la partida. El guardado es independiente del de la web.

```
cd tools/android && ./construir.sh
```

- Necesita Java 17 o superior, `python3`, `curl`, `unzip` y Linux de 64 bits. No hace falta Android Studio: las
  herramientas se bajan una vez de Maven Central a `.cache/`.
- Se firma con una clave de pruebas (`pruebas.keystore`, se crea sola y no se sube al repositorio). Un APK firmado con
  otra clave no se instala encima del anterior: hay que desinstalar primero, y con ello se pierde la partida.
- Para instalarlo hay que permitir en el móvil «Instalar aplicaciones desconocidas». No sirve para publicar en una tienda.

## Créditos

Datos cartográficos © colaboradores de OpenStreetMap, bajo licencia ODbL (openstreetmap.org/copyright).
Los nombres de calles, estaciones y monumentos son reales; no se usan marcas comerciales.
