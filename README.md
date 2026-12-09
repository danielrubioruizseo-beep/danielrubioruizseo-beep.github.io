# Web de Pit Reflex

Web pública del juego Pit Reflex, servida con GitHub Pages en
https://danielrubioruizseo-beep.github.io/

Incluye también el prototipo Madriz Gamberro en
https://danielrubioruizseo-beep.github.io/madriz/

| Archivo | Qué es |
|---|---|
| `index.html` | Portada del juego. |
| `pit-reflex/privacy-policy.html` | Política de privacidad (español e inglés). Se genera desde el juego con `node scripts/make-privacy.mjs`; no la edites a mano. |
| `pit-reflex/jugar/` | Versión jugable en el navegador. Se genera desde el juego con `npm run web:publish`; no la edites a mano. |
| `madriz/` | **Madriz Gamberro**: prototipo de juego de mundo abierto por Madrid, Nueva York, París, Londres, Roma y Tokio, con callejero real de OpenStreetMap, para jugar con un pulgar. HTML, CSS y JavaScript sin dependencias ni compilación: se edita a mano (`madriz/index.html` y `madriz/js/`); los callejeros de `madriz/datos/` se generan con `madriz/tools/osm_ciudad.py`. |
| `404.html` | Página de error. Si se recarga dentro de la versión jugable, vuelve a su inicio. |
| `app-ads.txt` | Lo exige AdMob. Se añade cuando AdMob dé la línea con el ID de editor (`pub-…`). |

El código del juego está en un repositorio privado aparte.
