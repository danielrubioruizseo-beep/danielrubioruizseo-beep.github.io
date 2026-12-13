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
- **Bifurcaciones («elige tu aventura»):** a mitad de la primera etapa la carretera se abre en dos ramales. El
  derecho lleva a la ciudad central de siempre y el izquierdo a una ciudad alternativa, con su paisaje, su
  tiempo y sus monumentos (p. ej. saliendo de Barcelona: Sevilla o Granada). Se elige con la posición del
  coche justo donde la calzada empieza a abrirse (el último pórtico): mitad izquierda o mitad derecha. En ese
  punto los dos ramales aún coinciden, así que el coche sigue el suyo como una curva más, sin salto. El tráfico
  también se reparte: cada coche toma el ramal de su carril. Los dos ramales miden lo mismo y
  vuelven a la misma ciudad final. Lo avisan un rótulo en pantalla desde 900 m antes, pórticos a 1000 m, 500 m y
  en el punto de separación, y un panel en la isleta. Zona y ciudades en `FORK` y `alt` (`js/config.js`).
- **Señales de carretera:** cada ciudad tiene su carretera (`ROADS` en `js/config.js`, p. ej. B-10 Ronda Litoral,
  M-30). Se ve en el marcador (cajetín junto al nombre de la ciudad), en el aviso de cada etapa y en los paneles
  de la carretera: uno a la entrada de cada ciudad con la carretera y el nombre, y paneles de distancias a las
  siguientes ciudades cada kilómetro. Azules o verdes según el país (`SIGN_COLORS`). No se colocan dentro de
  túneles ni puentes, así que alguno puede faltar.
- **Estrellas:** cada misión se puntúa de 1 a 3 estrellas (24 en total). ★ = llegar a la meta. ★★ = llegar con
  30 s de sobra en el reloj. ★★★ = llegar con 65 s de sobra (51 s en la última misión) y como mucho 5 toques.
  Se guarda la mejor marca de cada misión y cada estrella nueva da monedas una sola vez (★★: 150 + 50 por
  misión; ★★★: 300 + 100 por misión). Además, las estrellas de **cada** misión completada (también al
  repetirla) van a un monedero de estrellas con el que se compran los vehículos (ver «Vehículos»).
  El menú muestra las estrellas de la misión, el objetivo y las estrellas por gastar; el
  marcador de partida, los toques que llevas. Umbrales en `STARS` (`js/config.js`), calibrados con el piloto
  automático y no con jugadores reales: la ★★ pide un vehículo algo mejor que el mínimo para acabar la misión
  y la ★★★ uno claramente más rápido conducido casi sin toques.
- **Monumentos:** junto a la carretera se levantan los edificios característicos de cada ciudad (modelos 3D
  hechos con código en `js/monuments.js`) y su silueta se ve al fondo durante toda la etapa.
- **Clima:** con lluvia, nieve o polvo el coche agarra y frena menos. En pantalla: gotas que refractan la imagen, resbalan en parado y se estiran con la velocidad; vaho, escarcha y película de polvo; rociones tras las ruedas. En la calzada: charcos en las rodadas con ondas de lluvia, reflejos de pilotos y farolas de noche, nieve pisada con rodadas y lenguas de arena. Dentro de los túneles el firme está seco y la lente se seca.
- **Trazado:** tres carriles, pocas rectas y cortas, curvas enlazadas. El empuje de la curva crece con la velocidad, pero por encima de ~210 km/h lo hace más despacio (`KCF` y `KCF_V0` en `js/game.js`): a velocidad punta todos los vehículos pueden trazar cualquier curva y solo con el turbo puesto las más cerradas obligan a levantar o el coche se abre hacia el quitamiedos.
- **Monedas:** se recogen en la carretera y se suman al acabar (más un premio por distancia y otro por completar la misión). Con ellas se pagan las mejoras de cada vehículo.
- **Vehículos:** en tres secciones del garaje (COCHES, MOTOS y ESPECIALES); ver «Vehículos».
- **Vista:** exterior (detrás del coche) o desde el volante. Se cambia con el botón del volante del marcador,
  en PAUSA, en AJUSTES o con la tecla C.
