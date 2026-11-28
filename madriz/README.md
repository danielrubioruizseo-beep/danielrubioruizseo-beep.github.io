# Madriz Gamberro

Prototipo de juego de mundo abierto ambientado en Madrid, de Sol a la M-40.
Tono gamberro con acción de dibujos animados: hay disparos y cohetes contra los coches,
pero nunca sangre ni daño a las personas.

- Sin dependencias ni compilación: `index.html` carga los archivos de `js/` en orden.
- Para probarlo en local: `python3 -m http.server` en la raíz del repo y abrir `/madriz/`.
- Todo el arte se dibuja por código (canvas 2D y WebGL); no hay imágenes ni audios.

## Controles

| Gesto | A pie | Al volante (vista aérea) | Al volante (vista 3D) |
|---|---|---|---|
| Dedo puesto | — | — | Acelera solo |
| Arrastrar en cualquier punto | Andar hacia ahí | El coche gira y acelera hacia ahí | Un poco a un lado: cambia de carril. A fondo: gira en el próximo cruce. Hacia abajo: frena y marcha atrás |
| Soltar | Parar | Frena solo | Frena solo |
| Toque corto | Ir a ese punto; sobre un vehículo, subirse | Pitar | Pitar |
| Segundo dedo | — | Freno de mano | Freno de mano |
| Botones | SUBIR | BAJAR o PITAR, COHETE, VISTA 3D | Igual |

Ayudas de conducción (se pueden quitar en la pausa): el coche se mantiene en su carril
y, si apuntas hacia un lado donde hay edificios, guarda el giro para el siguiente cruce.

Teclado: WASD o flechas, `E` acción, `H` pitar, `F` cohete, `C` cámara, `Mayús` freno de mano, `M` mapa, `Esc` pausa.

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
