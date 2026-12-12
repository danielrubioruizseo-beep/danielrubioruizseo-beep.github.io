# Vía Rápida

Juego de conducción 3D en horizontal para móvil, servido como web estática en
`/via-rapida/`. Sin paso de compilación: HTML + módulos ES + three.js incluido en `vendor/`.

## Cómo se juega

- **Pantalla:** en horizontal. Con el móvil de pie el juego se pausa y pide girarlo.
- **Girar:** inclinando el móvil como un volante (sensor de orientación). En iOS el navegador pide permiso al pulsar JUGAR.
  Si en algún móvil el giro sale al revés: PAUSA → INVERTIR GIRO.
- **FRENO** y **TURBO:** botones en pantalla. El coche acelera solo.
- **Turbo:** se carga mientras no haya toques con otros coches (más rápido cuanto más dura la racha limpia).
  Un roce lateral quita el 30 %, un alcance el 60 %, y la carga se detiene 3 s.
- **Misiones:** cada misión es un país y se compone de tres etapas de 4 km, una por ciudad. Al final de cada
  etapa hay un control que suma segundos; al cruzar la meta de la tercera ciudad la misión queda completada,
  se cobra el premio y se abre el país siguiente. Sin tiempo, la misión se pierde.
- **Monumentos:** junto a la carretera se levantan los edificios característicos de cada ciudad (modelos 3D
  hechos con código en `js/monuments.js`) y su silueta se ve al fondo durante toda la etapa.
- **Clima:** con lluvia, nieve o polvo el coche agarra y frena menos, y la pantalla se llena de gotas, vaho, escarcha o barro. Dentro de los túneles el firme está seco.
- **Trazado:** tres carriles, pocas rectas y cortas, curvas enlazadas. Las más cerradas no se pueden tomar a fondo: hay que frenar o el coche se abre hacia el quitamiedos.
- **Monedas:** se recogen en la carretera y se suman al acabar (más un premio por distancia y otro por completar la misión). Con ellas se compran coches en el garaje.
- **Vallas publicitarias:** cada 340 m hay una valla de 14 × 7 m (ver «Espacios publicitarios»).
- En ordenador: flechas o A/D para girar, ↓ o S freno, espacio turbo, P pausa.

| Misión | Ciudades (tiempo que hace) | Monumentos |
|---|---|---|
| 1 · España | Barcelona (atardecer en la costa), Sevilla (tarde de calor), Madrid (día despejado) | Sagrada Familia, Torre Glòries, monumento a Colón · Giralda, Torre del Oro, Plaza de España · torres inclinadas, Puerta de Alcalá, Cuatro Torres |
| 2 · Francia | Marsella (costa), Lyon (llovizna), París (anochecer) | Notre-Dame de la Garde, catedral de la Major, castillo de If · basílica de Fourvière, torre Part-Dieu · Torre Eiffel, Arco del Triunfo, Sacré-Cœur |
| 3 · Italia | Milán (niebla), Florencia (tarde cálida), Roma (atardecer) | Duomo, torre con aguja · catedral con su cúpula y campanile, Palazzo Vecchio · Coliseo, San Pedro, Castel Sant'Angelo |
| 4 · Suiza | Ginebra (lago), Berna (nevada ligera), Zúrich (nevada) | Jet d'Eau, catedral de San Pedro · Zytglogge, Münster · Grossmünster, Fraumünster |
| 5 · Reino Unido | Liverpool (cubierto), Edimburgo (niebla y llovizna), Londres (lluvia) | Royal Liver Building, torre de radio · castillo, monumento a Scott · Big Ben, noria, Shard |
| 6 · Egipto | Alejandría (bruma), Luxor (sol de mediodía), El Cairo (tormenta de arena) | ciudadela de Qaitbay, mezquita · templo, colosos · pirámides, esfinge, Torre de El Cairo |
| 7 · EE. UU. | San Francisco (niebla), Las Vegas (anochecer), Nueva York (noche) | pirámide Transamerica, Coit Tower, Alcatraz · torre Strat, pirámide de cristal, noria · Empire State, Estatua de la Libertad, One WTC |
| 8 · Japón | Osaka (atardecer), Kioto (niebla), Tokio (lluvia nocturna) | castillo, Tsutenkaku · pagoda, torii, Pabellón Dorado · Torre de Tokio, Skytree |

Agarre según el tiempo: seco 100 %, niebla 94 %, llovizna 89–90 %, polvo 90 %, nevada ligera 87 %, lluvia 86 %, nevada 80 %.
El tiempo disponible por misión (`RULES.startTime` y `RULES.bonusTime`) se ha ajustado con el piloto automático
(`?auto=1`), no con jugadores reales: es el primer valor a retocar si resulta fácil o difícil.

