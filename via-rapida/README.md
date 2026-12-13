# Vía Rápida

Juego de conducción 3D en horizontal para móvil, servido como web estática en
`/via-rapida/`. Sin paso de compilación: HTML + módulos ES + three.js incluido en `vendor/`.

## Cómo se juega

- **Menú en dos pasos:** primero el **circuito** (rejilla con los ocho países, sus estrellas y su mejor tiempo;
  tocar dos veces uno o «ELEGIR VEHÍCULO» pasa al siguiente) y después el **vehículo** (secciones, prestaciones,
  diseños, MEJORAR y JUGAR). Arriba del panel del vehículo se vuelve al circuito. En el código los
  circuitos siguen llamándose `MISSIONS`.
- **Idioma:** inglés por defecto; AJUSTES → LANGUAGE cambia a español (se guarda en el dispositivo). Los textos
  se escriben en español en el código y `js/i18n.js` los traduce (`t('texto')`, diccionario `EN`); países,
  ciudades y el tiempo de cada ciudad se traducen al cargar `js/config.js`. `?lang=es|en` lo fuerza.
- **Avisos:** los de carrera (ciudad, control, golpe) salen centrados arriba; el cartel de bifurcación, el rumbo
  tomado y los adelantamientos apurados, en una columna a la derecha para no tapar la carretera.

- **Pantalla:** en horizontal. Con el móvil de pie el juego se pausa y pide girarlo.
- **Girar:** inclinando el móvil como un volante (sensor de orientación). En iOS el navegador pide permiso al pulsar JUGAR.
  Si en algún móvil el giro sale al revés: PAUSA → INVERTIR GIRO.
- **FRENO** y **TURBO:** botones en pantalla. El coche acelera solo.
- **Turbo:** se carga mientras no haya toques con otros coches (más rápido cuanto más dura la racha limpia).
  Un roce lateral quita el 30 %, un alcance el 60 %, y la carga se detiene 3 s.
- **Circuitos:** cada circuito es un país y se compone de tres etapas de 4 km, una por ciudad. Al final de cada
  etapa hay un control que suma segundos; al cruzar la meta de la tercera ciudad el circuito queda completado,
  se cobra el premio y se abre el país siguiente. Sin tiempo, el circuito se pierde.
- **Bifurcaciones («elige tu aventura»):** a mitad de la primera etapa la carretera se abre en dos ramales. El
  derecho lleva a la ciudad central de siempre y el izquierdo a una ciudad alternativa, con su paisaje, su
  tiempo y sus monumentos (p. ej. saliendo de Barcelona: Sevilla o Granada). Se elige con la posición del
  coche justo donde la calzada empieza a abrirse (el último pórtico): mitad izquierda o mitad derecha. En ese
  punto los dos ramales aún coinciden, así que el coche sigue el suyo como una curva más, sin salto. El tráfico
  también se reparte: cada coche toma el ramal de su carril. Los dos ramales miden lo mismo y
  vuelven a la misma ciudad final. Lo avisan un rótulo en pantalla desde 900 m antes (a la derecha, bajo los botones), pórticos a 1000 m, 500 m y
  en el punto de separación, y un panel en la isleta. Zona y ciudades en `FORK` y `alt` (`js/config.js`).
- **Señales de carretera:** cada ciudad tiene su carretera (`ROADS` en `js/config.js`, p. ej. B-10 Ronda Litoral,
  M-30). Se ve en el marcador (cajetín junto al nombre de la ciudad), en el aviso de cada etapa y en los paneles
  de la carretera: uno a la entrada de cada ciudad con la carretera y el nombre, y paneles de distancias a las
  siguientes ciudades cada kilómetro. Azules o verdes según el país (`SIGN_COLORS`). No se colocan dentro de
  túneles ni puentes, así que alguno puede faltar.
- **Estrellas:** cada circuito se puntúa de 1 a 3 estrellas (24 en total). ★ = llegar a la meta. ★★ = llegar con
  30 s de sobra en el reloj. ★★★ = llegar con 65 s de sobra (51 s en el último circuito) y como mucho 5 toques.
  Se guarda la mejor marca de cada circuito y cada estrella nueva da monedas una sola vez (★★: 150 + 50 por
  circuito; ★★★: 300 + 100 por circuito). Además, las estrellas de **cada** circuito completado (también al
  repetirlo) van a un monedero de estrellas con el que se compran los vehículos y sus mejoras (ver «Vehículos»).
  El menú muestra las estrellas del circuito, el objetivo y las estrellas por gastar; el
  marcador de partida, los toques que llevas. Umbrales en `STARS` (`js/config.js`), calibrados con el piloto
  automático y no con jugadores reales: la ★★ pide un vehículo algo mejor que el mínimo para acabar el circuito
  y la ★★★ uno claramente más rápido conducido casi sin toques.
