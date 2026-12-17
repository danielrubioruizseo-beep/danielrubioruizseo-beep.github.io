# Vía Rápida

Juego de conducción 3D en horizontal para móvil, servido como web estática en
`/via-rapida/`. Sin paso de compilación: HTML + módulos ES + three.js incluido en `vendor/`.

## Cómo se juega

- **Menú «Parrilla» (0.18.0):** se abre en **INICIO**, con un botón grande **CONTINUAR** (la siguiente prueba de
  la trayectoria, o la carrera que toque del torneo en curso) y cuatro accesos: **CORRER**, **TORNEOS**,
  **GARAJE** y **PROGRESO**. AJUSTES y el monedero (★ y monedas) están arriba a la derecha.
  - **CORRER:** arriba se elige el **formato** (TRAYECTORIA · CARRERA ÚNICA · CONTRARRELOJ); debajo, un
    **carrusel de disciplinas** con foto que se desliza de lado (PAÍSES · CALLEJERAS · MÍTICOS · KARTING ·
    ÓVALOS · TIERRA · HIELO Y NIEVE); después las **pistas** de la disciplina (en PAÍSES y CALLEJERAS, con una
    fila de continentes) y las **reglas** (sentido, vueltas, conducción, condiciones, gasolina, neumáticos,
    boxes; cada botón rota entre sus valores y sólo salen las que valen para esa prueba). **A LA PARRILLA** pasa
    al vehículo.
  - **TORNEOS:** el mismo carrusel con tres grupos (PAÍSES, MÍTICOS, ESPECIALIDADES) y sus copas.
  - **PARRILLA:** vehículo (secciones, prestaciones, diseños, MEJORAR), apuesta en las callejeras y **JUGAR**.
  - **GARAJE:** la misma pantalla del vehículo sin prueba elegida; «IR A CORRER» lleva a CORRER.
  - **PROGRESO:** estrellas, pistas completadas, récords, copas y vehículos, y una barra por disciplina.
  - La tecla atrás vuelve de PARRILLA a CORRER y del resto a INICIO. En el código los circuitos siguen
    llamándose `MISSIONS`; las pantallas son `mstep` 0 (inicio), 1 (correr/torneos), 3 (parrilla/garaje), 4 (progreso).
- **Progreso:** la primera pista de cada grupo (cada continente, MÍTICOS y cada especialidad: karting, óvalos,
  tierra, hielo y nieve) está abierta desde el principio; cada una de las demás se abre al completar la anterior
  de su grupo (están ordenadas de menor a mayor dificultad).
- **Idioma:** inglés por defecto; AJUSTES → LANGUAGE cambia a español (se guarda en el dispositivo). Los textos
  se escriben en español en el código y `js/i18n.js` los traduce (`t('texto')`, diccionario `EN`); países,
  ciudades y el tiempo de cada ciudad se traducen al cargar `js/config.js`. `?lang=es|en` lo fuerza.
- **Avisos (0.19.1):** todos salen en una columna a la derecha (`#notes`), nunca en el centro, para no tapar la
  carretera: los de carrera (ciudad, control, vuelta, golpe, meta) y los de conducción (adelantamientos, rebufo,
  rumbo tras la bifurcación). En los trazados de autor ya no se muestra el nombre de cada curva: sólo se avisa de
  las lentas, con el sentido y la velocidad de paso (`◀ 75 km/h`).
- **Idioma al arrancar (0.19.1):** el HTML está escrito en español y se traduce al cargar; la interfaz no se pinta
  hasta estar traducida (`html.i18n` en `index.html`), así que ya no se ve un instante en español.
- **Coche fantasma (0.20.0):** en CONTRARRELOJ, un coche translúcido repite la mejor marca propia del circuito
  (una por circuito y sentido; opción FANTASMA: SÍ/NO bajo las pistas). No choca ni estorba, se desvanece al
  solaparse con el coche del jugador y lleva el vehículo con el que se hizo la marca. Bajo el tiempo se ve la
  diferencia en ese punto del circuito (verde, por delante; rojo, por detrás) y, en los trazados de autor, su marca
  en la barra de progreso. En los circuitos de vueltas el fantasma es la mejor vuelta y vuelve a salir de la línea
  en cada vuelta; en el resto, la carrera entera. Se graba siempre, aunque no se muestre, y se sustituye al
  mejorarlo. Código: `js/ghost.js` (grabación a 8 muestras por segundo, 4 caracteres por muestra: unos 2 kB por
  minuto) y `setupGhost`/`drawGhost` en `js/game.js`; se guarda en `localStorage`, clave `viaRapida.ghost.<circuito>`
  (`~r` en invertido). Para que la comparación valga, desde la 0.20.0 la carretera de un **país** en contrarreloj
  es siempre la misma (una por país y sentido, `ttSeed`); en los demás modos se sigue generando en cada partida. En
  la bifurcación el fantasma va por el ramal que tomó; si el jugador toma el otro, a partir de ahí las carreteras
  son distintas y el fantasma sólo marca el ritmo. Límites: una marca de más de 12 minutos no se graba; las marcas
  de países anteriores a la 0.20.0 se hicieron sobre otras carreteras; las marcas anteriores a la 0.20.0 no tienen fantasma hasta que se corra otra vez
  (se guarda la primera que se haga, aunque no bata el récord).
- **Música del menú (0.19.1):** tema orquestal original sintetizado en `js/audio.js` (`MUSIC`, `Sound.music`): sin
  archivos de audio. Re menor, 100 pulsos por minuto, 16 compases en bucle (cuerdas, bajo, coro, metales, bombo,
  caja y platos). Suena sólo en el menú, calla al empezar la carrera y respeta SONIDO: NO. En la app empieza sola;
  en el navegador, con el primer toque (los navegadores no dejan sonar nada antes).

- **Pantalla:** en horizontal. Con el móvil de pie el juego se pausa y pide girarlo.
- **Girar:** inclinando el móvil como un volante (sensor de orientación). En iOS el navegador pide permiso al pulsar JUGAR.
  Si en algún móvil el giro sale al revés: PAUSA → INVERTIR GIRO.
- **FRENO** y **TURBO:** botones en pantalla. El coche acelera solo.
- **Vibración (0.19.0):** el móvil vibra en los golpes (toque con otro vehículo, golpe y roce contra la valla), al
  pasar por los pianos o el arcén (pulsos más seguidos cuanto más rápido) y al frenar (un pulso al pisar y pulsos
  suaves mientras dura la frenada fuerte). AJUSTES → VIBRACIÓN: TODO / SÓLO GOLPES / NO (`save.haptic`). Usa
  `navigator.vibrate` (`buzz` y `hapticStep` en `js/game.js`): funciona en Android, en navegador y en la app (permiso
  `VIBRATE` del manifiesto); **Safari de iPhone no tiene esa API** y el ajuste sale como NO DISPONIBLE.
- **Turbo:** se carga mientras no haya toques con otros coches (más rápido cuanto más dura la racha limpia).
  **Sólo cuentan los toques que da el jugador** (ver «Físicas»): si es otro quien le golpea, ni cuenta ni quita turbo.
  Un roce lateral quita el 30 %, un alcance el 60 %, y la carga se detiene 3 s.
- **Circuitos:** cada circuito es un país y se compone de tres etapas de 4 km, una por ciudad. Al final de cada
  etapa hay un control que suma segundos; al cruzar la meta de la tercera ciudad el circuito queda completado,
  se cobra el premio y se abre el país siguiente de su continente. Sin tiempo, el circuito se pierde.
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
- **Estrellas:** cada circuito se puntúa de 1 a 3 estrellas (117 en total). ★ = llegar a la meta. ★★ = llegar con
  30 s de sobra en el reloj. ★★★ = llegar con 65 s de sobra (2 s menos por nivel del país, hasta 51 s) y como mucho 5 toques (los que da el jugador; los que recibe no cuentan).
  Se guarda la mejor marca de cada circuito y cada estrella nueva da monedas una sola vez (★★: 150 + 50 por
  nivel del país; ★★★: 300 + 100 por nivel). Además, las estrellas de **cada** circuito completado (también al
  repetirlo) van a un monedero de estrellas con el que se compran los vehículos y sus mejoras (ver «Vehículos»).
  El menú muestra las estrellas del circuito, el objetivo y las estrellas por gastar; el
  marcador de partida, los toques que llevas. Umbrales en `STARS` (`js/config.js`), calibrados con el piloto
  automático y no con jugadores reales: la ★★ pide un vehículo algo mejor que el mínimo para acabar el circuito
  y la ★★★ uno claramente más rápido conducido casi sin toques.
- **Monumentos:** junto a la carretera se levantan los edificios característicos de cada ciudad (modelos 3D
  hechos con código en `js/monuments.js` y `js/atlas/mon-*.js`: 373 en total) y su silueta se ve al fondo durante toda la etapa.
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

## Países

39 países en 5 continentes, uno por circuito. Cada país tiene tres ciudades (la última es la meta y la de la
carrera callejera) y una cuarta alternativa por el ramal izquierdo de la bifurcación. El **nivel** (`lvl`, de 0 a 7)
fija el tiempo de salida, el tráfico, los premios y el orden dentro del continente.

