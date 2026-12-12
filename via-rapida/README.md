# Vía Rápida

Juego de conducción 3D en vertical para móvil, servido como web estática en
`/via-rapida/`. Sin paso de compilación: HTML + módulos ES + three.js incluido en `vendor/`.

## Cómo se juega

- **Girar:** inclinando el móvil (sensor de orientación). En iOS el navegador pide permiso al pulsar JUGAR.
- **FRENO** y **TURBO:** botones en pantalla. El coche acelera solo.
- **Turbo:** se carga mientras no haya toques con otros coches (más rápido cuanto más dura la racha limpia).
  Un roce lateral quita el 25 %, un alcance el 50 %, y la carga se detiene 2,5 s.
- **Tiempo:** cada etapa (4 km) termina en un control que suma segundos. Sin tiempo, se acaba la partida.
- **Etapas:** cada una es una ciudad con su paisaje, su monumento al fondo y su tiempo (ver tabla). Tras la octava se vuelve a empezar con más tráfico.
- **Clima:** con lluvia, nieve o polvo el coche agarra y frena menos, y la pantalla se llena de gotas, vaho, escarcha o barro. Dentro de los túneles el firme está seco.
- **Monedas:** se recogen en la carretera y se suman al acabar (más un premio por distancia). Con ellas se compran coches en el garaje.
- En ordenador: flechas o A/D para girar, ↓ o S freno, espacio turbo, P pausa.

| Etapa | Ciudad | Tiempo | Agarre |
|---|---|---|---|
| 1 | Barcelona (España) | Atardecer en la costa | 100 % |
| 2 | París (Francia) | Día despejado | 100 % |
| 3 | Zúrich (Suiza) | Nevada | 80 % |
| 4 | Roma (Italia) | Tarde cálida | 100 % |
| 5 | Londres (Reino Unido) | Lluvia | 86 % |
| 6 | El Cairo (Egipto) | Tormenta de arena | 90 % |
| 7 | Nueva York (EE. UU.) | Noche | 100 % |
| 8 | Tokio (Japón) | Lluvia nocturna | 86 % |

El punto «recto» de la inclinación se toma de la postura del móvil durante la cuenta atrás (mediana de las
lecturas, no un instante). Si el giro queda descompensado hacia un lado, PAUSA → RECALIBRAR con el móvil en
la postura de conducir.

Requiere HTTPS para el sensor (GitHub Pages lo cumple). Se recomienda bloquear el giro automático de
pantalla o instalar la página en la pantalla de inicio (el manifiesto fija la orientación vertical).

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Estructura, estilos e interfaz (HUD, garaje, tienda, pausa, resultado). |
| `js/config.js` | **Lo que se suele tocar:** coches (precio, prestaciones, forma, aerodinámica), tráfico, reglas (tiempo, turbo, monedas), etapas (`STAGES`: cielo, luz, decorado, clima, túneles y puentes) y packs de monedas. |
| `js/game.js` | Bucle principal, física, tráfico, colisiones, turbo, monedas, cámara y pantallas. |
| `js/track.js` | Generación del trazado (curvas, rasantes, peralte) y reparto de túneles y puentes. |
| `js/world.js` | Carretera, terreno, decorado, túneles, puentes, cielo, monumentos, luces y transición entre etapas. |
| `js/weather.js` | Lluvia, nieve y polvo en 3D, rociones tras los coches y efectos sobre la pantalla (gotas, vaho, escarcha, barro). |
| `js/cars.js` | Modelos 3D de los coches generados por código. |
| `js/textures.js` | Texturas generadas por código (asfalto, árboles, edificios…). |
| `js/audio.js` | Sonido sintetizado (motor, viento, turbo, golpes). |
| `js/input.js` | Inclinación (con calibración), teclado y botones. |
| `js/store.js` | Progreso guardado en `localStorage` (clave `viaRapida.v1`). |
| `sw.js` | Service worker (red primero): permite instalar la web en la pantalla de inicio y jugar sin conexión. |
| `vendor/three.min.js` | three.js r187 (licencia MIT), minificado con esbuild. |

Parámetros de URL para pruebas: `?debug=1` (expone `window.__vr`), `?auto=1` (piloto automático), `?pr=1` (fija la resolución).

## Instalar en el móvil

- **Desde el navegador:** abrir la página y elegir «Añadir a pantalla de inicio» / «Instalar aplicación». Se abre a pantalla completa y en vertical.
- **APK de Android:** ver `../via-rapida-app/`.

## Compra de monedas con dinero real

Está **desactivada** (`PAYMENTS.enabled = false` en `js/config.js`): la tienda muestra los packs como «Próximamente».
No se puede activar solo desde esta web estática, porque el saldo se guarda en el navegador y cualquiera podría
modificarlo. Hace falta una de estas dos vías:

1. **Web:** pasarela (p. ej. Stripe Checkout) + un pequeño servidor que reciba la confirmación del pago y guarde el saldo por usuario.
2. **App en tiendas:** compras integradas de Google Play / App Store (obligatorias para bienes digitales dentro de una app).