- **Monumentos:** junto a la carretera se levantan los edificios característicos de cada ciudad (modelos 3D
  hechos con código en `js/monuments.js`) y su silueta se ve al fondo durante toda la etapa.
- **Clima:** con lluvia, nieve o polvo el coche agarra y frena menos. En pantalla: gotas que refractan la imagen, resbalan en parado y se estiran con la velocidad; **nieve** en copos y pegotes que se quedan pegados, se derriten soltando una gota y el aire barre hacia los bordes, aguanieve que se acumula abajo y escarcha que crece desde las esquinas; **barro** al pisar el arcén o chocar con mal tiempo: salpicón desde la rueda de ese lado, chorretones, costra que se seca y se desprende (7-9 s; con lluvia se lava en 3-4 s), en tres tonos (tierra, arena rojiza y gris de nieve). Nada tapa el centro de la imagen y todo toma la luz de la escena (no brilla de noche). En la calzada: charcos en las rodadas con ondas de lluvia, reflejos de pilotos y farolas de noche, nieve pisada con rodadas y lenguas de arena. Dentro de los túneles el firme está seco y la lente se limpia.
- **Trazado:** tres carriles, pocas rectas y cortas, curvas enlazadas. El empuje de la curva crece con la velocidad, pero por encima de ~210 km/h lo hace más despacio (`KCF` y `KCF_V0` en `js/game.js`): a velocidad punta todos los vehículos pueden trazar cualquier curva y solo con el turbo puesto las más cerradas obligan a levantar o el coche se abre hacia el quitamiedos.
- **Monedas:** se recogen en la carretera y se suman al acabar (más un premio por distancia y otro por completar el circuito). Se cambian por estrellas en la tienda (500 monedas = 1 ★, `PRICE.coinsPerStar`).
- **Vehículos:** en cuatro secciones del garaje (COCHES, MOTOS, ESPECIALES y LEYENDAS); ver «Vehículos».
- **Vista:** exterior (detrás del coche) o desde el volante. Se cambia con el botón del volante del marcador,
  en PAUSA, en AJUSTES o con la tecla C.
- **Anochecer:** el reloj del día corre durante la partida y la noche puede caer en cualquier ciudad y con
  cualquier tiempo, poco a poco: el sol baja, el cielo se tiñe de naranja, se encienden faros, farolas y
  ventanas, salen las estrellas y la luna. Ciclo en `DAYNIGHT` (`js/config.js`): 300 s (día 110, anochecer 50,
  noche 90, amanecer 50); cada partida sale a una hora al azar, casi siempre de día.
- **Vallas publicitarias:** cada 340 m hay una valla de 22 × 11 m (ver «Publicidad»).
- En ordenador: flechas o A/D para girar, ↓ o S freno, espacio turbo, C vista, P pausa.

| Circuito | Ciudades (tiempo que hace) | Monumentos |
|---|---|---|
| 1 · España | Barcelona (atardecer en la costa), Sevilla (tarde de calor con calima), Madrid (día despejado) | Sagrada Familia, Torre Glòries, monumento a Colón · Giralda, Torre del Oro, Plaza de España · torres inclinadas, Puerta de Alcalá, Cuatro Torres |
| 2 · Francia | Marsella (costa), Lyon (llovizna), París (anochecer) | Notre-Dame de la Garde, catedral de la Major, castillo de If · basílica de Fourvière, torre Part-Dieu · Torre Eiffel, Arco del Triunfo, Sacré-Cœur |
| 3 · Italia | Milán (niebla), Florencia (tarde cálida), Roma (atardecer) | Duomo, torre con aguja · catedral con su cúpula y campanile, Palazzo Vecchio · Coliseo, San Pedro, Castel Sant'Angelo |
| 4 · Suiza | Ginebra (lago), Berna (nevada ligera), Zúrich (nevada) | Jet d'Eau, catedral de San Pedro · Zytglogge, Münster · Grossmünster, Fraumünster |
| 5 · Reino Unido | Liverpool (cubierto), Edimburgo (niebla y llovizna), Londres (lluvia) | Royal Liver Building, torre de radio · castillo, monumento a Scott · Big Ben, noria, Shard |
| 6 · Egipto | Alejandría (bruma), Luxor (sol de mediodía), El Cairo (tormenta de arena) | ciudadela de Qaitbay, mezquita · templo, colosos · pirámides, esfinge, Torre de El Cairo |
| 7 · EE. UU. | San Francisco (niebla), Las Vegas (anochecer), Nueva York (noche) | pirámide Transamerica, Coit Tower, Alcatraz · torre Strat, pirámide de cristal, noria · Empire State, Estatua de la Libertad, One WTC |
| 8 · Japón | Osaka (atardecer), Kioto (niebla), Tokio (lluvia nocturna) | castillo, Tsutenkaku · pagoda, torii, Pabellón Dorado · Torre de Tokio, Skytree |