**Europa** (12)

| N.º | País | Nivel | Ciudades |
|---|---|---|---|
| 1 | España | 0 | Barcelona › Sevilla o Granada › Madrid |
| 2 | Portugal | 0 | Oporto › Coímbra o Évora › Lisboa |
| 3 | Francia | 1 | Marsella › Lyon o Burdeos › París |
| 4 | Países Bajos | 1 | Róterdam › Utrecht o Haarlem › Ámsterdam |
| 5 | Italia | 2 | Milán › Florencia o Venecia › Roma |
| 6 | Grecia | 2 | Salónica › Patras o Heraclión › Atenas |
| 7 | Suiza | 3 | Ginebra › Berna o Lucerna › Zúrich |
| 8 | Austria | 3 | Innsbruck › Salzburgo o Graz › Viena |
| 9 | Reino Unido | 4 | Liverpool › Edimburgo o Mánchester › Londres |
| 10 | Alemania | 4 | Múnich › Fráncfort o Colonia › Berlín |
| 11 | Suecia | 5 | Malmö › Gotemburgo o Kiruna › Estocolmo |
| 12 | Rusia | 6 | San Petersburgo › Kazán o Volgogrado › Moscú |

**América** (9)

| N.º | País | Nivel | Ciudades |
|---|---|---|---|
| 1 | México | 0 | Monterrey › Guadalajara o Mérida › Ciudad de México |
| 2 | Cuba | 1 | Santiago de Cuba › Santa Clara o Trinidad › La Habana |
| 3 | Colombia | 2 | Cartagena de Indias › Medellín o Cali › Bogotá |
| 4 | Perú | 3 | Lima › Arequipa o Puno › Cuzco |
| 5 | Chile | 3 | Antofagasta › Valparaíso o Puerto Montt › Santiago |
| 6 | Argentina | 4 | Bariloche › Rosario o Mendoza › Buenos Aires |
| 7 | Brasil | 5 | Manaos › Brasilia o São Paulo › Río de Janeiro |
| 8 | Canadá | 5 | Quebec › Montreal o Ottawa › Toronto |
| 9 | EE. UU. | 6 | San Francisco › Las Vegas o Chicago › Nueva York |

**Asia** (10)

| N.º | País | Nivel | Ciudades |
|---|---|---|---|
| 1 | Turquía | 0 | Antalya › Ankara o Nevşehir › Estambul |
| 2 | Emiratos Árabes | 1 | Abu Dabi › Al Ain o Fuyaira › Dubái |
| 3 | Arabia Saudí | 2 | Yeda › La Meca o AlUla › Riad |
| 4 | India | 2 | Bombay › Agra o Jaipur › Nueva Delhi |
| 5 | Tailandia | 3 | Chiang Mai › Ayutthaya o Sukhothai › Bangkok |
| 6 | Vietnam | 4 | Ha Long › Hanói o Hué › Ciudad Ho Chi Minh |
| 7 | Indonesia | 4 | Denpasar › Yogyakarta o Surabaya › Yakarta |
| 8 | China | 5 | Shanghái › Xi'an o Guilin › Pekín |
| 9 | Corea del Sur | 6 | Busan › Gyeongju o Pyeongchang › Seúl |
| 10 | Japón | 7 | Osaka › Kioto o Nagoya › Tokio |

**África** (6)

| N.º | País | Nivel | Ciudades |
|---|---|---|---|
| 1 | Marruecos | 0 | Casablanca › Fez o Uarzazat › Marrakech |
| 2 | Nigeria | 2 | Lagos › Ibadán o Kano › Abuya |
| 3 | Kenia | 3 | Mombasa › Masái Mara o Nanyuki › Nairobi |
| 4 | Tanzania | 4 | Arusha › Moshi o Zanzíbar › Dar es Salaam |
| 5 | Egipto | 5 | Alejandría › Luxor o Asuán › El Cairo |
| 6 | Sudáfrica | 6 | Johannesburgo › Durban o Graaff-Reinet › Ciudad del Cabo |

**Oceanía** (2)

| N.º | País | Nivel | Ciudades |
|---|---|---|---|
| 1 | Australia | 1 | Perth › Alice Springs o Melbourne › Sídney |
| 2 | Nueva Zelanda | 3 | Queenstown › Wellington o Rotorua › Auckland |

**Añadir un país:** una ficha nueva en el fichero de su continente dentro de `js/atlas/` (`id` de dos letras, `lvl`,
color de los paneles, tres ciudades y la alternativa, cada una con cielo, entorno, carretera y monumentos) y sus
monumentos en el `mon-*.js` correspondiente. La silueta del menú sale de `js/maps.js`: se añade el país a
`COUNTRIES` en `via-rapida-app/tools/mkmaps.py` y se regenera el fichero. El progreso se guarda por `id`, así que
insertar países no altera las partidas guardadas, y un país ya ganado no vuelve a quedar bloqueado.
Nombres de carreteras y colores de paneles están escritos de memoria y **sin contrastar con fuentes**; las fronteras
de las siluetas son las de Natural Earth.

## Circuitos míticos

Disciplina **MÍTICOS** del menú CORRER. Doce circuitos y carreras legendarias con **trazado de autor**:
cada uno se corre contra **5 rivales**, sin tráfico, sin patrulla, sin apuestas y sin límite de tiempo.

| N.º | Circuito | Dónde | Formato | Nivel |
|---|---|---|---|---|
| 1 | INDIANÁPOLIS | Indiana · Estados Unidos | 4 vueltas · 16,1 km (óvalo peraltado) | 0 |
| 2 | MONZA | Lombardía · Italia | 2 vueltas · 11,6 km | 1 |
| 3 | SILVERSTONE | Northamptonshire · Inglaterra | 2 vueltas · 11,8 km | 2 |
| 4 | INTERLAGOS | São Paulo · Brasil | 3 vueltas · 12,9 km (lluvia ligera) | 2 |
| 5 | LAGUNA SECA | California · Estados Unidos | 3 vueltas · 10,8 km | 3 |
| 6 | SUZUKA | Mie · Japón | 2 vueltas · 11,6 km (trazado en ocho) | 3 |
| 7 | SPA | Ardenas · Bélgica | 2 vueltas · 14,0 km | 4 |
| 8 | MÓNACO | Montecarlo · Mónaco | 3 vueltas · 10,0 km (urbano, con túnel) | 4 |
| 9 | MOUNT PANORAMA | Nueva Gales del Sur · Australia | 2 vueltas · 12,4 km | 5 |
| 10 | LA SARTHE | Le Mans · Francia | 1 vuelta · 13,6 km (atardecer → noche → amanecer) | 5 |
| 11 | PIKES PEAK | Colorado · Estados Unidos | de punta a punta · 12,4 km (versión corta: la subida real mide 20 km) | 6 |
| 12 | INFIERNO VERDE | Montes Eifel · Alemania | 1 vuelta · 20,8 km | 7 |

- **Reglas** (`RACE` en `js/config.js`): se sale el último de la parrilla; **1.º = ★★★, podio = ★★, cruzar la meta
  = ★** (`mythStars`); el premio en monedas es el de la carrera callejera × `mythK` (2); cuando llega el primer
  rival quedan `mythGrace` (60) segundos para acabar. El **podio abre el circuito siguiente**; el primero está
  abierto desde el principio. Se guardan mejor puesto, mejor tiempo y estrellas por `id` del circuito.
- **Avisos de curva:** al acercarse a cada curva con nombre sale su nombre y sentido en la columna de la derecha
  y, si hay que frenar, la velocidad de paso para el vehículo que se lleva. Al cruzar la línea de meta se anuncia
  la vuelta y el tiempo de la anterior.
- **Trazado** (`js/layout.js`, datos en `js/atlas/miticos.js`): cada circuito es una lista de secciones
  `[longitud en m, giro en grados (+ derecha, − izquierda), opciones]`; opciones: `dy` (desnivel), `bank`
  (peralte), `name` (nombre de la curva), `ft` (1 túnel, 2 puente), `z` (cuál de los tres entornos se ve desde
  ahí), `mon`/`side` (monumento o grada junto a la sección). De ahí salen dos curvaturas por tramo: la **física**
  (la real, con radio mínimo de 26 m: manda en el agarre, la frenada y los rivales) y la **geométrica** (radio
  mínimo de 40 m: con ella se dibuja, para que la calzada de 14 m no se pliegue). La geometría no tiene que
  cerrar: sólo se dibujan ~900 m por delante, así que cada vuelta es la continuación de la anterior. El terreno
  y el decorado de cada lado llegan hasta la línea que equidista de otro tramo visible a la vez (interior de una
  curva cerrada, la otra pata de una horquilla): `Track.clearance()`.
- **Conducción automática:** el piloto automático y los rivales frenan con antelación (`brakeV` en
  `js/game.js`: miran hasta 460 m y calculan la velocidad a la que hay que ir ya para llegar a cada curva).
  Sólo se usa en estos trazados; en los circuitos de países y en la carrera callejera todo sigue igual.
