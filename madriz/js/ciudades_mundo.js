'use strict';
/* Contenido de Nueva York, París, Londres, Roma y Tokio: lugares, monumentos, deporte, rampas y misiones.
   Las coordenadas son reales (WGS84); el motor las ajusta a la calle o acera más cercana.
   Referencia a lugar: 'clave' de L | ['clave', metrosAlEste, metrosAlNorte] | [lat, lon]. */
(function () {
  var C = M.CIU = M.CIU || {};

  /* ============================== NUEVA YORK ============================== */
  C.nuevayork = {
    nombre: 'Nueva York', pais: 'EE. UU.', icono: '🗽', lema: 'La Gran Manzana, a mordiscos',
    metro: 'Subway', taller: "Big Manny's Garage",
    tallerDice: ['«Esto te lo dejo niquelao, como dicen en tu pueblo. Lo he aprendido de un primo de Lugo.»', '«Tu coche está perfecto, my friend. ¿Un cambio de color, por si las moscas?»'],
    socavon: ['¡Este bache sale en las películas!', '¡Aquí hasta los socavones son rascacielos, pero para abajo!', '¡Humea y todo, como en el cine!'],
    inicio: 'duffy',
    L: {
      duffy: [40.7590, -73.9850], timessq: [40.7575, -73.9858], empire: [40.7484, -73.9857], chrysler: [40.7516, -73.9755], central: [40.75161, -73.97805],
      flatiron: [40.7411, -73.9897], washsq: [40.7308, -73.9973], onewtc: [40.7127, -74.0134], wallst: [40.7069, -74.0113], toro: [40.7056, -74.0134],
      battery: [40.7033, -74.0170], ayto: [40.7128, -74.0060], chinatown: [40.71593, -73.99737], italia: [40.7191, -73.9973], soho: [40.7233, -74.0030],
      chelsea: [40.74222, -74.00623], colon: [40.7681, -73.9819], plaza: [40.7644, -73.9733], bethesda: [40.7740, -73.9708], aguja: [40.7796, -73.9654],
      met: [40.7794, -73.9632], historia: [40.7807, -73.9727], lincoln: [40.7725, -73.9835], rockefeller: [40.75843, -73.97889], bryant: [40.75298, -73.98365],
      herald: [40.7498, -73.9877], penn: [40.7505, -73.9934], union: [40.7359, -73.9911], tompkins: [40.7265, -73.9815], onu: [40.7527, -73.9690], west4: [40.7310, -74.0008],
      pier40: [40.7290, -74.0113], tenisCP: [40.7903, -73.9613], pradera: [40.7915, -73.9600], seaport: [40.70618, -74.00324], dakota: [40.7763, -73.9760],
      cpw86: [40.7857, -73.9690], cpw96: [40.7912, -73.9650], douglass: [40.8005, -73.9580], lenox: [40.7985, -73.9523], cp110: [40.7967, -73.9493], q96: [40.7881, -73.9556],
      q86: [40.78132, -73.96058], q72: [40.77278, -73.96679], cps6: [40.7659, -73.9765], cpw79: [40.7810, -73.9725], cpw103: [40.79608, -73.96148], q103: [40.7926, -73.9523],
      q79: [40.77678, -73.96388], q65: [40.7682, -73.9700], rChelsea: [40.7518, -74.0013], rBattery: [40.7027, -74.0140], rEste: [40.71944, -73.9774],
      rNorte: [40.7975, -73.9510], rPark: [40.75691, -73.9743], mTimes: [40.7556, -73.9858], mWall: [40.7067, -74.0092], m81: [40.7818, -73.9719],
      flatironV: [40.74107, -73.98995], colonV: [40.76841, -73.9819], lincolnV: [40.77214, -73.98265], unionV: [40.73659, -73.99089], mWallV: [40.70716, -74.00734]
    },
    spr: [
      ['empire', 'empire', 0, 'Empire State', 1.25], ['chrysler', 'chrysler', 0, 'Edificio Chrysler', 1.15], ['onewtc', 'onewtc', 0, 'One World Trade Center', 1.3],
      ['flatiron', 'flatiron', 0, 'Flatiron', 1], ['arcoNY', 'washsq', 22, 'Arco de Washington Square', 1], ['angel', 'bethesda', 8, 'El ángel de Bethesda', 1],
      ['obelisco', 'aguja', 10, 'La Aguja de Cleopatra', 0.9], ['obelisco', 'colon', 14, 'Columbus Circle', 1], ['fuente', 'lincoln', 18, 'La fuente del Lincoln Center', 1],
      ['ecuestre', 'plaza', 9, 'El jinete dorado', 1], ['ecuestre', 'union', 9, 'El jinete de Union Square', 1], ['fuentePeq', 'ayto', 12, 'La fuente del City Hall', 1]
    ],
    deportes: [
      ['basket', 'La Jaula de la calle 4', 'west4'], ['basket', 'Cancha de Tompkins Square', 'tompkins'], ['tenis', 'Pistas de Central Park', 'tenisCP'],
      ['futbol', 'Campo del muelle 40', 'pier40'], ['futbol', 'La pradera norte', 'pradera']
    ],
    rampas: ['rChelsea', 'rBattery', 'rEste', 'rNorte', 'rPark'],
    metroFijo: ['mTimes', 'mWall', 'm81'],
    mis: [
      { id: 'taxi', nombre: 'Taxista por un día', icon: '🚕', col: '#f4b400', at: 'timessq', quien: 'Un taxista con sueño atrasado',
        intro: '«Brother, cúbreme el turno, que no duermo desde el martes.» Te da la gorra y tres clientes apuntados en una servilleta. Hace falta un taxi, o una berlina que dé el pego.',
        premio: 180, likes: 160, enCoche: true, ritmo: 115, req: { formas: ['taxi', 'berlina'], txt: 'Ven en taxi o en berlina' }, pasos: [
          { t: 'varios', txt: 'Recoge a los clientes', pts: [{ a: 'rockefeller', n: 'la del abrigo' }, { a: 'central', n: 'el del maletín' }, { a: 'bryant', n: 'el turista perdido' }], dice: ['¡Siga a ese coche! Es broma.', 'Al centro, y sin radio.', 'Is this Brooklyn? ¿No?'] },
          { t: 'habla', quien: 'Los tres clientes, a la vez', txt: '«¿Por dónde nos llevas?»', ops: [
            { txt: 'Por lo más corto', ir: 'directo' },
            { txt: 'Tour por Broadway, comentado', likes: 300, dice: 'A la derecha, un teatro. A la izquierda, otro teatro.' }] },
          { t: 'ruta', r: 85, txt: 'Paséalos Broadway abajo', pts: ['timessq', 'herald', 'flatironV'] },
          { id: 'directo', t: 'ir', a: 'unionV', txt: 'Déjalos en Union Square', dice: '¡Cinco estrellas, y eso que no eres taxista!' }] },
      { id: 'selfis', nombre: 'Postureo en la Gran Manzana', icon: '📸', col: '#c13584', at: 'bryant', quien: 'Tu yo influencer, con jet lag',
        intro: 'Tu madre no se cree que estés en Nueva York. Hazte el selfi A PIE en cinco sitios de película, en el orden que quieras.',
        premio: 50, likes: 700, ritmo: 58, pasos: [
          { t: 'varios', pie: true, foto: true, r: 46, txt: 'Hazte el selfi a pie', pts: [{ a: 'duffy', n: 'Times Square' }, { a: 'rockefeller', n: 'Rockefeller Center' }, { a: 'central', n: 'Grand Central' }, { a: 'empire', n: 'el Empire State' }, { a: 'herald', n: 'Herald Square' }], dice: ['¡Patataaa!', '#DeVallecasAlMundo', 'Mamá, que sí, que es de verdad.', '¡Otra, que ha salido un taxi delante!', 'Sin filtros. Bueno, uno.'] }] },
      { id: 'pizza', nombre: 'Pizza con piña', icon: '🍕', col: '#e2572b', at: 'italia', quien: 'Un pizzero al borde del llanto',
        intro: 'Un cliente del Upper West Side ha pedido una familiar con piña. Al pizzero le duele en el alma, pero el alquiler es el alquiler. Que llegue plana: cada golpe descoloca la piña.',
        premio: 170, likes: 150, enCoche: true, moto: true, ritmo: 120, fragil: { nombre: 'Pizza', fallo: 'La pizza ha llegado hecha un calzone', dice: ['¡La piña!', '¡Que se pega a la tapa!', '¡Mamma mia, con cuidado!'] }, pasos: [
          { t: 'coche', moto: true, txt: 'Consigue un vehículo' },
          { t: 'ir', a: 'dakota', txt: 'Entrégala en la calle 72', dice: '¿Y la piña? Ah, sí, debajo del queso.' }] },
      { id: 'castanas', nombre: 'Castañas sin licencia', icon: '🌰', col: '#27ae60', at: 'plaza', quien: 'Tu primo, castañero itinerante',
        intro: 'Ha plantado el bidón de las castañas a la puerta de Central Park. Licencia no tiene; labia, toda. Ya vienen los del uniforme: que te sigan a ti.',
        premio: 250, likes: 300, pasos: [
          { t: 'huir', nivel: 3, txt: 'Dales esquinazo hasta que se apaguen las sirenas' }] },
      { id: 'cpark', nombre: 'Vuelta a Central Park', icon: '🏁', col: '#111827', at: 'colonV', quien: 'Los repartidores de la rotonda',
        intro: 'Dicen que nadie rodea el parque entero en menos de lo que dura un semáforo de la Quinta Avenida. Exageran, pero poco.',
        premio: 300, likes: 350, enCoche: true, moto: true, ritmo: 150, pasos: [
          { t: 'coche', moto: true, txt: 'Súbete a algo con motor' },
          { t: 'ruta', r: 90, txt: 'Rodea Central Park', pts: ['dakota', 'cpw79', 'cpw86', 'cpw96', 'cpw103', 'douglass', 'lenox', 'cp110', 'q103', 'q96', 'q86', 'q79', 'q72', 'q65', 'plaza', 'cps6', 'colonV'] }] },
      { id: 'jaula', nombre: 'La Jaula', icon: '🏀', col: '#e07b26', at: [40.73114, -73.99952], quien: 'El rey de la cancha de la calle 4',
        intro: 'Aquí se juega entre rejas y con público. Te ha visto la camiseta del equipo de tu barrio y se ha reído. Eso no se le hace a uno de Carabanchel.',
        premio: 200, likes: 400, pasos: [
          { t: 'juego', k: 'basket', rival: 'Los de la Jaula', dificultad: 2, txt: 'Gana el concurso de triples' }] },
      { id: 'toma47', nombre: 'Toma 47', icon: '🎬', col: '#2e6fb7', at: 'chelsea', quien: 'Una directora de cine con megáfono',
        intro: 'Rueda una persecución y el especialista se ha ido a por un bagel hace dos horas. Coge carrerilla y salta en la rampa que hay junto a la Décima Avenida.',
        premio: 220, likes: 600, enCoche: true, moto: true, pasos: [
          { t: 'coche', moto: true, txt: 'Consigue algo que corra' },
          { t: 'salto', min: 0.8, n: 1, a: 'rChelsea', txt: 'Salta en la rampa junto a la Décima Avenida', dice: '¡Corten! ¡Buenísima!' }] },
      { id: 'taper', nombre: 'El táper del bróker', icon: '🥡', col: '#1f8a8a', at: 'mWallV', quien: 'Un bróker de Móstoles con tres pantallas',
        intro: 'Se ha dejado en casa, junto al museo de la calle 81, el táper de lentejas de su madre. Sin lentejas no cierra la operación del siglo.',
        premio: 260, likes: 200, ritmo: 150, pasos: [
          { t: 'habla', quien: 'El bróker', txt: '«¿Cómo piensas subir hasta la 81?»', ops: [
            { txt: 'En coche, pisándole', ir: 'coche' },
            { txt: 'En metro, como los de aquí', dice: 'Línea azul. O naranja. Una de esas.' }] },
          { t: 'metro', est: 'm81', txt: 'Baja al metro y viaja a la calle 81', tiempo: 75 },
          { t: 'ir', pie: true, a: ['m81', -30, 40], txt: 'Recoge el táper en el portal', dice: '¡Aún están calientes!', tiempo: 30 },
          { t: 'metro', est: 'mWall', txt: 'Vuelve en metro a Wall Street', tiempo: 65 },
          { t: 'ir', a: 'mWallV', txt: 'Entrégale las lentejas', dice: '¡Compro, compro, compro!', tiempo: 25, sig: 'fin' },
          { id: 'coche', t: 'coche', moto: true, txt: 'Consigue un vehículo' },
          { t: 'ir', a: 'historia', txt: 'Sube hasta la calle 81', dice: '¡Aún están calientes!' },
          { t: 'ir', a: 'mWallV', txt: 'Vuelve a Wall Street con el táper', dice: '¡Compro, compro, compro!' }] },
      { id: 'julio', nombre: 'Cuatro de julio en febrero', icon: '🎆', col: '#e23b3b', at: [40.72558, -73.98084], quien: 'Los vecinos del East Village',
        intro: 'Se han equivocado de mes al pedir los fuegos y ya no los devuelven. Busca cajas de petardos y lanza tres cohetes de feria. Tú, que tienes fama.',
        premio: 170, likes: 350, req: { likes: 500, txt: 'Necesitas 500 seguidores' }, pasos: [
          { t: 'cohete', n: 3, txt: 'Lanza 3 cohetes de feria' }] },
      { id: 'boda', nombre: 'Boda sin limusina', icon: '💍', col: '#7d5ba6', at: 'lincolnV', quien: 'Una wedding planner hiperventilando',
        intro: 'La limusina de los novios no ha aparecido y la ceremonia empieza ya. Tráele una limusina o un descapotable sin un rasguño y te paga como a un invitado rico.',
        premio: 280, likes: 200, pasos: [
          { t: 'trae', formas: ['limusina', 'descapotable'], hpMin: 85, a: 'lincolnV', txt: 'Trae una limusina o un descapotable sin golpes', sinCrono: true, dice: '¡Divina! ¡Que salgan los novios!' }] },
      { id: 'maletin', nombre: 'El tiburón de Wall Street (de Móstoles)', icon: '💼', col: '#566577', at: 'toro', quien: 'Un ejecutivo que habla por dos móviles',
        intro: '«Lleva este maletín al edificio de las banderas. No lo abras. No preguntes.» Te lo deja en la mano junto al toro de bronce y desaparece.',
        premio: 180, likes: 100, ritmo: 110, pasos: [
          { t: 'habla', quien: 'Tú, con el maletín', txt: 'Pesa poco y huele a calamares. ¿Qué haces?', ops: [
            { txt: 'Llevarlo sin preguntar' },
            { txt: 'Abrirlo', likes: 250, dice: '¡Un bocata de calamares envuelto en papel de plata!' },
            { txt: 'Venderlo en Chinatown', ir: 'vender', dice: 'Negocios son negocios.' }] },
          { t: 'ir', a: 'onu', txt: 'Entrégalo junto a las banderas', dice: 'Discreción absoluta. Gracias.', sig: 'fin' },
          { id: 'vender', t: 'ir', a: 'chinatown', txt: 'Llévalo a Chinatown', sinCrono: true },
          { t: 'habla', quien: 'Una tendera con mucha vista', txt: '«¿Maletín con bocadillo dentro? Te doy 90. Última oferta.»', ops: [
            { txt: 'Trato hecho', premio: 90, dice: 'El bocadillo me lo quedo yo.' },
            { txt: 'Mejor lo devuelvo', likes: 200, dice: 'Honrado y tonto. Me caes bien.' }] }] },
      { id: 'fdr', nombre: 'Carrera del East River', icon: '🏎️', col: '#111827', at: 'seaport', quien: 'Los del muelle viejo',
        intro: 'La autopista que bordea el río, desde la punta de la isla hasta el puente de la calle 59, contra el crono. Solo para quien ya ha domado la vuelta al parque.',
        premio: 450, likes: 600, enCoche: true, moto: true, ritmo: 205, req: { mision: 'cpark', txt: 'Completa antes «Vuelta a Central Park»' }, pasos: [
          { t: 'coche', moto: true, txt: 'Súbete a lo más rápido que encuentres' },
          { t: 'ruta', cls: 0, r: 95, txt: 'Sube por la autopista del East River', pts: [[40.70355, -74.00704], [40.70614, -74.00294], [40.7085, -73.9986], [40.7099, -73.9899], [40.71157, -73.97847], [40.7186, -73.97491], [40.7263, -73.97201], [40.73349, -73.97434], [40.7410, -73.97258], [40.74818, -73.96786], [40.7546, -73.9623], [40.76041, -73.95681]] }] }
    ]
  };

  /* ============================== PARÍS ============================== */
  C.paris = {
    nombre: 'París', pais: 'Francia', icono: '🥐', lema: 'La ciudad de la luz... de cruce',
    metro: 'Métro', taller: 'Garage Chez Manolo',
    tallerDice: ['«Oh là là... Esto te lo arreglo antes de que se enfríe el café.»', '«Impecable, mon ami. ¿Un cambio de color, por discreción?»'],
    socavon: ['¡Oh là là, qué boquete!', '¡Por aquí se baja a las catacumbas!', '¡Esto con adoquines no pasaba!'],
    inicio: 'ville',
    L: {
      ville: [48.8565, 2.3515], notredame: [48.8530, 2.3499], parvis: [48.8534, 2.3483], louvre: [48.8611, 2.3359], muelle: [48.8597, 2.3352], patio: [48.8606, 2.3357],
      eiffel: [48.8584, 2.2945], marte: [48.8547, 2.2973], trocadero: [48.86279, 2.28757], arco: [48.8738, 2.2950], friedland: [48.87418, 2.2991], concorde: [48.8656, 2.3212],
      campos: [48.86872, 2.30961], opera: [48.87149, 2.33109], sacre: [48.8867, 2.3431], tertre: [48.88345, 2.33972], pigalle: [48.8822, 2.3373], bastilla: [48.8532, 2.3692],
      republica: [48.86724, 2.36356], panteon: [48.8462, 2.3464], luxemburgo: [48.8469, 2.3372], guynemer: [48.8455, 2.3318], invalidos: [48.8566, 2.3125],
      vauban: [48.8538, 2.3123], explanada: [48.8600, 2.3130], pompidou: [48.8604, 2.35305], vosgos: [48.8556, 2.3655], lyon: [48.8443, 2.3740], bercy: [48.8393, 2.3778],
      canal: [48.87109, 2.36606], pontneuf: [48.8570, 2.3413], latino: [48.8533, 2.34341], marais: [48.8590, 2.3590], madeleine: [48.8699, 2.32517], vendome: [48.8675, 2.3294],
      tullerias: [48.8635, 2.3275], maillot: [48.87766, 2.28325], cancha: [48.8822, 2.3365], tenis: [48.8455, 2.3345], rCanal: [48.8720, 2.3659], rSena: [48.8593, 2.3375],
      rMarte: [48.8534, 2.30416], rMontmartre: [48.8830, 2.3440], rBastilla: [48.85112, 2.36739], mAbbesses: [48.8848, 2.3386], mBir: [48.8539, 2.2894],
      mChatelet: [48.8588, 2.3474], vosgosV: [48.85507, 2.3653], bastillaV: [48.8531, 2.36967], pension: [48.8841, 2.3391]
    },
    spr: [
      ['eiffel', 'eiffel', 30, 'Torre Eiffel', 1.3], ['arcoTriunfo', 'arco', 30, 'Arco del Triunfo', 1], ['notreDame', 'notredame', 0, 'Notre-Dame', 1],
      ['sacre', 'sacre', 0, 'Sacré-Cœur', 1], ['piramide', 'louvre', 26, 'La pirámide del Louvre', 1], ['obelisco', 'concorde', 14, 'El obelisco de la Concordia', 1.1],
      ['fuentePeq', ['concorde', 0, 70], 14, null, 1], ['fuentePeq', ['concorde', 0, -70], 14, null, 1], ['panteon', 'panteon', 0, 'El Panteón', 0.9],
      ['obelisco', 'bastilla', 14, 'La columna de la Bastilla', 1], ['obelisco', 'vendome', 12, 'La columna Vendôme', 0.9],
      ['ecuestre', 'pontneuf', 9, 'El jinete del Pont Neuf', 1], ['ecuestre', 'vosgos', 9, 'El jinete de los Vosgos', 1],
      ['noria', 'tullerias', 14, 'La noria de las Tullerías', 1]
    ],
    deportes: [
      ['futbol', 'El Campo de Marte', 'marte'], ['basket', 'La cancha de colores de Pigalle', 'cancha'], ['tenis', 'Pistas del Luxemburgo', 'tenis'],
      ['basket', 'El pabellón de Bercy', 'bercy'], ['futbol', 'La explanada de los Inválidos', 'explanada']
    ],
    rampas: ['rCanal', 'rSena', 'rMarte', 'rMontmartre', 'rBastilla'],
    metroFijo: ['mAbbesses', 'mBir', 'mChatelet'],
    mis: [
      { id: 'baguettes', nombre: 'Baguette bajo el sobaco', icon: '🥖', col: '#e2572b', at: 'marais', quien: 'Una panadera con mucho carácter',
        intro: 'Tres baguettes recién salidas del horno para tres clientes de toda la vida. La norma es sagrada: se llevan bajo el brazo y llegan crujientes. A pie o en lo que pilles.',
        premio: 90, likes: 100, ritmo: 105, pasos: [
          { t: 'varios', txt: 'Reparte las baguettes', pts: [{ a: 'vosgosV', n: 'Place des Vosges' }, { a: 'republica', n: 'République' }, { a: 'pompidou', n: 'Beaubourg' }], dice: ['¡Crujiente, como debe ser!', '¿Y el pico? ¡Te lo has comido!', 'Merci, madrileño.'] }] },
      { id: 'selfis', nombre: 'Postureo con boina', icon: '📸', col: '#c13584', at: 'pontneuf', quien: 'Tu yo influencer, versión bohemia',
        intro: 'Te has comprado una boina y hay que amortizarla. Selfi A PIE en cinco postales de París, en el orden que quieras.',
        premio: 50, likes: 700, ritmo: 58, pasos: [
          { t: 'varios', pie: true, foto: true, r: 46, txt: 'Hazte el selfi a pie', pts: [{ a: 'patio', n: 'la pirámide del Louvre' }, { a: ['pontneuf', 0, -40], n: 'el Pont Neuf' }, { a: 'parvis', n: 'Notre-Dame' }, { a: 'ville', n: 'el Ayuntamiento' }, { a: 'pompidou', n: 'el Pompidou' }], dice: ['¡Patataaa! Digo, ¡fromaaage!', '#ParísMeMata', 'La boina, ladeada. Así.', '¡Otra, que ha pasado una paloma!', 'Très chic, oye.'] }] },
      { id: 'gioconda', nombre: 'La Gioconda de mi cuñado', icon: '🖼️', col: '#a8392b', at: 'tertre', quien: 'Un pintor de Montmartre, con bigote fino',
        intro: 'Ha pintado «una Gioconda mejorada» (con gafas de sol) y quiere colgarla donde merece. Llévale al Louvre con el cuadro: el óleo está fresco y cada golpe es un borrón.',
        premio: 160, likes: 200, enCoche: true, ritmo: 110, fragil: { nombre: 'Óleo', fallo: 'La Gioconda ya es arte abstracto', dice: ['¡La sonrisa!', '¡Que se corre el óleo!', '¡Mon Dieu, las gafas!'] }, pasos: [
          { t: 'coche', txt: 'Consigue un coche (en moto el cuadro hace de vela)' },
          { t: 'ir', a: 'muelle', txt: 'Lleva el cuadro al muelle del Louvre', dice: 'Ahí está. Mi sitio.' },
          { t: 'habla', quien: 'El vigilante del museo', txt: '«Monsieur, aquí no se cuelga nada sin cita previa.»', ops: [
            { txt: 'Dejarlo en la tienda de recuerdos', premio: 80, dice: 'Se venderá como churros.' },
            { txt: 'Colgarlo en la verja y subirlo a redes', likes: 500, dice: '¡Arte urbano!' },
            { txt: 'Intentar colarlo en la sala', heat: 60, likes: 300, dice: '¡Alarma en la sala 6!' }] }] },
      { id: 'churros', nombre: 'Churros en el Trocadero', icon: '🥨', col: '#27ae60', at: 'trocadero', quien: 'Tu tía Puri, churrera ambulante',
        intro: 'Ha montado el puesto con vistas a la torre. El chocolate vuela, pero la licencia no existe. Llegan los gendarmes: llévate la atención contigo.',
        premio: 250, likes: 300, pasos: [
          { t: 'huir', nivel: 3, txt: 'Dales esquinazo hasta que se apaguen las sirenas' }] },
      { id: 'estrella', nombre: 'La rotonda de la Estrella', icon: '⭐', col: '#3aa0d8', at: 'friedland', quien: 'Un taxista parisino con media sonrisa',
        intro: 'Doce avenidas, ningún carril pintado y todo el mundo pitando. Dice que ningún extranjero aguanta tres vueltas al Arco. No conoce la glorieta de Cuatro Caminos.',
        premio: 120, likes: 300, enCoche: true, moto: true, ritmo: 85, pasos: [
          { t: 'coche', moto: true, txt: 'Súbete a algo con claxon' },
          { t: 'ruta', r: 75, txt: 'Da tres vueltas al Arco del Triunfo', pts: [[48.87359, 2.29416], [48.87325, 2.29553], [48.87424, 2.29567], [48.8741, 2.29425], [48.87359, 2.29416], [48.87325, 2.29553], [48.87424, 2.29567], [48.8741, 2.29425], [48.87359, 2.29416], [48.87325, 2.29553], [48.87424, 2.29567], [48.8741, 2.29425]] }] },
      { id: 'periph', nombre: 'Vuelta al Periférico', icon: '🏎️', col: '#111827', at: 'maillot', quien: 'Los moteros de la Porte Maillot',
        intro: 'Treinta y cinco kilómetros de circunvalación contra el crono. Solo para quien ya sobrevivió a la rotonda de la Estrella.',
        premio: 600, likes: 800, enCoche: true, moto: true, ritmo: 210, req: { mision: 'estrella', txt: 'Completa antes «La rotonda de la Estrella»' }, pasos: [
          { t: 'coche', moto: true, txt: 'Súbete a lo más rápido que encuentres' },
          { t: 'ruta', cls: 0, r: 95, txt: 'Da la vuelta al Periférico', pts: [[48.88604, 2.28865], [48.89149, 2.30062], [48.89672, 2.31078], [48.90054, 2.3284], [48.90089, 2.3440], [48.90076, 2.3595], [48.90065, 2.3700], [48.9004, 2.3858], [48.8890, 2.39631], [48.8771, 2.40901], [48.8641, 2.41329], [48.8537, 2.41399], [48.8471, 2.41447], [48.83449, 2.41031], [48.82733, 2.39118], [48.81919, 2.37171], [48.81636, 2.3597], [48.8165, 2.3441], [48.82029, 2.32489], [48.82488, 2.30419], [48.82928, 2.28818], [48.83396, 2.27696], [48.83731, 2.25542], [48.84821, 2.25352], [48.86099, 2.26403], [48.87179, 2.27373], [48.87839, 2.28094]] }] },
      { id: 'tierra', nombre: 'Tierra batida de barrio', icon: '🎾', col: '#3f9b55', at: 'guynemer', quien: 'Monsieur Dupont, campeón del jardín',
        intro: 'Juega cada mañana en las pistas del Luxemburgo con pantalón largo y raqueta de madera. Dice que el tenis lo inventaron ellos. Tú vienes de tierra de campeones.',
        premio: 200, likes: 400, pasos: [
          { t: 'juego', k: 'tenis', rival: 'Monsieur Dupont', dificultad: 2, txt: 'Gana el partido de tenis' }] },
      { id: 'salto', nombre: 'El salto del canal', icon: '🌊', col: '#2e6fb7', at: 'canal', quien: 'Un cineasta de la nueva ola',
        intro: 'Quiere rodar «el vacío existencial del hombre moderno». Traducido: coge carrerilla junto al canal Saint-Martin y salta en la rampa. En blanco y negro queda precioso.',
        premio: 200, likes: 600, enCoche: true, moto: true, pasos: [
          { t: 'coche', moto: true, txt: 'Consigue algo que corra' },
          { t: 'salto', min: 0.8, n: 1, a: 'rCanal', txt: 'Salta en la rampa del canal Saint-Martin', dice: '¡Formidable! ¡Qué angustia tan bella!' }] },
      { id: 'anillo', nombre: 'El anillo de pedida', icon: '💍', col: '#d86a9c', at: 'mBir', quien: 'Un novio pálido, de rodillas antes de tiempo',
        intro: 'Va a pedir matrimonio al pie de la torre y se ha dejado el anillo en la pensión de Montmartre. Ella vuelve del baño en nada.',
        premio: 260, likes: 250, ritmo: 150, pasos: [
          { t: 'habla', quien: 'El novio', txt: '«¿Cómo vas a subir hasta Montmartre?»', ops: [
            { txt: 'En coche, pisándole', ir: 'coche' },
            { txt: 'En metro, que no hay atasco', dice: 'Bájate en Abbesses. ¡Y corre!' }] },
          { t: 'metro', est: 'mAbbesses', txt: 'Baja al metro y viaja a Abbesses', tiempo: 75 },
          { t: 'ir', pie: true, a: 'pension', txt: 'Recoge el anillo en la pensión', dice: '¡En la mesilla, como dijo!', tiempo: 30 },
          { t: 'metro', est: 'mBir', txt: 'Vuelve en metro a la torre', tiempo: 65 },
          { t: 'ir', a: 'mBir', txt: 'Dale el anillo al novio', dice: '¡Ha dicho que oui!', tiempo: 25, sig: 'fin' },
          { id: 'coche', t: 'coche', moto: true, txt: 'Consigue un vehículo' },
          { t: 'ir', a: 'pigalle', txt: 'Sube a Montmartre a por el anillo', dice: '¡En la mesilla, como dijo!' },
          { t: 'ir', a: 'mBir', txt: 'Vuelve a la torre con el anillo', dice: '¡Ha dicho que oui!' }] },
      { id: 'catorce', nombre: 'Catorce de julio, más o menos', icon: '🎆', col: '#e23b3b', at: 'vauban', quien: 'El comité de fiestas del distrito',
        intro: 'El pirotécnico está de huelga (qué raro) y el público ya ha traído las sillas. Busca cajas de petardos y lanza tres cohetes de feria.',
        premio: 170, likes: 350, req: { likes: 500, txt: 'Necesitas 500 seguidores' }, pasos: [
          { t: 'cohete', n: 3, txt: 'Lanza 3 cohetes de feria' }] },
      { id: 'rodaje', nombre: 'Un descapotable para la peli', icon: '🎬', col: '#7d5ba6', at: 'campos', quien: 'Una productora con pinganillo',
        intro: 'Ruedan una comedia romántica en los Campos Elíseos y el coche de la protagonista ha pinchado. Tráele un descapotable o un deportivo impecable.',
        premio: 280, likes: 200, pasos: [
          { t: 'trae', formas: ['descapotable', 'deportivo'], hpMin: 85, a: 'campos', txt: 'Trae un descapotable o un deportivo sin golpes', sinCrono: true, dice: '¡Magnifique! ¡Motor y acción!' }] },
      { id: 'mimos', nombre: 'Mimos en huelga', icon: '🤐', col: '#30343c', at: 'opera', quien: 'Un mimo que te hace señas',
        intro: 'Por lo que entiendes, sus compañeros han dejado de fingir que están atrapados en una caja y quieren ir a la manifestación. Recógelos. Todo esto te lo ha contado sin abrir la boca.',
        premio: 170, likes: 220, enCoche: true, ritmo: 105, pasos: [
          { t: 'coche', txt: 'Consigue un coche (en moto no caben los cuatro)' },
          { t: 'varios', txt: 'Recoge a los mimos', pts: [{ a: 'madeleine', n: 'el de la cuerda invisible' }, { a: 'vendome', n: 'la del paraguas invisible' }, { a: 'latino', n: 'el de la pared invisible' }], dice: ['(Te da las gracias por señas)', '(Finge abrocharse el cinturón)', '(Aplaude sin hacer ruido)'] },
          { t: 'habla', quien: 'Los cuatro mimos', txt: '(Por señas) «¿Bastilla o República?»', ops: [
            { txt: 'A la Bastilla', ir: 'bast' },
            { txt: 'A República', dice: '(Pulgar arriba, los cuatro)' }] },
          { t: 'ir', a: 'republica', txt: 'Déjalos en la plaza de la República', dice: '(Gritan en silencio. Impresiona.)', sig: 'fin' },
          { id: 'bast', t: 'ir', a: 'bastillaV', txt: 'Déjalos en la Bastilla', dice: '(Toman la plaza de puntillas)' }] }
    ]
  };

  /* ============================== LONDRES ============================== */
  C.londres = {
    nombre: 'Londres', pais: 'Reino Unido', icono: '💂', lema: 'Por la izquierda y sin paraguas',
    metro: 'Underground', taller: "Uncle Manny's Garage",
    tallerDice: ['«Tranquilo, guv. Esto queda niquelao antes de la hora del té.»', '«Ni un rasguño, mate. ¿Un cambio de color, por si acaso?»'],
    socavon: ['¡Mind the gap, pero de verdad!', '¡Esto lo cavaron los romanos y ahí sigue!', '¡Ni con paraguas se salva uno!'],
    inicio: 'leicester',
    L: {
      leicester: [51.5103, -0.1301], trafalgar: [51.5080, -0.1281], bigben: [51.5007, -0.1246], parlamento: [51.5008, -0.1265], eye: [51.5033, -0.1195],
      buckingham: [51.5014, -0.1419], memorial: [51.5018, -0.1406], piccadilly: [51.5100, -0.1345], oxford: [51.51496, -0.14197], covent: [51.51263, -0.12524],
      stpaul: [51.5138, -0.0984], towerbridge: [51.5055, -0.0754], torre: [51.5095, -0.0770], shard: [51.5045, -0.0865], borough: [51.50538, -0.09114],
      museo: [51.52001, -0.12568], kingscross: [51.53066, -0.12466], wellington: [51.5027, -0.1527], marble: [51.5131, -0.1589], speakers: [51.51262, -0.1597],
      albert: [51.5009, -0.1774], soho: [51.5136, -0.1340], chinatown: [51.5118, -0.1312], baker: [51.52214, -0.15644], regent: [51.53175, -0.14567],
      shoreditch: [51.5235, -0.0770], bricklane: [51.5215, -0.0717], waterloo: [51.50412, -0.11193], tate: [51.50826, -0.0979], monument: [51.5101, -0.0859],
      abbey: [51.5321, -0.1774], downing: [51.5035, -0.1265], knights: [51.50169, -0.16075], bank: [51.5134, -0.0890], strand: [51.5108, -0.1190], mall: [51.50425, -0.13474],
      constitution: [51.50337, -0.1494], greenpark: [51.5067, -0.1428], elephant: [51.49508, -0.10142], haymarket: [51.5090, -0.1318], tenisHyde: [51.5031, -0.1710],
      campos: [51.5345, -0.1470], southbank: [51.5062, -0.1160], jaula: [51.5262, -0.0790], lincolns: [51.5163, -0.1165], rPuente: [51.5040, -0.0757],
      rMall: [51.50483, -0.13332], rEmbank: [51.5078, -0.1215], rSouth: [51.50399, -0.11496], rShore: [51.5244, -0.07889], rPark: [51.50898, -0.15462],
      mWest: [51.5014, -0.1249], mBaker: [51.5226, -0.1567], mTower: [51.5098, -0.0767], trafalgarV: [51.50753, -0.12802], memorialV: [51.50164, -0.14013],
      wellingtonV: [51.50211, -0.15216], monumentV: [51.51005, -0.08536], marbleV: [51.51347, -0.15856], bond: [51.51392, -0.15008], tottenham: [51.5163, -0.1305],
      birdcage: [51.5009, -0.1345], plazaParl: [51.5005, -0.1275], whitehall: [51.5045, -0.1264], mWestV: [51.50097, -0.12492]
    },
    spr: [
      ['bigben', 'bigben', 0, 'Big Ben', 1.1], ['eye', 'eye', 30, 'La noria del Támesis', 1.1], ['towerBridge', 'towerbridge', 0, 'Tower Bridge', 1.1],
      ['stpaul', 'stpaul', 0, 'Catedral de San Pablo', 1.1], ['shard', 'shard', 0, 'The Shard', 1.2], ['obelisco', 'trafalgar', 14, 'La columna de Trafalgar', 1.2],
      ['fuentePeq', ['trafalgar', -35, 25], 10, null, 1], ['fuentePeq', ['trafalgar', 35, 25], 10, null, 1], ['angel', 'memorial', 14, 'Victoria Memorial', 1.2],
      ['arcoTriunfo', 'wellington', 24, 'Arco de Wellington', 0.8], ['arcoNY', 'marble', 20, 'Marble Arch', 1], ['fuentePeq', 'piccadilly', 10, 'La fuente de Piccadilly', 1],
      ['obelisco', 'monument', 10, 'El Monumento', 0.9]
    ],
    deportes: [
      ['tenis', 'Pistas de Hyde Park', 'tenisHyde'], ['futbol', "Campos de Regent's Park", 'campos'], ['basket', 'Cancha de Southbank', 'southbank'],
      ['futbol', 'La jaula de Shoreditch', 'jaula'], ['tenis', "Pistas de Lincoln's Inn", 'lincolns']
    ],
    rampas: ['rPuente', 'rMall', 'rEmbank', 'rSouth', 'rShore', 'rPark'],
    metroFijo: ['mWest', 'mBaker', 'mTower'],
    mis: [
      { id: 'izquierda', nombre: 'Por la izquierda, melón', icon: '↔️', col: '#2e6fb7', at: 'trafalgarV', quien: 'Un instructor de autoescuela muy tieso',
        intro: '«Aquí se conduce por el lado correcto, que es el izquierdo.» Te reta a rodear el parque de palacio sin meterte en contramano. Las rotondas, también al revés.',
        premio: 150, likes: 200, enCoche: true, moto: true, ritmo: 110, pasos: [
          { t: 'coche', moto: true, txt: 'Súbete a algo con ruedas' },
          { t: 'ruta', r: 85, txt: 'Rodea el parque de palacio por la izquierda', pts: ['mall', 'memorialV', 'birdcage', 'plazaParl', 'whitehall', 'trafalgarV'] }] },
      { id: 'selfis', nombre: 'Postureo con paraguas', icon: '📸', col: '#c13584', at: 'covent', quien: 'Tu yo influencer, calado hasta los huesos',
        intro: 'Llueve, pero el contenido no espera. Selfi A PIE en cinco postales de Londres, en el orden que quieras.',
        premio: 50, likes: 700, ritmo: 58, pasos: [
          { t: 'varios', pie: true, foto: true, r: 46, txt: 'Hazte el selfi a pie', pts: [{ a: 'parlamento', n: 'el Big Ben' }, { a: 'downing', n: 'Whitehall' }, { a: 'trafalgar', n: 'Trafalgar Square' }, { a: 'leicester', n: 'Leicester Square' }, { a: 'piccadilly', n: 'Piccadilly Circus' }], dice: ['¡Patataaa! Digo, ¡cheeese!', '#LondresMeCala', 'El paraguas, que no tape.', '¡Otra, que ha pasado un autobús rojo!', 'Con esta luz gris salgo interesante.'] }] },
      { id: 'te', nombre: 'El té de las cinco y diez', icon: '🫖', col: '#b9770e', at: 'soho', quien: 'Un mayordomo con guantes blancos',
        intro: 'El juego de té de porcelana tiene que estar en palacio antes de las cinco. Son menos diez. Cada golpe es una taza menos, y son de la abuela de alguien importante.',
        premio: 190, likes: 150, enCoche: true, ritmo: 100, fragil: { nombre: 'Porcelana', fallo: 'El juego de té ya es un mosaico', dice: ['¡Clinc!', '¡La tetera!', '¡Por la reina madre, cuidado!'] }, pasos: [
          { t: 'coche', txt: 'Consigue un coche (en moto se vuelcan las tazas)' },
          { t: 'ir', a: 'memorialV', txt: 'Lleva el té a la puerta de palacio', dice: 'Puntualidad británica... por los pelos.' }] },
      { id: 'paella', nombre: 'Paella en Hyde Park', icon: '🥘', col: '#27ae60', at: 'speakers', quien: 'Tu cuadrilla, con el paellador a cuestas',
        intro: 'Han montado el butano junto al rincón de los oradores. Con chorizo, para más delito. Alguien ha avisado a los bobbies: que te sigan a ti.',
        premio: 230, likes: 400, pasos: [
          { t: 'huir', nivel: 2, txt: 'Atrae a la policía y dales esquinazo' }] },
      { id: 'wimbledon', nombre: 'Tenis con fresas y nata', icon: '🎾', col: '#3f9b55', at: [51.50192, -0.17094], quien: 'Sir Reginald, el del pub',
        intro: 'Juega de blanco impoluto y sirve fresas con nata entre set y set. Dice que en hierba no le gana nadie del continente. La pista es de cemento, pero no se lo digas.',
        premio: 200, likes: 400, pasos: [
          { t: 'juego', k: 'tenis', rival: 'Sir Reginald', dificultad: 2, txt: 'Gana el partido de tenis' }] },
      { id: 'puente', nombre: 'El puente se abre', icon: '🌉', col: '#3aa0d8', at: 'torre', quien: 'Un cámara de la tele local',
        intro: 'Un barco pide paso y el puente levadizo empieza a subir. El de la tele quiere «el plano del siglo». Hay una rampa en la entrada sur.',
        premio: 220, likes: 600, enCoche: true, moto: true, pasos: [
          { t: 'coche', moto: true, txt: 'Consigue algo que corra' },
          { t: 'salto', min: 0.8, n: 1, a: 'rPuente', txt: 'Salta en la rampa de Tower Bridge', dice: '¡Esto abre el telediario!' }] },
      { id: 'pipa', nombre: 'Elemental, querido Paco', icon: '🕵️', col: '#7a4a2a', at: 'mWestV', quien: 'Un actor vestido de detective',
        intro: 'Hace de detective en el teatro y se ha dejado la pipa (de regaliz) en Baker Street. La función empieza en nada y sin pipa no deduce.',
        premio: 260, likes: 200, ritmo: 150, pasos: [
          { t: 'habla', quien: 'El detective', txt: '«Deduzco que tiene usted prisa. ¿Cómo irá a Baker Street?»', ops: [
            { txt: 'En coche, por la izquierda', ir: 'coche' },
            { txt: 'En metro, que es más viejo que usted', dice: 'Mind the gap, querido amigo.' }] },
          { t: 'metro', est: 'mBaker', txt: 'Baja al metro y viaja a Baker Street', tiempo: 75 },
          { t: 'ir', pie: true, a: ['mBaker', -40, 25], txt: 'Recoge la pipa en el portal', dice: '¡De regaliz, y mordida!', tiempo: 30 },
          { t: 'metro', est: 'mWest', txt: 'Vuelve en metro a Westminster', tiempo: 65 },
          { t: 'ir', a: 'mWestV', txt: 'Entrégale la pipa', dice: '¡Elemental! Bueno, casi.', tiempo: 25, sig: 'fin' },
          { id: 'coche', t: 'coche', moto: true, txt: 'Consigue un vehículo' },
          { t: 'ir', a: 'baker', txt: 'Conduce hasta Baker Street', dice: '¡De regaliz, y mordida!' },
          { t: 'ir', a: 'mWestV', txt: 'Vuelve a Westminster con la pipa', dice: '¡Elemental! Bueno, casi.' }] },
      { id: 'hogueras', nombre: 'Noche de hogueras', icon: '🎆', col: '#e23b3b', at: 'waterloo', quien: 'La asociación de vecinos de la orilla sur',
        intro: 'En noviembre aquí tiran cohetes por tradición, y este año el encargado se ha ido de vacaciones a Benidorm. Busca cajas de petardos y lanza tres.',
        premio: 170, likes: 350, req: { likes: 500, txt: 'Necesitas 500 seguidores' }, pasos: [
          { t: 'cohete', n: 3, txt: 'Lanza 3 cohetes de feria' }] },
      { id: 'dospisos', nombre: 'El dos pisos', icon: '🚌', col: '#d0352c', at: 'piccadilly', quien: 'Un guía turístico desesperado',
        intro: 'Se le ha averiado el autobús del tour y tiene a cuarenta jubilados de Benidorm esperando bajo la lluvia. Tráele un autobús, el que sea, con pocos golpes.',
        premio: 300, likes: 250, pasos: [
          { t: 'trae', formas: ['bus'], hpMin: 70, a: 'piccadilly', txt: 'Trae un autobús con pocos golpes', sinCrono: true, dice: '¡Todos arriba! ¡Y cuidado con la cabeza!' }] },
      { id: 'fish', nombre: 'Fish and chips con alioli', icon: '🐟', col: '#e0a020', at: 'borough', quien: 'Una gaditana con puesto en el mercado',
        intro: 'Le ha puesto alioli al pescado frito y media orilla sur está enganchada. Tres pedidos, tres direcciones, y que no llegue blando.',
        premio: 150, likes: 160, enCoche: true, moto: true, ritmo: 115, pasos: [
          { t: 'coche', moto: true, txt: 'Consigue un vehículo' },
          { t: 'varios', txt: 'Reparte los pedidos', pts: [{ a: 'tate', n: 'la galería de la central eléctrica' }, { a: 'elephant', n: 'Elephant and Castle' }, { a: 'monumentV', n: 'la City' }], dice: ['¿Con vinagre? ¡Con alioli!', 'Lovely! ¿Qué lleva esto?', 'Otro igual para mañana.'] }] },
      { id: 'lord', nombre: 'Sir Paco de Vallecas', icon: '🎩', col: '#7d5ba6', at: 'knights', quien: 'Un lord arruinado con mucho porte',
        intro: 'Necesita llegar a la City con empaque para pedir un préstamo. Exige limusina, berlina o descapotable, y que no se le arrugue el chaqué.',
        premio: 220, likes: 150, enCoche: true, ritmo: 100, req: { formas: ['limusina', 'berlina', 'descapotable'], txt: 'Ven en limusina, berlina o descapotable' }, fragil: { nombre: 'Flema', fallo: 'El lord se baja a por un taxi, muy digno', dice: ['¡Por Júpiter!', '¡Mi monóculo!', '¡Esto en el club no pasaba!'] }, pasos: [
          { t: 'habla', quien: 'El lord', txt: '«¿Directos al banco, o damos una vuelta para que nos vean?»', ops: [
            { txt: 'Directos, que el banco cierra', ir: 'directo' },
            { txt: 'Paseíllo por Piccadilly', likes: 350, dice: '¡Que me vean, que me vean!' }] },
          { t: 'ruta', r: 85, txt: 'Lúcelo por Piccadilly y el Strand', pts: ['greenpark', 'piccadilly', 'trafalgarV', 'strand'] },
          { id: 'directo', t: 'ir', a: 'bank', txt: 'Déjalo en la puerta del banco', dice: 'Le nombraré escudero. Sin sueldo.' }] },
      { id: 'cebra', nombre: 'Los cuatro de Albacete', icon: '🦓', col: '#30343c', at: 'kingscross', quien: 'Un melenudo con una guitarra a la espalda',
        intro: 'Tiene un grupo con tres colegas y quieren la foto cruzando el paso de cebra más famoso del pop. Recógelos, que cada uno se ha perdido por un sitio.',
        premio: 180, likes: 300, enCoche: true, ritmo: 105, req: { hechas: 3, txt: 'Completa antes 3 misiones en Londres' }, pasos: [
          { t: 'coche', txt: 'Consigue un coche (en moto no cabe la batería)' },
          { t: 'varios', txt: 'Recoge al resto del grupo', pts: [{ a: 'museo', n: 'el bajista' }, { a: 'baker', n: 'el batería' }, { a: 'regent', n: 'el otro guitarra' }], dice: ['¡Me he perdido en el museo!', '¿Aquí vivía el detective?', '¡Estaba dando de comer a los patos!'] },
          { t: 'ir', a: 'abbey', txt: 'Llévalos al paso de cebra de Abbey Road', sinCrono: true },
          { t: 'habla', quien: 'Los cuatro de Albacete', txt: '«¿Cómo cruzamos para la foto?»', ops: [
            { txt: 'En fila y muy serios', dice: 'Clásico. Elegante.' },
            { txt: 'Uno descalzo, como manda la leyenda', likes: 300, dice: '¡Está helado el asfalto!' },
            { txt: 'Haciendo la conga', likes: 450, heat: 20, dice: '¡Hemos parado el tráfico!' }] }] }
    ]
  };

  /* ============================== ROMA ============================== */
  C.roma = {
    nombre: 'Roma', pais: 'Italia', icono: '🏛️', lema: 'Todos los caminos llevan al atasco',
    metro: 'Metropolitana', taller: 'Officina da Manolo',
    tallerDice: ['«Mamma mia, qué desastre. Tranquilo: te lo dejo como una Vespa nueva.»', '«Perfetta. ¿Le cambiamos el color, por si te busca alguien?»'],
    socavon: ['¡Este agujero es del Imperio!', '¡Aquí debajo hay un yacimiento, fijo!', '¡Llevan dos mil años de obras!'],
    inicio: 'campo',
    L: {
      campo: [41.8956, 12.4722], venezia: [41.8959, 12.4823], coliseo: [41.8902, 12.4922], colosseoVia: [41.8890, 12.4935], vittoriano: [41.8946, 12.4831],
      capitolio: [41.8933, 12.4828], panteon: [41.8986, 12.4769], rotonda: [41.8989, 12.4765], navona: [41.8992, 12.4731], trevi: [41.9009, 12.4833],
      treviPie: [41.9013, 12.4848], spagna: [41.9058, 12.4823], popolo: [41.9107, 12.4763], sanpedro: [41.9022, 12.4539], plazaSP: [41.9022, 12.4573],
      conciliazione: [41.90149, 12.46367], angelo: [41.9018, 12.4664], trastevere: [41.89108, 12.47153], circo: [41.8861, 12.4851], bocca: [41.88824, 12.4813],
      termini: [41.9010, 12.5010], repubblica: [41.9028, 12.4963], pincio: [41.91045, 12.47898], siena: [41.8925, 12.4960], testaccio: [41.8770, 12.4760],
      campoTest: [41.8785, 12.4790], laterano: [41.8868, 12.5049], quirinale: [41.89948, 12.48723], maggiore: [41.89729, 12.49795], gianicolo: [41.8915, 12.4613],
      fori: [41.8925, 12.4880], argentina: [41.8955, 12.47645], barberini: [41.9037, 12.4889], veneto: [41.9070, 12.4890], ghetto: [41.89181, 12.47731],
      monti: [41.89426, 12.49167], campetto: [41.8945, 12.4935], prati: [41.90796, 12.46384], sanlorenzo: [41.8975, 12.5130], farnese: [41.89396, 12.46971],
      cerchi: [41.8868, 12.4858], c1: [41.8876, 12.4826], c2: [41.8866, 12.4862], c3: [41.8846, 12.4893], c4: [41.88516, 12.48513], c5: [41.88653, 12.48084],
      rCirco: [41.8853, 12.4848], rTevere: [41.89424, 12.46935], rVeneto: [41.90842, 12.48819], rBorghese: [41.91708, 12.47995], rTrast: [41.8850, 12.4725],
      rPrati: [41.9075, 12.4660], mColosseo: [41.8913, 12.4913], mSpagna: [41.9068, 12.4846], mOttaviano: [41.9095, 12.4585], mTermini: [41.9017, 12.5008],
      testaccioV: [41.87703, 12.47618], repubblicaV: [41.90293, 12.49637], treviV: [41.90318, 12.48185], spagnaV: [41.90611, 12.48333], gianicoloV: [41.8915, 12.46102],
      mColosseoV: [41.89167, 12.49198]
    },
    spr: [
      ['coliseo', 'coliseo', 0, 'El Coliseo', 1.2], ['vittoriano', 'vittoriano', 0, 'El Vittoriano', 1], ['panteon', 'panteon', 0, 'El Panteón', 1],
      ['sanPedro', 'sanpedro', 0, 'San Pedro', 1.2], ['obelisco', 'plazaSP', 12, 'El obelisco de San Pedro', 1], ['obelisco', 'popolo', 14, 'El obelisco del Popolo', 1],
      ['fuente', 'trevi', 18, 'Fontana di Trevi', 1.2], ['fuente', 'navona', 16, 'La fuente de los Cuatro Ríos', 1], ['fuentePeq', 'spagna', 10, 'La Barcaccia', 1],
      ['angel', 'angelo', 6, "El ángel de Sant'Angelo", 1], ['ecuestre', 'gianicolo', 9, 'El jinete del Gianicolo', 1],
      ['obelisco', 'laterano', 12, 'El obelisco de Letrán', 1.1], ['fuente', 'repubblica', 20, 'La fuente de las Náyades', 1],
      ['ecuestre', 'capitolio', 9, 'El jinete del Capitolio', 1]
    ],
    deportes: [
      ['futbol', 'El Circo Massimo', 'circo'], ['tenis', 'Pistas del Colle Oppio', 'siena'], ['basket', 'Campetto de Testaccio', 'testaccio'],
      ['futbol', 'Campo Testaccio', 'campoTest'], ['basket', 'Campetto de Monti', 'campetto']
    ],
    rampas: ['rCirco', 'rTevere', 'rVeneto', 'rBorghese', 'rTrast', 'rPrati'],
    metroFijo: ['mColosseo', 'mOttaviano', 'mSpagna', 'mTermini'],
    mis: [
      { id: 'carbonara', nombre: 'Carbonara sin nata', icon: '🍝', col: '#e0a020', at: 'trastevere', quien: 'La nonna Assunta',
        intro: 'Te ha oído decir que en tu casa la carbonara lleva nata y casi llama a los carabinieri. Para redimirte, tráele los ingredientes de verdad.',
        premio: 200, likes: 220, enCoche: true, moto: true, ritmo: 120, pasos: [
          { t: 'coche', moto: true, txt: 'Consigue un vehículo' },
          { t: 'varios', txt: 'Reúne los ingredientes', pts: [{ a: 'testaccioV', n: 'Guanciale de Testaccio' }, { a: 'farnese', n: "Pecorino de Campo de' Fiori" }, { a: 'ghetto', n: 'Huevos del Ghetto' }], dice: ['Panceta no: guanciale.', 'Huele a gloria bendita.', 'Solo las yemas, ¿eh?'] },
          { t: 'ir', a: 'trastevere', txt: 'Vuelve con la nonna', dice: 'Vamos a ver qué has aprendido.' },
          { t: 'habla', quien: 'La nonna Assunta', txt: '«Última pregunta, giovanotto: ¿qué más le echamos?»', ops: [
            { txt: 'Lo que usted diga, nonna', dice: 'Bravo. Aprendes rápido.' },
            { txt: '¿Un chorrito de nata?', falla: 'La nonna te ha señalado la puerta con el cucharón' },
            { txt: 'Chorizo, como en casa', likes: 300, dice: 'Madonna santa... Pero grábalo, que se haga viral.' }] }] },
      { id: 'selfis', nombre: 'Postureo imperial', icon: '📸', col: '#c13584', at: 'argentina', quien: 'Tu yo influencer, con toga de sábana',
        intro: 'Te has comprado una corona de laurel de plástico y hay que amortizarla. Selfi A PIE en cinco postales de Roma, en el orden que quieras.',
        premio: 50, likes: 700, ritmo: 58, pasos: [
          { t: 'varios', pie: true, foto: true, r: 46, txt: 'Hazte el selfi a pie', pts: [{ a: 'treviPie', n: 'la Fontana di Trevi' }, { a: 'rotonda', n: 'el Panteón' }, { a: 'navona', n: 'Piazza Navona' }, { a: 'campo', n: "Campo de' Fiori" }, { a: 'venezia', n: 'Piazza Venezia' }], dice: ['¡Patataaa! Digo, ¡pizzaaa!', '#RomaMeMata', 'Ave, seguidores.', '¡Otra, que ha pasado una Vespa!', 'El laurel, bien puesto.'] }] },
      { id: 'gladiadores', nombre: 'Despedida de gladiadores', icon: '⚔️', col: '#8e44ad', at: 'monti', quien: 'Un novio disfrazado de centurión',
        intro: 'Sus tres colegas andan por ahí vestidos de romanos y hay foto de grupo en el Coliseo. Conduce fino: las espadas son de plástico y los cascos, de cartón piedra.',
        premio: 180, likes: 250, enCoche: true, ritmo: 105, fragil: { nombre: 'Atrezo', fallo: 'Las espadas de plástico no han sobrevivido', dice: ['¡Mi casco!', '¡Se me ha doblado la espada!', '¡Más despacio, Máximo!'] }, pasos: [
          { t: 'coche', txt: 'Consigue un coche (en moto no cabe la legión)' },
          { t: 'varios', txt: 'Recoge a los gladiadores', pts: [{ a: 'barberini', n: 'Espartaco, el de Getafe' }, { a: 'repubblicaV', n: 'el del tridente' }, { a: 'maggiore', n: 'el emperador' }], dice: ['¡Ave, chófer!', '¡Fuerza y honor! ¿Tienes agua?', '¡Pulgar arriba!'] },
          { t: 'ir', a: 'colosseoVia', txt: 'Llévalos al Coliseo', dice: '¡Los que van a brindar te saludan!' }] },
      { id: 'fontana', nombre: 'Pies en remojo', icon: '⛲', col: '#27ae60', at: 'treviV', quien: 'Tu colega el Rubio, con los pantalones remangados',
        intro: 'Ha metido los pies en la fontana «solo para refrescarse». Los guardias ya tocan el silbato. Llévate la persecución lejos, que él no corre con chanclas.',
        premio: 230, likes: 400, pasos: [
          { t: 'huir', nivel: 2, txt: 'Atrae a la policía y dales esquinazo' }] },
      { id: 'cuadrigas', nombre: 'Ben-Hur de barrio', icon: '🏇', col: '#111827', at: 'bocca', quien: 'Un guía que se sabe todas las películas',
        intro: 'Aquí corrían las cuadrigas hace dos mil años. Dos vueltas al Circo Massimo contra el crono, y sin látigo.',
        premio: 190, likes: 300, enCoche: true, moto: true, ritmo: 115, pasos: [
          { t: 'coche', moto: true, txt: 'Súbete a tu cuadriga' },
          { t: 'ruta', r: 80, txt: 'Dos vueltas al Circo Massimo', pts: ['c5', 'c4', 'c3', 'c2', 'c1', 'c5', 'c4', 'c3', 'c2', 'c1'] }] },
      { id: 'motorino', nombre: 'Vacaciones en motorino', icon: '🛵', col: '#3f9b55', at: 'spagnaV', quien: 'Una turista con pañuelo y gafas de sol',
        intro: 'Se ha escapado del viaje organizado y quiere ver Roma como en las películas antiguas: de paquete en una moto. Solo se sube si vienes en dos ruedas.',
        premio: 210, likes: 300, enCoche: true, moto: true, ritmo: 125, req: { formas: ['moto', 'motaza'], txt: 'Ven en moto' }, pasos: [
          { t: 'habla', quien: 'La turista', txt: '«¿Tour clásico, o me enseñas tu Roma?»', ops: [
            { txt: 'El clásico, de postal', dice: '¡Como en el cine!' },
            { txt: 'La Roma del bocadillo', ir: 'bocata', likes: 250, dice: '¡Eso no viene en la guía!' }] },
          { t: 'ir', a: 'bocca', txt: 'Llévala a la Boca de la Verdad', dice: '¡Mete tú la mano primero!' },
          { t: 'ir', a: 'colosseoVia', txt: 'Ahora, al Coliseo', dice: '¡Qué bien conservado para su edad!' },
          { t: 'ir', a: 'pincio', txt: 'Y el atardecer, en el Pincio', dice: 'Grazie. Ha sido de película.', sig: 'fin' },
          { id: 'bocata', t: 'ir', a: 'testaccioV', txt: 'Llévala a Testaccio a por un bocadillo', dice: '¿De callos? ...Está buenísimo.' },
          { t: 'ir', a: 'gianicoloV', txt: 'Y las vistas, desde el Gianicolo', dice: 'Grazie. Esto no lo olvido.' }] },
      { id: 'calcetto', nombre: 'Calcetto en el Circo Massimo', icon: '⚽', col: '#2b4f9a', at: 'cerchi', quien: 'El capitán de los camareros de Trastevere',
        intro: 'Les falta uno para la tanda de penaltis contra los taxistas. Si marcas tres, esta noche cenas gratis. Si fallas, friegas.',
        premio: 150, likes: 300, pasos: [
          { t: 'juego', k: 'futbol', rival: 'Los Taxistas', dificultad: 2, txt: 'Marca al menos tres penaltis' }] },
      { id: 'peplum', nombre: 'Péplum de bajo presupuesto', icon: '🎬', col: '#a8392b', at: 'farnese', quien: 'Un director con megáfono y sandalias',
        intro: 'Rueda «El cruce del Rubicón» y no hay dinero ni para el río ni para los caballos. Solución: tú, un coche y la rampa junto al Tíber.',
        premio: 200, likes: 600, enCoche: true, moto: true, pasos: [
          { t: 'coche', moto: true, txt: 'Consigue algo que corra' },
          { t: 'salto', min: 0.8, n: 1, a: 'rTevere', txt: 'Salta en la rampa del Lungotevere', dice: '¡Alea jacta est! ¡Corten!' }] },
      { id: 'bendicion', nombre: 'Bendición exprés', icon: '⛪', col: '#1f8a8a', at: 'mColosseoV', quien: 'Una señora de Albacete con abanico',
        intro: 'Su grupo de la parroquia está ya en la plaza de San Pedro y el autobús se ha ido sin ella. La bendición es en nada y lleva los rosarios de todo el pueblo.',
        premio: 260, likes: 200, ritmo: 150, pasos: [
          { t: 'habla', quien: 'La señora', txt: '«Hijo, ¿cómo me llevas los rosarios al Vaticano?»', ops: [
            { txt: 'En coche, y que sea lo que Dios quiera', ir: 'coche' },
            { txt: 'En metro, que hay menos tráfico', dice: 'Ottaviano. Y no te me pierdas.' }] },
          { t: 'metro', est: 'mOttaviano', txt: 'Baja al metro y viaja a Ottaviano', tiempo: 80 },
          { t: 'ir', pie: true, a: 'plazaSP', txt: 'Corre a pie hasta la plaza de San Pedro', dice: '¡Los rosarios! ¡Bendito seas!', tiempo: 65, sig: 'fin' },
          { id: 'coche', t: 'coche', moto: true, txt: 'Consigue un vehículo' },
          { t: 'ir', a: 'conciliazione', txt: 'Llévalos hasta el Lungotevere, a un paso de San Pedro', dice: '¡Los rosarios! ¡Bendito seas!' }] },
      { id: 'ferragosto', nombre: 'Ferragosto adelantado', icon: '🎆', col: '#e23b3b', at: 'pincio', quien: 'El comité de fiestas del barrio',
        intro: 'El pirotécnico se ha ido a la playa, como toda Roma en agosto. Busca cajas de petardos y lanza tres cohetes de feria.',
        premio: 170, likes: 350, req: { likes: 500, txt: 'Necesitas 500 seguidores' }, pasos: [
          { t: 'cohete', n: 3, txt: 'Lanza 3 cohetes de feria' }] },
      { id: 'boda', nombre: 'El coche de la boda', icon: '💒', col: '#d86a9c', at: 'prati', quien: 'El padre de la novia, sudando el traje',
        intro: 'La novia quiere llegar a la iglesia en un utilitario de los de antes, pequeñito y redondo, o como poco en un descapotable. Sin un rasguño.',
        premio: 280, likes: 200, pasos: [
          { t: 'trae', formas: ['clasico', 'descapotable'], hpMin: 85, a: 'prati', txt: 'Trae un utilitario clásico o un descapotable sin golpes', sinCrono: true, dice: '¡Bellissima! ¡Que suenen las campanas!' }] },
      { id: 'monedas', nombre: 'Las monedas de la fontana', icon: '🪙', col: '#566577', at: 'quirinale', quien: 'Un operario con un cubo muy pesado',
        intro: 'Cada mañana recogen las monedas que tiran los turistas y las llevan al comedor social. Hoy el furgón no arranca y el saco te lo cuelga a ti.',
        premio: 160, likes: 180, ritmo: 110, pasos: [
          { t: 'habla', quien: 'Tú, con el saco', txt: 'Pesa una barbaridad y tintinea. ¿Qué haces?', ops: [
            { txt: 'Llevarlo sin tocar nada', dice: 'Así da gusto.' },
            { txt: 'Contarlas antes, «por si acaso»', likes: 250, dice: '¡Hay hasta pesetas!' },
            { txt: 'Quedarte un puñado', premio: 120, heat: 70, dice: '¡Eh! ¡Que te he visto!' }] },
          { t: 'ir', a: 'sanlorenzo', txt: 'Lleva el saco al comedor social', dice: 'Hoy hay doble ración de pasta.' }] }
    ]
  };

  /* ============================== TOKIO ============================== */
  C.tokio = {
    nombre: 'Tokio', pais: 'Japón', icono: '🗼', lema: 'Reverencias, neones y derrapes',
    metro: 'Metro de Tokio', taller: 'Taller Manoro-san',
    tallerDice: ['«Lo dejo perfecto en cuatro minutos y doce segundos. Disculpe la espera.»', '«Impecable. ¿Desea otro color, con discreción?»'],
    socavon: ['¡Un socavón aquí! Mañana está arreglado, fijo.', '¡Ya hay tres operarios pidiéndome perdón!', '¡Esto no sale en los dibujos!'],
    inicio: 'marunouchi',
    L: {
      marunouchi: [35.6810, 139.7640], estacion: [35.68263, 139.76621], palacio: [35.6852, 139.7528], samurai: [35.6790, 139.7600], wadakura: [35.6835, 139.7610],
      torre: [35.6586, 139.7454], skytree: [35.7101, 139.8107], sensoji: [35.7148, 139.7967], pagoda: [35.7143, 139.7960], kaminarimon: [35.7111, 139.7964],
      nakamise: [35.7128, 139.7966], sumida: [35.7106, 139.7985], azuma: [35.71031, 139.79859], shibuya: [35.6595, 139.7005], hachiko: [35.6590, 139.7008],
      centergai: [35.6603, 139.6989], harajuku: [35.6702, 139.7027], meiji: [35.6690, 139.7023], omotesando: [35.6652, 139.7123], miyashita: [35.66249, 139.70216],
      jingumae: [35.66889, 139.70615], aoyama: [35.66142, 139.70831], kabukicho: [35.6945, 139.7030], akihabara: [35.69814, 139.77254], ueno: [35.71381, 139.77806],
      ginza: [35.67178, 139.76488], tsukiji: [35.6655, 139.7707], roppongi: [35.6628, 139.7314], ryogoku: [35.69769, 139.79366], dome: [35.70643, 139.7527],
      noria: [35.7046, 139.7540], kokuritsu: [35.6772, 139.7157], yoyogi: [35.6684, 139.7010], hibiya: [35.6738, 139.7560], tenis: [35.6732, 139.7541],
      zojoji: [35.6575, 139.7482], nihonbashi: [35.68441, 139.77423], jimbocho: [35.6959, 139.7577], azabu: [35.6560, 139.7370], shiodome: [35.6640, 139.7610],
      hie: [35.6747, 139.7397], yasukuni: [35.6938, 139.7455], campoSumida: [35.7125, 139.8003], canchaAkiba: [35.6990, 139.7745], rGinza: [35.6700, 139.7630],
      rAkiba: [35.7005, 139.7713], rShibuya: [35.6585, 139.6985], rAsakusa: [35.7108, 139.7945], rRoppongi: [35.6625, 139.7335], rSumida: [35.7000, 139.7890],
      mTokio: [35.6813, 139.7667], mAsakusa: [35.7120, 139.7984], mShibuya: [35.6581, 139.7018], kokuritsuV: [35.67691, 139.71586], mTokioV: [35.68263, 139.76621]
    },
    spr: [
      ['tokyoTower', 'torre', 0, 'Torre de Tokio', 1.2], ['skytree', 'skytree', 0, 'Skytree', 1.3], ['pagoda', 'pagoda', 14, 'La pagoda de Senso-ji', 1],
      ['torii', 'kaminarimon', 0, 'Kaminarimon', 1], ['torii', 'meiji', 0, 'El torii de Meiji', 1.2], ['torii', 'hie', 0, 'El torii de Hie', 0.9],
      ['torii', 'yasukuni', 0, 'El gran torii', 1.3], ['castillo', 'palacio', 0, 'Palacio Imperial', 1.3], ['pantalla', 'shibuya', 0, 'Las pantallas de Shibuya', 1],
      ['fuente', 'hibiya', 16, 'La fuente de Hibiya', 1], ['fuente', 'wadakura', 16, 'Las fuentes de Wadakura', 1], ['ecuestre', 'samurai', 9, 'El samurái a caballo', 1.1],
      ['noria', 'noria', 14, 'La noria del Dome', 1]
    ],
    deportes: [
      ['futbol', 'Estadio Nacional', 'kokuritsu'], ['basket', 'Gimnasio de Yoyogi', 'yoyogi'], ['tenis', 'Pistas del parque Hibiya', 'tenis'],
      ['futbol', 'El campo del Sumida', 'campoSumida'], ['basket', 'Cancha de Akihabara', 'canchaAkiba']
    ],
    rampas: ['rGinza', 'rAkiba', 'rShibuya', 'rAsakusa', 'rRoppongi', 'rSumida'],
    metroFijo: ['mTokio', 'mAsakusa', 'mShibuya'],
    mis: [
      { id: 'sushi', nombre: 'Sushi a domicilio', icon: '🍣', col: '#e2572b', at: 'tsukiji', quien: 'Un maestro de sushi con cuarenta años de oficio',
        intro: 'Tres bandejas para tres oficinas. El maestro solo pide una cosa: que el arroz no se entere del viaje. Tú le has preguntado si lleva mayonesa y aún no te ha contestado.',
        premio: 180, likes: 160, enCoche: true, moto: true, ritmo: 115, fragil: { nombre: 'Bandejas', fallo: 'El sushi ya es ensaladilla', dice: ['¡El nigiri!', '¡Que se desmonta el maki!', '¡Cuarenta años de oficio!'] }, pasos: [
          { t: 'coche', moto: true, txt: 'Consigue un vehículo' },
          { t: 'varios', txt: 'Reparte las bandejas', pts: [{ a: 'ginza', n: 'la oficina de Ginza' }, { a: 'estacion', n: 'la oficina de la estación' }, { a: 'shiodome', n: 'la torre de Shiodome' }], dice: ['(Reverencia de 30 grados)', '(Reverencia de 45 grados)', '(Reverencia y aplauso)'] }] },
      { id: 'selfis', nombre: 'Postureo con kimono', icon: '📸', col: '#c13584', at: ['kaminarimon', 0, -60], quien: 'Tu yo influencer, en kimono de alquiler',
        intro: 'Has alquilado un kimono por horas y el taxímetro corre. Selfi A PIE en cinco rincones de Asakusa, en el orden que quieras.',
        premio: 50, likes: 700, ritmo: 58, pasos: [
          { t: 'varios', pie: true, foto: true, r: 46, txt: 'Hazte el selfi a pie', pts: [{ a: 'kaminarimon', n: 'la puerta del farol' }, { a: 'nakamise', n: 'la calle de los puestos' }, { a: 'sensoji', n: 'el templo' }, { a: 'pagoda', n: 'la pagoda' }, { a: 'sumida', n: 'la orilla del Sumida' }], dice: ['¡Patataaa! Digo, ¡sushiii!', '#TokioMeMata', 'Los dedos en uve, que aquí se lleva.', '¡Otra, que he salido con los ojos cerraos!', 'El kimono, sin arrugas.'] }] },
      { id: 'karts', nombre: 'Karts con disfraz', icon: '🏁', col: '#111827', at: 'shibuya', quien: 'Un grupo de turistas disfrazados de animalitos',
        intro: 'Han alquilado karts para recorrer Shibuya y les sobra un mono de panda. Dos vueltas al circuito del barrio contra el crono. El panda eres tú.',
        premio: 190, likes: 350, enCoche: true, moto: true, ritmo: 120, pasos: [
          { t: 'coche', moto: true, txt: 'Súbete a algo con ruedas' },
          { t: 'ruta', r: 85, txt: 'Dos vueltas por Shibuya y Harajuku', pts: ['miyashita', 'jingumae', 'omotesando', 'aoyama', 'shibuya', 'miyashita', 'jingumae', 'omotesando', 'aoyama', 'shibuya'] }] },
      { id: 'karaoke', nombre: 'Karaoke sin permiso', icon: '🎤', col: '#27ae60', at: 'kabukicho', quien: 'Tu colega el Lolo, micrófono en mano',
        intro: 'Ha enchufado un altavoz en mitad de la calle y va por la tercera rumba. Los vecinos, con muchísima educación, han llamado a la policía. Que te sigan a ti.',
        premio: 250, likes: 300, pasos: [
          { t: 'huir', nivel: 3, txt: 'Dales esquinazo hasta que se apaguen las sirenas' }] },
      { id: 'penaltis', nombre: 'Penaltis con corbata', icon: '⚽', col: '#2b4f9a', at: 'kokuritsuV', quien: 'El capitán del equipo de contabilidad',
        intro: 'Los de contabilidad juegan contra los de ventas a la salida de la oficina y les falta uno. Si marcas tres, te invitan a ramen y te hacen la declaración.',
        premio: 150, likes: 300, pasos: [
          { t: 'juego', k: 'futbol', rival: 'Los de Ventas', dificultad: 2, txt: 'Marca al menos tres penaltis' }] },
      { id: 'anime', nombre: 'Salto de anime', icon: '💥', col: '#2e6fb7', at: 'akihabara', quien: 'Un dibujante de manga sin inspiración',
        intro: 'Necesita una referencia real para la escena del salto y entrega mañana. Dos saltos en la rampa de la avenida, y él dibuja a toda prisa.',
        premio: 200, likes: 600, enCoche: true, moto: true, pasos: [
          { t: 'coche', moto: true, txt: 'Consigue algo que corra' },
          { t: 'salto', min: 0.6, n: 2, a: 'rAkiba', txt: 'Haz dos saltos en la rampa de Akihabara', dice: '¡Sugoi! ¡Capítulo terminado!' }] },
      { id: 'paraguas', nombre: 'El paraguas transparente', icon: '☂️', col: '#1f8a8a', at: 'mTokioV', quien: 'Una señora con muchísima prisa y mucha calma',
        intro: 'Se dejó el paraguas hace tres días en la puerta del farol de Asakusa. En esta ciudad nadie se lo ha llevado: sigue allí. Su tren bala sale en nada.',
        premio: 260, likes: 200, ritmo: 150, pasos: [
          { t: 'habla', quien: 'La señora', txt: '«Disculpe la molestia. ¿Cómo piensa ir hasta Asakusa?»', ops: [
            { txt: 'En coche, por la izquierda', ir: 'coche' },
            { txt: 'En metro, que llega al segundo', dice: 'Línea naranja. Muchas gracias.' }] },
          { t: 'metro', est: 'mAsakusa', txt: 'Baja al metro y viaja a Asakusa', tiempo: 80 },
          { t: 'ir', pie: true, a: 'kaminarimon', txt: 'Recoge el paraguas en la puerta del farol', dice: '¡Ahí sigue, tres días después!', tiempo: 30 },
          { t: 'metro', est: 'mTokio', txt: 'Vuelve en metro a la estación de Tokio', tiempo: 70 },
          { t: 'ir', a: 'mTokioV', txt: 'Devuélvele el paraguas', dice: '(Reverencia de 90 grados)', tiempo: 25, sig: 'fin' },
          { id: 'coche', t: 'coche', moto: true, txt: 'Consigue un vehículo' },
          { t: 'ir', a: 'azuma', txt: 'Conduce hasta Asakusa', dice: '¡Ahí sigue, tres días después!' },
          { t: 'ir', a: 'mTokioV', txt: 'Vuelve a la estación con el paraguas', dice: '(Reverencia de 90 grados)' }] },
      { id: 'hanabi', nombre: 'Fuegos sobre el río', icon: '🎆', col: '#e23b3b', at: 'azuma', quien: 'La comisión de fiestas del río Sumida',
        intro: 'El festival de fuegos es mañana y quieren un ensayo general. El maestro pirotécnico tiene gripe. Busca cajas de petardos y lanza tres cohetes de feria.',
        premio: 170, likes: 350, req: { likes: 500, txt: 'Necesitas 500 seguidores' }, pasos: [
          { t: 'cohete', n: 3, txt: 'Lanza 3 cohetes de feria' }] },
      { id: 'bonsai', nombre: 'El bonsái centenario', icon: '🌳', col: '#3f9b55', at: 'ueno', quien: 'Un jardinero de 92 años',
        intro: 'Lleva cuidando este bonsái desde antes de que nacieran tus padres. Hay que llevarlo a una exposición en Azabu. Cada golpe es una hoja, y tiene once.',
        premio: 200, likes: 180, enCoche: true, ritmo: 100, fragil: { nombre: 'Bonsái', fallo: 'El bonsái se ha quedado en palillo', dice: ['¡Una hoja!', '¡Cien años de poda!', '¡Despacito, por favor!'] }, pasos: [
          { t: 'coche', txt: 'Consigue un coche (en moto se despeina el árbol)' },
          { t: 'ir', a: 'azabu', txt: 'Lleva el bonsái a Azabu', dice: 'Once hojas. Las he contado.' }] },
      { id: 'sumo', nombre: 'El luchador tiene hambre', icon: '🍜', col: '#7d5ba6', at: 'ryogoku', quien: 'Un luchador de sumo con cara de buena persona',
        intro: 'Tiene exhibición benéfica en el estadio cubierto y en un utilitario no entra. Hace falta furgoneta, ranchera, camión, todoterreno o autobús.',
        premio: 220, likes: 200, enCoche: true, ritmo: 100, req: { formas: ['furgo', 'pickup', 'camion', 'todoterreno', 'bus'], txt: 'Ven en furgoneta, ranchera, camión, todoterreno o autobús' }, pasos: [
          { t: 'habla', quien: 'El luchador', txt: '«Perdona... ¿paramos antes a por un ramen? Solo uno. O seis.»', ops: [
            { txt: 'Directos, que llegas tarde', ir: 'directo' },
            { txt: 'Venga, ramen para todos', likes: 350, dice: '¡Eres un amigo!' }] },
          { t: 'ir', a: 'jimbocho', txt: 'Para en el ramen de Jimbocho', dice: 'Seis boles. Ahora sí puedo.' },
          { id: 'directo', t: 'ir', a: 'dome', txt: 'Llévalo al estadio cubierto', dice: 'Los amortiguadores te lo agradecerán algún día.' }] },
      { id: 'c1', nombre: 'El anillo de la autopista', icon: '🏎️', col: '#111827', at: 'nihonbashi', quien: 'Los nocturnos del puente viejo',
        intro: 'La autopista elevada que rodea el palacio, una vuelta entera contra el crono. Curvas ciegas entre rascacielos. Solo para quien ya ganó con el mono de panda.',
        premio: 450, likes: 600, enCoche: true, moto: true, ritmo: 200, req: { mision: 'karts', txt: 'Completa antes «Karts con disfraz»' }, pasos: [
          { t: 'coche', moto: true, txt: 'Súbete a lo más rápido que encuentres' },
          { t: 'ruta', cls: 0, r: 95, txt: 'Da la vuelta al anillo interior', pts: [[35.67653, 139.77409], [35.6699, 139.77046], [35.66378, 139.76403], [35.65701, 139.76021], [35.65344, 139.75207], [35.65483, 139.74328], [35.66068, 139.7375], [35.66847, 139.74033], [35.6723, 139.74581], [35.67893, 139.74109], [35.68625, 139.74484], [35.69014, 139.75247], [35.69076, 139.76175], [35.68686, 139.76995], [35.6833, 139.77804]] }] },
      { id: 'peluche', nombre: 'La máquina de peluches', icon: '🧸', col: '#d86a9c', at: 'centergai', quien: 'Un chaval con cuarenta monedas menos',
        intro: 'Lleva toda la tarde intentando sacar un peluche de la máquina del gancho para su novia, que espera junto a la estatua del perro. El gancho tiene menos fuerza que un flan.',
        premio: 120, likes: 250, ritmo: 58, pasos: [
          { t: 'habla', quien: 'El chaval', txt: '«Ayúdame, por favor. Ya he probado todo.»', ops: [
            { txt: 'Echar tú una moneda', cuesta: 10, dice: '¡A la primera! ¡¿Cómo?!' },
            { txt: 'Zarandear la máquina con arte', heat: 40, likes: 200, dice: '¡Ha caído! Y ha sonado la alarma.' },
            { txt: 'Comprarlo en la tienda de al lado', cuesta: 30, dice: 'Lo práctico también es romántico.' }] },
          { t: 'ir', pie: true, a: 'hachiko', txt: 'Lleva el peluche a pie hasta la estatua del perro', dice: '¡Qué mono! ¿Lo has sacado tú?', tiempo: 45 }] }
    ]
  };
})();
