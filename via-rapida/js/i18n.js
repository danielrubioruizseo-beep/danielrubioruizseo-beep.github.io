// Idioma del juego. Los textos se escriben en español en el código y t() los pasa al idioma elegido:
// la cadena en español es la clave del diccionario EN. Inglés por defecto; AJUSTES → IDIOMA lo cambia
// (se guarda en el dispositivo y la página se recarga). ?lang=es | en lo fuerza para pruebas.
const KEY = 'viaRapida.lang';
export const LANGS = [['en', 'ENGLISH'], ['es', 'ESPAÑOL']];
let lang = 'en';
try {
  const forced = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('lang')
    : typeof process !== 'undefined' && process.env ? process.env.VR_LANG : null;
  const s = forced || (typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null);
  if (LANGS.some(([id]) => id === s)) lang = s;
} catch (e) { /* sin almacenamiento */ }
export const LANG = lang;
export const LOCALE = LANG === 'en' ? 'en-US' : 'es-ES';
export function setLang(id) { try { localStorage.setItem(KEY, id); } catch (e) { /* nada */ } }
export const MISSING = new Set();      // claves sin traducción (sólo para depurar)

const EN = {
  // ── marcador y carretera ──
  'SALIDA': 'START', 'CONTROL': 'CHECKPOINT', 'META': 'FINISH',
  'TIEMPO': 'TIME', 'FRENO': 'BRAKE', 'Cambiar de vista': 'Change view', 'Pausa': 'Pause',
  '¡YA!': 'GO!', '¡META!': 'FINISH!', '¡TIEMPO AGOTADO!': 'TIME UP!',
  'TOQUE · −{n} % TURBO': 'HIT · −{n}% TURBO', 'EMBESTIDA': 'RAMMED',
  'ADELANTAMIENTO APURADO\n+TURBO': 'CLOSE OVERTAKE\n+TURBO',
  'RUMBO A {city}': 'HEADING FOR {city}', 'CONTROL · +{n} s\n': 'CHECKPOINT · +{n} s\n',
  'BIFURCACIÓN A {n} m': 'FORK IN {n} m', 'ELIGE LADO': 'PICK A SIDE',
  '1 toque': '1 hit', '{n} toques': '{n} hits', 'VISTA: {v}': 'VIEW: {v}',
  'No se detecta el sensor de movimiento': 'Motion sensor not detected', 'Inclinación recalibrada': 'Tilt recalibrated',
  'EXTERIOR': 'CHASE', 'VOLANTE': 'COCKPIT',
  // ── menú: circuito ──
  'MODO PRUEBAS · TODO ABIERTO': 'TEST MODE · ALL UNLOCKED',
  'CIRCUITO': 'CIRCUIT', 'VEHÍCULO': 'VEHICLE', 'ELEGIR VEHÍCULO': 'CHOOSE VEHICLE', 'AJUSTES': 'SETTINGS',
  'BLOQUEADO': 'LOCKED', 'Bloqueado: completa {c}': 'Locked: complete {c}', ' o ': ' or ',
  '★★ sobran {a} s · ★★★ {b} s, máx. {h} toques': '★★ {a} s to spare · ★★★ {b} s, max {h} hits',
  'Mejor tiempo: {t}': 'Best time: {t}', 'Sin marca': 'No time yet', 'CONTINENTE': 'CONTINENT', 'PAÍS': 'COUNTRY', '{a}/{b} países': '{a}/{b} countries', '{a}/{b} victorias': '{a}/{b} wins', '{n} países': '{n} countries', '{n} ciudades': '{n} cities', 'Volver a los continentes': 'Back to continents', 'Volver a los países': 'Back to countries', 'EUROPA': 'EUROPE', 'AMÉRICA': 'AMERICAS', 'ÁFRICA': 'AFRICA', 'OCEANÍA': 'OCEANIA', 'Sin puesto aún': 'No result yet', 'M{n}': 'G{n}',
  'Mejor tiempo: {t}': 'Best time: {t}', 'Sin marca': 'No time yet', 'Sin puesto aún': 'No result yet', 'M{n}': 'G{n}',
  'HIPPIE': 'HIPPIE VAN', 'CUÑA': 'WEDGE', 'ESPÍA': 'SPY GT', 'AÑOS 20': "'20s RACER", 'AERODESLIZADOR': 'HOVERCRAFT', 'CARROZA': 'PARADE FLOAT',
  // ── menú: vehículo ──
  'COCHES': 'CARS', 'MOTOS': 'BIKES', 'ESPECIALES': 'SPECIALS', 'LEYENDAS': 'LEGENDS',
  'COCHE': 'CAR', 'MOTO': 'BIKE', 'MONOPLAZA': 'SINGLE-SEATER', 'VOLADOR': 'FLYING CAR', 'PATINETE': 'E-SCOOTER', 'KART': 'KART',
  'MOTOCARRO': 'TUK-TUK', 'PROTOTIPO': 'PROTOTYPE', 'RALLY': 'RALLY', 'STOCK CAR': 'STOCK CAR', 'RAID': 'RALLY RAID', 'CABRIO': 'CONVERTIBLE', 'COUPÉ': 'COUPÉ', 'FÚNEBRE': 'HEARSE',
  'SIDECAR': 'SIDECAR', 'CICLOMOTOR': 'MOPED', 'ESCÚTER': 'SCOOTER', 'MOTOCROSS': 'MOTOCROSS', 'TRIKE': 'TRIKE', 'TRES RUEDAS': 'THREE-WHEELER', 'CHOPPER': 'CHOPPER', 'CUSTOM': 'CRUISER', 'TRÁILER': 'SEMI TRUCK',
  'CAMIÓN': 'TRUCK', 'AUTOBÚS': 'BUS', 'MONSTER TRUCK': 'MONSTER TRUCK', 'TANQUE': 'TANK',
  'AUTOCARAVANA': 'MOTORHOME', 'ESCOLAR': 'SCHOOL BUS', 'TRACTOR': 'TRACTOR', 'GOLF': 'GOLF CART', 'QUAD': 'QUAD', 'CAFÉ RACER': 'CAFÉ RACER', 'MOTO POLICÍA': 'POLICE BIKE', 'BICICLETA': 'BICYCLE', 'MONOCICLO': 'UNICYCLE',
  'POLICÍA': 'POLICE', 'TAXI': 'TAXI', 'BOMBEROS': 'FIRE ENGINE', 'AMBULANCIA': 'AMBULANCE', 'TRENECITO': 'ROAD TRAIN', 'REACTOR': 'JET CAR', 'FURGONETA': 'VAN', 'AMBULANCIA 59': "'59 AMBULANCE", 'LUNAR': 'MOON ROVER', 'NEÓN': 'NEON BIKE',
  'GRÚA': 'TOW TRUCK', 'BASURA': 'REFUSE TRUCK', 'HORMIGONERA': 'CONCRETE MIXER', 'QUITANIEVES': 'SNOWPLOUGH', 'HELADOS': 'ICE-CREAM VAN', 'BLINDADO': 'ARMOURED VAN', '¡SALTAN MONEDAS!\n+{n}': 'COINS FLY OUT!\n+{n}',
  'ÉPOCA': 'VINTAGE', 'CUPÉ': 'COUPÉ', 'RALLY B': 'GROUP B RALLY', 'GRAN PREMIO': 'GRAND PRIX', 'MILITAR': 'MILITARY', 'MICROCOCHE': 'MICROCAR',
  'TUNER': 'TUNER', 'DRIFT': 'DRIFT', 'LOWRIDER': 'LOWRIDER', 'HOT ROD': 'HOT ROD', 'DRAGSTER': 'DRAGSTER', 'PICK-UP': 'PICKUP', 'LIMUSINA': 'LIMOUSINE', 'REPARTO': 'DELIVERY VAN',
  'VELOCIDAD': 'SPEED', 'ACELERACIÓN': 'ACCELERATION', 'MANEJO': 'HANDLING', 'TURBO': 'TURBO', 'COLORES': 'COLOURS',
  'MEJORAS {a}/{b}': 'UPGRADES {a}/{b}', 'JUGAR': 'PLAY', 'MEJORAR': 'UPGRADE', '+ MONEDAS': '+ COINS',
  'COMPRAR · {n} ★': 'BUY · {n} ★', 'COMPRA DIRECTA · {p}': 'BUY NOW · {p}', 'CIRCUITO BLOQUEADO': 'CIRCUIT LOCKED',
  'Vehículo anterior': 'Previous vehicle', 'Vehículo siguiente': 'Next vehicle', 'Volver a los circuitos': 'Back to circuits',
  'Diseño {n}': 'Design {n}', ' (bloqueado)': ' (locked)',
  'Inclina el móvil para girar': 'Tilt your phone to steer', 'Flechas: girar · ↓ freno · espacio turbo · C vista': 'Arrows: steer · ↓ brake · space turbo · C view',
  // ── mejoras ──
  '+{n} % de potencia por nivel': '+{n}% power per level', '+{n} % de agarre lateral por nivel': '+{n}% side grip per level',
  '+{n} % de frenada por nivel': '+{n}% braking per level', '+{n} % de duración y más punta por nivel': '+{n}% duration and more top speed per level',
  'Cada nivel abre un diseño más': 'Each level unlocks one more design',
  'A CERO': 'RESET', 'MÁXIMO': 'MAX', 'GRATIS': 'FREE', 'VOLVER': 'BACK',
  'El diseño {n} se abre con COLORES nivel {l}.': 'Design {n} unlocks with COLOURS level {l}.',
  'Compra el vehículo para poder mejorarlo.': 'Buy the vehicle to upgrade it.',
  'Modo pruebas: las mejoras no cuestan estrellas.': 'Test mode: upgrades cost no stars.',
  'Las mejoras se pagan con estrellas y son para este vehículo.': 'Upgrades are paid with stars and apply to this vehicle only.',
  'Te faltan {n} ★ para esta mejora.': 'You need {n} more ★ for this upgrade.',
  // ── tienda ──
  'Monedas': 'Coins', 'Estrellas': 'Stars', 'Compra directa': 'Buy now', 'CERRAR': 'CLOSE', 'monedas': 'coins',
  'Las estrellas se ganan completando circuitos (de 1 a 3 por carrera, también al repetirlos) y compran vehículos y mejoras. Las monedas se recogen en la carretera y al terminar cada partida, y se cambian por estrellas.':
    'Stars are earned by completing circuits (1 to 3 per run, repeats count too) and buy vehicles and upgrades. Coins are picked up on the road and at the end of each run, and can be exchanged for stars.',
  'CAMBIAR {c} MONEDAS POR 1 ★': 'EXCHANGE {c} COINS FOR 1 ★', 'Te faltan {n} monedas para cambiar por una estrella.': 'You need {n} more coins to exchange for a star.',
  'Los pagos con dinero real todavía no están disponibles: de momento los vehículos y las mejoras se consiguen con estrellas.':
    'Real-money payments are not available yet: for now vehicles and upgrades are obtained with stars.',
  'Te faltan {n} ★ para el {name}. Las estrellas se ganan completando circuitos: de 1 a 3 por carrera, también al repetirlos.':
    'You need {n} more ★ for the {name}. Stars are earned by completing circuits: 1 to 3 per run, repeats count too.',
  'Compra directa del {name} por {p}.': 'Buy the {name} now for {p}.',
  'No se ha completado el pago: no se ha cobrado ni entregado nada.': 'The payment was not completed: nothing was charged or delivered.',
  // ── ajustes ──
  'Ajustes': 'Settings', 'GIRO: {v}': 'STEERING: {v}', 'SUAVE': 'SOFT', 'MEDIO': 'MEDIUM', 'RÁPIDO': 'QUICK',
  'SONIDO: {v}': 'SOUND: {v}', 'SÍ': 'ON', 'NO': 'OFF', 'CALIDAD: {v}': 'QUALITY: {v}', 'ALTA': 'HIGH', 'BAJA': 'LOW', 'AHORRO': 'SAVER',
  'INVERTIR GIRO: {v}': 'INVERT STEERING: {v}', 'PUBLICIDAD': 'ADVERTISING', 'IDIOMA: {v}': 'LANGUAGE: {v}',
  'ALTA: sombras reales y efectos de cine. Si el móvil no llega, el juego los va quitando solo.': 'HIGH: real shadows and cinematic effects. If the phone cannot keep up, the game drops them by itself.',
  'BAJA: sin sombras ni efectos de cine, menos resolución y menos distancia de dibujo. Más fluidez, menos batería y menos calor.':
    'LOW: no shadows or cinematic effects, lower resolution and shorter draw distance. Smoother, less battery and less heat.',
  'AHORRO: como BAJA y a 30 imágenes por segundo. El móvil gasta y se calienta lo mínimo.': 'SAVER: like LOW at 30 frames per second. Minimum battery use and heat.',
  // ── publicidad ──
  'Publicidad': 'Advertising',
  '{n} espacios (vallas de {w} × {h} m, una cada {d} m). ': '{n} slots ({w} × {h} m billboards, one every {d} m). ',
  'Campañas activas en este circuito: {n}.': 'Active campaigns on this circuit: {n}.',
  'Sin campañas en {f}: se enseñan los carteles de reserva.': 'No campaigns in {f}: placeholder billboards are shown.',
  ' Recuento guardado en este dispositivo': ' Counts stored on this device', ' desde el {d}': ' since {d}',
  '{a} impr. · {b} s': '{a} views · {b} s', '{n} partidas': '{n} runs', 'Libre · cartel de reserva': 'Free · placeholder billboard',
  'TU MARCA AQUÍ': 'YOUR BRAND HERE', 'Espacio publicitario disponible': 'Advertising space available',
  'ANÚNCIATE': 'ADVERTISE HERE', 'Miles de conductores pasan por aquí': 'Thousands of drivers pass by',
  'ESPACIO LIBRE': 'SPACE FOR RENT', 'Valla de 22 × 11 m': '22 × 11 m billboard',
  'VÍA RÁPIDA': 'VÍA RÁPIDA', 'Publicidad en carrera': 'In-race advertising',
  'TU ANUNCIO': 'YOUR AD', 'Visible en todas las misiones': 'Seen on every circuit',
  'RESERVA YA': 'BOOK NOW', 'Publicidad por ciudades y países': 'Advertising by city and country', 'PUBLICIDAD · ': 'ADVERTISING · ',
  // ── pausa, final y permisos ──
  'PAUSA': 'PAUSED', 'CONTINUAR': 'RESUME', 'RECALIBRAR INCLINACIÓN': 'RECALIBRATE TILT', 'SALIR AL GARAJE': 'QUIT TO GARAGE',
  'FIN DE LA PARTIDA': 'RUN OVER', 'CIRCUITO COMPLETADO': 'CIRCUIT COMPLETE', 'TIEMPO AGOTADO': 'TIME UP',
  'Circuito': 'Circuit', 'Ciudades': 'Cities', 'Tiempo de sobra': 'Time to spare', 'Tiempo': 'Time', 'Velocidad máxima': 'Top speed',
  'Toques': 'Hits', 'Monedas recogidas': 'Coins collected', 'Premio': 'Reward', 'Estrellas ganadas': 'Stars earned',
  '{a} · {b} de {c}': '{a} · {b} of {c}', '+{n} ★ · tienes {b}': '+{n} ★ · you have {b}',
  '¡{n} ESTRELLAS! +{c} monedas · ': '{n} STARS! +{c} coins · ', '¡NUEVO MEJOR TIEMPO!': 'NEW BEST TIME!',
  'Nuevo circuito: {c}': 'New circuit: {c}', 'Te han faltado {n} km para la meta': 'You were {n} km short of the finish',
  'Para ★★: llega con {n} s de sobra': 'For ★★: finish with {n} s to spare', 'Para ★★★: llega con {n} s de sobra y como mucho {h} toques': 'For ★★★: finish with {n} s to spare and at most {h} hits',
  'SIGUIENTE CIRCUITO': 'NEXT CIRCUIT', 'OTRA VEZ': 'AGAIN', 'GARAJE': 'GARAGE',
  'Sensor de movimiento': 'Motion sensor', 'PERMITIR Y JUGAR': 'ALLOW AND PLAY', 'JUGAR IGUALMENTE': 'PLAY ANYWAY',
  'El coche se dirige inclinando el móvil. Para eso el navegador tiene que dar acceso al sensor de movimiento. Si lo has denegado, vuelve a permitirlo en los ajustes del navegador para esta página.':
    'You steer by tilting the phone, so the browser must allow access to the motion sensor. If you denied it, allow it again for this page in the browser settings.',
  'Gira el móvil': 'Rotate your phone', 'El juego es en horizontal.': 'The game is played in landscape.',
  // ── carrera callejera ──
  'CARRERA CALLEJERA': 'STREET RACE', 'CIUDAD': 'CITY', 'PUESTO': 'POS', 'CIUDAD BLOQUEADA': 'CITY LOCKED',
  'Mejor puesto: {p}': 'Best place: {p}', 'Mejor: {p}': 'Best: {p}', 'de {n}': 'of {n}', '{p} de {n}': '{p} of {n}',
  'Sprint nocturno · {k} km · {n} rivales · sin límite de tiempo': 'Night sprint · {k} km · {n} rivals · no time limit',
  'Bloqueado: completa el circuito de {c}': 'Locked: complete the {c} circuit', 'Bloqueado: gana en {c}': 'Locked: win in {c}',
  '1.º: {a} monedas · podio: +{n} ★': '1st: {a} coins · podium: +{n} ★',
  'APUESTA': 'BET', 'Apuesta': 'Bet', 'Si sales ahora pierdes la apuesta.': 'If you quit now you lose your bet.',
  '{a} · ganas {b}': '{a} · you win {b}', '{a} · recuperada': '{a} · returned', '{a} · perdida': '{a} · lost',
  'TE ADELANTA {name}\nPUESTO {p}': '{name} PASSES YOU\nPOSITION {p}', 'ADELANTAS A {name}\nPUESTO {p}': 'YOU PASS {name}\nPOSITION {p}',
  'DELANTE A {n} m': 'RIVAL {n} m AHEAD', 'DETRÁS A {n} m': 'RIVAL {n} m BEHIND', 'EN CABEZA': 'IN THE LEAD',
  '{name} HA CRUZADO LA META\nTienes {n} s para llegar': '{name} HAS FINISHED\nYou have {n} s to get there',
  'META CERRADA EN {n} s': 'FINISH CLOSES IN {n} s', '¡FUERA DE TIEMPO!': 'OUT OF TIME!', 'FUERA DE TIEMPO': 'OUT OF TIME',
  '¡VICTORIA!': 'VICTORY!', 'PODIO': 'PODIUM', 'CARRERA TERMINADA': 'RACE OVER', 'Ciudad': 'City', 'Puesto': 'Place',
  'No has cruzado la meta a tiempo': 'You did not reach the finish in time', '¡NUEVO MEJOR PUESTO!': 'NEW BEST PLACE!',
  'Nueva ciudad: {c}': 'New city: {c}', 'Completa el circuito de {c} para abrir la ciudad siguiente': 'Complete the {c} circuit to unlock the next city',
  'Gana para abrir la ciudad siguiente': 'Win to unlock the next city', 'SIGUIENTE CIUDAD': 'NEXT CITY', 'REVANCHA': 'REMATCH',
  // circuitos míticos
  'REBUFO\nEl aire frena menos': 'SLIPSTREAM\nLess air drag',
  'INVERTIDO': 'REVERSE', 'TE HAN GOLPEADO\nNo cuenta como toque': 'YOU WERE HIT\nDoes not count as a hit',
  'ÚLTIMA VUELTA': 'FINAL LAP', 'VUELTA {a}/{b}': 'LAP {a}/{b}', '{n} vueltas': '{n} laps', '1 vuelta': '1 lap', 'de punta a punta': 'point to point', '{n} rivales': '{n} rivals',
  '{a}/{b} circuitos': '{a}/{b} circuits', '{n} circuitos': '{n} circuits', 'Bloqueado: acaba en el podio en {c}': 'Locked: finish on the podium at {c}',
  '1.º ★★★ · podio ★★ · meta ★ · 1.º: {a} monedas': '1st ★★★ · podium ★★ · finish ★ · 1st: {a} coins', 'Acaba en el podio para abrir el circuito siguiente': 'Finish on the podium to unlock the next circuit',
  '¡POLICÍA!\nUna patrulla te persigue': 'POLICE!\nA patrol car is after you', '¡PATRULLA DESPISTADA!\n+{n} monedas': 'PATROL SHAKEN OFF!\n+{n} coins',
  'POLICÍA · {n} m': 'POLICE · {n} m', 'DETENCIÓN': 'ARREST', '¡DETENIDO!': 'BUSTED!', 'DETENIDO': 'BUSTED', 'Policía': 'Police',
  'escape +{n}': 'escape +{n}', 'multa −{n}': 'fine −{n}',
  'La patrulla te ha detenido: último, sin apuesta y con multa': 'The patrol car stopped you: last place, bet lost and a fine',
  // ── países y ciudades ──
  'ESPAÑA': 'SPAIN', 'FRANCIA': 'FRANCE', 'ITALIA': 'ITALY', 'SUIZA': 'SWITZERLAND', 'REINO UNIDO': 'UNITED KINGDOM', 'EGIPTO': 'EGYPT', 'EE. UU.': 'USA', 'JAPÓN': 'JAPAN',
  'SEVILLA': 'SEVILLE', 'MARSELLA': 'MARSEILLE', 'PARÍS': 'PARIS', 'BURDEOS': 'BORDEAUX', 'MILÁN': 'MILAN', 'FLORENCIA': 'FLORENCE', 'ROMA': 'ROME', 'VENECIA': 'VENICE',
  'GINEBRA': 'GENEVA', 'BERNA': 'BERN', 'ZÚRICH': 'ZURICH', 'LUCERNA': 'LUCERNE', 'EDIMBURGO': 'EDINBURGH', 'LONDRES': 'LONDON', 'MÁNCHESTER': 'MANCHESTER',
  'ALEJANDRÍA': 'ALEXANDRIA', 'EL CAIRO': 'CAIRO', 'ASUÁN': 'ASWAN', 'NUEVA YORK': 'NEW YORK', 'KIOTO': 'KYOTO', 'TOKIO': 'TOKYO',
  // ── tiempo de cada ciudad ──
  'Atardecer en la costa': 'Sunset on the coast', 'Tarde de calor con calima': 'Hot, hazy afternoon', 'Día despejado': 'Clear day', 'Tormenta de verano': 'Summer storm',
  'Día despejado en la costa': 'Clear day on the coast', 'Llovizna': 'Drizzle', 'Anochecer': 'Dusk', 'Tarde soleada entre viñedos': 'Sunny afternoon among vineyards',
  'Niebla': 'Fog', 'Tarde cálida': 'Warm afternoon', 'Atardecer': 'Sunset', 'Llovizna en la laguna': 'Drizzle over the lagoon',
  'Día despejado junto al lago': 'Clear day by the lake', 'Nevada ligera': 'Light snow', 'Nevada en los Alpes': 'Snowfall in the Alps', 'Atardecer despejado en los Alpes': 'Clear sunset in the Alps',
  'Cielo cubierto': 'Overcast', 'Niebla y llovizna': 'Fog and drizzle', 'Lluvia': 'Rain', 'Anochecer con el asfalto mojado': 'Dusk on wet tarmac',
  'Bruma marina': 'Sea mist', 'Sol de mediodía': 'Midday sun', 'Tormenta de arena': 'Sandstorm', 'Atardecer con calima junto al Nilo': 'Hazy sunset by the Nile',
  'Niebla en la bahía': 'Fog in the bay', 'Anochecer en el desierto': 'Dusk in the desert', 'Noche': 'Night', 'Ventisca': 'Blizzard',
  'Niebla matinal': 'Morning fog', 'Lluvia nocturna': 'Night rain',
  // ── vehículos (descripción) ──
  'Utilitario': 'City car', 'Compacto deportivo': 'Hot hatch', 'Berlina': 'Saloon', 'Todoterreno · agarra con mal tiempo': 'Off-roader · grips in bad weather',
  'Cupé ligero': 'Lightweight coupé', 'Moto naked · estrecha y ágil': 'Naked bike · narrow and agile', 'Deportivo de circuito': 'Track sports car', 'Muscle car': 'Muscle car',
  'Gran turismo': 'Grand tourer', 'Eléctrico de altas prestaciones': 'High-performance electric', 'Superbike carenada': 'Faired superbike', 'Escúter urbano': 'City scooter',
  'Custom de carretera': 'Road cruiser', 'Hiperdeportivo': 'Hypercar', 'Monoplaza de competición': 'Racing single-seater', 'Coche volador · no pisa el asfalto': 'Flying car · never touches the tarmac',
  'Patinete eléctrico · cabe en cualquier hueco': 'Electric scooter · fits through any gap', 'Kart de competición': 'Racing kart', 'Camión · aparta el tráfico': 'Truck · shoves traffic aside',
  'Autobús urbano': 'City bus', 'Monster truck · agarra con mal tiempo': 'Monster truck · grips in bad weather', 'Tanque · nada lo frena': 'Tank · nothing slows it down',
  // 0.14: modos de juego, torneo, contrarreloj, boxes y ayudas de frenada
  'TRAYECTORIA': 'CAREER', 'CONTRARRELOJ': 'TIME TRIAL', 'CARRERA ÚNICA': 'SINGLE RACE', 'TORNEO': 'TOURNAMENT', 'Carrera única': 'Single race',
  'CORRER': 'RACE', 'TORNEOS': 'TOURNAMENTS', 'PROGRESO': 'PROGRESS', 'INICIO': 'HOME', 'NUEVO': 'NEW', 'PAÍSES': 'COUNTRIES', 'CALLEJERAS': 'STREET RACES', 'ÓVALOS': 'OVALS',
  'A LA PARRILLA': 'TO THE GRID', 'IR A CORRER': 'GO RACING', 'EN PARRILLA': 'ON THE GRID', '8 pistas y 4 copas nuevas': '8 new tracks and 4 new cups', 'Volver al inicio': 'Back to home', 'Volver': 'Back',
  'TRAYECTORIA · {c} · {a} DE {b}': 'CAREER · {c} · {a} OF {b}', 'TORNEO EN CURSO · CARRERA {a} DE {b}': 'TOURNAMENT IN PROGRESS · RACE {a} OF {b}',
  '{n} pistas · {d} disciplinas': '{n} tracks · {d} disciplines', '{n} vehículos · tienes {m}': '{n} vehicles · {m} yours', '{n} récords · {m} copas': '{n} records · {m} cups',
  'ESTILO (PRUEBA): {v}': 'STYLE (TEST): {v}', 'ESTILO (PRUEBA): {v} · SÓLO EN CALIDAD ALTA': 'STYLE (TEST): {v} · HIGH QUALITY ONLY', 'ACTUAL': 'CURRENT', 'ARCADE': 'ARCADE', 'CÓMIC': 'COMIC', 'NEÓN': 'NEON',
  'ESTRELLAS GANADAS': 'STARS EARNED', 'ESTRELLAS LIBRES': 'SPARE STARS', 'PISTAS COMPLETADAS': 'TRACKS COMPLETED', 'RÉCORDS CRONO': 'TIME TRIAL RECORDS', 'COPAS GANADAS': 'CUPS WON', 'VEHÍCULOS TUYOS': 'VEHICLES BOUGHT',
  'SENTIDO': 'DIRECTION', 'NORMAL': 'NORMAL', 'CONDICIONES': 'CONDITIONS', 'NOCHE': 'NIGHT', 'NIEBLA': 'FOG', 'NOCHE Y NIEBLA': 'NIGHT AND FOG', 'BOXES': 'PITS', 'ENTRADA GUIADA': 'GUIDED ENTRY', 'ENTRADA MANUAL': 'MANUAL ENTRY',
  'COPA KARTING': 'KARTING CUP', 'COPA TIERRA': 'DIRT CUP', 'COPA HIELO': 'ICE CUP', 'GRAN PREMIO TODOTERRENO': 'ALL-SURFACE GRAND PRIX',
  'COPA CLÁSICA': 'CLASSIC CUP', 'COPA TÉCNICA': 'TECHNICAL CUP', 'COPA LEYENDA': 'LEGEND CUP', 'GRAN TORNEO': 'GRAND TOURNAMENT',
  'BLANDOS': 'SOFT', 'MEDIOS': 'MEDIUM', 'DUROS': 'HARD', 'LLUVIA': 'WET', 'NO CAMBIAR': 'KEEP',
  'VUELTAS': 'LAPS', 'GASOLINA': 'FUEL', 'NEUMÁTICOS': 'TYRES', 'CONDUCCIÓN': 'DRIVING', 'FÁCIL': 'EASY', 'PRO': 'PRO', 'FÁCIL (FRENA SOLO)': 'EASY (AUTO BRAKE)', 'CONDUCCIÓN: {v}': 'DRIVING: {v}',
  'CONFIRMAR': 'CONFIRM', 'EQUIPO PREPARADO': 'CREW READY', 'SANCIÓN: {n} s': 'PENALTY: {n} s', '¡LISTO!': 'GO!', 'RUEDAS Y GASOLINA': 'TYRES AND FUEL', 'REPOSTANDO': 'REFUELLING', 'CAMBIANDO RUEDAS': 'CHANGING TYRES', 'REVISIÓN': 'CHECK',
  'BOXES: ENTRADA A LA DERECHA\nPégate a ese lado y frena a 80': 'PIT ENTRY ON THE RIGHT\nKeep to that side and brake to 80',
  'BOXES: ENTRADA A LA IZQUIERDA\nPégate a ese lado y frena a 80': 'PIT ENTRY ON THE LEFT\nKeep to that side and brake to 80',
  'ENTRADA A BOXES PERDIDA\nLlega pegado al lado de boxes': 'PIT ENTRY MISSED\nArrive on the pit side of the track',
  'EXCESO DE VELOCIDAD EN BOXES\nSanción de {n} s en la parada': 'SPEEDING IN THE PIT LANE\n{n} s penalty at your stop',
  'BOXES': 'PIT', 'LISTO': 'GO', 'REINICIAR': 'RESTART', 'CONTINUAR ›': 'CONTINUE ›', 'DE SERIE': 'DEFAULT', 'v': 'laps', 'mejor {t}': 'best {t}',
  'SIN GASOLINA\nEl motor apenas empuja: entra a boxes': 'OUT OF FUEL\nThe engine barely pulls: pit now',
  'GASOLINA BAJA\nPulsa BOXES para repostar': 'LOW FUEL\nTap PIT to refuel',
  'NEUMÁTICOS GASTADOS\nPulsa BOXES para cambiarlos': 'WORN TYRES\nTap PIT to change them',
  'Quedan {l} vueltas · desgaste {w} % · parada de {t} s': '{l} laps to go · wear {w}% · {t} s stop',
  'BOXES PEDIDO\nEntras al acabar esta vuelta': 'PIT STOP REQUESTED\nYou pit at the end of this lap', 'BOXES ANULADO': 'PIT STOP CANCELLED',
  'ENTRADA A BOXES': 'PIT ENTRY', 'PARADA PEDIDA TARDE\nEntrarás a boxes en la vuelta siguiente': 'PIT STOP CALLED TOO LATE\nYou will pit next lap',
  'BOXES: ENTRADA MANUAL': 'PITS: MANUAL ENTRY', 'BOXES: ENTRADA GUIADA': 'PITS: GUIDED ENTRY', '¡A PISTA!': 'BACK ON TRACK!', '1 parada en boxes': '1 pit stop', '{n} paradas en boxes': '{n} pit stops',
  'GOLPE CONTRA LA VALLA\nFrena antes de la curva': 'YOU HIT THE BARRIER\nBrake before the corner',
  '¡NUEVO RÉCORD!': 'NEW RECORD!', 'Mejor vuelta': 'Best lap', 'Marca': 'Time', 'Primera marca en este circuito': 'First time set on this circuit',
  'Mejoras tu marca en {n} s': 'You beat your time by {n} s', 'Tu récord: {t} · te has quedado a {n} s': 'Your record: {t} · you were {n} s off',
  'Mejor vuelta: {t}': 'Best lap: {t}', 'CONTROL · {t}\n': 'CHECKPOINT · {t}\n', 'Sin rivales ni tráfico · ': 'No rivals, no traffic · ', 'tu marca: {t}': 'your time: {t}',
  '{a}/{b} marcas': '{a}/{b} times set', 'Sólo trayectoria y contrarreloj': 'Career and time trial only', '{n} torneos': '{n} tournaments', '{n} carreras': '{n} races',
  'TÚ': 'YOU', 'CLASIFICACIÓN · carrera {a} de {b}': 'STANDINGS · race {a} of {b}', '{c}: ¡CAMPEÓN!': '{c}: CHAMPION!', '{c}: acabas {p}': '{c}: you finish {p}',
  '+{a} monedas y +{b} ★': '+{a} coins and +{b} ★', 'SIGUIENTE CARRERA': 'NEXT RACE', '1.º: {a} monedas': '1st: {a} coins', 'con boxes, gasolina y neumáticos': 'with pit stops, fuel and tyres',
  'EN CURSO · {a}/{b}': 'IN PROGRESS · {a}/{b}', 'En curso: carrera {a} de {b} · vas {p} con {n} puntos': 'In progress: race {a} of {b} · you are {p} with {n} points',
  'Empezarlo abandona el torneo en curso ({c})': 'Starting it abandons the tournament in progress ({c})',
  'GIRA EUROPA': 'EUROPE TOUR', 'GIRA AMÉRICA': 'AMERICAS TOUR', 'GIRA ASIA': 'ASIA TOUR', 'GIRA ÁFRICA': 'AFRICA TOUR', 'GIRA OCEANÍA': 'OCEANIA TOUR',
  'EUROPA I': 'EUROPE I', 'EUROPA II': 'EUROPE II', 'AMÉRICA I': 'AMERICAS I', 'AMÉRICA II': 'AMERICAS II', 'ASIA I': 'ASIA I', 'ASIA II': 'ASIA II',
  '1 torneo': '1 tournament', 'Torneo en curso': 'Tournament in progress', '{k} km · {n} rivales · con tráfico': '{k} km · {n} rivals · with traffic',
  'Bloqueado: abre antes todos sus circuitos en la trayectoria': 'Locked: unlock all its circuits in career first',
  'Puntos por puesto: {p} · los mismos rivales en todas las carreras': 'Points per place: {p} · same rivals in every race',
};