- **Aspecto:** calzada de circuito con pianos rojos y blancos y sin líneas de carril (Pikes Peak, carretera
  abierta, conserva las de carretera); pórtico en la línea de meta en cada vuelta; gradas, boxes, torres y
  monumentos en `js/atlas/mon-miticos.js` (opciones `side`, `gap`, `raw`: piezas paralelas a la pista).
  El dibujo de cada circuito en el menú se genera a partir de su trazado (`outline()`).
- **Añadir un circuito:** una ficha más en `js/atlas/miticos.js` (`id`, `lvl`, `country` = nombre, `place`,
  tres entornos y `race: { laps, len, layout }`; `loop: false` = de punta a punta, `climb` = desnivel total,
  `turn: 0` = trazado en ocho, `road: true` = carretera abierta).
- **Límites conocidos:** los trazados son **aproximaciones escritas de memoria** (orden, sentido y carácter de
  las curvas; longitudes y desniveles orientativos), no levantamientos topográficos. En Mónaco el mar queda a la
  derecha (el motor sólo pone mar a ese lado), también en sentido invertido. Los nombres son topónimos; no se usan logotipos ni marcas de los
  campeonatos.

## Especialidades: karting, óvalos de tierra, tierra, hielo y nieve

Disciplinas **KARTING**, **ÓVALOS**, **TIERRA** y **HIELO Y NIEVE** del menú CORRER (0.17.0; desde la 0.18.0 cada
una es un grupo con su propia cadena de desbloqueo; en TORNEOS van juntas como ESPECIALIDADES). Ocho pistas **inventadas** (no reproducen
ninguna real) con **firme propio**. Se corren como los míticos —5 rivales, sin tráfico, sin patrulla, sin
apuestas— y valen en los cuatro modos (trayectoria, contrarreloj, carrera única y torneo) y en sentido invertido.

| N.º | Pista | Firme | Formato | Agarre | Nivel |
|---|---|---|---|---|---|
| 1 | KARTING LA RIBERA | asfalto de karting | 4 vueltas · 1,7 km | 1,00 | 0 |
| 2 | KARTING DEL PUERTO | asfalto de karting (de noche, con farolas) | 5 vueltas · 1,3 km | 1,00 | 1 |
| 3 | ÓVALO DE ARCILLA | arcilla (óvalo peraltado) | 6 vueltas · 1,4 km | 0,80 | 2 |
| 4 | TRIÓVALO DEL CONDADO | arcilla (trióvalo) | 5 vueltas · 1,6 km | 0,80 | 2 |
| 5 | GRAVA DEL PINAR | tierra y grava (circuito con cambios de rasante) | 2 vueltas · 3,2 km | 0,78 | 3 |
| 6 | RAMBLA SECA | tierra (tramo de punta a punta) | 5,4 km | 0,76 | 4 |
| 7 | LAGO HELADO | hielo | 3 vueltas · 2,3 km | 0,60 | 5 |
| 8 | PUERTO NEVADO | nieve (subida de 300 m, nevando) | 3,9 km | 0,70–0,68 | 6 |

- **Firmes** (`SURF` en `js/config.js`; cada pista elige el suyo con `race.surf`): cada uno trae su textura de
  pista (roderas, grava suelta, marcas de derrape, hielo pulido, nieve pisada, pianos azules y amarillos en
  karting), sus protecciones (neumáticos apilados, muro de óvalo, talud con balas de paja, talud de nieve), el
  color de la nube que levantan los coches y lo que salpica al pisar el arcén.
- **Agarre:** el de la tabla multiplica la adherencia lateral y la frenada. La **tracción total** recupera parte
  (`awd` de cada vehículo): con el GRAVA 4×4 RALLY (0,75) el hielo pasa de 0,60 a 0,90.
- **Sin boxes ni estrategia** de gasolina y neumáticos: son pistas cortas.
- **Parrilla de karts:** si se corre con el MOSQUITO 125, los cinco rivales también llevan kart. Con cualquier
  otro vehículo, la parrilla es la equilibrada de siempre.
- **Torneos:** COPA KARTING (2 carreras), COPA TIERRA (4), COPA HIELO (2) y GRAN PREMIO TODOTERRENO (las 8).
- **Añadir una pista:** una ficha más en `js/atlas/pistas.js`, igual que un mítico más `surf`.
- **Límites conocidos:** la calzada mide 14 m en todas las pistas, también en karting (un kartódromo real mide
  8–10 m), y una vuelta no puede bajar de ~1,2 km porque el motor dibuja 900 m por delante y el trazado no puede
  verse a sí mismo: los karting y los óvalos son más largos que los reales. El agarre está ajustado con el piloto
  automático (32 carreras de prueba), no con jugadores. No hay derrape controlado propio de la tierra: es la
  misma física con menos agarre.

## Carrera callejera

Disciplina **CALLEJERAS** del menú CORRER (siempre en trayectoria). Las reglas están en `RACE` (`js/config.js`).

- **Formato:** sprint nocturno de 4 km en una ciudad (la ciudad final de cada país), contra **5 rivales** que
  conduce el juego, con tráfico, sin bifurcación y **sin límite de tiempo**. Se sale el último de la parrilla
  (2 columnas × 3 filas). Gana quien cruza antes la meta; cuando llega el primer rival quedan 40 s para acabar.
- **Rivales:** se sortean entre los vehículos de prestaciones parecidas al elegido (± 5 puestos en la lista
  ordenada), de cualquier sección. Su ritmo va del 96,5 % al 103,5 % del vehículo de serie, con una «goma» de
  ± 8 % según la distancia al jugador, y sube hasta un 10 % si el jugador lleva las mejoras al máximo.
- **Premio:** 250 / 150 / 80 / 40 / 20 / 0 monedas del 1.º al 6.º, × (1 + 0,15 × nivel del país), más
  **1 ★ por podio** (tres primeros), en cada carrera. Las monedas recogidas en la calzada se suman aparte.
- **Ciudades:** se guarda el mejor puesto de cada una. La siguiente del continente se abre al **ganar** la
  anterior, siempre que su circuito esté abierto.
- **Apuestas** (pantalla PARRILLA, fila APUESTA): 0, 100, 250 o 500 **monedas del juego**. Se descuentan al
  salir; el 1.º cobra el doble, el 2.º la recupera y del 3.º al 6.º se pierde. Si se abandona la carrera
  también se pierde. No interviene dinero real y las monedas no se pueden canjear por dinero.
- **Persecución policial:** al tercer golpe dado por el jugador sale una patrulla (el vehículo `patrulla`, con rotativos y sirena;
  una como mucho a la vez). Corre al 108 % de la punta del vehículo del jugador. Si queda a menos de 12 m con
  el jugador por debajo del 55 % de su punta durante 3 s acumulados: **DETENIDO** (último, apuesta perdida y
  multa de 150 monedas × (1 + 0,15 × nivel del país), sin bajar de 0). Se la despista con 250 m de ventaja
  durante 8 s, o cruzando la meta con ella detrás: **+150 monedas** cada vez.
- **Pantalla:** puesto (arriba a la izquierda), distancia al rival más cercano, marcha como «M4», cuadro
  de la patrulla con el contador de detención y destello rojo y azul en los bordes cuando está a menos de 60 m.

Comprobado con piloto automático (Chromium sin pantalla): 640 carreras con 5 vehículos en la primera y la
última ciudad, todas terminan; victorias entre el 10 % y el 45 % sin mejoras y entre el 17 % y el 50 % con
mejoras al máximo; detenciones en torno al 3 %. Sin comprobar: equilibrio con jugadores reales y la sirena
de oído.

## Sentido invertido

Regla **SENTIDO** (NORMAL / INVERTIDO) del menú CORRER. Los dos sentidos están
siempre disponibles y cada uno guarda **sus propias estrellas, tiempos y puestos** (clave `id~r` en el guardado).

- **Circuitos de países (39):** se recorre de la última ciudad a la primera (p. ej. España: Madrid → Sevilla o
  Granada → Barcelona), con la bifurcación en la primera etapa como siempre. La carretera se genera de nuevo para
  ese orden: mismas ciudades, paisajes, monumentos y reglas, pero no es el calco curva a curva del sentido normal.
- **Circuitos míticos (12):** el trazado de autor se recorre **exactamente al revés** (`reverseRace()` en
  `js/layout.js`): mismas curvas en orden inverso y con el giro cambiado, subidas convertidas en bajadas (Pikes
  Peak se baja desde la cumbre), mismos nombres de curva, túneles, puentes, entornos y monumentos (al otro lado).
- **Progreso:** un circuito se da por superado en cualquiera de los dos sentidos: completar el invertido también
  abre el siguiente. Las estrellas de cada sentido se cobran por separado (hasta 3 + 3 por circuito).
- **Carrera callejera:** no tiene sentido invertido (son sprints de una sola ciudad).
- **Límites:** en los míticos las gradas y boxes pasan al lado contrario y el mar de Mónaco sigue a la derecha;
  los tiempos objetivo y los rivales son los mismos que en sentido normal.