El punto «recto» de la inclinación se toma de la postura del móvil durante la cuenta atrás (mediana de las
lecturas, no un instante). Si el giro queda descompensado hacia un lado, PAUSA → RECALIBRAR con el móvil en
la postura de conducir.

Requiere HTTPS para el sensor (GitHub Pages lo cumple). Se recomienda bloquear el giro automático de
pantalla o instalar la página en la pantalla de inicio (el manifiesto fija la orientación horizontal).

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Estructura, estilos e interfaz (HUD, garaje, tienda, pausa, resultado). |
| `js/config.js` | **Lo que se suele tocar:** coches (precio, prestaciones, forma, aerodinámica), tráfico, reglas (tiempo, turbo, monedas, premios), misiones (`MISSIONS`: países y ciudades, con su cielo, luz, decorado, clima, túneles, puentes y monumentos) y packs de monedas. |
| `js/game.js` | Bucle principal, física, tráfico, colisiones, turbo, monedas, cámara y pantallas. |
| `js/track.js` | Generación del trazado (curvas, rasantes, peralte) y reparto de túneles y puentes. |
| `js/world.js` | Carretera, terreno, decorado, túneles, puentes, cielo, colocación de los monumentos, luces y transición entre ciudades. |
| `js/monuments.js` | Monumentos de cada ciudad, modelados con piezas sencillas (prismas, cuerpos de revolución, vigas). Para añadir uno: nueva entrada en `MON` y su id en `mon` de la ciudad. |
| `js/post.js` | Posprocesado de imagen (resplandor, desenfoque de velocidad, curva de tono, color, viñeta, grano) y los tres aspectos en pruebas. |
| `js/weather.js` | Lluvia, nieve y polvo en 3D, rociones tras los coches y efectos sobre la pantalla (gotas, vaho, escarcha, barro). |
| `js/cars.js` | Modelos 3D de los coches generados por código. |
| `js/textures.js` | Texturas generadas por código (asfalto, árboles, edificios…). |
| `js/audio.js` | Sonido sintetizado (motor, viento, turbo, golpes). |
| `js/input.js` | Inclinación (con calibración), teclado y botones. |
| `js/store.js` | Progreso guardado en `localStorage` (clave `viaRapida.v1`). |
| `sw.js` | Service worker (red primero): permite instalar la web en la pantalla de inicio y jugar sin conexión. |
| `vendor/three.min.js` | three.js r187 (licencia MIT), minificado con esbuild. |

Parámetros de URL para pruebas: `?debug=1` (expone `window.__vr`), `?auto=1` (piloto automático), `?pr=1` (fija la resolución),
`?look=1|2|3` (aspecto visual en pruebas).

## Aspecto visual (en pruebas)

Hay tres propuestas de aspecto pendientes de elegir. Sin parámetro el juego se ve como hasta ahora; con
`?look=1` (Natural), `?look=2` (Cine) o `?look=3` (Deportiva) se activan el posprocesado de `js/post.js`, las
sombras reales del sol (`World.setShadows`) y el tema de interfaz correspondiente (clases `look-*` al final
de los estilos de `index.html`). Los valores de cada aspecto están en `LOOKS` de `js/post.js`. Cuando se
elija uno, se deja como predeterminado y se borran los otros dos. El coste en un móvil real no está medido.

## Espacios publicitarios

Las vallas salen en todas las ciudades, alternando lado y anunciante, iluminadas de noche. Se definen en
`ADS` de `js/config.js`:

- `every`: tramos de 4 m entre vallas (85 = una cada 340 m, unas 35 por misión).
- `slots`: los espacios. Cada uno tiene `id`, textos y colores del cartel de reserva, e `img`.
- Para poner un anunciante: guardar su imagen (proporción 2:1, p. ej. 1024 × 512) dentro de `via-rapida/`
  y poner su ruta en `img` (p. ej. `'ads/marca.jpg'`). Sustituye al cartel generado en cuanto carga.

Lo que **no** hay todavía: medición de impresiones, rotación por campaña ni carga desde un servidor de
anuncios; las imágenes van dentro del propio juego.

## Instalar en el móvil

- **Desde el navegador:** abrir la página y elegir «Añadir a pantalla de inicio» / «Instalar aplicación». Se abre a pantalla completa y en horizontal.
- **APK de Android:** ver `../via-rapida-app/`.

## Compra de monedas con dinero real

Está **desactivada** (`PAYMENTS.enabled = false` en `js/config.js`): la tienda muestra los packs como «Próximamente».
No se puede activar solo desde esta web estática, porque el saldo se guarda en el navegador y cualquiera podría
modificarlo. Hace falta una de estas dos vías:

1. **Web:** pasarela (p. ej. Stripe Checkout) + un pequeño servidor que reciba la confirmación del pago y guarde el saldo por usuario.
2. **App en tiendas:** compras integradas de Google Play / App Store (obligatorias para bienes digitales dentro de una app).