// t('Texto en español con {var}', { var }) → texto en el idioma activo
export function t(es, vars) {
  let s = es;
  if (LANG === 'en') { const e = EN[es]; if (e != null) s = e; else if (es && /[a-záéíóúñ]/i.test(es)) MISSING.add(es); }
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m)) : s;
}
// Nombres propios (países, ciudades): si no hay traducción se quedan igual, sin apuntarlos como pendientes
// Traducciones que aportan otros módulos (nombres de países y ciudades de js/atlas/)
export function addEN(map) { if (map) for (const k of Object.keys(map)) if (EN[k] == null) EN[k] = map[k]; }
export const tn = (es) => (LANG === 'en' && EN[es] != null ? EN[es] : es);
// Traduce los textos fijos del HTML (nodos de texto y aria-label que estén en el diccionario)
export function translateDom(root) {
  if (LANG !== 'en') return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const s = n.nodeValue.trim();
    if (s && EN[s] != null) n.nodeValue = n.nodeValue.replace(s, EN[s]);
  }
  for (const el of root.querySelectorAll('[aria-label]')) { const a = el.getAttribute('aria-label'); if (EN[a] != null) el.setAttribute('aria-label', EN[a]); }
  document.documentElement.lang = 'en';
}
// Números: separador decimal y de millares del idioma
export const dec = (s) => (LANG === 'en' ? String(s) : String(s).replace('.', ','));
export const ord = (n) => (LANG === 'en' ? n + (['th', 'st', 'nd', 'rd'][n % 10 > 3 || (n % 100 > 10 && n % 100 < 14) ? 0 : n % 10]) : n + 'ª');