Comprobado con piloto automático (Chromium sin pantalla): los 39 países invertidos por los dos ramales (78 de 78
completados, margen mínimo 12 s) y los 12 míticos invertidos (12 de 12 terminan, sin tocar el guardarraíl); el
trazado invertido de los 12 es el espejo exacto del normal. Sin comprobar: con jugadores reales.

## Modos de juego

El formato se elige arriba en CORRER (trayectoria, carrera única, contrarreloj); los torneos tienen su propia
entrada, TORNEOS, en INICIO. Se guarda entre partidas.

| Modo | Dónde | Qué es |
| --- | --- | --- |
| **TRAYECTORIA** | países, carrera callejera y míticos | El juego de siempre: progresión, estrellas y desbloqueos. |
| **CONTRARRELOJ** | países y míticos | Sin rivales ni tráfico ni límite de tiempo. Guarda la marca de cada recorrido (la mejor vuelta en los circuitos de varias vueltas; el tiempo total en el resto). Normal e invertido tienen marca aparte. Sólo da las monedas recogidas. Con **coche fantasma** de la mejor marca propia (0.20.0). |
| **CARRERA ÚNICA** | países y míticos | Una carrera contra 5 rivales. En un mítico, con las vueltas que se elijan; en un país, por su circuito de tres ciudades (12 km). No cambia el progreso de la trayectoria. |
| **TORNEO** | países y míticos | Varias carreras seguidas con puntos (10-6-4-3-2-1) y los mismos 5 rivales. Cada continente tiene los suyos: en MÍTICOS, COPA CLÁSICA, TÉCNICA y LEYENDA (4 carreras cada una) y GRAN TORNEO (12); en cada continente de países, la GIRA completa (todos sus países) y, si tiene 8 o más, dos mitades (EUROPA I y II, AMÉRICA I y II, ASIA I y II). Se puede dejar y **CONTINUAR** más tarde; **REINICIAR** lo abandona. Premio final a los tres primeros. Un torneo se abre cuando todos sus circuitos están abiertos en la trayectoria. |

**Carrera en un país (carrera única o torneo).** Se corre contra los 5 rivales por el circuito de tres ciudades
del país, con tráfico y con la hora del día que toque, en sentido normal o invertido (el torneo, siempre normal).
No hay bifurcación (todos van por la misma carretera), ni patrulla, ni apuestas, ni límite de tiempo: cuando llega
el primer rival quedan 60 s para cruzar la meta. Los controles de paso sólo marcan el tiempo. Premio y estrellas,
por el puesto (como en los míticos). No tiene vueltas ni boxes.

**Reglas de carrera** (menú CORRER o TORNEOS, bajo las pistas; cada botón rota entre sus valores):

- **SENTIDO**: NORMAL o INVERTIDO (no en callejeras ni torneos).

- **VUELTAS** (carrera única y torneo, sólo en circuitos míticos): las del circuito («DE SERIE»), 3, 5, 10, 15 o 20, con un tope de 160 km
  por carrera. Los trazados de punto a punto (subidas) son siempre de una pasada.
- **CONDUCCIÓN**: **FÁCIL** — el coche frena solo cuando hace falta para la curva (se puede frenar antes a mano)
  y no hay gasolina ni neumáticos — o **PRO** — frena el jugador y, en las carreras largas, hay estrategia.
  También está en AJUSTES.
- **GASOLINA** y **NEUMÁTICOS** de salida, y **BOXES** (entrada guiada o manual): sólo en PRO y en carreras con boxes.
- **CONDICIONES** (0.18.0; desde la 0.18.1 en todos los modos): **DE SERIE** (la luz y el tiempo propios de la
  pista), **NOCHE**, **NIEBLA** o **NOCHE Y NIEBLA**. Es **sólo visual**: no cambia el agarre, los rivales, las
  estrellas ni las marcas (la contrarreloj guarda el mismo récord con cualquier condición). La niebla acorta la
  vista a unos 250 m, cubre el cielo y enciende faros y farolas aunque sea de día. En la **carrera callejera**,
  que ya es de noche, sólo se elige DE SERIE o NIEBLA. Un **torneo** corre todas sus carreras con las condiciones
  que tenía al empezarlo (`save.tour.cond`). `?cond=0…3` la fuerza en pruebas; `?mist=0…1`, sólo la niebla.

**Farolas en los circuitos (0.18.0).** Los trazados de autor (míticos y especialidades) llevan farolas a los dos
lados cada 60 m cuando se va a ver poco: si se elige NOCHE o NIEBLA, o si la propia etapa es nocturna, de lluvia
cerrada o de niebla (`hasLamps()` en `js/world.js`: `night ≥ 0,3` o `fogFar ≤ 560`). Con ellas la calzada recibe
charcos de luz y la luz ambiente sube, como en las calles de ciudad. Las carreteras de los países conservan sus
farolas sólo en los tramos urbanos.

**Boxes (PRO, carrera única o torneo, desde 10 vueltas o 60 km).** Arriba a la izquierda salen la gasolina (en
vueltas) y el neumático (compuesto y % que le queda), con el botón **BOXES**. Desde la 0.16.0 la parada se hace
en una **calle de boxes de verdad** (`js/pits.js`), junto al edificio de boxes de cada circuito cerrado (los 11;
la subida de Pikes Peak no tiene):

1. **Pedir la parada:** botón BOXES. Antes de la entrada hay un cartel BOX y sale el aviso de a qué lado está.
2. **Entrar:** hay que llegar por la mitad de la pista del lado de boxes y **frenar uno mismo** hasta 80 km/h (el
   botón FRENO parpadea cuando toca). Unos 40 m antes del hueco del muro el coche ya se guía solo: cruza el
   hueco, pasa la línea del limitador y recorre el carril a 80. Quien llega por el otro lado se pasa la entrada
   (aviso «ENTRADA A BOXES PERDIDA»; la petición sigue en pie para la vuelta siguiente). Quien cruza la línea del
   limitador a más de 90 km/h paga una **sanción de 3 s** con el coche parado.
   **Entrada guiada (opción, desde la 0.16.1):** AJUSTES → «BOXES: ENTRADA GUIADA» (se guarda en el dispositivo;
   por defecto, manual). Con ella, pedida la parada, el coche toma el mando desde cualquier lado de la pista
   como poco 260 m antes de su puesto (antes cuanto más deprisa se llega: unos 420 m a 330 km/h), frena solo
   hasta 80 km/h y entra; no hay entrada perdida ni sanción, y el panel se abre en ese momento en vez de en la
   línea del limitador. Si se pulsa BOXES cuando ya no queda sitio para frenar o para cruzar la pista, sale el
   aviso «PARADA PEDIDA TARDE» y la parada queda para la vuelta siguiente.
3. **Elegir:** pasada la línea del limitador se abre el panel, a la derecha y sin parar el juego: cuánta gasolina
   llevar (pasos del 5 % del depósito) y qué neumáticos montar (o no cambiarlos). Se confirma con CONFIRMAR; el
   equipo no empieza hasta que se confirma.
4. **Parada:** el coche entra en su puesto, delante de su garaje, y la cámara pasa a un tres cuartos delantero.
   Se ve al equipo: gatos delante y detrás que levantan el coche, un mecánico con pistola por rueda que saca la
   vieja (queda tumbada a su lado) y monta la nueva, el del repostaje con la manguera desde la torre de gasolina
   (la gasolina del marcador sube mientras tanto) y el de la piruleta, en rojo hasta que da la salida en verde.
   Una franja arriba dice qué se está haciendo y cuánto falta. Motos (dos mecánicos, sin gatos), camiones y
   vehículos sin ruedas (sólo repostaje y revisión) tienen su variante.
5. **Salir:** el coche vuelve solo al carril, sale por el segundo hueco y se suelta ya en pista («¡A PISTA!»).

Ruedas y gasolina se hacen **a la vez**: la parada dura 1,2 s más lo que más tarde de las dos cosas (cambio de
ruedas 3,4 s; repostaje 0,6 s por cada 10 % de la distancia de carrera). Los rivales paran igual, cada uno en su
puesto (una o dos veces por carrera); al primero que entra con el equipo libre se le ve la parada entera, y los
demás puestos tienen a su equipo esperando. El piloto automático de pruebas (`?auto=1`) usa siempre la entrada
guiada. Reglas, en `PRO` (`js/config.js`); medidas de la calle, en `PIT` (`js/pits.js`):

- **Gasolina:** el depósito lleno da para la carrera entera con margen (un 25 % más de distancia); se puede
  salir con el 35, 50, 75 o 100 %. Las vueltas que marca el HUD y el repostaje propuesto en boxes usan el gasto
  real de esa carrera. Pesa: lleno acelera menos y agarra algo menos. Con el turbo se gasta un 50 % más. Sin gasolina el motor
  se queda al 30 %.
