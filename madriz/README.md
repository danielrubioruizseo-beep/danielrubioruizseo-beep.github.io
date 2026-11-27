# Madriz Gamberro

Prototipo de juego de mundo abierto visto desde arriba, ambientado en Madrid.
Tono gamberro y sin violencia explícita: no hay armas ni daño a nadie.

- Sin dependencias ni compilación: `index.html` carga los archivos de `js/` en orden.
- Para probarlo en local: `python3 -m http.server` en la raíz del repo y abrir `/madriz/`.
- Todo el arte se dibuja por código en un `<canvas>`; no hay imágenes ni audios.

## Controles

| Gesto | A pie | Al volante |
|---|---|---|
| Arrastrar en cualquier punto | Andar hacia ahí | El coche gira y acelera hacia ahí |
| Soltar | Parar | Frena solo |
| Toque corto | Ir a ese punto; sobre un vehículo, subirse | Pitar |
| Segundo dedo | — | Freno de mano |
| Botón de acción | SUBIR | BAJAR (parado) o PITAR |

Teclado: WASD o flechas, `E` acción, `H` pitar, `Mayús` freno de mano, `M` mapa, `Esc` pausa.

## Archivos

| Archivo | Contenido |
|---|---|
| `js/util.js` | Utilidades y espacio de nombres `M`. |
| `js/mapa.js` | Madrid en casillas: calles, rotondas, zonas, grafo de tráfico, edificios y mobiliario. |
| `js/arte.js` | Vehículos, mobiliario, árboles y monumentos dibujados por código. |
| `js/render.js` | Suelo en trozos cacheados y dibujo de entidades. |
| `js/entidades.js` | Físicas, tráfico, peatones, policía y nivel de búsqueda. |
| `js/input.js` | Entrada táctil de un pulgar y teclado. |
| `js/audio.js` | Sonido sintetizado con WebAudio. |
| `js/misiones.js` | Las ocho misiones y su lógica. |
| `js/hud.js` | Marcadores, minimapa, mapa grande y avisos. |
| `js/main.js` | Arranque, bucle principal, guardado y menús. |

Los nombres de calles y monumentos son reales; no se usan marcas comerciales.