Ciudad alternativa de cada circuito (ramal izquierdo de la bifurcación; sustituye a la ciudad central):

| Circuito | En lugar de | Ciudad alternativa (tiempo que hace) | Monumentos |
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
El tiempo disponible por circuito (`RULES.startTime` y `RULES.bonusTime`: de 242 s en el primero a 229 s en el
último) se ha ajustado con el piloto automático (`?auto=1`) y el utilitario de salida, no con jugadores reales:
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
| `js/config.js` | **Lo que se suele tocar:** coches (precio, prestaciones, forma, aerodinámica), tráfico, reglas (tiempo, turbo, monedas, premios), circuitos (`MISSIONS`: países y ciudades, con su cielo, luz, decorado, clima, túneles, puentes y monumentos) y packs de monedas. |
| `js/game.js` | Bucle principal, física, tráfico, colisiones, turbo, monedas, cámara y pantallas. |
| `js/track.js` | Generación del trazado (curvas, rasantes, peralte), reparto de túneles y puentes, y bifurcación (el ramal izquierdo es el simétrico del derecho). |
| `js/world.js` | Carretera, terreno, decorado, túneles, puentes, cielo, colocación de los monumentos, luces y transición entre ciudades. |
| `js/monuments.js` | Monumentos de cada ciudad, modelados con piezas sencillas (prismas, cuerpos de revolución, vigas). Para añadir uno: nueva entrada en `MON` y su id en `mon` de la ciudad. |
| `js/post.js` | Posprocesado de imagen: resplandor, desenfoque de velocidad, curva de tono, color, viñeta y grano. |
| `js/weather.js` | Lluvia, nieve y polvo en 3D, rociones tras los coches, efectos sobre la pantalla (gotas con refracción, vaho, escarcha, barro) y sobre la calzada (charcos, reflejos, nieve pisada, arena). |
| `js/cars.js` | Modelos 3D de los vehículos generados por código: coches, motos con piloto, monoplaza y volador, con sus llantas y diseños. |
| `js/textures.js` | Texturas generadas por código (asfalto, árboles, edificios, señales de carretera…). |
| `js/audio.js` | Sonido sintetizado: un perfil de motor por vehículo (`ENGINES`), viento, turbo, golpes. |
| `js/input.js` | Inclinación (con calibración), teclado y botones. |
| `js/cockpit.js` | Puesto de conducción de la vista desde el volante: salpicadero, volante que gira, relojes, montantes y techo. |
| `js/i18n.js` | Idioma: diccionario español → inglés, `t()`, traducción de los textos fijos del HTML y formato de números. |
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
- **Edificios** con fachada pintada en el sombreador y distinta según el tipo (vivienda de revoco o ladrillo,
  oficinas, torre de vidrio): ventanas rehundidas con sombra, persianas y cortinas, balcones, cornisas, bajos
  comerciales con rótulo y toldo, cubierta de teja o plana con equipos; de noche, ventanas encendidas en tonos
  cálidos y fríos y escaparates iluminados.
- **Árboles:** siete especies (plátano, palmera, pino piñonero, ciprés, cerezo en flor, abeto nevado y arbusto)
  con ramas, copas iluminadas desde arriba y corteza propia; el follaje se mueve con el viento y no deja halo
  oscuro en el borde. Las texturas ocupan unos 26 MB de memoria gráfica.
- **Nieve:** con el modo ALTA el etalonaje deja de tirar a cálido cuando nieva (`Post.setCool`), para que la
  nieve se vea blanca.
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

Vallas de 22 × 11 m en todas las ciudades, una cada 340 m (unas 35 por circuito), alternando lado, iluminadas de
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
  números de circuito. `cities`: sólo circuitos que pasan por esas ciudades. `slots`: espacios fijos. `weight`:
  peso en el reparto.