- **Neumáticos:** BLANDOS (más agarre, duran el 36 % de la carrera), MEDIOS (56 %), DUROS (menos agarre, 80 %) y
  LLUVIA (sólo rinden con la pista mojada; en seco se deshacen). Pierden agarre poco a poco y, pasado el 70 % de
  desgaste, deprisa. Gastan más las curvas, las frenadas y los derrapes.
- En la calle de boxes no hay golpes, no se gasta gasolina ni neumático y no se puede usar el turbo.
- **La calle:** carril rápido de 4,5 m y puestos pintados delante de los portones, separada de la pista por un
  muro con valla (en su lugar no hay guardarraíl) y abierta por dos huecos de 32 m; puesto de cronometraje sobre
  el muro y señales de límite en la entrada. Queda siempre al lado del edificio de boxes y nunca pisa la línea
  de meta: después de ella en sentido normal, antes en sentido invertido. Indianápolis e Infierno Verde, que no
  tenían edificio de boxes, ahora lo tienen. Se dibuja en todos los circuitos cerrados, también en trayectoria
  y contrarreloj (donde no se usa).

**Rivales equilibrados.** En toda carrera con rivales (míticos y callejera) la parrilla sale de la misma clase que
el vehículo del jugador (coches con coches de su categoría, motos, monoplazas, pesados…), eligiendo los más
parecidos, y sus prestaciones (punta, potencia, agarre, freno y turbo) se acercan un 85 % a las del jugador
(`PRO.bop`): ya no corre un reactor contra un utilitario. Las mejoras del jugador siguen siendo ventaja suya. En
conducción FÁCIL los rivales corren además un 2,5 % más despacio (`PRO.easyPace`).

**Frenada.**

- El freno es más fuerte (un 15 % a baja velocidad y casi el doble a alta: `brakeK()`), frenar quita menos giro
  (`K_TURN` 0,16) y la dirección es más suave a alta velocidad (`steerCurve()`).
- **Aviso de frenada:** el botón FRENO parpadea cuando hay que frenar ya para la curva que viene. En FÁCIL, además,
  frena solo.
- **Carteles de frenada** en los 12 circuitos: 200 (sólo en las curvas lentas), 150, 100 y 50 m antes de cada
  curva que pide frenar, por el exterior; y el cartel BOX antes de la entrada a boxes.
- **La valla ya no sirve de freno:** entrar muy pasado y apoyarse en ella da el aviso «GOLPE CONTRA LA VALLA»,
  quita de golpe hasta el 70 % de la velocidad y deja el motor sin empuje hasta 2,5 s. Un roce normal sigue
  igual que antes.

Límites conocidos: en los países la carrera única y el torneo no tienen vueltas ni boxes; salir de una carrera de
torneo no la da por corrida (se repite al continuar); el vehículo, las vueltas y el nivel del torneo se fijan al
empezarlo; todos los números (consumo, desgaste, tiempos de parada, equilibrio) están ajustados con el piloto
automático, no con jugadores reales.

Límites de los boxes (0.16.0): los mecánicos son figuras articuladas sencillas, sin sonido propio salvo la
pistola; sólo un rival a la vez tiene equipo animado; en la calle de boxes los coches no chocan entre sí (pueden
solaparse si entran dos seguidos); con el coche a más de ~250 km/h en la entrada, el giro hacia el hueco es
brusco.

Pruebas de la 0.16.0 (navegador sin pantalla; nada en móvil real): véase la descripción del PR.

Pruebas de la 0.15.0 (carrera única y torneo en países; navegador sin pantalla y piloto automático): carrera
única en 8 países (sentido normal e invertido, coche, utilitario y moto), dos torneos completos (GIRA OCEANÍA y
AMÉRICA II) con salida y reanudación, y menús a 844×390 (es) y 568×320 (en). Regresión parcial de la trayectoria:
12 países en ambos ramales o invertidos, 3 míticos, contrarreloj y callejeras 39/39; Japón falló una pasada de 14.

Pruebas de la 0.14.0 (navegador sin pantalla y piloto automático; nada en móvil real): regresión de trayectoria
(países 78/78 en ambos sentidos, míticos 12/12 en ambos sentidos sin tocar valla, callejeras 39/39), contrarreloj,
carreras de 3 a 20 vueltas, parada en boxes completa, carrera sin repostar, torneo entero con salida y
reanudación, y ayuda de frenada sin tocar el freno (0 golpes de valla en 5 circuitos).

## Físicas

Modelo de coche en coordenadas de carretera (avance y posición lateral), a 120 pasos por segundo (`step()` en
`js/game.js`). El gas sigue siendo automático: se conduce con giro, FRENO y TURBO.

- **Círculo de adherencia:** el neumático reparte un único agarre entre girar, frenar y traccionar. Frenando a
  fondo el coche gira menos (`K_TURN`), y cargado en curva frena y acelera menos (`K_BRAKE`, `K_DRIVE`): hay que
  frenar en recta y soltar al entrar.
- **Transferencia de carga vertical:** en un cambio de rasante el coche se aligera y pierde agarre; en una
  vaguada o al pie de una subida se aplasta y gana (`loadAt()`, de 0,35 a 1,6 veces el peso). El piloto
  automático y los rivales lo tienen en cuenta al calcular la velocidad de paso.
- **Tracción según el eje motriz** (`dynOf()`): **trasera** (por defecto) — si sobra par en plena curva la zaga
  desliza; **delantera** (`FWD`: utilitarios, furgonetas, taxi…) — tracciona algo peor y, si patinan las ruedas,
  el coche se abre de morro; **total** (`awd` ≥ 0,5) — tracciona mejor y casi no desliza.
- **Motor:** curva de par por marcha (flojo abajo, lleno a medio régimen, cae al corte); los eléctricos dan el
  par entero desde parado. El freno entra con una rampa corta, no de golpe.
- **Pendiente y aire:** la gravedad actúa entera (antes al 70 %): se nota más subir y bajar. **Rebufo:** a menos
  de 45 m detrás de otro vehículo la resistencia del aire baja hasta un 28 % (más tras un camión) y sale el aviso
  «REBUFO».
- **Peso:** cada vehículo responde al volante según su tamaño y masa (`resp`): un camión tarda más en cambiar de
  carril que un kart. En los golpes se reparte la velocidad por masas (cantidad de movimiento con rebote): contra
  un camión se pierde mucho, y un vehículo pesado apenas nota a uno ligero.
- **Carrocería:** balanceo y cabeceo sobre muelles (se hunde el morro al frenar, se levanta al acelerar, y
  oscila un instante al cambiar de apoyo). Las motos y el volador conservan su animación propia.
- **Toques:** sólo cuentan los que **da el jugador** (alcanzar a otro por detrás o echarse encima de lado). Si
  es el otro quien alcanza, se cruza o cierra el hueco, sale «TE HAN GOLPEADO · No cuenta como toque»: el golpe
  se nota (frenazo, desvío) pero no suma toques, no quita turbo, no corta la racha limpia y no llama a la
  patrulla. En un roce lateral se atribuye a quien se acercaba más deprisa al otro. Alcanzar a la patrulla que
  bloquea tampoco cuenta.
- **Lo que no cambia (a propósito):** el nivel de agarre sigue siendo de arcade (un coche de serie gira y frena
  mucho más de lo real) para conservar los tiempos de los circuitos; no hay trompos ni vuelcos; el gas es
  automático, así que el sobreviraje de potencia no se dosifica con el pie. Es un modelo más creíble, no un
  simulador.

