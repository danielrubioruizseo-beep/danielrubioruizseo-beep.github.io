# Web de Pit Reflex

Web pública del juego Pit Reflex, servida con GitHub Pages en
https://danielrubioruizseo-beep.github.io/

| Archivo | Qué es |
|---|---|
| `index.html` | Portada del juego. |
| `pit-reflex/privacy-policy.html` | Política de privacidad (español e inglés). Se genera desde el juego con `node scripts/make-privacy.mjs`; no la edites a mano. |
| `pit-reflex/jugar/` | Versión jugable en el navegador. Se genera desde el juego con `npm run web:publish`; no la edites a mano. |
| `flores-preservadas/` | Tienda online de Cristina Díaz · Flores Preservadas, en preparación (`noindex`). Se genera con `node tienda-src/build.mjs`; no la edites a mano. |
| `tienda-src/` | Código y contenido de la tienda. Ver `tienda-src/README.md`. |
| `alas-de-bretana/` | «Las Alas de Bretaña», plataformas y acción medieval en cuatro actos y diez escenas, jugable en móvil y navegador e instalable como app (PWA: `manifest.webmanifest` + `sw.js`) (`noindex`). HTML + JS sin compilación: se edita a mano en `alas-de-bretana/js/` (las escenas están en `level.js`). |
| `alas-android/` | Envoltorio Android de «Las Alas de Bretaña» (un WebView a pantalla completa, sin permisos). `build.sh` genera el APK con las build-tools de Android, sin Gradle; el APK y el almacén de claves no se guardan aquí. |
| `404.html` | Página de error. Si se recarga dentro de la versión jugable, vuelve a su inicio. |
| `app-ads.txt` | Lo exige AdMob. Se añade cuando AdMob dé la línea con el ID de editor (`pub-…`). |

El código del juego está en un repositorio privado aparte.
