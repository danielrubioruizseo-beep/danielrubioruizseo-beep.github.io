'use strict';
/* Misiones: encargos gamberros por Madrid, sin violencia */
(function () {
  var T = M.T, G = M.G, map = M.map, E = M.E;
  var Ms = M.mis = { active: null, done: {}, cooldown: null, waypoint: null };
  var DEFS = Ms.defs = [
    { id: 'taxi', nombre: "Taxi pa' guiris", icon: '🚕', col: '#f4b400', at: [105.2, 151.4], quien: 'Tres guiris con chanclas y calcetines',
      intro: '«Excuse me! ¿Tú, taxi?» No lo eres, pero ellos no lo saben. Dales un tour exprés antes de que se les pase la sangría.',
      premio: 120, likes: 150, enCoche: true, ritmo: 105, pasos: [
        { t: 'coche', txt: 'Consigue un coche (en moto no caben)' },
        { t: 'ir', a: [66, 112], txt: 'Llévalos al Templo de Debod', dice: 'Is this Egypt?!' },
        { t: 'ir', a: [150, 53], txt: 'Ahora, al Estadio de Chamartín', dice: 'Goooal! Photo, photo!' },
        { t: 'ir', a: [166, 139.6], txt: 'Y remata en la Puerta de Alcalá', dice: '¡Propina en dólares!' }] },
    { id: 'bocatas', nombre: 'Bocatas que vuelan', icon: '🥖', col: '#e2572b', at: [86.5, 161.6], quien: 'Paco, el del bar de los soportales',
      intro: 'Tres bocatas de calamares recién hechos y tres clientes con hambre. Si llegan fríos, Paco te pone a fregar. A pie o en lo que pilles.',
      premio: 90, likes: 100, ritmo: 105, pasos: [
        { t: 'varios', txt: 'Reparte los bocatas', pts: [{ a: [94.5, 111.5], n: 'Malasaña' }, { a: [125.5, 125.5], n: 'Chueca' }, { a: [125.5, 179.5], n: 'Lavapiés' }], dice: ['¡Con su limoncito!', '¡Ya era hora, majo!', '¡Calentitos, olé!'] }] },
    { id: 'selfies', nombre: 'Ruta del postureo', icon: '📸', col: '#c13584', at: [93, 139.4], quien: 'Tu yo influencer',
      intro: 'Sin selfi no hay prueba de que estuviste. Hazte la foto A PIE en cinco sitios míticos, en el orden que quieras.',
      premio: 40, likes: 700, ritmo: 90, pasos: [
        { t: 'varios', pie: true, r: 44, txt: 'Hazte el selfi a pie', pts: [{ a: [104.8, 144.6], n: 'el Oso y el Madroño' }, { a: [150, 150.7], n: 'Cibeles' }, { a: [166, 150.1], n: 'la Puerta de Alcalá' }, { a: [57.5, 112.3], n: 'el Templo de Debod' }, { a: [86.5, 156.3], n: 'la Plaza Mayor' }], dice: ['¡Patataaa!', '#MadrizMeMata', '¡Qué luz, qué todo!', 'Sin filtros, ¿eh?', '¡Otra, que he salido con ojos cerraos!'] }] },
    { id: 'grua', nombre: 'La grúa no perdona', icon: '🚨', col: '#2e6fb7', at: [125.5, 123.6], quien: 'Tu primo el Richi',
      intro: 'El Richi ha dejado el deportivo de su jefe en doble fila en Serrano «un minutito». La grúa ya está de camino. Llega antes, llévatelo y escóndelo en Embajadores.',
      premio: 200, likes: 200, ritmo: 125, veh: { tipo: 'deportivo', a: [166.5, 110], ang: -Math.PI / 2, col: '#d8a21f' }, alSubir: 46, pasos: [
        { t: 'subir', txt: 'Llega al deportivo antes que la grúa' },
        { t: 'ir', a: [118.5, 190], conVeh: true, txt: 'Escóndelo en Embajadores', dice: '¡Ni un rasguño! ...casi.' }] },
    { id: 'despedida', nombre: 'Despedida de soltero', icon: '🎉', col: '#8e44ad', at: [94.5, 109.6], quien: 'El novio, disfrazado de chulapo',
      intro: 'Hay que recoger a tres colegas repartidos por los bares y plantarlos en Atocha antes de que salga el tren. Conduce fino: van perjudicados y se marean.',
      premio: 180, likes: 250, enCoche: true, ritmo: 105, fragil: { nombre: 'Mareo', fallo: 'Te han dejado la tapicería perdida', dice: ['¡Ay, ay, ay, que poto!', '¡Más despacio, Fernando!', '¡Mi cubata!'] }, pasos: [
        { t: 'coche', txt: 'Consigue un coche (en moto no caben)' },
        { t: 'varios', txt: 'Recoge a los colegas', pts: [{ a: [79.5, 177.5], n: 'el Jony' }, { a: [109.5, 155.5], n: 'el Peluca' }, { a: [125.5, 126.5], n: 'el Tato' }], dice: ['¡Sube, que nos vamos!', '¡Espera, que pago!', '¡Shhh, que me ve mi madre!'] },
        { t: 'ir', a: [160, 200.5], txt: 'A la estación de Atocha', dice: '¡Viva los novios!' }] },
    { id: 'huida', nombre: 'Barquillos sin licencia', icon: '🍦', col: '#27ae60', at: [184.5, 172.5], quien: 'El barquillero del Retiro',
      intro: 'Te deja el carrito «solo un momento» y justo aparecen los municipales pidiendo la licencia. No la tienes. Piérdelos de vista.',
      premio: 250, likes: 300, pasos: [{ t: 'huir', nivel: 3, txt: 'Dales esquinazo: aléjate hasta que se apaguen las sirenas' }] },
    { id: 'm30', nombre: 'Vuelta a la M-30', icon: '🏁', col: '#111827', at: [51.5, 170.5], quien: 'Los domingueros de Madrid Río',
      intro: 'Una vuelta entera a la M-30 contra el crono. Dicen que en hora punta es imposible. Tú no has mirado la hora.',
      premio: 300, likes: 350, enCoche: true, ritmo: 195, moto: true, pasos: [
        { t: 'coche', moto: true, txt: 'Súbete a algo con motor' },
        { t: 'ruta', r: 85, txt: 'Da la vuelta a la M-30', pts: [[48, 206], [86, 242], [150, 242], [214, 242], [232, 200], [232, 104], [232, 30], [198, 6], [102, 6], [48, 40], [48, 104], [48, 166]] }] },
    { id: 'rastro', nombre: 'Chollos del Rastro', icon: '🏺', col: '#b9770e', at: [100.5, 192.5], quien: 'La Mari, anticuaria de toda la vida',
      intro: 'Un jarrón «de la dinastía Ming» (de Parla) para una señora del barrio de Salamanca. Si llega entero, cobras. Cada golpe es una grieta.',
      premio: 150, likes: 150, enCoche: true, ritmo: 95, fragil: { nombre: 'Jarrón', fallo: 'El jarrón ya es un puzle de mil piezas', dice: ['¡Crac!', '¡Ay, el Ming!', '¡Que es frágil!'] }, pasos: [
        { t: 'coche', txt: 'Consigue un coche (en moto se te cae)' },
        { t: 'ir', a: [182, 97], txt: 'Entrégalo en la calle Velázquez', dice: '¡Divino! ¿Es auténtico?' }] },
    /* ----- Misiones con decisiones, requisitos y puntos de interés ----- */
    { id: 'heavies', nombre: 'El ampli de los heavies', icon: '🎸', col: '#30343c', at: [108.6, 136.6], quien: 'Los dos heavies de la Gran Vía',
      intro: 'Llevan toda la vida delante de la vieja tienda de discos. Hoy están serios: les han birlado el amplificador y dicen que anda por el Rastro.',
      premio: 160, likes: 300, ritmo: 100, pasos: [
        { t: 'habla', quien: 'Los heavies', txt: '«Chaval, sin ampli no hay rocanrol. ¿Nos lo traes del Rastro?»', ops: [{ txt: 'Voy a por él', dice: '¡Ese es mi chaval!' }, { txt: 'Paso, tíos', falla: 'Los heavies te miran con decepción' }] },
        { t: 'ir', a: [100.5, 191], txt: 'Busca al trapero en el Rastro', sinCrono: true },
        { t: 'habla', quien: 'El trapero', txt: '«¿El ampli? Me costó lo suyo. Son 60 €, y es precio de amigo.»', ops: [
          { txt: 'Pagar 60 €', cuesta: 60, dice: 'Un placer hacer negocios.' },
          { txt: 'Regatear con labia', reqLikes: 400, dice: 'Venga, por ser tú... gratis y me sigues.', sub: 'Necesitas 400 seguidores' },
          { txt: 'Cogerlo y salir pitando', heat: 60, dice: '¡Al ladrón! ¡Policía!' }] },
        { t: 'ir', a: [108.6, 136.6], txt: 'Lleva el ampli a la Gran Vía', dice: '¡Larga vida al rocanrol!' }] },
    { id: 'palacio', nombre: 'El embajador de Narnia', icon: '👑', col: '#7d5ba6', at: [58.5, 153.5], quien: 'Un señor con banda y medallas',
      intro: 'Dice ser embajador de un país que no sale en los mapas y llega tarde al Congreso. Exige coche con empaque: limusina, berlina o descapotable.',
      premio: 220, likes: 150, enCoche: true, ritmo: 95, req: { formas: ['limusina', 'berlina', 'descapotable'], txt: 'Ven en limusina, berlina o descapotable' }, fragil: { nombre: 'Dignidad', fallo: 'El embajador se baja indignado', dice: ['¡Qué ultraje!', '¡Mi protocolo!', '¡En mi país esto es delito!'] }, pasos: [
        { t: 'habla', quien: 'El embajador', txt: '«¿Vamos directos o me luce usted por la Gran Vía?»', ops: [{ txt: 'Directo y sin florituras', ir: 'directo' }, { txt: 'Paseíllo por la Gran Vía', likes: 350, dice: '¡Que me vean, que me vean!' }] },
        { t: 'ruta', r: 80, txt: 'Paséalo por la Gran Vía', pts: [[70, 134], [102, 134], [140, 134]] },
        { id: 'directo', t: 'ir', a: [134, 157], txt: 'Déjalo en el Congreso', dice: 'Le haré caballero de mi orden.' }] },
    { id: 'debod', nombre: 'Latas al atardecer', icon: '🥫', col: '#c8963c', at: [57.5, 119.6], quien: 'Chema, emprendedor de nevera portátil',
      intro: 'Los guiris del atardecer tienen sed y a Chema se le han desperdigado las latas por el parque. Recógelas a pie antes de que se calienten.',
      premio: 70, likes: 120, ritmo: 60, pasos: [
        { t: 'varios', pie: true, r: 40, txt: 'Recoge las latas a pie', pts: [{ a: [53.5, 100], n: 'lata' }, { a: [61, 92], n: 'lata' }, { a: [55, 122.5], n: 'lata' }, { a: [61.5, 105], n: 'lata' }, { a: [52.5, 114], n: 'lata' }], dice: ['¡Fresquita!', 'Una más.', '¡Otra!', 'Casi están.', '¡Todas!'] },
        { t: 'habla', quien: 'Chema', txt: '«¿Qué hacemos con ellas?»', ops: [{ txt: 'Venderlas a los guiris', premio: 90, dice: 'Two euros, my friend!' }, { txt: 'Regalarlas y subirlo a redes', likes: 500, dice: '¡Viral asegurado!' }] }] },
    { id: 'espana', nombre: 'Contra los gigantes', icon: '🗡️', col: '#8a5a36', at: [76.5, 129.3], quien: 'Un señor flaco con armadura de cartón',
      intro: '«¡Aquellos cuatro gigantes del norte me han ofendido!» Te pide que le lleves a las Cuatro Torres a pedirles explicaciones. Rápido, que se le pasa el arrebato.',
      premio: 140, likes: 180, enCoche: true, ritmo: 115, pasos: [
        { t: 'coche', txt: 'Consigue un coche para el caballero' },
        { t: 'ir', a: [118, 22], txt: 'Llévalo a las Cuatro Torres', dice: '¡Non fuyades, cobardes!' }] },
    { id: 'cibeles', nombre: 'Vuelta de honor', icon: '🏆', col: '#3aa0d8', at: [153, 157.6], quien: 'Una peña con bufandas',
      intro: 'No saben muy bien qué celebran, pero hay que dar tres vueltas a la fuente pitando. La tradición es la tradición.',
      premio: 80, likes: 260, enCoche: true, ritmo: 80, moto: true, pasos: [
        { t: 'coche', moto: true, txt: 'Súbete a algo con claxon' },
        { t: 'ruta', r: 70, txt: 'Da tres vueltas a Cibeles', pts: [[150, 152.4], [154.4, 148], [150, 143.6], [145.6, 148], [150, 152.4], [154.4, 148], [150, 143.6], [145.6, 148], [150, 152.4], [154.4, 148], [150, 143.6], [145.6, 148]] }] },
    { id: 'alcala', nombre: 'Mudanza exprés', icon: '📦', col: '#b9770e', at: [176.5, 153.5], quien: 'Una pareja con 40 cajas',
      intro: 'Se mudan de Salamanca a Lavapiés y el camión no ha aparecido. Hace falta algo con maletero de verdad, y que la vajilla llegue viva.',
      premio: 190, likes: 120, enCoche: true, ritmo: 90, req: { formas: ['furgo', 'pickup', 'camion', 'todoterreno'], txt: 'Ven en furgoneta, ranchera, camión o todoterreno' }, fragil: { nombre: 'Vajilla', fallo: 'La vajilla de la abuela ya es mosaico', dice: ['¡Los platos!', '¡Cuidado con la lámpara!', '¡Crac!'] }, pasos: [
        { t: 'ir', a: [182, 112], txt: 'Carga las cajas en Velázquez', dice: 'Esta pesa, ¿eh?' },
        { t: 'ir', a: [118.5, 180], txt: 'Descarga en Lavapiés', dice: '¡Sin ascensor, claro!' }] },
    { id: 'prado', nombre: 'Excursión con paraguas', icon: '🖼️', col: '#a8392b', at: [153.6, 172], quien: 'Una guía con paraguas amarillo',
      intro: 'Se ha quedado sin autobús y tiene a doce turistas que quieren ver «el otro museo». Tú decides cómo llegan al Reina Sofía.',
      premio: 110, likes: 140, ritmo: 85, pasos: [
        { t: 'habla', quien: 'La guía', txt: '«¿Los llevas en coche o hacemos la cabra y vamos andando?»', ops: [{ txt: 'En coche, en dos viajes', ir: 'coche' }, { txt: 'Andando, que hace bueno', likes: 200 }] },
        { t: 'varios', pie: true, r: 44, txt: 'Guíalos a pie por el Paseo del Prado', pts: [{ a: [155.5, 186], n: 'Jardín Botánico' }, { a: [147.5, 192], n: 'Cuesta de Moyano' }], dice: ['Very nice trees!', 'Books! So typical!'] },
        { t: 'ir', pie: true, a: [135.6, 192.5], txt: 'Llega al Reina Sofía', dice: '¡Guernica, Guernica!', sig: 'fin' },
        { id: 'coche', t: 'coche', txt: 'Consigue un coche' },
        { t: 'ir', a: [134, 192], enCoche: true, txt: 'Primer viaje al Reina Sofía', dice: 'Quedan seis.' },
        { t: 'ir', a: [150.8, 172], enCoche: true, txt: 'Vuelve a por el resto' },
        { t: 'ir', a: [134, 192], enCoche: true, txt: 'Segundo viaje al Reina Sofía', dice: '¡Guernica, Guernica!' }] },
    { id: 'atocha', nombre: 'La maleta del AVE', icon: '🧳', col: '#1f8a8a', at: [156.5, 203.4], quien: 'Una ejecutiva al borde del infarto',
      intro: 'Su tren sale en nada y la maleta se ha quedado en el aeropuerto. Tráesela: en coche por la autovía o en metro, tú verás.',
      premio: 260, likes: 200, ritmo: 150, pasos: [
        { t: 'habla', quien: 'La ejecutiva', txt: '«¿Cómo piensas ir hasta Barajas?»', ops: [{ txt: 'En coche, pisándole', ir: 'coche' }, { txt: 'En metro, como un señor', dice: 'Línea rosa, no te líes.' }] },
        { t: 'metro', a: 'Aeropuerto T4', txt: 'Baja al metro y viaja a Aeropuerto T4', tiempo: 70 },
        { t: 'ir', pie: true, a: [272, -26.4], txt: 'Recoge la maleta en la terminal', dice: '¡La rosa con ruedas, esa!', tiempo: 30 },
        { t: 'metro', a: 'Atocha', txt: 'Vuelve en metro a Atocha', tiempo: 60 },
        { t: 'ir', a: [156.5, 203.4], txt: 'Entrégale la maleta', dice: '¡Me has salvado la reunión!', tiempo: 25, sig: 'fin' },
        { id: 'coche', t: 'coche', moto: true, txt: 'Consigue un vehículo' },
        { t: 'ir', a: [266, -24], txt: 'Vuela hasta el aeropuerto', dice: '¡La rosa con ruedas, esa!' },
        { t: 'ir', a: [158, 200.5], txt: 'Vuelve a Atocha con la maleta', dice: '¡Me has salvado la reunión!' }] },
    { id: 'matadero', nombre: 'El salto del Manzanares', icon: '🌊', col: '#2e6fb7', at: [121.6, 212], quien: 'Un artista conceptual',
      intro: 'Quiere grabar «una metáfora sobre cruzar fronteras». Traducido: coge carrerilla en la rampa de Madrid Río y salta el río con el coche.',
      premio: 200, likes: 600, enCoche: true, moto: true, pasos: [
        { t: 'coche', moto: true, txt: 'Consigue algo que corra' },
        { t: 'salto', min: 0.8, n: 1, a: [62, 216.5], txt: 'Salta el río desde la rampa de Madrid Río', dice: '¡Arte! ¡Puro arte!' }] },
    { id: 'ventas', nombre: 'Eslalon de San Isidro', icon: '🚧', col: '#d0352c', at: [226.5, 138.4], quien: 'El de las obras',
      intro: 'Ha puesto conos por medio barrio y quiere saber si alguien es capaz de pasar por todos sin perder el ritmo. A contrarreloj.',
      premio: 150, likes: 220, enCoche: true, moto: true, ritmo: 125, pasos: [
        { t: 'coche', moto: true, txt: 'Súbete a algo con ruedas' },
        { t: 'ruta', r: 70, txt: 'Pasa por todas las puertas', pts: [[214, 148], [214, 118], [198, 118], [198, 104], [214, 104], [232, 104], [232, 148], [222, 148]] }] },
    { id: 'derbi', nombre: 'Derbi en dos ruedas', icon: '🏍️', col: '#e07b26', at: [155, 44.6], quien: 'Un vendedor de bufandas',
      intro: 'Tiene que plantarse en el otro estadio antes de que acabe el calentamiento. Solo se fía de las motos: «con el tráfico que hay…».',
      premio: 210, likes: 180, enCoche: true, moto: true, ritmo: 150, req: { formas: ['moto', 'motaza'], txt: 'Ven en moto' }, pasos: [
        { t: 'ir', a: [264, 112], txt: 'Llévalo al Estadio Metropolitano', dice: '¡Bufandas a cinco euros!' }] },
    { id: 'cuatrotorres', nombre: 'El maletín', icon: '💼', col: '#566577', at: [123, 16.6], quien: 'Un ejecutivo con mucha prisa',
      intro: '«Lleva este maletín a AZCA. No lo abras. No preguntes.» Te lo deja en la mano y se va hablando por dos móviles.',
      premio: 180, likes: 100, ritmo: 100, pasos: [
        { t: 'habla', quien: 'Tú, con el maletín', txt: 'Pesa poco y huele a tortilla. ¿Qué haces?', ops: [
          { txt: 'Llevarlo sin preguntar' },
          { txt: 'Abrirlo', likes: 250, dice: '¡Es el táper de su madre!' },
          { txt: 'Llevarlo a objetos perdidos', ir: 'perdidos', dice: 'Un ciudadano ejemplar.' }] },
        { t: 'ir', a: [138, 57.4], txt: 'Entrega el maletín en AZCA', dice: 'Discreción absoluta. Gracias.', sig: 'fin' },
        { id: 'perdidos', t: 'ir', a: [142, 22], txt: 'Déjalo en Plaza de Castilla', dice: 'Aquí se queda, hasta que lo reclamen.', likes: 400, sinPremio: true }] },
    { id: 'azca', nombre: 'Afterwork', icon: '🍻', col: '#3f9b55', at: [138, 44.6], quien: 'Tres oficinistas con el lanyard puesto',
      intro: 'Han salido a las siete y eso hay que celebrarlo. Recógelos por la zona y suéltalos en Malasaña. Con cariño, que llevan el portátil.',
      premio: 150, likes: 130, enCoche: true, ritmo: 100, req: { hechas: 3, txt: 'Completa antes 3 misiones' }, pasos: [
        { t: 'coche', txt: 'Consigue un coche (en moto no caben)' },
        { t: 'varios', txt: 'Recoge a los oficinistas', pts: [{ a: [126, 60], n: 'la de Finanzas' }, { a: [150, 74], n: 'el de Sistemas' }, { a: [118, 92], n: 'la becaria' }], dice: ['¡Por fin viernes!', 'Es martes, pero vale.', '¿Esto computa como team building?'] },
        { t: 'ir', a: [94.5, 113.4], txt: 'Suéltalos en Malasaña', dice: '¡La primera la pago yo!' }] },
    { id: 'colon', nombre: 'Concierto sin permiso', icon: '🎤', col: '#c8102e', at: [158, 114.4], quien: 'Tu cuñado, DJ desde ayer',
      intro: 'Ha montado los altavoces debajo de la bandera y ha puesto su «sesión». Los vecinos ya han llamado. Te toca distraer a la policía.',
      premio: 230, likes: 400, req: { likes: 500, txt: 'Necesitas 500 seguidores' }, pasos: [{ t: 'huir', nivel: 2, txt: 'Atrae a la policía y dales esquinazo' }] },
    { id: 'lavapies', nombre: 'Menú del mundo', icon: '🍛', col: '#e0a020', at: [126.5, 177], quien: 'La cocinera del bar de la plaza',
      intro: 'Le faltan tres cosas para el menú del día y cada una está en una punta de Madrid. La más gorda, en Mercamadrid.',
      premio: 240, likes: 160, enCoche: true, moto: true, ritmo: 125, pasos: [
        { t: 'coche', moto: true, txt: 'Consigue un vehículo' },
        { t: 'varios', txt: 'Reúne los ingredientes', pts: [{ a: [215, 258.6], n: 'Pescado de Mercamadrid' }, { a: [100.5, 187], n: 'Especias del Rastro' }, { a: [125.5, 121], n: 'Pan de Chueca' }], dice: ['¡Fresquísimo!', 'Huele a gloria.', 'Recién hecho.'] },
        { t: 'ir', a: [126.5, 177], txt: 'Vuelve a Lavapiés', dice: '¡Hoy se come de lujo!' }] },
    { id: 'latina', nombre: 'Domingo de cañas', icon: '🍺', col: '#d8a21f', at: [80, 179.4], quien: 'Tu pandilla de siempre',
      intro: 'Ruta de cañas por La Latina. A pie, que luego hay que conducir. Cuatro bares, y a ver quién dice basta.',
      premio: 60, likes: 300, ritmo: 55, pasos: [
        { t: 'varios', pie: true, r: 40, txt: 'Pasa por los cuatro bares a pie', pts: [{ a: [77.5, 176], n: 'Bar El Viajero' }, { a: [82.5, 180.5], n: 'Casa Pepa' }, { a: [70.5, 187.4], n: 'La Tasca' }, { a: [87.5, 175.5], n: 'El Rincón' }], dice: ['¡Una y nos vamos!', 'Con su tapa.', '¡Otra ronda!', 'Esta es la buena.'] },
        { t: 'habla', quien: 'La pandilla', txt: '«¿La última en la Plaza Mayor?»', ops: [{ txt: 'Me retiro a tiempo', dice: 'Cobarde... pero sabio.' }, { txt: 'Venga, la última', ir: 'ultima', likes: 300 }] },
        { t: 'fin' },
        { id: 'ultima', t: 'ir', pie: true, a: [86.5, 161.6], txt: 'A pie hasta la Plaza Mayor', dice: '¡Por Madrid!', tiempo: 45 }] },
    { id: 'aeropuerto', nombre: 'Despegue no autorizado', icon: '✈️', col: '#566577', at: [279, 0], quien: 'Un controlador en su descanso',
      intro: 'Dice que nadie ha conseguido «despegar» en coche por la pista. Hay una rampa al fondo. No mires a la torre.',
      premio: 220, likes: 700, enCoche: true, moto: true, req: { hechas: 5, txt: 'Completa antes 5 misiones' }, pasos: [
        { t: 'coche', moto: true, txt: 'Consigue algo rápido' },
        { t: 'salto', min: 0.9, n: 1, a: [286.5, 0], txt: 'Coge la pista hacia el norte y salta en la rampa', dice: '¡Torre, aquí utilitario, despegando!' }] },
    { id: 'ifema', nombre: 'Salón del tuneo', icon: '✨', col: '#c13584', at: [248.5, 6.4], quien: 'El organizador de la feria',
      intro: 'Le ha fallado el coche estrella del salón. Tráele un deportivo o un descapotable impecable, sin un rasguño, y te paga como a un expositor.',
      premio: 280, likes: 200, pasos: [
        { t: 'trae', formas: ['deportivo', 'descapotable'], hpMin: 85, a: [248.5, 6.4], txt: 'Trae un deportivo o descapotable sin golpes', sinCrono: true, dice: '¡Qué brillo! ¡Al stand principal!' }] },
    { id: 'vallecas', nombre: 'Fiestas del barrio', icon: '🎆', col: '#e23b3b', at: [244, 214.4], quien: 'La comisión de fiestas',
      intro: 'El pirotécnico no ha venido y la traca es a las diez. Busca cajas de petardos y lanza tres cohetes de feria donde no molesten... mucho.',
      premio: 170, likes: 350, pasos: [{ t: 'cohete', n: 3, txt: 'Lanza 3 cohetes de feria' }] },
    { id: 'cajamagica', nombre: 'Torneo del barrio', icon: '🎾', col: '#3f9b55', at: [176, 248.4], quien: 'El Rafa (el del bar, no el otro)',
      intro: 'Lleva invicto en la pista municipal desde 2009 y te reta delante de todo el club. Si le ganas, invita él.',
      premio: 200, likes: 400, pasos: [{ t: 'juego', k: 'tenis', rival: 'El Rafa del bar', dificultad: 2, txt: 'Gana el partido de tenis' }] },
    { id: 'm40', nombre: 'Vuelta a la M-40', icon: '🏎️', col: '#111827', at: [56, 248.4], quien: 'Los del Palacio Vistalegre',
      intro: 'Sesenta y tantos kilómetros de circunvalación contra el crono. Solo para quien ya domó la M-30.',
      premio: 600, likes: 800, enCoche: true, moto: true, ritmo: 215, req: { mision: 'm30', txt: 'Completa antes «Vuelta a la M-30»' }, pasos: [
        { t: 'coche', moto: true, txt: 'Súbete a lo más rápido que encuentres' },
        { t: 'ruta', r: 95, txt: 'Da la vuelta a la M-40', pts: [[86, 300], [150, 300], [232, 300], [296, 272], [296, 200], [296, 104], [296, 12], [264, -52], [174, -52], [86, -52], [-50, -24], [-50, 80], [-50, 200], [-24, 300], [48, 300]] }] },
    { id: 'aluche', nombre: 'Tuppers de la abuela', icon: '🍲', col: '#b06a4c', at: [-5, 253], quien: 'La señora Encarna',
      intro: 'Cocido para tres nietos, cada uno en una punta. Si se enfría, te lo dice a la cara. Y que no se derrame.',
      premio: 180, likes: 150, enCoche: true, ritmo: 115, fragil: { nombre: 'Caldo', fallo: 'El caldo va por el maletero', dice: ['¡El caldo!', '¡Que se sale!', '¡Ay, mi cocido!'] }, pasos: [
        { t: 'coche', txt: 'Consigue un coche' },
        { t: 'varios', txt: 'Reparte los tuppers', pts: [{ a: [64, 249], n: 'el Kevin' }, { a: [118.5, 270], n: 'la Vane' }, { a: [86, 215], n: 'el Jonathan' }], dice: ['¿Lleva chorizo?', '¡Qué rico, yaya!', 'Dile que la llamo.'] }] },
    { id: 'atracciones', nombre: 'Montaña rusa casera', icon: '🎢', col: '#e23b3b', at: [-8, 194], quien: 'El feriante jubilado',
      intro: 'La montaña rusa está en revisión, pero él tiene una rampa y muchas ganas de ver volar algo. Dos saltos y te apunta en el cuadro de honor.',
      premio: 160, likes: 450, enCoche: true, moto: true, pasos: [
        { t: 'coche', moto: true, txt: 'Consigue un vehículo' },
        { t: 'salto', min: 0.6, n: 2, a: [-4, 182], txt: 'Haz dos saltos en la rampa del parque', dice: '¡Otra, otra!' }] },
    { id: 'zoo', nombre: 'Fuga de pingüinos', icon: '🐧', col: '#30343c', at: [-11, 166.2], quien: 'Una cuidadora muy apurada',
      intro: 'Tres pingüinos han decidido conocer la Casa de Campo. Van despacio pero con determinación. Recógelos a pie, que se asustan con los coches.',
      premio: 120, likes: 380, ritmo: 55, pasos: [
        { t: 'varios', pie: true, r: 40, txt: 'Recoge a los pingüinos a pie', pts: [{ a: [-1, 168], n: 'Pingu' }, { a: [8, 160], n: 'Manolo' }, { a: [-14, 172], n: 'Sir Francis' }], dice: ['¡Cuac!', 'Ven aquí, bonito.', '¡El último!'] },
        { t: 'ir', pie: true, a: [-11, 166.2], txt: 'Devuélvelos al zoo', dice: '¡Sanos y salvos!' }] },
    { id: 'hipodromo', nombre: 'Caballos de vapor', icon: '🐎', col: '#3f7d44', at: [-24, 75], quien: 'Un mozo de cuadra aburrido',
      intro: 'Hoy no hay carreras y la pista está libre. Dos vueltas al óvalo contra el crono. Sobre tierra se agradece un todoterreno.',
      premio: 190, likes: 260, enCoche: true, moto: true, ritmo: 110, pasos: [
        { t: 'coche', moto: true, txt: 'Consigue un vehículo (mejor todoterreno)' },
        { t: 'ruta', r: 75, txt: 'Dos vueltas a la pista', pts: [[-14, 68.6], [-14, 57.4], [-34, 57.4], [-34, 68.6], [-14, 68.6], [-14, 57.4], [-34, 57.4], [-34, 68.6], [-24, 69.4]] }] },
    { id: 'pachanga', nombre: 'Pachanga de solteros contra casados', icon: '⚽', col: '#2b4f9a', at: [159, 44.6], quien: 'El capitán de los casados',
      intro: 'Les falta uno para la tanda de penaltis y tú pasabas por allí. Si marcas tres, pagan ellos las cañas.',
      premio: 150, likes: 300, pasos: [{ t: 'juego', k: 'futbol', rival: 'Los Solteros', dificultad: 2, txt: 'Marca al menos tres penaltis' }] }
  ];
  function W(a) { return { x: a[0] * T, y: a[1] * T }; }
  function rlen(ax, ay, bx, by) { var r = map.route(ax, ay, bx, by), l = 0; for (var i = 1; i < r.length; i++) l += Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y); return l; }
  function cur() { var A = Ms.active; return A ? A.def.pasos[A.i] : null; }
  function estacion(n) { for (var i = 0; i < map.metro.length; i++) if (map.metro[i].n === n) return map.metro[i]; return null; }
  function nHechas() { var n = 0; for (var k in Ms.done) n++; return n; }
  var NOMF = { limusina: 'limusina', berlina: 'berlina', descapotable: 'descapotable', furgo: 'furgoneta', pickup: 'ranchera', camion: 'camión', todoterreno: 'todoterreno', moto: 'moto', motaza: 'moto', deportivo: 'deportivo' };

  /* Requisitos para empezar una misión */
  Ms.cumple = function (d) {
    var r = d.req, p = G.player; if (!r) return { ok: true };
    var ok = true;
    if (r.likes && G.likes < r.likes) ok = false;
    if (r.hechas && nHechas() < r.hechas) ok = false;
    if (r.mision && !Ms.done[r.mision]) ok = false;
    if (r.formas && !(p.veh && (r.formas.indexOf(p.veh.type) >= 0 || r.formas.indexOf(p.veh.vt.forma) >= 0))) ok = false;
    return { ok: ok, falta: r.txt };
  };

  Ms.targets = function () { // puntos objetivo del paso actual
    var A = Ms.active, st = cur(), out = [], p = G.player;
    if (!st) return out;
    if ((st.t === 'ir' || st.t === 'trae' || st.t === 'salto' || st.t === 'juego' || st.t === 'habla') && st.a) out.push({ x: st.a[0] * T, y: st.a[1] * T, r: st.r || 46 });
    else if (st.t === 'varios') A.left.forEach(function (q) { out.push({ x: q.a[0] * T, y: q.a[1] * T, r: st.r || 46, n: q.n }); });
    else if (st.t === 'ruta') { var q = st.pts[A.k]; out.push({ x: q[0] * T, y: q[1] * T, r: st.r || 80 }); }
    else if (st.t === 'subir' && A.veh) out.push({ x: A.veh.x, y: A.veh.y, r: 30, veh: 1 });
    else if (st.t === 'metro') { var best = null, bd = 1e9; map.metro.forEach(function (m) { var d = Math.hypot(m.x - p.x, m.y - p.y); if (d < bd) { bd = d; best = m; } }); if (best) out.push({ x: best.x, y: best.y, r: 30, icon: '🚇' }); }
    return out;
  };
  /* Puntos del mapa con los que se puede interactuar: misiones, metro, talleres y deporte */
  var puntos = null;
  Ms.puntos = function () {
    if (puntos) return puntos;
    puntos = [];
    DEFS.forEach(function (d) { var w = W(d.at); for (var k = 0; k < 3; k++) if (E.pushOut(w.x, w.y, 14)) { var rs = E.pushRes(); w.x += rs.x * 1.3; w.y += rs.y * 1.3; } puntos.push({ id: 'm:' + d.id, tipo: 'mision', def: d, x: w.x, y: w.y, r: 40, col: d.col, icon: d.icon }); });
    map.metro.forEach(function (m) { puntos.push({ id: 'e:' + m.n, tipo: 'metro', est: m, x: m.x, y: m.y, r: 30, col: '#1d4f91', icon: '🚇', svc: 1, pie: 1 }); });
    map.talleres.forEach(function (t, i) { puntos.push({ id: 't:' + i, tipo: 'taller', x: t.x, y: t.y, r: 40, col: '#5a5f6a', icon: '🔧', svc: 1, coche: 1 }); });
    map.deportes.forEach(function (d, i) { puntos.push({ id: 'd:' + i, tipo: 'deporte', dep: d, x: d.x, y: d.y, r: 36, col: '#2f9e62', icon: d.k === 'futbol' ? '⚽' : d.k === 'basket' ? '🏀' : '🎾', svc: 1, pie: 1 }); });
    return puntos;
  };
  Ms.refresh = function () {
    var mk = [], A = Ms.active, p = G.player;
    if (A) Ms.targets().forEach(function (t) { mk.push({ x: t.x, y: t.y, r: t.r, col: A.def.col === '#111827' ? '#e23b3b' : A.def.col, icon: t.icon || A.def.icon, arrow: true }); });
    var best = null, bd = 1e9;
    Ms.puntos().forEach(function (q) {
      if (A && q.tipo === 'mision') return;
      var done = q.def && Ms.done[q.def.id], lock = q.def && q.def.req && !Ms.cumple(q.def).ok && !(q.def.req.formas);
      var m = { x: q.x, y: q.y, r: q.svc ? 26 : 34, col: lock ? '#8a8f98' : q.col, icon: done ? '✓' : lock ? '🔒' : q.icon, arrow: false, svc: q.svc, tipo: q.tipo };
      mk.push(m);
      if (q.tipo === 'mision' && !lock) { var dd = Math.hypot(q.x - p.x, q.y - p.y) * (done ? 4 : 1); if (dd < bd) { bd = dd; best = m; } }
    });
    if (best && !Ms.waypoint && !A) best.arrow = true;
    if (Ms.waypoint) mk.push({ x: Ms.waypoint.x, y: Ms.waypoint.y, r: 30, col: '#d6287a', icon: '📍', arrow: true });
    G.markers = mk;
  };
  Ms.gpsTarget = function () {
    var p = G.player, ts = Ms.targets(), best = null, bd = 1e9;
    ts.forEach(function (t) { var d = Math.hypot(t.x - p.x, t.y - p.y); if (d < bd) { bd = d; best = t; } });
    return best || Ms.waypoint;
  };
  function setup() {
    var A = Ms.active, st = cur(), p = G.player, add = 0, pace = A.def.ritmo || 150;
    A.n = 0; A.dlg = false;
    if (st.t === 'ir' || st.t === 'trae') add = st.sinCrono ? 0 : st.tiempo || (rlen(p.x, p.y, st.a[0] * T, st.a[1] * T) / (st.pie ? 60 : pace) + 9);
    else if (st.t === 'varios') {
      A.left = st.pts.slice(); var x = p.x, y = p.y, rest = st.pts.slice();
      while (rest.length) { var bi = 0, bl = 1e9; rest.forEach(function (q, i) { var l = rlen(x, y, q.a[0] * T, q.a[1] * T); if (l < bl) { bl = l; bi = i; } }); add += bl / pace + 9; x = rest[bi].a[0] * T; y = rest[bi].a[1] * T; rest.splice(bi, 1); }
      add *= 1.12;
    } else if (st.t === 'ruta') { A.k = 0; var px = p.x, py = p.y; st.pts.forEach(function (q) { add += Math.hypot(q[0] * T - px, q[1] * T - py); px = q[0] * T; py = q[1] * T; }); add = add / pace + 12; }
    else if (st.t === 'subir') add = rlen(p.x, p.y, A.veh.x, A.veh.y) / pace + 12;
    else if (st.t === 'huir') { G.heat = Math.max(G.heat, [0, 46, 102, 178, 265][st.nivel]); A.huirT = 0; }
    else if (st.t === 'metro') add = st.tiempo || 0;
    else if (st.t === 'fin') return complete();
    if (st.sinCrono) A.t = null; else if (add > 0) A.t = (A.t || 0) + add;
    Ms.refresh();
  }
  function goto(idx, sayTxt) {
    var A = Ms.active, p = G.player;
    if (sayTxt) E.say(p.x, p.y, sayTxt, 2.4);
    A.i = idx;
    if (A.i >= A.def.pasos.length) return complete();
    if (A.i > 0 && M.audio) M.audio.pick();
    setup();
  }
  function next(sayTxt) {
    var A = Ms.active, st = cur(), i;
    if (st) { if (st.likes) A.bl += st.likes; if (st.sinPremio) A.sinP = true; }
    if (st && st.sig) {
      if (st.sig === 'fin') { if (sayTxt) E.say(G.player.x, G.player.y, sayTxt, 2.4); return complete(); }
      for (i = 0; i < A.def.pasos.length; i++) if (A.def.pasos[i].id === st.sig) return goto(i, sayTxt);
    }
    goto(A.i + 1, sayTxt);
  }
  function elegir(op) { // resultado de una decisión dentro de la misión
    var A = Ms.active, i; if (!A) return;
    if (op.cuesta) G.money -= op.cuesta;
    if (op.premio) A.bp += op.premio; if (op.likes) A.bl += op.likes; if (op.heat) G.heat += op.heat;
    G.stats.decisiones = (G.stats.decisiones || 0) + 1;
    if (op.falla) { if (op.dice) E.say(G.player.x, G.player.y, op.dice, 2.4); return Ms.fail(op.falla); }
    if (op.fin) return complete();
    if (op.ir) { for (i = 0; i < A.def.pasos.length; i++) if (A.def.pasos[i].id === op.ir) return goto(i, op.dice); }
    goto(A.i + 1, op.dice);
  }
  Ms.start = function (def) {
    var A = Ms.active = { def: def, i: -1, t: null, frag: 0, left: null, veh: null, bp: 0, bl: 0, n: 0 };
    if (def.veh) { var w = W(def.veh.a); A.veh = E.mkVeh(def.veh.tipo, w.x, w.y, def.veh.ang, def.veh.col); A.veh.ai = 'parked'; A.veh.keep = true; }
    Ms.waypoint = null; G.stats.empezadas = (G.stats.empezadas || 0) + 1;
    goto(0);
  };
  function cleanup() { var A = Ms.active; if (A && A.veh) A.veh.keep = false; Ms.active = null; Ms.refresh(); }
  function complete() {
    var A = Ms.active, d = A.def, pr = (A.sinP ? 0 : d.premio) + A.bp, lk = d.likes + A.bl;
    G.money += pr; G.likes += lk; Ms.done[d.id] = (Ms.done[d.id] || 0) + 1;
    if (M.hud) M.hud.big('¡MISIÓN CUMPLIDA!', d.nombre + ' · +' + pr + ' € · +' + lk + ' seguidores', 'bien');
    if (M.audio) M.audio.jingle(true);
    Ms.cooldown = 'm:' + d.id; cleanup(); if (M.game) M.game.save();
  }
  Ms.fail = function (why) {
    var A = Ms.active; if (!A) return;
    if (M.hud) M.hud.big('MISIÓN FALLIDA', why + '. Vuelve al círculo para repetirla.', 'mal');
    if (M.audio) M.audio.jingle(false);
    Ms.cooldown = 'm:' + A.def.id; cleanup();
  };
  Ms.abandon = function () { if (Ms.active) { Ms.cooldown = 'm:' + Ms.active.def.id; cleanup(); } };
  Ms.onImpact = function (hit) {
    var A = Ms.active; if (!A || !A.def.fragil || hit < 75) return;
    var st = cur(); if (!st || st.t === 'coche' || st.t === 'habla') return;
    A.frag += hit / 6.5; E.say(G.player.x, G.player.y, M.pick(A.def.fragil.dice));
    if (A.frag >= 100) Ms.fail(A.def.fragil.fallo);
  };
  Ms.onEnter = function (v) { var A = Ms.active; if (A && v === A.veh && A.def.alSubir) G.heat = Math.max(G.heat, A.def.alSubir); };
  Ms.onWreck = function (v) { var A = Ms.active; if (A && v === A.veh) Ms.fail('Te has cargado el coche'); };
  Ms.onJump = function (air) { var A = Ms.active, st = cur(); if (A && st && st.t === 'salto' && air >= st.min) { A.n++; E.float(G.player.x, G.player.y - 30, A.n + '/' + st.n, '#fff', true); if (A.n >= st.n) next(st.dice); } };
  Ms.onBoom = function () { var A = Ms.active, st = cur(); if (A && st && st.t === 'cohete') { A.n++; if (A.n >= st.n) next('¡Viva la traca!'); } };
  Ms.onMetro = function (name) { var A = Ms.active, st = cur(); if (A && st && st.t === 'metro') { if (st.a === name) next(); else Ms.refresh(); } };
  Ms.hud = function () {
    var A = Ms.active, st = cur(); if (!A || !st) return null;
    var txt = st.txt || '', p = G.player;
    if (st.t === 'varios') txt += ' (' + (st.pts.length - A.left.length) + '/' + st.pts.length + ')';
    if (st.t === 'ruta') txt += ' (' + A.k + '/' + st.pts.length + ')';
    if (st.t === 'salto' || st.t === 'cohete') txt += ' (' + A.n + '/' + st.n + ')';
    if (st.t === 'cohete' && !(G.rockets > 0)) txt = 'Busca una caja de petardos (' + A.n + '/' + st.n + ')';
    if (st.t === 'habla') txt = st.a ? 'Habla con ' + st.quien : '';
    if (st.t === 'ir' || st.t === 'varios' || st.t === 'ruta' || st.t === 'salto') {
      if (st.pie && p.veh) txt = 'Bájate: esto se hace a pie';
      else if (st.conVeh && p.veh !== A.veh) txt = 'Vuelve al deportivo';
      else if ((A.def.enCoche || st.enCoche) && !p.veh && !st.pie) txt = 'Vuelve al coche';
    }
    return { nombre: A.def.nombre, txt: txt, t: A.t, frag: A.def.fragil ? A.frag : null, fragN: A.def.fragil ? A.def.fragil.nombre : '' };
  };
  Ms.update = function (dt) {
    var p = G.player, A = Ms.active, i, sp = p.veh ? Math.abs(p.veh.speed) : 0;
    if (Ms.waypoint && Math.hypot(Ms.waypoint.x - p.x, Ms.waypoint.y - p.y) < 80) { Ms.waypoint = null; Ms.refresh(); if (M.audio) M.audio.pick(); }
    // ofertas al entrar en un círculo
    var pts = Ms.puntos(), inCd = false;
    for (i = 0; i < pts.length; i++) {
      var q = pts[i]; if (Math.abs(q.x - p.x) > 60 || Math.abs(q.y - p.y) > 60) continue;
      var d = Math.hypot(q.x - p.x, q.y - p.y); if (d > q.r + (p.veh ? 10 : 0)) continue;
      if (Ms.cooldown === q.id) { inCd = true; continue; }
      if (q.tipo === 'mision' && (A || G.wanted > 0)) continue;
      if (q.pie && p.veh) continue; if (q.coche && !p.veh) continue;
      if (sp > 80 || (p.veh && (p.veh.z || 0) > 0)) continue;
      if (q.tipo === 'metro' && A && cur() && cur().t !== 'metro' && A.def.enCoche) continue;
      if (M.game) { Ms.cooldown = q.id; M.game.offer(q); return; }
    }
    if (Ms.cooldown && !inCd) { var cd = null; for (i = 0; i < pts.length; i++) if (pts[i].id === Ms.cooldown) cd = pts[i]; if (!cd || Math.hypot(cd.x - p.x, cd.y - p.y) > cd.r + 50) Ms.cooldown = null; }
    if (!A) return;
    var st = cur();
    if (A.t !== null && st.t !== 'coche' && st.t !== 'habla') { var was = A.t; A.t -= dt; if (A.t < 10 && Math.floor(was) !== Math.floor(A.t) && M.audio) M.audio.tick(); if (A.t <= 0) { Ms.fail('Se acabó el tiempo'); return; } }
    var enC = A.def.enCoche || st.enCoche, okMode = (!st.pie || !p.veh) && (!st.conVeh || p.veh === A.veh) && (!enC || st.pie || !!p.veh);
    var at = st.a && typeof st.a !== 'string' ? Math.hypot(st.a[0] * T - p.x, st.a[1] * T - p.y) < (st.r || 46) + (p.veh ? 14 : 0) : true;
    if (st.t === 'coche') { if (p.veh && !p.veh.wreck && (st.moto || A.def.moto || p.veh.vt.forma !== 'moto')) next(); else if (p.veh && !A.warn) { A.warn = 1; E.say(p.x, p.y, '¡En moto no cabemos todos!'); } }
    else if (st.t === 'subir') { if (p.veh === A.veh) next('¡Arranca, arranca!'); else if (G.time % 0.5 < dt) Ms.refresh(); }
    else if (st.t === 'ir') { if (okMode && at) next(st.dice); }
    else if (st.t === 'trae') {
      if (at && p.veh && sp < 90) {
        var okF = st.formas.indexOf(p.veh.type) >= 0 || st.formas.indexOf(p.veh.vt.forma) >= 0;
        if (okF && p.veh.hp >= st.hpMin) next(st.dice);
        else if (!A.warnT || G.time - A.warnT > 4) { A.warnT = G.time; E.say(p.x, p.y, okF ? 'Así no: tiene golpes. Pásate por un taller.' : 'Eso no es lo que te he pedido.', 2.6); }
      }
    }
    else if (st.t === 'habla') { if (at && !A.dlg && sp < 90 && M.game) { A.dlg = true; M.game.dialogo(A.def, st, elegir); } }
    else if (st.t === 'juego') { if (at && !A.dlg && !p.veh && M.game) { A.dlg = true; M.game.minijuego(st.k, { rival: st.rival, lugar: A.def.nombre, dificultad: st.dificultad || 1 }, function (r) { if (!Ms.active) return; if (r.gana) next('¡Toma ya!'); else Ms.fail(r.abandono ? 'Has dejado el partido a medias' : 'Has perdido el partido'); }); } }
    else if (st.t === 'varios') {
      for (i = A.left.length - 1; i >= 0; i--) {
        var w = A.left[i];
        if (okMode && Math.hypot(w.a[0] * T - p.x, w.a[1] * T - p.y) < (st.r || 46) + (p.veh ? 14 : 0)) {
          A.left.splice(i, 1); E.float(p.x, p.y - 20, w.n, '#fff', true);
          if (st.dice) { E.say(p.x, p.y, st.dice[(st.pts.length - A.left.length - 1) % st.dice.length], 2.2); }
          if (st.pie && M.hud && A.def.id === 'selfies') M.hud.snap();
          if (A.left.length) { if (M.audio) M.audio.pick(); Ms.refresh(); } else { next(); return; }
        }
      }
    }
    else if (st.t === 'ruta') { var c = st.pts[A.k]; if (okMode && Math.hypot(c[0] * T - p.x, c[1] * T - p.y) < (st.r || 80)) { A.k++; if (A.k >= st.pts.length) next('¡Hecho!'); else { if (M.audio) M.audio.pick(); Ms.refresh(); } } }
    else if (st.t === 'huir') { A.huirT += dt; if (A.huirT > 2.5 && G.wanted === 0) next('¡Ni rastro de ellos!'); }
  };
})();