Comprobado con piloto automático: los 39 países por los dos ramales (78 de 78), los 12 míticos (12 de 12) y las 39
carreras callejeras terminan; sin tráfico, un circuito sale entre 1,5 y 2 s más lento que con el modelo anterior
(≈ 1 %) con 8 vehículos de todos los tipos; con tráfico y el utilitario de salida, el margen medio en los cinco
países de nivel 0 es de 24 s (22 s con el modelo anterior, 30 recorridos cada uno). Deslizamiento máximo medido:
7° con tracción trasera, 4° con delantera, 5,5° con total. Regla de toques: seis situaciones forzadas (alcanzar,
ser alcanzado, que se echen encima, echarse encima, que se crucen delante, alcanzar a uno que se aparta) con un
deportivo y un vehículo pesado, todas atribuidas como se describe. Sin comprobar: el tacto con el sensor de inclinación
en un móvil real y con jugadores reales.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Estructura, estilos e interfaz (marcador deportivo, garaje, mejoras, ajustes, tienda, pausa, resultado). |
| `js/config.js` | **Lo que se suele tocar:** coches (precio, prestaciones, forma, aerodinámica), tráfico, reglas (tiempo, turbo, monedas, premios) y packs de monedas. Monta `CONTINENTS` y `MISSIONS` (la lista de países) a partir de `js/atlas/`. |
| `js/atlas/` | **Países:** un fichero por continente (`europa.js`, `america.js`, `america2.js`, `asia.js`, `asia2.js`, `africa.js`, `oceania.js`) con las fichas de cada país y sus ciudades (cielo, luz, decorado, clima, túneles, puentes y monumentos); `kit.js` tiene los cielos y entornos comunes y `mon-*.js`, los monumentos de cada continente. |
| `js/atlas/miticos.js`, `js/layout.js` | **Circuitos míticos:** fichas y trazados de autor de los doce circuitos, y el constructor que convierte cada trazado en curvaturas, pendientes, peraltes, túneles y dibujo para el menú. |
| `js/atlas/pistas.js` | **Especialidades:** las ocho pistas de karting, óvalo de tierra, tierra, hielo y nieve. Cada una elige su firme con `race.surf` (`SURF` en `js/config.js`). |
| `js/maps.js` | Siluetas de continentes y países del menú. Generado por `via-rapida-app/tools/mkmaps.py` a partir de Natural Earth (dominio público). |
| `js/monkit.js` | Piezas con que se modelan los monumentos. |
| `js/pits.js` | **Boxes:** dónde va la calle de boxes de cada circuito (`pitZone`), trayectoria de un coche por ella (`pitLat`), su geometría (calle, muro, puestos, equipos esperando) y el equipo de mecánicos animado (`PitCrew`). |
| `js/game.js` | Bucle principal, física, tráfico, colisiones, turbo, monedas, cámara y pantallas. |
| `js/track.js` | Generación del trazado (curvas, rasantes, peralte), reparto de túneles y puentes, y bifurcación (el ramal izquierdo es el simétrico del derecho). |
| `js/world.js` | Carretera, terreno, decorado, túneles, puentes, cielo, colocación de los monumentos, luces y transición entre ciudades. |
| `js/monuments.js` | Monumentos de cada ciudad, modelados con piezas sencillas (prismas, cuerpos de revolución, vigas). Para añadir uno: nueva entrada en `MON` y su id en `mon` de la ciudad. |
| `js/post.js` | Posprocesado de imagen: resplandor, destello anamórfico, desenfoque de velocidad, curva de tono, etalonaje según la luz de la escena, viñeta y grano. |
| `js/weather.js` | Lluvia, nieve y polvo en 3D, rociones tras los coches, efectos sobre la pantalla (gotas con refracción, vaho, escarcha, barro) y sobre la calzada (charcos, reflejos, nieve pisada, arena). |
| `js/cars.js` | Modelos 3D de los vehículos generados por código: coches, motos con piloto, monoplaza y volador, con sus llantas y diseños. |
| `js/textures.js` | Texturas generadas por código (asfalto, árboles, edificios, señales de carretera…). |
| `js/audio.js` | Sonido sintetizado: un perfil de motor por vehículo (`ENGINES`), viento, turbo, golpes y la música del menú (`MUSIC`). |
| `js/input.js` | Inclinación (con calibración), teclado y botones. |
| `js/cockpit.js` | Puesto de conducción de la vista desde el volante: salpicadero, volante que gira, relojes, montantes y techo. |
| `js/i18n.js` | Idioma: diccionario español → inglés, `t()`, traducción de los textos fijos del HTML y formato de números. |
| `js/ads.js` | Publicidad: lee las campañas de `ads/ads.json`, las reparte entre las vallas y cuenta las impresiones. |
| `ads/ads.json` | Campañas publicitarias en emisión (vacío = carteles de reserva). `ads/ads.example.json` es un ejemplo. |
| `js/store.js` | Progreso guardado en `localStorage` (clave `viaRapida.v1`) y trazadas del coche fantasma (`viaRapida.ghost.*`). |
| `js/ghost.js` | Coche fantasma de la contrarreloj: grabación, compresión y lectura de la trazada. |
| `img/` | Fotos de las disciplinas del carrusel del menú (capturas del propio juego, 480 × 320). |
| `sw.js` | Service worker (red primero): permite instalar la web en la pantalla de inicio y jugar sin conexión. |
| `vendor/three.min.js` | three.js r187 (licencia MIT), minificado con esbuild. |

Parámetros de URL para pruebas: `?debug=1` (expone `window.__vr`), `?auto=1` (piloto automático), `?pr=1` (fija la resolución),
`?fx=0` (sin posprocesado ni sombras reales), `?fork=l` (con `?auto=1`, el piloto automático toma el ramal izquierdo),
`?q=0|1|2` (calidad), `?view=1` (vista desde el volante), `?tod=segundos` (hora de salida del ciclo día/noche),
`?dark=0…1` (oscuridad fija), `?cond=0…3` (condiciones: noche, niebla o ambas), `?mist=0…1` (niebla fija).

## Aspecto visual

El juego se ve con aspecto «de cine»: la imagen se dibuja en alto rango dinámico y `js/post.js` le aplica
resplandor de luces, destello anamórfico, desenfoque de velocidad (respeta el coche), curva de tono de película,
etalonaje, viñeta y grano. Los valores están en `LOOK` de ese archivo.

Desde la 0.19.0 el aspecto **sigue a la luz de la escena** (`Post.setScene(day, warm, cool)`, que `game.js` llama
en cada fotograma):

- **De día, limpio; de noche, película.** Saturación, velo de negros, viñeta, grano y aberración cromática tienen
  dos valores en `LOOK` (`[día, noche]`) y se mezclan con la oscuridad de la escena (noche o túnel). De día casi no
  hay grano ni aberración y la viñeta es la mitad.
- **El tinte depende de la luz.** Las luces sólo se tiñen de cálido cuando el sol lo es (atardecer, cielos `warm`:
  se mide en `env.sunColor`, atenuado con las nubes), un poco de noche y más en túnel (farolas); a pleno día, con
  nubes, lluvia o niebla el tinte es casi neutro, y sobre nieve y hielo pasa a blanco frío (`LOOK.hi.cool`).
- **Destello anamórfico (el rasgo propio).** Cada luz fuerte (faros, pilotos, farolas, el sol, el turbo) deja una
  raya horizontal de su color: cinco pasadas de desenfoque horizontal a 1/8 de resolución sobre el resplandor, a
  las que se resta el resplandor ancho para que no vele cielo ni nieve. `LOOK.streak` (`[día, noche]`).
- **Aberración cromática corregida.** Antes sustituía el rojo y el azul por la imagen nítida y, a alta velocidad,
  todo borde quedaba con franjas magenta y verdes; ahora sólo suma el desplazamiento y respeta el desenfoque.

Además:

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

### Propuestas de estilo descartadas (0.18.1)

`via-rapida-app/propuestas/graficos-0.18.html` recoge tres propuestas (A «Arcade», B «Cómic», C «Neón»). Se
descartaron: se mantiene el aspecto «de cine» con las mejoras de la 0.19.0. Los prototipos (`STYLES`, bloques
`#if STYLE` del sombreador), el selector ESTILO (PRUEBA) de AJUSTES, `?style` y `save.style` se han retirado.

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

- `id` e `img` son obligatorios; el resto, opcional. `from`/`to`: fechas de emisión. `missions`: países (nombre o id de dos
  letras, p. ej. "ES") o números de circuito en la lista completa (no recomendado: cambian al añadir países). `cities`: sólo circuitos que pasan por esas ciudades. `slots`: espacios fijos. `weight`:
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

85 vehículos en cuatro secciones del garaje (pestañas): **COCHES** (26), **MOTOS** (17), **ESPECIALES** (25)
y **LEYENDAS** (17: arquetipos de vehículos históricos y de ficción, sin reproducir ningún modelo concreto).
Se definen en `CARS` de `js/config.js` (prestaciones, forma y diseños); la sección sale de `CATS`/`catOf`
(campo `cat` para forzarla). Nombres y formas son propios: no usan marcas, logotipos ni patrocinadores reales.

**Precio:** no se escribe a mano. El juego ordena los vehículos por prestaciones (`carScore`) y el puesto fija
el precio (`PRICE`): el más sencillo cuesta 0,99 € o 3 ★ y cada puesto suma 1 € y 1 ★. Se compran **con
estrellas** (monedero `save.bank`: cada circuito completado da de 1 a 3) **o con dinero** (desactivado, ver
«Compra con dinero real»).