- **Anochecer:** el reloj del día corre durante la partida y la noche puede caer en cualquier ciudad y con
  cualquier tiempo, poco a poco: el sol baja, el cielo se tiñe de naranja, se encienden faros, farolas y
  ventanas, salen las estrellas y la luna. Ciclo en `DAYNIGHT` (`js/config.js`): 300 s (día 110, anochecer 50,
  noche 90, amanecer 50); cada partida sale a una hora al azar, casi siempre de día.
- **Vallas publicitarias:** cada 340 m hay una valla de 22 × 11 m (ver «Publicidad»).
- **Mariposa:** de vez en cuando (cada 25-60 s, de día y sin lluvia, nieve ni túnel) una mariposa pequeña cruza
  la pantalla. Es un adorno; no afecta a la carrera.
- En ordenador: flechas o A/D para girar, ↓ o S freno, espacio turbo, C vista, P pausa.

| Misión | Ciudades (tiempo que hace) | Monumentos |
|---|---|---|
| 1 · España | Barcelona (atardecer en la costa), Sevilla (tarde de calor con calima), Madrid (día despejado) | Sagrada Familia, Torre Glòries, monumento a Colón · Giralda, Torre del Oro, Plaza de España · torres inclinadas, Puerta de Alcalá, Cuatro Torres |
| 2 · Francia | Marsella (costa), Lyon (llovizna), París (anochecer) | Notre-Dame de la Garde, catedral de la Major, castillo de If · basílica de Fourvière, torre Part-Dieu · Torre Eiffel, Arco del Triunfo, Sacré-Cœur |
| 3 · Italia | Milán (niebla), Florencia (tarde cálida), Roma (atardecer) | Duomo, torre con aguja · catedral con su cúpula y campanile, Palazzo Vecchio · Coliseo, San Pedro, Castel Sant'Angelo |
| 4 · Suiza | Ginebra (lago), Berna (nevada ligera), Zúrich (nevada) | Jet d'Eau, catedral de San Pedro · Zytglogge, Münster · Grossmünster, Fraumünster |
| 5 · Reino Unido | Liverpool (cubierto), Edimburgo (niebla y llovizna), Londres (lluvia) | Royal Liver Building, torre de radio · castillo, monumento a Scott · Big Ben, noria, Shard |
| 6 · Egipto | Alejandría (bruma), Luxor (sol de mediodía), El Cairo (tormenta de arena) | ciudadela de Qaitbay, mezquita · templo, colosos · pirámides, esfinge, Torre de El Cairo |
| 7 · EE. UU. | San Francisco (niebla), Las Vegas (anochecer), Nueva York (noche) | pirámide Transamerica, Coit Tower, Alcatraz · torre Strat, pirámide de cristal, noria · Empire State, Estatua de la Libertad, One WTC |
| 8 · Japón | Osaka (atardecer), Kioto (niebla), Tokio (lluvia nocturna) | castillo, Tsutenkaku · pagoda, torii, Pabellón Dorado · Torre de Tokio, Skytree |

Ciudad alternativa de cada misión (ramal izquierdo de la bifurcación; sustituye a la ciudad central):

| Misión | En lugar de | Ciudad alternativa (tiempo que hace) | Monumentos |
|---|---|---|---|
| 1 · España | Sevilla | Granada (tormenta de verano) | Alhambra, catedral |
| 2 · Francia | Lyon | Burdeos (tarde soleada entre viñedos) | aguja de Saint-Michel, palacio de la Bolsa |
| 3 · Italia | Florencia | Venecia (llovizna en la laguna) | campanile y basílica de San Marcos |
| 4 · Suiza | Berna | Lucerna (atardecer despejado en los Alpes) | Kapellbrücke con su torre, Hofkirche |
| 5 · Reino Unido | Edimburgo | Mánchester (anochecer con el asfalto mojado) | ayuntamiento, torre Beetham |
| 6 · Egipto | Luxor | Asuán (atardecer con calima junto al Nilo) | templo de Filae, mausoleo del Aga Khan |
| 7 · EE. UU. | Las Vegas | Chicago (ventisca) | torre Willis, John Hancock Center |
| 8 · Japón | Kioto | Nagoya (día despejado) | castillo, Spiral Towers |

