'use strict';
/* Ciudades: contenido de Madrid y montaje del contenido de cada ciudad sobre su mapa real */
(function () {
  var C = M.CIU = M.CIU || {};
  C.orden = ['madrid', 'nuevayork', 'paris', 'londres', 'roma', 'tokio'];
  /* Zonas de rascacielos: [lat, lon, radio en metros] */
  C.ALTOS = {
    madrid: [[40.4505, -3.6925, 330], [40.4772, -3.6876, 300]],
    nuevayork: [[40.7549, -73.9840, 1500], [40.7075, -74.0105, 900], [40.7440, -73.9880, 700]],
    paris: [[48.8420, 2.3220, 160]],
    londres: [[51.5140, -0.0830, 600], [51.5045, -0.0200, 520]],
    roma: [],
    tokio: [[35.6900, 139.6950, 750], [35.6810, 139.7660, 800], [35.6595, 139.7005, 420], [35.6660, 139.7310, 420]]
  };

  C.madrid = {
    nombre: 'Madrid', pais: 'España', icono: '🐻', lema: 'De Madrid al cielo, pasando por el taller',
    metro: 'Metro de Madrid', taller: 'Talleres Manolo', tallerDice: ['«Esto te lo dejo niquelao en un momento.»', '«El coche está perfecto. ¿Un cambio de color, por si acaso?»'],
    socavon: ['¡Llevan tres años de obras!', '¡Madrid, la ciudad del agujero!', '¡Por aquí pasaba el metro!'],
    inicio: 'mayor', heavies: 'granVia',
    L: {
      sol: [40.4169, -3.7035], mayor: [40.4163, -3.7056], solEste: [40.4172, -3.7012], oso: [40.4170, -3.7024], correos: [40.4164, -3.7037], plazaMayor: [40.4155, -3.7074],
      palacio: [40.4180, -3.7143], palacioCalle: [40.4172, -3.7128], almudena: [40.4157, -3.7146], oriente: [40.4184, -3.7121], debod: [40.4240, -3.7178],
      plazaEspana: [40.4233, -3.7121], edificioEspana: [40.4243, -3.7112], torreMadrid: [40.4246, -3.7126], granVia: [40.4200, -3.7020], callao: [40.4200, -3.7058], capitol: [40.4204, -3.7067],
      metropolis: [40.4189, -3.6971], alcalaGV: [40.4191, -3.6978], cibeles: [40.4193, -3.6931], cibelesAcera: [40.4189, -3.6941], palacioCibeles: [40.4189, -3.6920], alcala: [40.4200, -3.6887], alcalaAcera: [40.4194, -3.6878],
      neptuno: [40.4153, -3.6941], prado: [40.4138, -3.6921], pradoPaseo: [40.4140, -3.6934], congreso: [40.4164, -3.6966], congresoCalle: [40.4163, -3.6958],
      estanque: [40.4172, -3.6838], alfonsoXII: [40.4174, -3.6828], cristal: [40.4136, -3.6820], angel: [40.4107, -3.6826], retiroPuerta: [40.4196, -3.6868], chopera: [40.4118, -3.6852], retiroSur: [40.4120, -3.6886],
      atocha: [40.4068, -3.6910], reinaSofia: [40.4084, -3.6942], botanico: [40.4112, -3.6921], moyano: [40.4093, -3.6905],
      rastro: [40.4105, -3.7073], latina: [40.4113, -3.7090], lavapies: [40.4087, -3.7010], tirso: [40.4123, -3.7045], embajadores: [40.4050, -3.7025], puertaToledo: [40.4068, -3.7115],
      malasana: [40.4270, -3.7040], chueca: [40.4228, -3.6975], colon: [40.4253, -3.6893], serrano: [40.4270, -3.6872], velazquez: [40.4266, -3.6838],
      bernabeu: [40.4530, -3.6883], bernabeuCalle: [40.4530, -3.6906], azca: [40.4505, -3.6935], picasso: [40.4503, -3.6927], torreEuropa: [40.4520, -3.6914], nuevosMinisterios: [40.4460, -3.6920], cuatroCaminos: [40.4470, -3.7035],
      plazaCastilla: [40.4660, -3.6890], kioL: [40.4667, -3.6900], kioR: [40.4667, -3.6878], cuatroTorres: [40.4770, -3.6868], castellana: [40.4400, -3.6912],
      ventas: [40.4322, -3.6633], ventasCalle: [40.4310, -3.6640], piruli: [40.4213, -3.6643], palacioDeportes: [40.4240, -3.6718], faro: [40.4370, -3.7216], arguelles: [40.4290, -3.7150],
      principePio: [40.4210, -3.7200], madridRio: [40.4140, -3.7215], matadero: [40.3920, -3.6975], ptePrincesa: [40.3903, -3.6995],
      lago: [40.4195, -3.7330], atracciones: [40.4120, -3.7500], zoo: [40.4095, -3.7625], hipodromo: [40.4640, -3.7545],
      aeropuerto: [40.4917, -3.5933], rampaT4: [40.4890, -3.5960], ifema: [40.4640, -3.6160], metropolitano: [40.4362, -3.5995],
      vallecas: [40.3982, -3.6690], vallecasAv: [40.3930, -3.6600], cajaMagica: [40.3687, -3.6840], mercamadrid: [40.3640, -3.6630],
      vistalegre: [40.3868, -3.7395], aluche: [40.3855, -3.7605], carabanchel: [40.3830, -3.7280], usera: [40.3830, -3.7060], oporto: [40.3885, -3.7315]
    },
    spr: [
      ['oso', 'oso', 9, 'El Oso y el Madroño'], ['ecuestre', ['sol', -22, 4], 9], ['correos', 'correos', 0, 'Sol'], ['ecuestre', 'plazaMayor', 9, 'Plaza Mayor'],
      ['palacio', 'palacio', 0, 'Palacio Real'], ['almudena', 'almudena', 0], ['debod', 'debod', 30, 'Templo de Debod'], ['ecuestre', 'oriente', 9],
      ['edificioEspana', 'edificioEspana', 0], ['torreMadrid', 'torreMadrid', 0], ['cervantes', 'plazaEspana', 11, 'Plaza de España'],
      ['capitol', 'capitol', 0, 'Gran Vía'], ['metropolis', 'metropolis', 0], ['palacioCibeles', 'palacioCibeles', 0], ['cibeles', 'cibeles', 30, 'Cibeles', 1.5], ['neptuno', 'neptuno', 26, 'Neptuno', 1.3],
      ['puertaAlcala', 'alcala', 34, 'Puerta de Alcalá'], ['puertaToledo', 'puertaToledo', 24, 'Puerta de Toledo'], ['prado', 'prado', 0, 'Museo del Prado'], ['congreso', 'congreso', 0],
      ['bandera', 'colon', 5, 'Colón'], ['kioL', 'kioL', 0, 'Plaza de Castilla'], ['kioR', 'kioR', 0],
      ['torre0', ['cuatroTorres', -90, 240], 0, 'Cuatro Torres'], ['torre1', ['cuatroTorres', -90, 110], 0], ['torre2', ['cuatroTorres', -90, -20], 0], ['torre3', ['cuatroTorres', -90, -150], 0],
      ['picasso', 'picasso', 0, 'AZCA'], ['torreEuropa', 'torreEuropa', 0], ['piruli', 'piruli', 0, 'El Pirulí'], ['faro', 'faro', 0, 'Faro de Moncloa'],
      ['alfonsoXII', 'alfonsoXII', 0, 'El Retiro'], ['cristal', 'cristal', 0, 'Palacio de Cristal'], ['angel', 'angel', 8], ['reinasofia', 'reinaSofia', 0, 'Reina Sofía'],
      ['noria', 'atracciones', 14, 'Parque de Atracciones'], ['carpa', ['atracciones', 70, -40], 12], ['torreControl', 'aeropuerto', 0, 'Aeropuerto']
    ],
    deportes: [['futbol', 'El Estadio de Chamartín', ['bernabeu', -130, 0]], ['futbol', 'Estadio Metropolitano', ['metropolitano', 0, -160]], ['basket', 'Palacio de los Deportes', ['palacioDeportes', 0, -70]],
      ['basket', 'Cancha de Lavapiés', ['lavapies', 60, -40]], ['tenis', 'Caja Mágica', ['cajaMagica', 0, 90]], ['tenis', 'Pistas de La Chopera', 'chopera']],
    rampas: ['ptePrincesa', 'rampaT4', 'atracciones', 'castellana', 'retiroSur', 'ifema', 'vallecasAv', 'arguelles'],
    metroFijo: ['sol', 'atocha', 'aeropuerto', 'bernabeu', 'principePio', 'plazaCastilla', 'ventas', 'lago', 'callao'],
    mis: [
      { id: 'taxi', nombre: "Taxi pa' guiris", icon: '🚕', col: '#f4b400', at: 'solEste', quien: 'Tres guiris con chanclas y calcetines',
        intro: '«Excuse me! ¿Tú, taxi?» No lo eres, pero ellos no lo saben. Dales un tour exprés antes de que se les pase la sangría.',
        premio: 120, likes: 150, enCoche: true, ritmo: 115, pasos: [
          { t: 'coche', txt: 'Consigue un coche (en moto no caben)' },
          { t: 'ir', a: 'debod', txt: 'Llévalos al Templo de Debod', dice: 'Is this Egypt?!' },
          { t: 'ir', a: 'bernabeuCalle', txt: 'Ahora, al Estadio de Chamartín', dice: 'Goooal! Photo, photo!' },
          { t: 'ir', a: 'alcalaAcera', txt: 'Y remata en la Puerta de Alcalá', dice: '¡Propina en dólares!' }] },
      { id: 'bocatas', nombre: 'Bocatas que vuelan', icon: '🥖', col: '#e2572b', at: 'plazaMayor', quien: 'Paco, el del bar de los soportales',
        intro: 'Tres bocatas de calamares recién hechos y tres clientes con hambre. Si llegan fríos, Paco te pone a fregar. A pie o en lo que pilles.',
        premio: 90, likes: 100, ritmo: 105, pasos: [
          { t: 'varios', txt: 'Reparte los bocatas', pts: [{ a: 'malasana', n: 'Malasaña' }, { a: 'chueca', n: 'Chueca' }, { a: 'lavapies', n: 'Lavapiés' }], dice: ['¡Con su limoncito!', '¡Ya era hora, majo!', '¡Calentitos, olé!'] }] },
      { id: 'selfies', nombre: 'Ruta del postureo', icon: '📸', col: '#c13584', at: 'callao', quien: 'Tu yo influencer',
        intro: 'Sin selfi no hay prueba de que estuviste. Hazte la foto A PIE en cinco sitios míticos, en el orden que quieras. Entre foto y foto, pilla lo que quieras.',
        premio: 40, likes: 700, ritmo: 100, pasos: [
          { t: 'varios', pie: true, foto: true, r: 46, txt: 'Hazte el selfi a pie', pts: [{ a: ['oso', 8, -8], n: 'el Oso y el Madroño' }, { a: 'cibelesAcera', n: 'Cibeles' }, { a: 'alcalaAcera', n: 'la Puerta de Alcalá' }, { a: ['debod', 0, -40], n: 'el Templo de Debod' }, { a: ['plazaMayor', 20, 10], n: 'la Plaza Mayor' }], dice: ['¡Patataaa!', '#MadrizMeMata', '¡Qué luz, qué todo!', 'Sin filtros, ¿eh?', '¡Otra, que he salido con ojos cerraos!'] }] },
      { id: 'grua', nombre: 'La grúa no perdona', icon: '🚨', col: '#2e6fb7', at: 'chueca', quien: 'Tu primo el Richi',
        intro: 'El Richi ha dejado el deportivo de su jefe en doble fila en Serrano «un minutito». La grúa ya está de camino. Llega antes, llévatelo y escóndelo en Embajadores.',
        premio: 200, likes: 200, ritmo: 125, veh: { tipo: 'deportivo', a: 'serrano', col: '#d8a21f' }, alSubir: 46, pasos: [
          { t: 'subir', txt: 'Llega al deportivo antes que la grúa' },
          { t: 'ir', a: 'embajadores', conVeh: true, txt: 'Escóndelo en Embajadores', dice: '¡Ni un rasguño! ...casi.' }] },
      { id: 'despedida', nombre: 'Despedida de soltero', icon: '🎉', col: '#8e44ad', at: 'malasana', quien: 'El novio, disfrazado de chulapo',
        intro: 'Hay que recoger a tres colegas repartidos por los bares y plantarlos en Atocha antes de que salga el tren. Conduce fino: van perjudicados y se marean.',
        premio: 180, likes: 250, enCoche: true, ritmo: 105, fragil: { nombre: 'Mareo', fallo: 'Te han dejado la tapicería perdida', dice: ['¡Ay, ay, ay, que poto!', '¡Más despacio, Fernando!', '¡Mi cubata!'] }, pasos: [
          { t: 'coche', txt: 'Consigue un coche (en moto no caben)' },
          { t: 'varios', txt: 'Recoge a los colegas', pts: [{ a: 'latina', n: 'el Jony' }, { a: 'tirso', n: 'el Peluca' }, { a: 'chueca', n: 'el Tato' }], dice: ['¡Sube, que nos vamos!', '¡Espera, que pago!', '¡Shhh, que me ve mi madre!'] },
          { t: 'ir', a: 'atocha', txt: 'A la estación de Atocha', dice: '¡Viva los novios!' }] },
      { id: 'huida', nombre: 'Barquillos sin licencia', icon: '🍦', col: '#27ae60', at: 'retiroPuerta', quien: 'El barquillero del Retiro',
        intro: 'Te deja el carrito «solo un momento» y justo aparecen los municipales pidiendo la licencia. No la tienes. Piérdelos de vista.',
        premio: 250, likes: 300, pasos: [{ t: 'huir', nivel: 3, txt: 'Dales esquinazo: aléjate hasta que se apaguen las sirenas' }] },
      { id: 'm30', nombre: 'Vuelta a la M-30', icon: '🏁', col: '#111827', at: 'madridRio', quien: 'Los domingueros de Madrid Río',
        intro: 'Una vuelta entera a la M-30 contra el crono: treinta y pico kilómetros. Dicen que en hora punta es imposible. Tú no has mirado la hora.',
        premio: 400, likes: 450, enCoche: true, ritmo: 195, moto: true, pasos: [
          { t: 'coche', moto: true, txt: 'Súbete a algo con motor' },
          { t: 'ruta', cls: 0, txt: 'Da la vuelta a la M-30', pts: [[40.4040, -3.7200], [40.3960, -3.7090], [40.3890, -3.6960], [40.3880, -3.6780], [40.3990, -3.6660], [40.4130, -3.6600], [40.4310, -3.6590], [40.4440, -3.6600], [40.4620, -3.6650], [40.4800, -3.6700], [40.4830, -3.6900], [40.4790, -3.7100], [40.4720, -3.7300], [40.4550, -3.7430], [40.4380, -3.7350], [40.4230, -3.7230], [40.4140, -3.7215]] }] },
      { id: 'rastro', nombre: 'Chollos del Rastro', icon: '🏺', col: '#b9770e', at: 'rastro', quien: 'La Mari, anticuaria de toda la vida',
        intro: 'Un jarrón «de la dinastía Ming» (de Parla) para una señora del barrio de Salamanca. Si llega entero, cobras. Cada golpe es una grieta.',
        premio: 150, likes: 150, enCoche: true, ritmo: 100, fragil: { nombre: 'Jarrón', fallo: 'El jarrón ya es un puzle de mil piezas', dice: ['¡Crac!', '¡Ay, el Ming!', '¡Que es frágil!'] }, pasos: [
          { t: 'coche', txt: 'Consigue un coche (en moto se te cae)' },
          { t: 'ir', a: 'velazquez', txt: 'Entrégalo en la calle Velázquez', dice: '¡Divino! ¿Es auténtico?' }] },
      { id: 'heavies', nombre: 'El ampli de los heavies', icon: '🎸', col: '#30343c', at: 'granVia', quien: 'Los dos heavies de la Gran Vía',
        intro: 'Llevan toda la vida delante de la vieja tienda de discos. Hoy están serios: les han birlado el amplificador y dicen que anda por el Rastro.',
        premio: 160, likes: 300, ritmo: 100, pasos: [
          { t: 'habla', quien: 'Los heavies', txt: '«Chaval, sin ampli no hay rocanrol. ¿Nos lo traes del Rastro?»', ops: [{ txt: 'Voy a por él', dice: '¡Ese es mi chaval!' }, { txt: 'Paso, tíos', falla: 'Los heavies te miran con decepción' }] },
          { t: 'ir', a: 'rastro', txt: 'Busca al trapero en el Rastro', sinCrono: true },
          { t: 'habla', quien: 'El trapero', txt: '«¿El ampli? Me costó lo suyo. Son 60 €, y es precio de amigo.»', ops: [
            { txt: 'Pagar 60 €', cuesta: 60, dice: 'Un placer hacer negocios.' },
            { txt: 'Regatear con labia', reqLikes: 400, dice: 'Venga, por ser tú... gratis y me sigues.', sub: 'Necesitas 400 seguidores' },
            { txt: 'Cogerlo y salir pitando', heat: 60, dice: '¡Al ladrón! ¡Policía!' }] },
          { t: 'ir', a: 'granVia', txt: 'Lleva el ampli a la Gran Vía', dice: '¡Larga vida al rocanrol!' }] },
      { id: 'palacio', nombre: 'El embajador de Narnia', icon: '👑', col: '#7d5ba6', at: 'palacioCalle', quien: 'Un señor con banda y medallas',
        intro: 'Dice ser embajador de un país que no sale en los mapas y llega tarde al Congreso. Exige coche con empaque: limusina, berlina o descapotable.',
        premio: 220, likes: 150, enCoche: true, ritmo: 100, req: { formas: ['limusina', 'berlina', 'descapotable'], txt: 'Ven en limusina, berlina o descapotable' }, fragil: { nombre: 'Dignidad', fallo: 'El embajador se baja indignado', dice: ['¡Qué ultraje!', '¡Mi protocolo!', '¡En mi país esto es delito!'] }, pasos: [
          { t: 'habla', quien: 'El embajador', txt: '«¿Vamos directos o me luce usted por la Gran Vía?»', ops: [{ txt: 'Directo y sin florituras', ir: 'directo' }, { txt: 'Paseíllo por la Gran Vía', likes: 350, dice: '¡Que me vean, que me vean!' }] },
          { t: 'ruta', txt: 'Paséalo por la Gran Vía', pts: [['plazaEspana', 60, -10], 'callao', 'granVia', 'alcalaGV'] },
          { id: 'directo', t: 'ir', a: 'congresoCalle', txt: 'Déjalo en el Congreso', dice: 'Le haré caballero de mi orden.' }] },
      { id: 'debod', nombre: 'Latas al atardecer', icon: '🥫', col: '#c8963c', at: ['debod', 0, -70], quien: 'Chema, emprendedor de nevera portátil',
        intro: 'Los guiris del atardecer tienen sed y a Chema se le han desperdigado las latas por el parque. Recógelas a pie antes de que se calienten.',
        premio: 70, likes: 120, ritmo: 60, pasos: [
          { t: 'varios', pie: true, r: 40, txt: 'Recoge las latas a pie', pts: [{ a: ['debod', -50, 70], n: 'lata' }, { a: ['debod', 60, 100], n: 'lata' }, { a: ['debod', -40, -40], n: 'lata' }, { a: ['debod', 70, 20], n: 'lata' }, { a: ['debod', -80, 10], n: 'lata' }], dice: ['¡Fresquita!', 'Una más.', '¡Otra!', 'Casi están.', '¡Todas!'] },
          { t: 'habla', quien: 'Chema', txt: '«¿Qué hacemos con ellas?»', ops: [{ txt: 'Venderlas a los guiris', premio: 90, dice: 'Two euros, my friend!' }, { txt: 'Regalarlas y subirlo a redes', likes: 500, dice: '¡Viral asegurado!' }] }] },
      { id: 'espana', nombre: 'Contra los gigantes', icon: '🗡️', col: '#8a5a36', at: ['plazaEspana', 60, -10], quien: 'Un señor flaco con armadura de cartón',
        intro: '«¡Aquellos cuatro gigantes del norte me han ofendido!» Te pide que le lleves a las Cuatro Torres a pedirles explicaciones. Rápido, que se le pasa el arrebato.',
        premio: 140, likes: 180, enCoche: true, ritmo: 125, pasos: [
          { t: 'coche', txt: 'Consigue un coche para el caballero' },
          { t: 'ir', a: 'cuatroTorres', txt: 'Llévalo a las Cuatro Torres', dice: '¡Non fuyades, cobardes!' }] },
      { id: 'cibeles', nombre: 'Vuelta de honor', icon: '🏆', col: '#3aa0d8', at: 'cibelesAcera', quien: 'Una peña con bufandas',
        intro: 'No saben muy bien qué celebran, pero hay que dar tres vueltas a la fuente pitando. La tradición es la tradición.',
        premio: 80, likes: 260, enCoche: true, ritmo: 80, moto: true, pasos: [
          { t: 'coche', moto: true, txt: 'Súbete a algo con claxon' },
          { t: 'ruta', r: 70, txt: 'Da tres vueltas a Cibeles', pts: [['cibeles', 0, -48], ['cibeles', 48, 0], ['cibeles', 0, 48], ['cibeles', -48, 0], ['cibeles', 0, -48], ['cibeles', 48, 0], ['cibeles', 0, 48], ['cibeles', -48, 0], ['cibeles', 0, -48], ['cibeles', 48, 0], ['cibeles', 0, 48], ['cibeles', -48, 0]] }] },
      { id: 'alcala', nombre: 'Mudanza exprés', icon: '📦', col: '#b9770e', at: 'alcalaAcera', quien: 'Una pareja con 40 cajas',
        intro: 'Se mudan de Salamanca a Lavapiés y el camión no ha aparecido. Hace falta algo con maletero de verdad, y que la vajilla llegue viva.',
        premio: 190, likes: 120, enCoche: true, ritmo: 95, req: { formas: ['furgo', 'pickup', 'camion', 'todoterreno'], txt: 'Ven en furgoneta, ranchera, camión o todoterreno' }, fragil: { nombre: 'Vajilla', fallo: 'La vajilla de la abuela ya es mosaico', dice: ['¡Los platos!', '¡Cuidado con la lámpara!', '¡Crac!'] }, pasos: [
          { t: 'ir', a: 'velazquez', txt: 'Carga las cajas en Velázquez', dice: 'Esta pesa, ¿eh?' },
          { t: 'ir', a: 'lavapies', txt: 'Descarga en Lavapiés', dice: '¡Sin ascensor, claro!' }] },
      { id: 'prado', nombre: 'Excursión con paraguas', icon: '🖼️', col: '#a8392b', at: 'pradoPaseo', quien: 'Una guía con paraguas amarillo',
        intro: 'Se ha quedado sin autobús y tiene a doce turistas que quieren ver «el otro museo». Tú decides cómo llegan al Reina Sofía.',
        premio: 110, likes: 140, ritmo: 85, pasos: [
          { t: 'habla', quien: 'La guía', txt: '«¿Los llevas en coche o hacemos la cabra y vamos andando?»', ops: [{ txt: 'En coche, en dos viajes', ir: 'coche' }, { txt: 'Andando, que hace bueno', likes: 200 }] },
          { t: 'varios', pie: true, r: 46, txt: 'Guíalos a pie por el Paseo del Prado', pts: [{ a: 'botanico', n: 'Jardín Botánico' }, { a: 'moyano', n: 'Cuesta de Moyano' }], dice: ['Very nice trees!', 'Books! So typical!'] },
          { t: 'ir', pie: true, a: ['reinaSofia', 0, 40], txt: 'Llega al Reina Sofía', dice: '¡Guernica, Guernica!', sig: 'fin' },
          { id: 'coche', t: 'coche', txt: 'Consigue un coche' },
          { t: 'ir', a: 'reinaSofia', enCoche: true, txt: 'Primer viaje al Reina Sofía', dice: 'Quedan seis.' },
          { t: 'ir', a: 'pradoPaseo', enCoche: true, txt: 'Vuelve a por el resto' },
          { t: 'ir', a: 'reinaSofia', enCoche: true, txt: 'Segundo viaje al Reina Sofía', dice: '¡Guernica, Guernica!' }] },
      { id: 'atocha', nombre: 'La maleta del AVE', icon: '🧳', col: '#1f8a8a', at: 'atocha', quien: 'Una ejecutiva al borde del infarto',
        intro: 'Su tren sale en nada y la maleta se ha quedado en el aeropuerto. Tráesela: en coche por la autovía o en metro, tú verás.',
        premio: 260, likes: 200, ritmo: 170, pasos: [
          { t: 'habla', quien: 'La ejecutiva', txt: '«¿Cómo piensas ir hasta Barajas?»', ops: [{ txt: 'En coche, pisándole', ir: 'coche' }, { txt: 'En metro, como un señor', dice: 'Línea rosa, no te líes.' }] },
          { t: 'metro', est: 'aeropuerto', txt: 'Baja al metro y viaja al aeropuerto', tiempo: 90 },
          { t: 'ir', pie: true, a: ['aeropuerto', 0, -60], txt: 'Recoge la maleta en la terminal', dice: '¡La rosa con ruedas, esa!', tiempo: 40 },
          { t: 'metro', est: 'atocha', txt: 'Vuelve en metro a Atocha', tiempo: 70 },
          { t: 'ir', a: 'atocha', txt: 'Entrégale la maleta', dice: '¡Me has salvado la reunión!', tiempo: 45, sig: 'fin' },
          { id: 'coche', t: 'coche', moto: true, txt: 'Consigue un vehículo' },
          { t: 'ir', a: 'rampaT4', txt: 'Vuela hasta el aeropuerto', dice: '¡La rosa con ruedas, esa!' },
          { t: 'ir', a: 'atocha', txt: 'Vuelve a Atocha con la maleta', dice: '¡Me has salvado la reunión!' }] },
      { id: 'matadero', nombre: 'El salto del Manzanares', icon: '🌊', col: '#2e6fb7', at: 'matadero', quien: 'Un artista conceptual',
        intro: 'Quiere grabar «una metáfora sobre cruzar fronteras». Traducido: coge carrerilla y vuela con el coche en la rampa del puente.',
        premio: 200, likes: 600, enCoche: true, moto: true, pasos: [
          { t: 'coche', moto: true, txt: 'Consigue algo que corra' },
          { t: 'salto', min: 0.8, n: 1, a: 'ptePrincesa', txt: 'Salta en la rampa del puente, junto al río', dice: '¡Arte! ¡Puro arte!' }] },
      { id: 'ventas', nombre: 'Eslalon de San Isidro', icon: '🚧', col: '#d0352c', at: 'ventasCalle', quien: 'El de las obras',
        intro: 'Ha puesto conos por medio barrio y quiere saber si alguien es capaz de pasar por todos sin perder el ritmo. A contrarreloj.',
        premio: 150, likes: 220, enCoche: true, moto: true, ritmo: 115, pasos: [
          { t: 'coche', moto: true, txt: 'Súbete a algo con ruedas' },
          { t: 'ruta', txt: 'Pasa por todas las puertas', pts: [['ventas', 250, -160], ['ventas', 480, 60], ['ventas', 260, 330], ['ventas', -120, 380], ['ventas', -380, 120], ['ventas', -260, -180], 'ventasCalle'] }] },
      { id: 'derbi', nombre: 'Derbi en dos ruedas', icon: '🏍️', col: '#e07b26', at: 'bernabeuCalle', quien: 'Un vendedor de bufandas',
        intro: 'Tiene que plantarse en el otro estadio antes de que acabe el calentamiento. Solo se fía de las motos: «con el tráfico que hay…».',
        premio: 210, likes: 180, enCoche: true, moto: true, ritmo: 160, req: { formas: ['moto', 'motaza'], txt: 'Ven en moto' }, pasos: [
          { t: 'ir', a: 'metropolitano', txt: 'Llévalo al Estadio Metropolitano', dice: '¡Bufandas a cinco euros!' }] },
      { id: 'cuatrotorres', nombre: 'El maletín', icon: '💼', col: '#566577', at: 'cuatroTorres', quien: 'Un ejecutivo con mucha prisa',
        intro: '«Lleva este maletín a AZCA. No lo abras. No preguntes.» Te lo deja en la mano y se va hablando por dos móviles.',
        premio: 180, likes: 100, ritmo: 105, pasos: [
          { t: 'habla', quien: 'Tú, con el maletín', txt: 'Pesa poco y huele a tortilla. ¿Qué haces?', ops: [
            { txt: 'Llevarlo sin preguntar' },
            { txt: 'Abrirlo', likes: 250, dice: '¡Es el táper de su madre!' },
            { txt: 'Llevarlo a objetos perdidos', ir: 'perdidos', dice: 'Un ciudadano ejemplar.' }] },
          { t: 'ir', a: 'azca', txt: 'Entrega el maletín en AZCA', dice: 'Discreción absoluta. Gracias.', sig: 'fin' },
          { id: 'perdidos', t: 'ir', a: 'plazaCastilla', txt: 'Déjalo en Plaza de Castilla', dice: 'Aquí se queda, hasta que lo reclamen.', likes: 400, sinPremio: true }] },
      { id: 'azca', nombre: 'Afterwork', icon: '🍻', col: '#3f9b55', at: 'azca', quien: 'Tres oficinistas con el lanyard puesto',
        intro: 'Han salido a las siete y eso hay que celebrarlo. Recógelos por la zona y suéltalos en Malasaña. Con cariño, que llevan el portátil.',
        premio: 150, likes: 130, enCoche: true, ritmo: 105, req: { hechas: 3, txt: 'Completa antes 3 misiones' }, pasos: [
          { t: 'coche', txt: 'Consigue un coche (en moto no caben)' },
          { t: 'varios', txt: 'Recoge a los oficinistas', pts: [{ a: 'nuevosMinisterios', n: 'la de Finanzas' }, { a: 'bernabeuCalle', n: 'el de Sistemas' }, { a: 'cuatroCaminos', n: 'la becaria' }], dice: ['¡Por fin viernes!', 'Es martes, pero vale.', '¿Esto computa como team building?'] },
          { t: 'ir', a: 'malasana', txt: 'Suéltalos en Malasaña', dice: '¡La primera la pago yo!' }] },
      { id: 'colon', nombre: 'Concierto sin permiso', icon: '🎤', col: '#c8102e', at: ['colon', 0, -60], quien: 'Tu cuñado, DJ desde ayer',
        intro: 'Ha montado los altavoces debajo de la bandera y ha puesto su «sesión». Los vecinos ya han llamado. Te toca distraer a la policía.',
        premio: 230, likes: 400, req: { likes: 500, txt: 'Necesitas 500 seguidores' }, pasos: [{ t: 'huir', nivel: 2, txt: 'Atrae a la policía y dales esquinazo' }] },
      { id: 'lavapies', nombre: 'Menú del mundo', icon: '🍛', col: '#e0a020', at: 'lavapies', quien: 'La cocinera del bar de la plaza',
        intro: 'Le faltan tres cosas para el menú del día y cada una está en una punta de Madrid. La más gorda, en Mercamadrid.',
        premio: 240, likes: 160, enCoche: true, moto: true, ritmo: 135, pasos: [
          { t: 'coche', moto: true, txt: 'Consigue un vehículo' },
          { t: 'varios', txt: 'Reúne los ingredientes', pts: [{ a: 'mercamadrid', n: 'Pescado de Mercamadrid' }, { a: 'rastro', n: 'Especias del Rastro' }, { a: 'chueca', n: 'Pan de Chueca' }], dice: ['¡Fresquísimo!', 'Huele a gloria.', 'Recién hecho.'] },
          { t: 'ir', a: 'lavapies', txt: 'Vuelve a Lavapiés', dice: '¡Hoy se come de lujo!' }] },
      { id: 'latina', nombre: 'Domingo de cañas', icon: '🍺', col: '#d8a21f', at: 'latina', quien: 'Tu pandilla de siempre',
        intro: 'Ruta de cañas por La Latina. A pie, que luego hay que conducir. Cuatro bares, y a ver quién dice basta.',
        premio: 60, likes: 300, ritmo: 55, pasos: [
          { t: 'varios', pie: true, r: 40, txt: 'Pasa por los cuatro bares a pie', pts: [{ a: ['latina', -70, 60], n: 'Bar El Viajero' }, { a: ['latina', 80, -30], n: 'Casa Pepa' }, { a: ['latina', -110, -90], n: 'La Tasca' }, { a: ['latina', 120, 90], n: 'El Rincón' }], dice: ['¡Una y nos vamos!', 'Con su tapa.', '¡Otra ronda!', 'Esta es la buena.'] },
          { t: 'habla', quien: 'La pandilla', txt: '«¿La última en la Plaza Mayor?»', ops: [{ txt: 'Me retiro a tiempo', dice: 'Cobarde... pero sabio.' }, { txt: 'Venga, la última', ir: 'ultima', likes: 300 }] },
          { t: 'fin' },
          { id: 'ultima', t: 'ir', pie: true, a: ['plazaMayor', 20, 10], txt: 'A pie hasta la Plaza Mayor', dice: '¡Por Madrid!', tiempo: 75 }] },
      { id: 'aeropuerto', nombre: 'Despegue no autorizado', icon: '✈️', col: '#566577', at: ['aeropuerto', 0, -120], quien: 'Un controlador en su descanso',
        intro: 'Dice que nadie ha conseguido «despegar» en coche delante de la terminal. Hay una rampa en la recta de acceso. No mires a la torre.',
        premio: 220, likes: 700, enCoche: true, moto: true, req: { hechas: 5, txt: 'Completa antes 5 misiones' }, pasos: [
          { t: 'coche', moto: true, txt: 'Consigue algo rápido' },
          { t: 'salto', min: 0.9, n: 1, a: 'rampaT4', txt: 'Coge carrerilla y salta en la rampa', dice: '¡Torre, aquí utilitario, despegando!' }] },
      { id: 'ifema', nombre: 'Salón del tuneo', icon: '✨', col: '#c13584', at: 'ifema', quien: 'El organizador de la feria',
        intro: 'Le ha fallado el coche estrella del salón. Tráele un deportivo o un descapotable impecable, sin un rasguño, y te paga como a un expositor.',
        premio: 280, likes: 200, pasos: [
          { t: 'trae', formas: ['deportivo', 'descapotable'], hpMin: 85, a: 'ifema', txt: 'Trae un deportivo o descapotable sin golpes', sinCrono: true, dice: '¡Qué brillo! ¡Al stand principal!' }] },
      { id: 'vallecas', nombre: 'Fiestas del barrio', icon: '🎆', col: '#e23b3b', at: 'vallecas', quien: 'La comisión de fiestas',
        intro: 'El pirotécnico no ha venido y la traca es a las diez. Busca cajas de petardos y lanza tres cohetes de feria donde no molesten... mucho.',
        premio: 170, likes: 350, pasos: [{ t: 'cohete', n: 3, txt: 'Lanza 3 cohetes de feria' }] },
      { id: 'cajamagica', nombre: 'Torneo del barrio', icon: '🎾', col: '#3f9b55', at: 'cajaMagica', quien: 'El Rafa (el del bar, no el otro)',
        intro: 'Lleva invicto en la pista municipal desde 2009 y te reta delante de todo el club. Si le ganas, invita él.',
        premio: 200, likes: 400, pasos: [{ t: 'juego', k: 'tenis', rival: 'El Rafa del bar', dificultad: 2, txt: 'Gana el partido de tenis' }] },
      { id: 'm40', nombre: 'Vuelta a la M-40', icon: '🏎️', col: '#111827', at: 'vistalegre', quien: 'Los del Palacio Vistalegre',
        intro: 'Sesenta y tantos kilómetros de circunvalación contra el crono. Solo para quien ya domó la M-30.',
        premio: 700, likes: 900, enCoche: true, moto: true, ritmo: 215, req: { mision: 'm30', txt: 'Completa antes «Vuelta a la M-30»' }, pasos: [
          { t: 'coche', moto: true, txt: 'Súbete a lo más rápido que encuentres' },
          { t: 'ruta', cls: 0, lejos: true, txt: 'Da la vuelta a la M-40', pts: [[40.3700, -3.7550], [40.3530, -3.7250], [40.3520, -3.6850], [40.3640, -3.6480], [40.3850, -3.6280], [40.4120, -3.6100], [40.4400, -3.6050], [40.4620, -3.6250], [40.4850, -3.6450], [40.5000, -3.6800], [40.4950, -3.7200], [40.4900, -3.7600], [40.4600, -3.7850], [40.4250, -3.7950], [40.3950, -3.7850], [40.3750, -3.7650]] }] },
      { id: 'aluche', nombre: 'Tuppers de la abuela', icon: '🍲', col: '#b06a4c', at: 'aluche', quien: 'La señora Encarna',
        intro: 'Cocido para tres nietos, cada uno en una punta. Si se enfría, te lo dice a la cara. Y que no se derrame.',
        premio: 180, likes: 150, enCoche: true, ritmo: 120, fragil: { nombre: 'Caldo', fallo: 'El caldo va por el maletero', dice: ['¡El caldo!', '¡Que se sale!', '¡Ay, mi cocido!'] }, pasos: [
          { t: 'coche', txt: 'Consigue un coche' },
          { t: 'varios', txt: 'Reparte los tuppers', pts: [{ a: 'carabanchel', n: 'el Kevin' }, { a: 'usera', n: 'la Vane' }, { a: 'oporto', n: 'el Jonathan' }], dice: ['¿Lleva chorizo?', '¡Qué rico, yaya!', 'Dile que la llamo.'] }] },
      { id: 'atracciones', nombre: 'Montaña rusa casera', icon: '🎢', col: '#e23b3b', at: ['atracciones', 0, 60], quien: 'El feriante jubilado',
        intro: 'La montaña rusa está en revisión, pero él tiene una rampa y muchas ganas de ver volar algo. Dos saltos y te apunta en el cuadro de honor.',
        premio: 160, likes: 450, enCoche: true, moto: true, pasos: [
          { t: 'coche', moto: true, txt: 'Consigue un vehículo' },
          { t: 'salto', min: 0.6, n: 2, a: 'atracciones', txt: 'Haz dos saltos en la rampa del parque', dice: '¡Otra, otra!' }] },
      { id: 'zoo', nombre: 'Fuga de pingüinos', icon: '🐧', col: '#30343c', at: 'zoo', quien: 'Una cuidadora muy apurada',
        intro: 'Tres pingüinos han decidido conocer la Casa de Campo. Van despacio pero con determinación. Recógelos a pie, que se asustan con los coches.',
        premio: 120, likes: 380, ritmo: 55, pasos: [
          { t: 'varios', pie: true, r: 40, txt: 'Recoge a los pingüinos a pie', pts: [{ a: ['zoo', 130, 60], n: 'Pingu' }, { a: ['zoo', 220, -90], n: 'Manolo' }, { a: ['zoo', -120, 120], n: 'Sir Francis' }], dice: ['¡Cuac!', 'Ven aquí, bonito.', '¡El último!'] },
          { t: 'ir', pie: true, a: 'zoo', txt: 'Devuélvelos al zoo', dice: '¡Sanos y salvos!' }] },
      { id: 'hipodromo', nombre: 'Caballos de vapor', icon: '🐎', col: '#3f7d44', at: 'hipodromo', quien: 'Un mozo de cuadra con prisa',
        intro: '«Relámpago» tiene sesión de fotos en el Lago de la Casa de Campo y el remolque se ha averiado. Hace falta ranchera, todoterreno o furgoneta, y mano fina: se pone nervioso.',
        premio: 210, likes: 260, enCoche: true, ritmo: 130, req: { formas: ['pickup', 'todoterreno', 'furgo'], txt: 'Ven en ranchera, todoterreno o furgoneta' }, fragil: { nombre: 'Nervios', fallo: 'Relámpago se baja y se vuelve trotando', dice: ['¡Hiiiii!', '¡Sooo, bonito!', '¡Que cocea!'] }, pasos: [
          { t: 'ir', a: 'lago', txt: 'Lleva a Relámpago al Lago', dice: '¡Qué porte! ¡Qué crines!' }] },
      { id: 'pachanga', nombre: 'Pachanga de solteros contra casados', icon: '⚽', col: '#2b4f9a', at: ['bernabeu', 0, 170], quien: 'El capitán de los casados',
        intro: 'Les falta uno para la tanda de penaltis y tú pasabas por allí. Si marcas tres, pagan ellos las cañas.',
        premio: 150, likes: 300, pasos: [{ t: 'juego', k: 'futbol', rival: 'Los Solteros', dificultad: 2, txt: 'Marca al menos tres penaltis' }] }
    ]
  };

  /* ---------- Montaje ---------- */
  var MCOL = ['#3aa0d8', '#e23b3b', '#f2c230', '#7a4a2a', '#3f9b55', '#8a8f98', '#e07b26', '#d86a9c', '#1d4f91', '#7d5ba6'];
  // Estilo de los tejados: rascacielos en los distritos de negocios
  C.estilo = function (id, cd) {
    var z = (C.ALTOS[id] || []).map(function (a) { return { x: (a[1] - cd.lon0) * cd.kx * 3, y: -(a[0] - cd.lat0) * cd.ky * 3, r: a[2] * 3 }; });
    return function (wx, wy, nuc) {
      for (var i = 0; i < z.length; i++) { var d = Math.hypot(wx - z[i].x, wy - z[i].y); if (d < z[i].r && M.hash2(Math.floor(wx / 64), Math.floor(wy / 64), 9) < 1.15 - d / z[i].r) return 2; }
      if (nuc && (wx < nuc.x0 || wx > nuc.x1 || wy < nuc.y0 || wy > nuc.y1)) return 3;
      return (M.hash2(Math.floor(wx / 900), Math.floor(wy / 900), 3) < 0.25) ? 4 : 0;
    };
  };
  // Referencia a lugar → punto del mundo. 'clave' | ['clave', metrosEste, metrosNorte] | [lat, lon]
  C.ref = function (map, ciu, r) {
    var k = null, e = 0, n = 0, ll = null;
    if (typeof r === 'string') k = r; else if (r && typeof r[0] === 'string') { k = r[0]; e = r[1] || 0; n = r[2] || 0; } else ll = r;
    if (k) ll = ciu.L[k];
    if (!ll) { if (window.console) console.warn('Lugar desconocido: ' + JSON.stringify(r)); ll = ciu.L[typeof ciu.inicio === 'string' ? ciu.inicio : Object.keys(ciu.L)[0]]; }
    var p = map.LL(ll[0], ll[1]); return { x: p.x + e * 3, y: p.y - n * 3 };
  };
  // Punto junto al bordillo del tramo (lado derecho según la marcha), a «off» del eje
  function borde(map, c, ds, off, lado) {
    var e = c.e, s = M.clamp(c.s + ds, Math.min(30, e.len / 2), Math.max(e.len - 30, e.len / 2)), q = map.edgePos(e, s), sg = (lado || 1) * (e.oneway ? 1 : map.side);
    return { x: q.x - q.ty * off * sg, y: q.y + q.tx * off * sg, a: Math.atan2(q.ty, q.tx) + (sg < 0 && !e.oneway ? Math.PI : 0) };
  }
  M.poblar = function (map, ciu) {
    function ref(r) { return C.ref(map, ciu, r); }
    function walk(r) { var w = ref(r), p = map.snapWalk(w.x, w.y); map.clearAt(p); return p; }
    var i, sp = map.sprites;
    map.ciu = ciu; map.metro = []; map.talleres = []; map.deportes = []; map.petardos = []; map.rampas = []; map.etiquetas = []; map.heavies = null;
    // monumentos: sustituyen a la fuente genérica de su rotonda
    (ciu.spr || []).forEach(function (s) {
      var p = ref(s[1]);
      if (s[2]) for (i = sp.length - 1; i >= 0; i--) if (sp[i].isla && Math.hypot(sp[i].x - p.x, sp[i].y - p.y) < Math.max(150, sp[i].isla * 1.5)) { p.x = sp[i].x; p.y = sp[i].y; sp.splice(i, 1); }
      map.addSprite({ key: s[0], x: p.x, y: p.y, r: s[2] || 0, name: s[3], sc: s[4] || 1 }); map.clearAt(p);
      if (s[3]) map.etiquetas.push({ n: s[3], x: p.x, y: p.y, k: 1 });
    });
    // punto de partida
    var w0 = ref(ciu.inicio), c0 = map.calle(w0.x, w0.y, { maxW: 60, llano: 1, minLen: 300 }) || map.calle(w0.x, w0.y, { max: 2400, minLen: 200 }) || map.calle(w0.x, w0.y, { max: 2400 }), ini;
    if (c0) { var b0 = borde(map, c0, 0, c0.e.w + c0.e.sw * 0.5); ini = { x: b0.x, y: b0.y, a: b0.a, moto: borde(map, c0, -80, c0.e.w + 5), coche: borde(map, c0, 85, c0.e.w + 5) }; }
    else { var s0 = map.snapWalk(w0.x, w0.y); ini = { x: s0.x, y: s0.y, a: 0, moto: { x: s0.x - 40, y: s0.y + 30, a: 0 }, coche: { x: s0.x + 50, y: s0.y + 30, a: 0 } }; }
    map.inicio = ini; map.clearAt(ini);
    // metro: una selección repartida, con las estaciones que piden las misiones
    var fijos = [w0].concat((ciu.metroFijo || []).map(ref));
    map.spread(map.metroTodo, ciu.nMetro || 34, fijos).forEach(function (m, k) {
      var p = map.snapWalk(m.x, m.y), h = 0; for (i = 0; i < m.n.length; i++) h = (h * 31 + m.n.charCodeAt(i)) >>> 0;
      map.clearAt(p); map.addSprite({ key: 'metro', x: p.x, y: p.y + 6, r: 0, name: m.n, sc: 1.1 });
      map.metro.push({ n: m.n, x: p.x, y: p.y, col: MCOL[h % MCOL.length] });
    });
    // talleres: repartidos por calles de barrio
    var cand = [];
    map.edges.forEach(function (e) { if (e.cls >= 2 && e.cls <= 4 && !e.tun && !e.rb && e.len > 260 && (e.id % 3) === 0) { var q = map.edgePos(e, e.len / 2); cand.push({ x: q.x, y: q.y, e: e }); } });
    map.spread(cand, ciu.nTalleres || 9, [{ x: ini.x + 700, y: ini.y + 500 }]).forEach(function (t) { map.talleres.push({ x: t.x, y: t.y, r: t.e.w + 10 }); });
    // deporte
    (ciu.deportes || []).forEach(function (d) { var p = walk(d[2]); map.deportes.push({ k: d[0], n: d[1], x: p.x, y: p.y }); });
    // cajas de petardos en parques y plazas con nombre
    var zs = []; map.zones.forEach(function (z) { if (z && z.poi) zs.push(z); });
    map.spread(zs, 26, [ini]).forEach(function (z) { var p = map.snapWalk(z.x, z.y); if (map.walkAt(p.x, p.y)) map.petardos.push(p); });
    // rampas de salto, una por sentido
    (ciu.rampas || []).forEach(function (r) {
      var w = ref(r), c = map.calle(w.x, w.y, { llano: 1, max: 1500 }); if (!c) return;
      var e = c.e, s = M.clamp(c.s, Math.min(150, e.len / 2), Math.max(e.len - 150, e.len / 2)), q = map.edgePos(e, s), a = Math.atan2(q.ty, q.tx);
      function pon(off, ang, ancho, ds) { var q2 = map.edgePos(e, M.clamp(s + ds, 20, e.len - 20)), h = { k: 'rampa', x: q2.x - q2.ty * off, y: q2.y + q2.tx * off, a: ang, w: ancho }; map.addHaz(h); map.rampas.push(h); }
      if (e.oneway) pon(0, a, e.w * 2 - 10, 0);
      else { pon(e.w / 2 * map.side, a, e.w - 8, 0); pon(-e.w / 2 * map.side, a + Math.PI, e.w - 8, Math.min(120, e.len / 4)); }
    });
    // los heavies
    if (ciu.heavies) { var wh = ref(ciu.heavies), ph = map.acera(wh.x, wh.y) || map.snapWalk(wh.x, wh.y); map.heavies = [ph, { x: ph.x + 20, y: ph.y + 5 }]; map.clearAt(ph); }
    // rótulos del mapa grande: monumentos y barrios repartidos
    map.spread(map.barrios, 16, [ini]).forEach(function (b) { map.etiquetas.push({ n: b.n, x: b.x, y: b.y }); });
    map.bucket();
    return map;
  };
})();
