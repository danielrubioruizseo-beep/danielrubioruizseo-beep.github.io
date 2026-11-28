# Madriz Gamberro

Prototipo de juego de mundo abierto ambientado en Madrid, de Sol a la M-40.
Estética de cómic de trazo grueso. Tono gamberro con acción de dibujos animados: hay disparos y cohetes contra los coches,
pero nunca sangre ni daño a las personas.

- Sin dependencias ni compilación: `index.html` carga los archivos de `js/` en orden.
- Para probarlo en local: `python3 -m http.server` en la raíz del repo y abrir `/madriz/`.
- Todo el arte se dibuja por código (canvas 2D y WebGL); no hay imágenes ni audios.

## Controles

A pie: arrastra para andar, toca un punto para ir hasta él y toca un vehículo para subirte.

Al volante hay dos modos, que se cambian con el botón «IR POR LIBRE / IR GUIADO»:

| Gesto | Guiado (por defecto) | Por libre |
|---|---|---|
| Dedo puesto | Acelera; el coche sigue su carril solo | — |
| Soltar | Frena | Frena |
| Deslizar a un lado | Girará en el próximo cruce (el gesto contrario lo cancela) | Arrastrar: el coche gira y acelera hacia ahí |
| Deslizar abajo | Frenazo; parado, media vuelta | — |
| Deslizar arriba | Adelantar | — |
| Toque corto | Pitar | Pitar |
| Segundo dedo | Freno de mano (pasa a control libre) | Freno de mano |

Fuera de la calzada (plazas, parques) el control pasa a libre automáticamente.
La vista 3D se conduce con los mismos gestos.

Teclado: flechas o WASD (arriba acelera; izquierda y derecha piden giro), `Q` adelantar, `E` acción,
`H` pitar, `F` cohete, `C` cámara, `Mayús` freno de mano, `M` mapa, `Esc` pausa.

## Qué hay

- Mapa hasta la M-40 con calles y monumentos reales en esquema, 40 estaciones de metro para viajar,
  talleres, recintos deportivos con tres minijuegos, baches, resaltos, socavones y rampas.
- 15 tipos de vehículo con forma, manejo, motor y claxon distintos.
- Policía con cuatro niveles: persecución, disparos al coche y helicóptero con cohetes.
- 34 misiones con requisitos para empezarlas y decisiones dentro de la misión.

## Archivos

| Archivo | Contenido |
|---|---|
| `js/util.js` | Utilidades y espacio de nombres `M`. |
| `js/mapa.js` | Madrid en casillas: calles, rotondas, zonas, grafo de tráfico, edificios, metro y obstáculos. |
| `js/arte.js` | Vehículos, mobiliario, árboles y monumentos dibujados por código. |
| `js/render.js` | Vista aérea: suelo en trozos cacheados y dibujo de entidades. |
| `js/vista3d.js` | Vista trasera en WebGL para conducir. |
| `js/entidades.js` | Físicas, ayudas de conducción, tráfico, peatones, policía, daños y obstáculos. |
| `js/input.js` | Entrada táctil de un pulgar y teclado. |
| `js/audio.js` | Sonido sintetizado con WebAudio. |
| `js/deportes.js` | Minijuegos de fútbol, baloncesto y tenis. |
| `js/misiones.js` | Misiones, requisitos, decisiones y puntos de interacción. |
| `js/hud.js` | Marcadores, minimapa, mapa grande, menús y avisos. |
| `js/main.js` | Arranque, bucle principal, guardado, metro, taller y deporte. |

Los nombres de calles, estaciones y monumentos son reales; no se usan marcas comerciales.