Agarre según el tiempo: seco 100 %, calima 96–97 %, niebla 94 %, llovizna 89–90 %, polvo 90 %, nevada ligera 87 %, lluvia 86 %, nevada 80 %.
El tiempo disponible por misión (`RULES.startTime` y `RULES.bonusTime`: de 242 s en la primera a 229 s en la
última) se ha ajustado con el piloto automático (`?auto=1`) y el utilitario de salida, no con jugadores reales:
es el primer valor a retocar si resulta fácil o difícil.

El punto «recto» de la inclinación se toma de la postura del móvil durante la cuenta atrás (mediana de las
lecturas, no un instante). Si el giro queda descompensado hacia un lado, PAUSA → RECALIBRAR con el móvil en
la postura de conducir.

Requiere HTTPS para el sensor (GitHub Pages lo cumple). Se recomienda bloquear el giro automático de
pantalla o instalar la página en la pantalla de inicio (el manifiesto fija la orientación horizontal).

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Estructura, estilos e interfaz (marcador deportivo, garaje, mejoras, ajustes, tienda, pausa, resultado). |
| `js/config.js` | **Lo que se suele tocar:** coches (precio, prestaciones, forma, aerodinámica), tráfico, reglas (tiempo, turbo, monedas, premios), misiones (`MISSIONS`: países y ciudades, con su cielo, luz, decorado, clima, túneles, puentes y monumentos) y packs de monedas. |
| `js/game.js` | Bucle principal, física, tráfico, colisiones, turbo, monedas, cámara y pantallas. |
| `js/track.js` | Generación del trazado (curvas, rasantes, peralte), reparto de túneles y puentes, y bifurcación (el ramal izquierdo es el simétrico del derecho). |
| `js/world.js` | Carretera, terreno, decorado, túneles, puentes, cielo, colocación de los monumentos, luces y transición entre ciudades. |
| `js/monuments.js` | Monumentos de cada ciudad, modelados con piezas sencillas (prismas, cuerpos de revolución, vigas). Para añadir uno: nueva entrada en `MON` y su id en `mon` de la ciudad. |
| `js/post.js` | Posprocesado de imagen: resplandor, desenfoque de velocidad, curva de tono, color, viñeta y grano. |
| `js/weather.js` | Lluvia, nieve y polvo en 3D, rociones tras los coches, efectos sobre la pantalla (gotas con refracción, vaho, escarcha, barro) y sobre la calzada (charcos, reflejos, nieve pisada, arena). |
| `js/cars.js` | Modelos 3D de los vehículos generados por código: coches, motos con piloto, monoplaza y volador, con sus llantas y diseños. |
| `js/textures.js` | Texturas generadas por código (asfalto, árboles, edificios, señales de carretera…). |
| `js/audio.js` | Sonido sintetizado (motor, viento, turbo, golpes). |
| `js/input.js` | Inclinación (con calibración), teclado y botones. |
| `js/cockpit.js` | Puesto de conducción de la vista desde el volante: salpicadero, volante que gira, relojes, montantes y techo. |
| `js/ads.js` | Publicidad: lee las campañas de `ads/ads.json`, las reparte entre las vallas y cuenta las impresiones. |
| `ads/ads.json` | Campañas publicitarias en emisión (vacío = carteles de reserva). `ads/ads.example.json` es un ejemplo. |
| `js/store.js` | Progreso guardado en `localStorage` (clave `viaRapida.v1`). |
| `sw.js` | Service worker (red primero): permite instalar la web en la pantalla de inicio y jugar sin conexión. |
| `vendor/three.min.js` | three.js r187 (licencia MIT), minificado con esbuild. |

Parámetros de URL para pruebas: `?debug=1` (expone `window.__vr`), `?auto=1` (piloto automático), `?pr=1` (fija la resolución),
`?fx=0` (sin posprocesado ni sombras reales), `?fork=l` (con `?auto=1`, el piloto automático toma el ramal izquierdo),
`?q=0|1|2` (calidad), `?view=1` (vista desde el volante), `?tod=segundos` (hora de salida del ciclo día/noche),
`?dark=0…1` (oscuridad fija).

## Aspecto visual

El juego se ve con aspecto «de cine»: la imagen se dibuja en alto rango dinámico y `js/post.js` le aplica
resplandor de luces, desenfoque de velocidad (respeta el coche), curva de tono de película, tinte cálido en
las luces y frío en las sombras, viñeta y grano. Los valores están en `LOOK` de ese archivo. Además:

- **Sombras reales** del sol (`World.setShadows`): árboles, farolas, señales, edificios y monumentos. El mapa de
  sombras cubre 280 × 280 m hasta unos 250 m por delante del coche (antes 120 × 120 m), avanza a saltos de un
  téxel para que los bordes no tiemblen y su profundidad se adapta a la altura del sol. Con el sol bajo, el
  cielo cubierto o al entrar en un túnel las sombras se desvanecen poco a poco en lugar de apagarse de golpe.
- **Edificios** con fachada a escala real pintada en el sombreador (plantas de 3,1 m, ventanas con marco que
  reflejan el cielo, escaparates, cubierta) y ventanas que se encienden de noche.
- **Farolas** que iluminan el asfalto de noche.
- **Marcador deportivo:** paneles inclinados con filo de color, cifras en cursiva gruesa, barras segmentadas de
  progreso y de revoluciones, freno como disco rojo en aro de metal y turbo como manómetro que se llena.
- **Menús** ligeros en dorado, sin cajas opacas.

### Calidad (AJUSTES o PAUSA → CALIDAD)

| Modo | Qué hace |
|---|---|
| ALTA | Posprocesado y sombras reales, resolución hasta 2×. Si el móvil no llega a 45 fps, el juego baja solo la resolución; si no basta, quita las sombras (con un fundido) y, por último, el posprocesado. |
| BAJA | Sin posprocesado ni sombras reales, resolución 1×, niebla y decorado hasta 600 m (antes ~860 m). |
| AHORRO | Como BAJA y limitado a 30 imágenes por segundo. |

El ahorro real de batería y temperatura **no está medido** en un móvil: lo esperable es que BAJA reduzca bastante
la carga de la GPU (menos píxeles y sin pasadas extra) y que AHORRO la reduzca aproximadamente a la mitad otra vez.
`?fx=0` desactiva el posprocesado y las sombras (para comparar o depurar).

## Publicidad

Vallas de 22 × 11 m en todas las ciudades, una cada 340 m (unas 35 por misión), alternando lado, iluminadas de
noche y con la vegetación despejada por delante. Hay 6 espacios (`ADS.slots` en `js/config.js`, A1…A6); sin
anunciante, cada uno enseña su cartel de reserva.

**Insertar anuncios** (sin tocar el código): editar `ads/ads.json` y subir las imágenes (proporción 2:1,
p. ej. 2048 × 1024, JPG o PNG) a `ads/`. Formato, con ejemplo en `ads/ads.example.json`:

```json
{ "campaigns": [ {
  "id": "marca-verano", "name": "Marca · Verano", "img": "ads/marca-verano.jpg",
  "from": "2027-06-01", "to": "2027-08-31",
  "missions": ["ESPAÑA", 2], "cities": ["MADRID"], "slots": ["A1", "A2"], "weight": 2
} ] }
```

- `id` e `img` son obligatorios; el resto, opcional. `from`/`to`: fechas de emisión. `missions`: países o
  números de misión. `cities`: sólo misiones que pasan por esas ciudades. `slots`: espacios fijos. `weight`:
  peso en el reparto.
- El juego reparte las campañas activas entre los espacios (primero las de espacio fijo; el resto, por peso) al
  elegir misión. Con la web, el cambio llega al recargar; en la APK el fichero va dentro del paquete (para
  cambiarlo sin recompilar, `ADS.manifest` puede apuntar a una URL `https` que permita CORS).

**Inspección:** AJUSTES → PUBLICIDAD muestra, por espacio y por campaña, las impresiones y los segundos de
exposición. Una impresión = una valla rebasada en carrera; la exposición es el tiempo que ha estado a menos de
320 m por delante (`ADS.range`). El recuento se guarda en el dispositivo (`localStorage`, clave `viaRapida.ads`).

**Envío a un servidor:** `ADS.report` (por defecto `null`: no se envía nada). Si se le asigna una función,
recibe al acabar cada partida `{ mission, won, seconds, date, impressions: [{ slot, campaign, n, sec }] }`.

Lo que **no** hay todavía: servidor de anuncios, recuento centralizado ni verificación antifraude (el recuento
local se puede manipular), anuncios en vídeo ni enlaces al pulsar. Para vender impresiones hace falta el
servidor que reciba `ADS.report`.