| Puesto | Vehículo | Sección | Estrellas | Euros | Punta / con turbo (km/h) | Motor (sonido) |
|---|---|---|---|---|---|---|
| — | URBANO 1.0 · utilitario | Coches | de salida | — | 215 / 262 | L3 1.0 |
| 1 | HOYO 19 · carrito de golf eléctrico | Especiales | 3 ★ | 0,99 € | 200 / 246 | eléctrico de 48 V con reductora: zumbido grave y poco más |
| 2 | TREN PLAYERO · trenecito turístico | Especiales | 4 ★ | 1,99 € | 202 / 248 | tricilíndrico diésel pequeño y lento |
| 3 | PIONERO 1912 · automóvil de los años 10 | Leyendas | 5 ★ | 2,99 € | 208 / 254 | L4 de 2,9 litros y válvulas laterales, lento y petardeante |
| 4 | PETARDO 49 · ciclomotor de pedales | Motos | 6 ★ | 3,99 € | 200 / 246 | monocilíndrico 49 de 2 tiempos con variador |
| 5 | TUK-TUK 200 · motocarro de tres ruedas | Especiales | 7 ★ | 4,99 € | 208 / 254 | monocilíndrico 200 |
| 6 | ESCAPADA · bicicleta de carretera | Motos | 8 ★ | 5,99 € | 200 / 246 | sin motor: rodadura de neumático fino, zumbido de la cadena al pedalear y tic-tic del piñón libre al soltar |
| 7 | GRAN CABALGATA · carroza de desfile | Leyendas | 9 ★ | 6,99 € | 206 / 252 | L4 diésel de tractor escondido bajo la plataforma, lento y con reductora |
| 8 | BURBUJA 250 · microcoche burbuja de los 50 | Leyendas | 10 ★ | 7,99 € | 206 / 252 | monocilíndrico 250 de 4 tiempos refrigerado por aire |
| 9 | CICLÓN 125 · escúter urbano | Motos | 11 ★ | 8,99 € | 205 / 252 | monocilíndrico 125 con variador |
| 10 | FLORIPONDIA 68 · furgoneta de los 60 | Leyendas | 12 ★ | 9,99 € | 215 / 262 | bóxer 4 de 1,5 litros refrigerado por aire, perezoso y traqueteante |
| 11 | POLO DE FRESA · furgón de helados | Especiales | 13 ★ | 10,99 € | 215 / 262 | L4 1.6 de gasolina con muchos veranos encima (y caja de música) |
| 12 | GIRO E · monociclo eléctrico | Motos | 14 ★ | 11,99 € | 205 / 252 | eléctrico de buje en una sola rueda, agudo |
| 13 | DOLCE 150 · escúter clásico de chapa | Motos | 15 ★ | 12,99 € | 210 / 258 | monocilíndrico 150 de 2 tiempos |
| 14 | SELENE ROVER · vehículo lunar | Leyendas | 16 ★ | 13,99 € | 208 / 256 | eléctrico lento con un motor en cada rueda |
| 15 | ÚLTIMO VIAJE · coche fúnebre | Especiales | 17 ★ | 14,99 € | 222 / 272 | V8 grande de bajo régimen |
| 16 | CÚPULA 200 · escúter con techo y parabrisas | Motos | 18 ★ | 15,99 € | 218 / 268 | monocilíndrico 200 de 4 tiempos con variador |
| 17 | NÓMADA 7 · autocaravana con capuchina | Especiales | 19 ★ | 16,99 € | 222 / 272 | L4 2.3 turbodiésel de autocaravana, cargado y tranquilo |
| 18 | CUBA 9 M3 · camión hormigonera | Especiales | 20 ★ | 17,99 € | 220 / 270 | L6 diésel de 11 litros, con el rumor del reductor de la cuba |
| 19 | CHISPA E · patinete eléctrico | Especiales | 21 ★ | 18,99 € | 212 / 262 | eléctrico de buje |
| 20 | SURCO 110 · tractor agrícola | Especiales | 22 ★ | 19,99 € | 210 / 258 | L4 diésel agrícola de 4,5 litros: lento, con mucho tableteo y silbido de turbo |
| 21 | TÁNDEM SIDECAR · moto clásica con sidecar | Motos | 23 ★ | 20,99 € | 226 / 278 | bóxer bicilíndrico refrigerado por aire |
| 22 | ÚLTIMA MILLA · furgoneta de reparto de techo alto | Coches | 24 ★ | 21,99 € | 225 / 275 | L4 turbodiésel de furgón de reparto |
| 23 | COMPACTA 26 · camión de la basura | Especiales | 25 ★ | 22,99 € | 222 / 272 | L6 diésel de 7 litros con cambio automático y bomba hidráulica |
| 24 | LÍNEA 27 · autobús urbano | Especiales | 26 ★ | 23,99 € | 228 / 280 | L4 diésel con cambio automático |
| 25 | RUTA ESCOLAR · autobús escolar de morro largo | Especiales | 27 ★ | 24,99 € | 225 / 275 | V8 diésel de 7 litros con cambio automático |
| 26 | LINCE 16V · compacto deportivo | Coches | 28 ★ | 25,99 € | 232 / 282 | L4 16V |
| 27 | BULEVAR HIDRO · berlina de los 60 a ras de suelo | Coches | 29 ★ | 26,99 € | 235 / 288 | V8 de bloque pequeño, tranquilo |
| 28 | RECLUTA 4×4 · todoterreno militar de los 40 | Leyendas | 30 ★ | 27,99 € | 226 / 278 | L4 de 2,2 litros y válvulas laterales, con reductora |
| 29 | TAXI LIBRE · taxi | Especiales | 31 ★ | 28,99 € | 240 / 292 | L4 2.0 turbodiésel con muchos kilómetros |
| 30 | COLOSO 480 · camión | Especiales | 32 ★ | 29,99 € | 238 / 292 | L6 diésel de 13 litros |
| 31 | SIRENA 59 · ambulancia familiar de los 50 | Leyendas | 33 ★ | 30,99 € | 238 / 292 | V8 6.4 grande y tranquilo de los años 50 |
| 32 | AUXILIO UVI · ambulancia | Especiales | 34 ★ | 31,99 € | 236 / 288 | L4 2.3 turbodiésel de furgón |
| 33 | CAUDALES B7 · furgón blindado | Especiales | 35 ★ | 32,99 € | 230 / 282 | V8 turbodiésel de 6,6 litros con mucho peso encima |
| 34 | REMOLQUE 24H · grúa de arrastre | Especiales | 36 ★ | 33,99 € | 235 / 288 | L4 3.0 turbodiésel de camión ligero |
| 35 | ALFOMBRA ROJA · limusina larguísima | Coches | 37 ★ | 34,99 € | 240 / 295 | V8 grande y silencioso |
| 36 | CUMBRE 4×4 · todoterreno | Coches | 38 ★ | 35,99 € | 238 / 290 | L5 turbodiésel |
| 37 | MISTRAL 2.0 · berlina | Coches | 39 ★ | 36,99 € | 245 / 298 | L4 2.0 |
| 38 | VENTISCA 4×4 · quitanieves | Especiales | 40 ★ | 37,99 € | 228 / 280 | L6 diésel de 13 litros con tracción total y reductora |
| 39 | BRIGADA 7 · autobomba con escalera | Especiales | 41 ★ | 38,99 € | 240 / 294 | L6 diésel de 9 litros |
| 40 | COMANDO V8 · furgoneta de los 80 | Leyendas | 42 ★ | 39,99 € | 244 / 298 | V8 5.7 en cruz de furgoneta americana |
| 41 | MASTODONTE 750 · tráiler de tres ejes | Especiales | 43 ★ | 40,99 € | 246 / 302 | V8 diésel de 16 litros |
| 42 | DUNA RAID · todoterreno de rally raid | Coches | 44 ★ | 41,99 € | 244 / 300 | V8 turbodiésel de competición |
| 43 | MOSQUITO 125 · kart de competición | Especiales | 45 ★ | 42,99 € | 236 / 290 | monocilíndrico de 2 tiempos |
| 44 | MESETA 4×4 · camioneta elevada de doble cabina | Coches | 46 ★ | 43,99 € | 250 / 305 | V8 en cruz de gran cilindrada |
| 45 | SALTO 450 MX · motocross | Motos | 47 ★ | 44,99 € | 240 / 296 | monocilíndrico 450 de 4 tiempos |
| 46 | ALISIO CABRIO · descapotable biplaza | Coches | 48 ★ | 45,99 € | 258 / 316 | V6 atmosférico |
| 47 | ACORAZADO · tanque | Especiales | 49 ★ | 46,99 € | 232 / 286 | V12 diésel, turbina y orugas |
| 48 | BÓLIDO 1924 · coche de carreras de los años 20 | Leyendas | 50 ★ | 47,99 € | 262 / 322 | L8 de 2 litros con compresor volumétrico y escape libre |
| 49 | BRISA GT · cupé ligero | Coches | 51 ★ | 48,99 € | 262 / 322 | bóxer 4 |
| 50 | GRAVA 4×4 RALLY · coche de rally | Coches | 52 ★ | 49,99 € | 250 / 306 | L4 turbo con antilag |
| 51 | ZARPA 700 · quad deportivo | Motos | 53 ★ | 50,99 € | 255 / 312 | monocilíndrico 700 de 4 tiempos |
| 52 | GAVIOTA INOX · cupé de acero inoxidable | Leyendas | 54 ★ | 51,99 € | 262 / 322 | V6 a 90° de encendido irregular |
| 53 | TRÍO 1800 · trike de turismo | Motos | 55 ★ | 52,99 € | 262 / 322 | bóxer 6 |
| 54 | AVISPA 650 · moto naked | Motos | 56 ★ | 53,99 € | 255 / 318 | bicilíndrico en paralelo 650 (180°) |
| 55 | VUELO RASANTE · aerodeslizador | Leyendas | 57 ★ | 54,99 € | 268 / 330 | turbina de gas y hélice carenada de cinco palas: sin pistones, zumbido de palas, silbido de turbina y soplido de aire |
| 56 | TRUENO 1200 · custom de carretera | Motos | 58 ★ | 55,99 € | 268 / 330 | bicilíndrico en V a 45° |
| 57 | GOLIAT · monster truck | Especiales | 59 ★ | 56,99 € | 256 / 316 | V8 en cruz con compresor |
| 58 | FORAJIDO 1600 · chopper de horquilla larga | Motos | 60 ★ | 57,99 € | 276 / 340 | bicilíndrico en V 1600 |
| 59 | CENTINELA V6 · coche patrulla | Especiales | 61 ★ | 58,99 € | 270 / 330 | V6 3.5 de persecución |
| 60 | VIGÍA 1200 · moto de policía | Motos | 62 ★ | 59,99 € | 270 / 332 | bóxer bicilíndrico 1200 de turismo (sin sirena) |
| 61 | HALCÓN RS · deportivo de circuito | Coches | 63 ★ | 60,99 € | 278 / 340 | bóxer 6 |
| 62 | SILUETA COUPÉ · cupé 2+2 de capó largo | Coches | 64 ★ | 61,99 € | 284 / 348 | L6 |
| 63 | FURIA GRUPO B · rally de los 80 | Leyendas | 65 ★ | 62,99 € | 272 / 334 | L5 turbo de rally, con silbido y petardeo |
| 64 | TORMENTA V8 · muscle car | Coches | 66 ★ | 63,99 € | 290 / 360 | V8 en cruz |
| 65 | CORTADO 750 · café racer | Motos | 67 ★ | 64,99 € | 285 / 350 | bicilíndrico en paralelo 750 (360°) refrigerado por aire, con megáfonos |
| 66 | CONTRAVOLANTE · cupé de drift | Coches | 68 ★ | 65,99 € | 285 / 352 | L4 turbo de escape libre |
| 67 | CALDERA V8 · cupé de los años 30 rebajado | Coches | 69 ★ | 66,99 € | 290 / 360 | V8 en cruz con compresor y escapes laterales |
| 68 | ARPÓN 900 · tres ruedas basculante | Motos | 70 ★ | 67,99 € | 284 / 350 | tricilíndrico en línea 900 |
| 69 | INCÓGNITO GT · gran turismo británico de los 60 | Leyendas | 71 ★ | 68,99 € | 290 / 358 | L6 de 4 litros con tres carburadores, redondo y elegante |
| 70 | ÁGUILA GT · gran turismo | Coches | 72 ★ | 69,99 € | 300 / 366 | V12 |
| 71 | BALA DE PLATA · gran premio de los años 50 | Leyendas | 73 ★ | 70,99 € | 300 / 366 | L8 de competición de 2,5 litros |
| 72 | TIFÓN BITURBO · cupé japonés preparado | Coches | 74 ★ | 71,99 € | 300 / 372 | L6 biturbo preparado |
| 73 | TRONADOR STOCK · stock car de óvalo | Coches | 75 ★ | 72,99 € | 318 / 388 | V8 atmosférico de varillas |
| 74 | RAYO E · eléctrico de altas prestaciones | Coches | 76 ★ | 73,99 € | 302 / 372 | eléctrico |
| 75 | CENTELLA 1000 RR · superbike carenada | Motos | 77 ★ | 74,99 € | 318 / 392 | L4 1000 |
| 76 | FULGOR NEÓN · moto futurista de neón | Leyendas | 78 ★ | 75,99 € | 325 / 400 | eléctrico de alto régimen |
| 77 | TITÁN X · hiperdeportivo | Coches | 79 ★ | 76,99 € | 328 / 402 | V10 |
| 78 | ARISTA 74 · deportivo en cuña de los 70 | Leyendas | 80 ★ | 77,99 € | 330 / 408 | V12 a 60° de 4 litros con carburadores, agudo y rabioso |
| 79 | VECTOR P1 · prototipo de resistencia | Coches | 81 ★ | 78,99 € | 338 / 412 | V6 biturbo híbrido |
| 80 | SAETA OVAL · monoplaza de óvalo | Coches | 82 ★ | 79,99 € | 352 / 428 | V6 biturbo de competición |
| 81 | FLECHA F1 · monoplaza de competición | Coches | 83 ★ | 80,99 € | 345 / 420 | V8 plano de competición |
| 82 | LUZ VERDE · dragster | Coches | 84 ★ | 81,99 € | 380 / 470 | V8 sobrealimentado de aceleración |
| 83 | AERO X · coche volador | Especiales | 85 ★ | 82,99 € | 370 / 455 | eléctrico de rotores carenados |
| 84 | ESTAMPIDO JET · coche de récord a reacción | Leyendas | 86 ★ | 83,99 € | 395 / 485 | dos turborreactores con posquemador: sin pistones, silbido de compresor y rugido de tobera |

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
- **Vehículos pesados** (`ram` en `CARS`: CENTINELA V6 0,15 · RECLUTA 4×4 0,2 · DUNA RAID 0,25 · ALFOMBRA ROJA 0,25 · MESETA 4×4 0,3 · ÚLTIMO VIAJE 0,3 · SIRENA 59 0,3 · SURCO 110 0,35 · AUXILIO UVI 0,35 · COMANDO V8 0,35 · NÓMADA 7 0,4 · ÚLTIMA MILLA 0,4 · TREN PLAYERO 0,4 · REMOLQUE 24H 0,45 · GOLIAT 0,5 · GRAN CABALGATA 0,5 · CAUDALES B7 0,55 · RUTA ESCOLAR 0,6 · COLOSO 480 0,6 · COMPACTA 26 0,6 · CUBA 9 M3 0,65 · LÍNEA 27 0,7 · VENTISCA 4×4 0,7 · BRIGADA 7 0,75 · MASTODONTE 750 0,85 · ACORAZADO 1): al chocar pierden menos velocidad y menos turbo y apartan
  al otro coche al carril de al lado. Con `ram` 1 no se pierde nada («EMBESTIDA»). El toque sigue contando
  para las estrellas si lo da el jugador.