- El juego reparte las campañas activas entre los espacios (primero las de espacio fijo; el resto, por peso) al
  elegir circuito. Con la web, el cambio llega al recargar; en la APK el fichero va dentro del paquete (para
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

45 vehículos en tres secciones del garaje (pestañas): **COCHES** (18), **MOTOS** (12) y **ESPECIALES** (15).
Se definen en `CARS` de `js/config.js` (prestaciones, forma y diseños); la sección sale de `CATS`/`catOf`
(campo `cat` para forzarla). Nombres y formas son propios: no usan marcas, logotipos ni patrocinadores reales.

**Precio:** no se escribe a mano. El juego ordena los vehículos por prestaciones (`carScore`) y el puesto fija
el precio (`PRICE`): el más sencillo cuesta 0,99 € o 3 ★ y cada puesto suma 1 € y 1 ★. Se compran **con
estrellas** (monedero `save.bank`: cada circuito completado da de 1 a 3) **o con dinero** (desactivado, ver
«Compra con dinero real»).

| Puesto | Vehículo | Sección | Estrellas | Euros | Punta / con turbo (km/h) | Motor (sonido) |
|---|---|---|---|---|---|---|
| — | URBANO 1.0 · utilitario | Coches | de salida | — | 215 / 262 | L3 1.0 |
| 1 | TREN PLAYERO · trenecito turístico | Especiales | 3 ★ | 0,99 € | 202 / 248 | tricilíndrico diésel pequeño y lento |
| 2 | PETARDO 49 · ciclomotor de pedales | Motos | 4 ★ | 1,99 € | 200 / 246 | monocilíndrico 49 de 2 tiempos con variador |
| 3 | TUK-TUK 200 · motocarro de tres ruedas | Especiales | 5 ★ | 2,99 € | 208 / 254 | monocilíndrico 200 |
| 4 | CICLÓN 125 · escúter urbano | Motos | 6 ★ | 3,99 € | 205 / 252 | monocilíndrico 125 con variador |
| 5 | DOLCE 150 · escúter clásico de chapa | Motos | 7 ★ | 4,99 € | 210 / 258 | monocilíndrico 150 de 2 tiempos |
| 6 | ÚLTIMO VIAJE · coche fúnebre | Especiales | 8 ★ | 5,99 € | 222 / 272 | V8 grande de bajo régimen |
| 7 | CÚPULA 200 · escúter con techo y parabrisas | Motos | 9 ★ | 6,99 € | 218 / 268 | monocilíndrico 200 de 4 tiempos con variador |
| 8 | CHISPA E · patinete eléctrico | Especiales | 10 ★ | 7,99 € | 212 / 262 | eléctrico de buje |
| 9 | TÁNDEM SIDECAR · moto clásica con sidecar | Motos | 11 ★ | 8,99 € | 226 / 278 | bóxer bicilíndrico refrigerado por aire |
| 10 | LÍNEA 27 · autobús urbano | Especiales | 12 ★ | 9,99 € | 228 / 280 | L4 diésel con cambio automático |
| 11 | LINCE 16V · compacto deportivo | Coches | 13 ★ | 10,99 € | 232 / 282 | L4 16V |
| 12 | TAXI LIBRE · taxi | Especiales | 14 ★ | 11,99 € | 240 / 292 | L4 2.0 turbodiésel con muchos kilómetros |
| 13 | COLOSO 480 · camión | Especiales | 15 ★ | 12,99 € | 238 / 292 | L6 diésel de 13 litros |
| 14 | AUXILIO UVI · ambulancia | Especiales | 16 ★ | 13,99 € | 236 / 288 | L4 2.3 turbodiésel de furgón |
| 15 | CUMBRE 4×4 · todoterreno | Coches | 17 ★ | 14,99 € | 238 / 290 | L5 turbodiésel |
| 16 | MISTRAL 2.0 · berlina | Coches | 18 ★ | 15,99 € | 245 / 298 | L4 2.0 |
| 17 | BRIGADA 7 · autobomba con escalera | Especiales | 19 ★ | 16,99 € | 240 / 294 | L6 diésel de 9 litros |
| 18 | MASTODONTE 750 · tráiler de tres ejes | Especiales | 20 ★ | 17,99 € | 246 / 302 | V8 diésel de 16 litros |
| 19 | DUNA RAID · todoterreno de rally raid | Coches | 21 ★ | 18,99 € | 244 / 300 | V8 turbodiésel de competición |
| 20 | MOSQUITO 125 · kart de competición | Especiales | 22 ★ | 19,99 € | 236 / 290 | monocilíndrico de 2 tiempos |
| 21 | SALTO 450 MX · motocross | Motos | 23 ★ | 20,99 € | 240 / 296 | monocilíndrico 450 de 4 tiempos |
| 22 | ALISIO CABRIO · descapotable biplaza | Coches | 24 ★ | 21,99 € | 258 / 316 | V6 atmosférico |
| 23 | ACORAZADO · tanque | Especiales | 25 ★ | 22,99 € | 232 / 286 | V12 diésel, turbina y orugas |
| 24 | BRISA GT · cupé ligero | Coches | 26 ★ | 23,99 € | 262 / 322 | bóxer 4 |
| 25 | GRAVA 4×4 RALLY · coche de rally | Coches | 27 ★ | 24,99 € | 250 / 306 | L4 turbo con antilag |
| 26 | TRÍO 1800 · trike de turismo | Motos | 28 ★ | 25,99 € | 262 / 322 | bóxer 6 |
| 27 | AVISPA 650 · moto naked | Motos | 29 ★ | 26,99 € | 255 / 318 | bicilíndrico en paralelo 650 (180°) |
| 28 | TRUENO 1200 · custom de carretera | Motos | 30 ★ | 27,99 € | 268 / 330 | bicilíndrico en V a 45° |
| 29 | GOLIAT · monster truck | Especiales | 31 ★ | 28,99 € | 256 / 316 | V8 en cruz con compresor |
| 30 | FORAJIDO 1600 · chopper de horquilla larga | Motos | 32 ★ | 29,99 € | 276 / 340 | bicilíndrico en V 1600 |
| 31 | CENTINELA V6 · coche patrulla | Especiales | 33 ★ | 30,99 € | 270 / 330 | V6 3.5 de persecución |
| 32 | HALCÓN RS · deportivo de circuito | Coches | 34 ★ | 31,99 € | 278 / 340 | bóxer 6 |
| 33 | SILUETA COUPÉ · cupé 2+2 de capó largo | Coches | 35 ★ | 32,99 € | 284 / 348 | L6 |
| 34 | TORMENTA V8 · muscle car | Coches | 36 ★ | 33,99 € | 290 / 360 | V8 en cruz |
| 35 | ARPÓN 900 · tres ruedas basculante | Motos | 37 ★ | 34,99 € | 284 / 350 | tricilíndrico en línea 900 |
| 36 | ÁGUILA GT · gran turismo | Coches | 38 ★ | 35,99 € | 300 / 366 | V12 |
| 37 | TRONADOR STOCK · stock car de óvalo | Coches | 39 ★ | 36,99 € | 318 / 388 | V8 atmosférico de varillas |
| 38 | RAYO E · eléctrico de altas prestaciones | Coches | 40 ★ | 37,99 € | 302 / 372 | eléctrico |
| 39 | CENTELLA 1000 RR · superbike carenada | Motos | 41 ★ | 38,99 € | 318 / 392 | L4 1000 |
| 40 | TITÁN X · hiperdeportivo | Coches | 42 ★ | 39,99 € | 328 / 402 | V10 |
| 41 | VECTOR P1 · prototipo de resistencia | Coches | 43 ★ | 40,99 € | 338 / 412 | V6 biturbo híbrido |
| 42 | SAETA OVAL · monoplaza de óvalo | Coches | 44 ★ | 41,99 € | 352 / 428 | V6 biturbo de competición |
| 43 | FLECHA F1 · monoplaza de competición | Coches | 45 ★ | 42,99 € | 345 / 420 | V8 plano de competición |
| 44 | AERO X · coche volador | Especiales | 46 ★ | 43,99 € | 370 / 455 | eléctrico de rotores carenados |

- **Sonido:** cada vehículo tiene su perfil de motor en `ENGINES` de `js/audio.js` (cilindros y orden de
  encendido, ralentí, corte, timbre del escape, silbido de turbo o compresor, petardeo, freno motor en el
  tráiler; zumbido para los eléctricos, orugas y turbina para el tanque). Es sonido sintetizado: comprobado
  con medidas, **no escuchado en un móvil real**.
- **Vista:** botón de cámara del marcador (o AJUSTES/PAUSA → VISTA, tecla C): exterior o **desde el volante**,
  con salpicadero, volante que gira, relojes y montantes; manillar y retrovisores en motos y patinete, volante
  desnudo en el kart, cabina alta en camiones, autobús y monster truck, y escotilla sobre la torreta en el tanque.
- Las motos tumban hacia dentro de la curva y tienen la caja de choque más estrecha; el sidecar y el trike no
  tumban, y el tres ruedas basculante tumba con las dos ruedas delanteras pegadas al suelo. El volador flota
  sobre el asfalto. Al girar, el morro entra en la curva y la zaga se abre hacia fuera.
- **Vehículos pesados** (`ram` en `CARS`: CENTINELA V6 0,15 · DUNA RAID 0,25 · ÚLTIMO VIAJE 0,3 · AUXILIO UVI 0,35 · TREN PLAYERO 0,4 · GOLIAT 0,5 · COLOSO 480 0,6 · LÍNEA 27 0,7 · BRIGADA 7 0,75 · MASTODONTE 750 0,85 · ACORAZADO 1): al chocar pierden menos velocidad y menos turbo y apartan
  al otro coche al carril de al lado. Con `ram` 1 no se pierde nada («EMBESTIDA»). El toque sigue contando
  para las estrellas.
- Con el turbo salen llamas por los escapes (chorro azul en los eléctricos y en el volador).
- **Balizas:** el coche de policía, la ambulancia y el camión de bomberos llevan luces de emergencia que alternan
  dos veces por segundo (campo `beacons` que devuelve el constructor); el taxi lleva el rótulo encendido fijo.
  Solo se enciende la lente y su destello: no iluminan la escena ni hay sirena.

### Mejoras (paso 2 del menú → MEJORAR)

Cada vehículo se mejora por separado en cinco apartados, hasta **5 niveles** cada uno, con **estrellas**
(el mismo monedero `save.bank` con el que se compran los vehículos):

| Apartado | Por nivel |
|---|---|
| ACELERACIÓN | +6 % de potencia |
| MANEJO | +4 % de agarre lateral |
| FRENO | +6 % de frenada |
| TURBO | +1,2 % de punta con turbo y +6 % de duración |
| COLORES | abre un diseño más (el primero viene de serie) |

- Coste en estrellas (`UPG.cost`): prestaciones 1, 1, 2, 2 y 3 ★ por nivel, más 1 ★ por cada 14 puestos del
  vehículo; colores 1 ★ por nivel, más 1 ★ por cada 20 puestos. Llevar todo al máximo cuesta 41 ★ en el
  URBANO 1.0 y 111 ★ en el AERO X.
- **Canje:** en la TIENDA, 500 monedas se cambian por 1 ★ (`PRICE.coinsPerStar`). Las monedas salen de
  `RULES.reward` (primera vez 200 + 60 por circuito; repetición 60 + 20 por circuito) y media moneda por cada
  100 m. Completar los ocho circuitos una vez da unas 4.500 monedas (9 ★).
- Precios, ganancias y premios son valores de partida, **sin contrastar con jugadores reales**.

## Modo pruebas (temporal)

`TEST_UNLOCK` en `js/config.js` está ahora en `true`: los 45 vehículos y los 8 circuitos se pueden elegir sin
comprar ni completar nada, las mejoras son gratis (al llegar al nivel 5, el botón las pone a cero) y el menú
muestra la etiqueta «MODO PRUEBAS · TODO ABIERTO». No modifica las compras ni los circuitos ganados, así que al
ponerlo en `false` vuelve la progresión normal. **Hay que ponerlo en `false` antes de publicar el juego.**

## Compra con dinero real

Hay dos compras previstas: **packs de monedas** (que se canjean por estrellas) y **compra de un vehículo en
euros** (botón con el precio en el paso 2 del menú). Las dos están **desactivadas** (`PAYMENTS.enabled = false`
en `js/config.js`): los botones muestran un aviso y no entregan nada. El enganche es `PAYMENTS.checkout`, una
función que debe cobrar y devolver `true` sólo con el pago confirmado.
No se puede activar solo desde esta web estática, porque el saldo se guarda en el navegador y cualquiera podría
modificarlo. Hace falta una de estas dos vías:

1. **Web:** pasarela (p. ej. Stripe Checkout) + un pequeño servidor que reciba la confirmación del pago y guarde el saldo por usuario.
2. **App en tiendas:** compras integradas de Google Play / App Store (obligatorias para bienes digitales dentro de una app).