## Instalar en el móvil

- **Desde el navegador:** abrir la página y elegir «Añadir a pantalla de inicio» / «Instalar aplicación». Se abre a pantalla completa y en horizontal.
- **APK de Android:** ver `../via-rapida-app/`.

## Vehículos

Se definen en `CARS` de `js/config.js` (precio, prestaciones, forma y diseños). Cada uno se compra con
monedas o, cuando haya pasarela de pago, directamente en euros.

| Vehículo | Tipo | Monedas | Compra directa | Punta / con turbo (km/h) | Diseños |
|---|---|---|---|---|---|
| URBANO 1.0 · utilitario | Coche | de salida | — | 215 / 262 | 6 |
| LINCE 16V · compacto deportivo | Coche | 800 | 0,99 € | 232 / 282 | 6 |
| MISTRAL 2.0 · berlina | Coche | 1.800 | 0,99 € | 245 / 298 | 6 |
| CUMBRE 4×4 · todoterreno | Coche | 3.000 | 1,49 € | 238 / 290 | 6 |
| BRISA GT · cupé ligero | Coche | 4.500 | 1,99 € | 262 / 322 | 7 |
| AVISPA 650 · moto naked | Moto | 6.500 | 2,49 € | 255 / 318 | 6 |
| HALCÓN RS · deportivo de circuito | Coche | 9.000 | 2,99 € | 278 / 340 | 7 |
| TORMENTA V8 · muscle car | Coche | 12.000 | 3,49 € | 290 / 360 | 7 |
| ÁGUILA GT · gran turismo | Coche | 16.000 | 3,99 € | 300 / 366 | 6 |
| RAYO E · eléctrico de altas prestaciones | Coche | 20.000 | 4,99 € | 302 / 372 | 6 |
| CENTELLA 1000 RR · superbike carenada | Moto | 25.000 | 5,49 € | 318 / 392 | 6 |
| TITÁN X · hiperdeportivo | Coche | 32.000 | 6,99 € | 328 / 402 | 7 |
| FLECHA F1 · monoplaza de competición | F1 | 45.000 | 8,99 € | 345 / 420 | 7 |
| AERO X · coche volador | Volador | 70.000 | 12,99 € | 370 / 455 | 6 |

- Las motos tumban hacia dentro de la curva y tienen la caja de choque más estrecha; el volador flota sobre
  el asfalto. Al girar, el morro entra en la curva y la zaga se abre hacia fuera.
- Con el turbo salen llamas por los escapes (chorro azul en el eléctrico y en el volador).
- Premios: `RULES.reward` (primera vez 200 + 60 por misión; repetición 60 + 20 por misión) y media moneda por
  cada 100 m. Completar las ocho misiones una vez da unas 4.500 monedas: la gama alta exige repetir misiones
  muchas veces o la compra directa. Son valores de partida, sin contrastar con jugadores reales.

## Modo pruebas (temporal)

`TEST_UNLOCK` en `js/config.js` está ahora en `true`: los 14 vehículos y las 8 misiones se pueden elegir sin comprar
ni completar nada, y el menú muestra la etiqueta «MODO PRUEBAS · TODO ABIERTO». No modifica el progreso guardado
(monedas, compras, misiones ganadas), así que al ponerlo en `false` vuelve la progresión normal. **Hay que ponerlo en
`false` antes de publicar el juego.**

## Compra con dinero real

Hay dos compras previstas: **packs de monedas** y **compra directa** de un vehículo («COMPRA DIRECTA · X,XX €»
en el garaje). Las dos están **desactivadas** (`PAYMENTS.enabled = false` en `js/config.js`): los botones
muestran un aviso y no entregan nada. El enganche es `PAYMENTS.checkout`, una función que debe cobrar y
devolver `true` sólo con el pago confirmado.
No se puede activar solo desde esta web estática, porque el saldo se guarda en el navegador y cualquiera podría
modificarlo. Hace falta una de estas dos vías:

1. **Web:** pasarela (p. ej. Stripe Checkout) + un pequeño servidor que reciba la confirmación del pago y guarde el saldo por usuario.
2. **App en tiendas:** compras integradas de Google Play / App Store (obligatorias para bienes digitales dentro de una app).