- Con el turbo salen llamas por los escapes (chorro azul en los eléctricos y en el volador).
  La bicicleta no echa fuego.
- **Comportamientos propios** (campos de `CARS`, animados en `js/game.js`): el coche de **drift** (`drift`)
  cruza la zaga, contravolantea y echa humo por las ruedas traseras; el **lowrider** (`hop`) bota sobre la
  suspensión; el **furgón blindado** (`loot`) suelta monedas en cada golpe al tráfico; el **furgón de helados**
  lleva su melodía (`tune` en su perfil de `ENGINES`). Drift, bote y caída de ruedas solo se animan en el
  coche del jugador.
- **Piezas que giran** (`spin` que devuelve el constructor): la cuba de la hormigonera, el esparcidor del
  quitanieves y la hélice del aerodeslizador. Ruedas de distinto tamaño: `rearR` (hot rod y dragster) y
  `frontScale` (tractor).
- **Balizas:** el coche de policía, las dos ambulancias y el camión de bomberos llevan luces de emergencia que alternan
  dos veces por segundo (campo `beacons` que devuelve el constructor); el taxi lleva el rótulo encendido fijo.
  Solo se enciende la lente y su destello: no iluminan la escena ni hay sirena.

### Mejoras (PARRILLA o GARAJE → MEJORAR)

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
  URBANO 1.0 y 181 ★ en el ESTAMPIDO JET.
- **Canje:** en la TIENDA, 500 monedas se cambian por 1 ★ (`PRICE.coinsPerStar`). Las monedas salen de
  `RULES.reward` (primera vez 200 + 60 por nivel del país; repetición 60 + 20 por nivel) y media
  moneda por cada 100 m. Completar los 39 circuitos una vez da unas 17.200 monedas (34 ★).
- Precios, ganancias y premios son valores de partida, **sin contrastar con jugadores reales**.

## Modo pruebas (temporal)

`TEST_UNLOCK` en `js/config.js` está ahora en `true`: los 85 vehículos y los 39 circuitos se pueden elegir sin
comprar ni completar nada, las mejoras son gratis (al llegar al nivel 5, el botón las pone a cero) y el menú
muestra la etiqueta «MODO PRUEBAS · TODO ABIERTO». No modifica las compras ni los circuitos ganados, así que al
ponerlo en `false` vuelve la progresión normal. **Hay que ponerlo en `false` antes de publicar el juego.**

## Compra con dinero real

Hay dos compras previstas: **packs de monedas** (que se canjean por estrellas) y **compra de un vehículo en
euros** (botón con el precio en la pantalla del vehículo). Las dos están **desactivadas** (`PAYMENTS.enabled = false`
en `js/config.js`): los botones muestran un aviso y no entregan nada. El enganche es `PAYMENTS.checkout`, una
función que debe cobrar y devolver `true` sólo con el pago confirmado.
No se puede activar solo desde esta web estática, porque el saldo se guarda en el navegador y cualquiera podría
modificarlo. Hace falta una de estas dos vías:

1. **Web:** pasarela (p. ej. Stripe Checkout) + un pequeño servidor que reciba la confirmación del pago y guarde el saldo por usuario.
2. **App en tiendas:** compras integradas de Google Play / App Store (obligatorias para bienes digitales dentro de una app).
