// Contenido editorial: categorías, ocasiones, festividades, talleres y guías.
// Los textos de ocasiones, talleres y «flor preservada» proceden de comprarflorespreservadas.com.
// En las festividades, {anio} se sustituye por el año de la próxima celebración.

export const categorias = [
  {
    slug: 'ramos-preservados',
    nombre: 'Ramos',
    titulo: 'Ramos de flor preservada',
    descripcion: 'Ramos de flor preservada hechos a mano: ramos de novia, ramos de dama y ramos para regalar que duran años sin agua.',
    intro: 'Ramos de novia, de dama y para regalar, elaborados a mano con flor preservada. Un ramo que guardarás para siempre.',
    cierre: [
      'Los ramos de novia se diseñan a tu gusto en color, forma y tamaño. Si no encuentras aquí el tuyo, pídeme presupuesto a medida.',
      'La flor preservada no necesita agua ni riego: el ramo se conserva tal cual, lejos del sol directo y de la humedad.',
    ],
  },
  {
    slug: 'letras-y-numeros-florales',
    nombre: 'Letras y números',
    titulo: 'Letras y números florales',
    descripcion: 'Letras con el nombre y números de flor preservada, con o sin luces, para comuniones, bautizos, cumpleaños y aniversarios.',
    intro: 'La inicial, el nombre o la cifra en flor preservada: un recuerdo personalizado del gran día.',
    cierre: [
      'Cada letra o número se hace por encargo con la inicial, el nombre o la cifra que indiques en el carrito.',
      'Números para cumpleaños redondos, bodas de plata y de oro.',
    ],
  },
  {
    slug: 'centros-y-cestas',
    nombre: 'Centros y cestas',
    titulo: 'Centros, cestas y canastillas de flor preservada',
    descripcion: 'Cestas, canastillas y centros con velas de flor preservada para la mesa, la ceremonia o para regalar.',
    intro: 'Cestas decoradas, canastillas para las arras y centros con velas: composiciones para la mesa, la iglesia o el photocall, y detalles listos para sorprender.',
    cierre: ['Cestas decoradas listas para sorprender en cualquier fecha, y canastillas para las arras y los detalles de la ceremonia.'],
  },
  {
    slug: 'prendidos',
    nombre: 'Prendidos',
    titulo: 'Prendidos de flor preservada',
    descripcion: 'Prendidos y ramilletes de flor preservada para novios, padrinos e invitados. A juego con el ramo.',
    intro: 'Para el novio, padrinos e invitados. A juego con tu ramo.',
    cierre: ['El precio es por unidad. Para varios prendidos a juego con un ramo concreto, pídeme presupuesto.'],
  },
  {
    slug: 'corazones-y-decoracion',
    nombre: 'Corazones y decoración',
    titulo: 'Corazones, aros y decoración con flor preservada',
    descripcion: 'Corazones con rosas, aros de eucalipto y piezas decorativas de flor preservada hechas a mano.',
    intro: 'Corazones de flor preservada con rosas, aros de eucalipto y piezas decorativas para colgar y decorar cualquier espacio.',
    cierre: ['La flor preservada es para interior: evita la humedad alta y el exterior a la intemperie.'],
  },
];

// Páginas de ocasión de la web actual (mismas URL): /bodas, /comuniones, /bautizos, /cumpleanos, /regalos.
export const ocasiones = [
  {
    slug: 'bodas',
    nombre: 'Bodas',
    titulo: 'Ramos de novia y flores de boda preservadas',
    h1: 'Flores preservadas para tu boda',
    descripcion: 'Ramos de novia, prendidos, arras y decoración de boda en flor preservada, diseñados a medida. Conserva tu ramo para siempre. Pide presupuesto sin compromiso.',
    intro: 'El ramo de novia, los prendidos y la decoración de tu gran día, en flor preservada para conservarlos como recuerdo. Todo diseñado a medida, contigo.',
    tarjeta: { foto: 'ramo-novia-buganvilla.webp', alt: 'Ramo de novia de flor preservada en tonos rosa y burdeos', texto: 'Ramos de novia, prendidos, arras y decoración.' },
    tipos: [
      { foto: 'ramo-novia-buganvilla.webp', alt: 'Ramo de novia de flor preservada en rosa y burdeos', tag: 'Novia', h3: 'Ramos de novia', p: 'Diseñados a tu gusto en color, forma y tamaño. Un ramo que guardarás para siempre.' },
      { foto: 'prendidos-novios.webp', alt: 'Prendidos de flor preservada para los novios', tag: 'Detalle', h3: 'Prendidos y ramilletes', p: 'Para el novio, padrinos e invitados. A juego con tu ramo.' },
      { foto: 'ramo-novia-mini.webp', alt: 'Ramo pequeño de dama de flor preservada', tag: 'Damas', h3: 'Ramos de dama', p: 'Pequeños ramos a conjunto para tus damas de honor o niñas de arras.' },
      { foto: 'canastilla-mimbre.webp', alt: 'Canastilla de mimbre con flor preservada rosa', tag: 'Ceremonia', h3: 'Arras y canastillas', p: 'Cestas y canastillas decoradas para las arras y los detalles de la ceremonia.' },
      { foto: 'aro-eucalipto-preservado.webp', alt: 'Aro de eucalipto y flor preservada', tag: 'Decoración', h3: 'Decoración floral', p: 'Aros, centros y detalles para ambientar ceremonia y banquete.' },
      { foto: 'ramo-novia-blanco-hortensia.webp', alt: 'Ramo de novia blanco con hortensia preservada', tag: 'Clásico', h3: 'Ramo en blanco', p: 'Composiciones elegantes en blanco y verde para un estilo más clásico.' },
    ],
    galeria: {
      h2: 'Ramos y detalles de boda',
      fotos: [
        { foto: 'ramo-novia-coral.webp', alt: 'Ramo de novia en tonos coral', pie: 'Ramo en coral' },
        { foto: 'ramo-novia-rosa-cinta.webp', alt: 'Ramo de novia rosa con cinta', pie: 'Ramo con cinta' },
        { foto: 'cesta-mimbre-rosa.webp', alt: 'Cesta de mimbre con flor preservada', pie: 'Canastilla' },
        { foto: 'ramo-cesta-blanco.webp', alt: 'Ramo blanco en cesta de esparto', pie: 'Conjunto en blanco' },
        { foto: 'prendido-malva.webp', alt: 'Prendido malva de flor preservada', pie: 'Prendido malva' },
        { foto: 'prendidos-rosa-blanco.webp', alt: 'Prendidos rosa y blanco', pie: 'Prendidos' },
        { foto: 'ramo-novia-conjunto-rosa.webp', alt: 'Ramo de novia y cesta a conjunto', pie: 'Conjunto rosa' },
        { foto: 'prendido-tarjeta.webp', alt: 'Prendido sobre tarjeta', pie: 'Detalle prendido' },
      ],
    },
  },
  {
    slug: 'comuniones',
    nombre: 'Comuniones',
    titulo: 'Flores preservadas para comuniones',
    h1: 'Flores preservadas para comuniones',
    descripcion: 'Letras florales con el nombre, ramos y detalles de flor preservada para comuniones. Un recuerdo personalizado que dura para siempre. Pide presupuesto.',
    intro: 'Letras florales con el nombre, ramos y detalles en flor preservada para el día de la comunión. Un recuerdo que dura para siempre, hecho a medida.',
    tarjeta: { foto: 'letra-floral-rosa-r.webp', alt: 'Letra floral con el nombre para comunión', texto: 'Letras con el nombre, ramos y detalles.' },
    tipos: [
      { foto: 'letra-floral-rosa-r.webp', alt: 'Letra floral con el nombre para comunión', tag: 'Comunión', h3: 'Letras con el nombre', p: 'La inicial o el nombre del niño o niña en flor preservada. El recuerdo del gran día.' },
      { foto: 'ramo-novia-mini.webp', alt: 'Ramo pequeño de flor preservada', tag: 'Detalle', h3: 'Ramos y ramilletes', p: 'Pequeños ramos para la niña de comunión o para regalar.' },
      { foto: 'cesta-multicolor.webp', alt: 'Cesta de flor preservada multicolor', tag: 'Centros', h3: 'Centros y cestas', p: 'Composiciones para la mesa, la iglesia o el photocall.' },
      { foto: 'prendido-vivo.webp', alt: 'Prendido colorido de flor preservada', tag: 'Invitados', h3: 'Prendidos y detalles', p: 'Prendidos y pequeños recuerdos para acompañantes.' },
    ],
    galeria: {
      h2: 'Letras y detalles de comunión',
      fotos: [
        { foto: 'letra-m-rosa.webp', alt: 'Letra M floral rosa', pie: 'Letra con nombre' },
        { foto: 'letra-s-iluminada.webp', alt: 'Letra S iluminada', pie: 'Letra iluminada' },
        { foto: 'letra-floral-iluminada-v.webp', alt: 'Letra V floral iluminada', pie: 'Letra iluminada' },
        { foto: 'letra-s-floral.webp', alt: 'Letra S floral', pie: 'Letra floral' },
        { foto: 'cesta-blanca-multicolor.webp', alt: 'Cesta blanca con flores', pie: 'Centro' },
        { foto: 'centros-velas-botellas.webp', alt: 'Centros con velas', pie: 'Centro con velas' },
      ],
    },
  },
  {
    slug: 'bautizos',
    nombre: 'Bautizos',
    titulo: 'Flores preservadas para bautizos',
    h1: 'Flores preservadas para bautizos',
    descripcion: 'Detalles de flor preservada para bautizos: la inicial del bebé, cestas, prendidos y decoración. Dulces, delicados y personalizados. Pide presupuesto.',
    intro: 'Detalles dulces y delicados en flor preservada para dar la bienvenida a los más pequeños: la inicial del bebé, cestas, prendidos y decoración.',
    tarjeta: { foto: 'letra-d-bautizo.webp', alt: 'Letra floral para bautizo de flor preservada', texto: 'Detalles dulces para dar la bienvenida.' },
    tipos: [
      { foto: 'letra-d-bautizo.webp', alt: 'Letra floral para bautizo de flor preservada', tag: 'Bautizo', h3: 'Letras y nombres', p: 'La inicial del bebé en flor preservada, dulce y delicada.' },
      { foto: 'prendidos-rosa-blanco.webp', alt: 'Prendidos de flor preservada rosa y blanco', tag: 'Detalle', h3: 'Prendidos y recuerdos', p: 'Pequeños detalles para padrinos e invitados.' },
      { foto: 'cesta-mimbre-rosa.webp', alt: 'Cesta de mimbre con flor preservada', tag: 'Cestas', h3: 'Cestas y canastillas', p: 'Canastillas decoradas para el día del bautizo.' },
      { foto: 'aro-eucalipto-preservado.webp', alt: 'Aro de eucalipto preservado', tag: 'Decoración', h3: 'Decoración', p: 'Aros y detalles para ambientar la celebración.' },
    ],
    galeria: {
      h2: 'Detalles de bautizo',
      fotos: [
        { foto: 'letra-d-iluminada.webp', alt: 'Letra D iluminada', pie: 'Letra iluminada' },
        { foto: 'canastilla-mimbre.webp', alt: 'Canastilla de mimbre', pie: 'Canastilla' },
        { foto: 'prendido-tarjeta.webp', alt: 'Prendido sobre tarjeta', pie: 'Prendido' },
        { foto: 'ramo-novia-blanco-hortensia.webp', alt: 'Composición blanca con hortensia', pie: 'En blanco' },
        { foto: 'centro-cesta-gris.webp', alt: 'Detalle floral de flor preservada', pie: 'Detalle' },
      ],
    },
  },
  {
    slug: 'cumpleanos',
    nombre: 'Cumpleaños',
    titulo: 'Flores preservadas para cumpleaños y aniversarios',
    h1: 'Flores preservadas para cumpleaños',
    descripcion: 'Números y letras florales, ramos y centros de flor preservada para cumpleaños y aniversarios. Un regalo que dura mucho más. Pide presupuesto.',
    intro: 'Números y letras florales, ramos y centros en flor preservada para celebrar cumpleaños y aniversarios. Un regalo que dura mucho más que las flores frescas.',
    tarjeta: { foto: 'numero-50-aniversario.webp', alt: 'Número floral para cumpleaños y aniversarios', texto: 'Números, letras y centros para celebrar.' },
    tipos: [
      { foto: 'numero-50-aniversario.webp', alt: 'Número floral iluminado para aniversario', tag: 'Aniversarios', h3: 'Números florales', p: 'Números para cumpleaños redondos, bodas de plata y de oro.' },
      { foto: 'letra-m-rosa.webp', alt: 'Letra floral con el nombre', tag: 'Personalizado', h3: 'Letras con el nombre', p: 'La inicial o el nombre del cumpleañero en flor preservada.' },
      { foto: 'ramo-multicolor.webp', alt: 'Ramo multicolor de flor preservada', tag: 'Regalo', h3: 'Ramos de cumpleaños', p: 'Ramos llenos de color que duran mucho más que los frescos.' },
      { foto: 'cesta-multicolor.webp', alt: 'Cesta de flor preservada multicolor', tag: 'Centros', h3: 'Centros y cestas', p: 'Detalles alegres para sorprender y decorar.' },
    ],
    galeria: {
      h2: 'Números, letras y centros',
      fotos: [
        { foto: 'numero-floral.webp', alt: 'Pieza floral personalizada con el nombre sobre base de madera', pie: 'Con nombre' },
        { foto: 'letra-s-iluminada.webp', alt: 'Letra S iluminada', pie: 'Letra iluminada' },
        { foto: 'jaula-vintage-flor-preservada.webp', alt: 'Jaula vintage con flores', pie: 'Pieza decorativa' },
        { foto: 'centros-velas-botellas.webp', alt: 'Centros con velas', pie: 'Centro con velas' },
        { foto: 'cesta-blanca-multicolor.webp', alt: 'Cesta blanca con flores', pie: 'Cesta' },
      ],
    },
  },
  {
    slug: 'regalos',
    nombre: 'Regalos',
    titulo: 'Regalos de flores preservadas personalizados',
    h1: 'Regalos de flor preservada',
    descripcion: 'Regalos de flor preservada que no se marchitan: corazones, centros y composiciones para el Día de la Madre, San Valentín, Navidad y más. Hechos a mano.',
    intro: 'Un regalo que no se marchita. Corazones, centros y composiciones personalizadas para el Día de la Madre, San Valentín, Navidad o cualquier ocasión que merezca un detalle único.',
    tarjeta: { foto: 'corazon-rojo-rosas.webp', alt: 'Corazón de flor preservada con rosas rojas', texto: 'Día de la Madre, San Valentín, Navidad y más.' },
    tipos: [
      { foto: 'corazon-rojo-rosas.webp', alt: 'Corazón de flor preservada con rosas rojas', tag: 'San Valentín', h3: 'Corazones', p: 'Corazones de flor preservada con rosas. El regalo romántico que perdura.' },
      { foto: 'centros-velas-botellas.webp', alt: 'Centros con velas y flor preservada', tag: 'Hogar', h3: 'Centros con velas', p: 'Composiciones con velas y flor preservada para decorar y regalar.' },
      { foto: 'cesta-multicolor.webp', alt: 'Cesta de flor preservada multicolor', tag: 'Detalle', h3: 'Cestas y centros', p: 'Cestas decoradas listas para sorprender en cualquier fecha.' },
      { foto: 'ramo-multicolor.webp', alt: 'Ramo multicolor de flor preservada', tag: 'Cumpleaños', h3: 'Ramos preservados', p: 'Ramos llenos de color que duran mucho más que un ramo tradicional.' },
      { foto: 'aro-eucalipto-preservado.webp', alt: 'Aro decorativo de eucalipto preservado', tag: 'Decoración', h3: 'Aros decorativos', p: 'Aros de eucalipto y flor para colgar y decorar cualquier espacio.' },
      { foto: 'corazon-flor-preservada-rojo.webp', alt: 'Corazón de flor preservada rojo y rosa', tag: 'Día de la Madre', h3: 'Personalizados', p: 'Cuéntame tu idea y creo un regalo único, a medida de quien lo recibe.' },
    ],
    galeria: {
      h2: 'Detalles que perduran',
      fotos: [
        { foto: 'cesta-blanca-multicolor.webp', alt: 'Cesta blanca con flores', pie: 'Cesta blanca' },
        { foto: 'cesta-multicolor.webp', alt: 'Cesta multicolor', pie: 'Cesta de color' },
        { foto: 'prendido-vivo.webp', alt: 'Prendido colorido de flor preservada', pie: 'Prendido' },
        { foto: 'centros-velas.webp', alt: 'Botes de cristal con rosa y flor preservada', pie: 'Rosa en bote de cristal' },
        { foto: 'ramo-multicolor.webp', alt: 'Ramo multicolor', pie: 'Ramo de color' },
        { foto: 'jaula-vintage-flor-preservada.webp', alt: 'Jaula vintage decorada con flor preservada', pie: 'Jaula vintage' },
      ],
    },
  },
  // ---- Celebraciones nuevas (textos nuevos, no proceden de la web actual): validar antes de publicar. ----
  {
    slug: 'aniversarios',
    nombre: 'Aniversarios',
    titulo: 'Flores preservadas para aniversarios de boda',
    h1: 'Flores preservadas para aniversarios',
    descripcion: 'Regalos de aniversario con flor preservada: números florales para bodas de plata y de oro, corazones con rosas y ramos que duran años. Hechos a mano y a medida.',
    intro: 'Un aniversario celebra lo que dura. Números florales para las bodas de plata y de oro, corazones con rosas y ramos de flor preservada que no se marchitan.',
    tarjeta: { foto: 'corazon-flor-preservada-rojo.webp', alt: 'Corazón de flor preservada en rojo y rosa', texto: 'Bodas de plata y de oro, aniversarios de pareja.' },
    bloques: [
      {
        h2: 'Bodas de plata, de oro y aniversarios redondos',
        p: [
          'El número floral iluminado se hace con la cifra que indiques: 25 para las bodas de plata, 50 para las de oro o los años que cumpláis.',
          'Sirve de decoración durante la celebración y después se queda en casa como recuerdo.',
        ],
      },
      {
        h2: 'Aniversario de pareja',
        p: [
          'Los corazones de flor preservada con rosas son la pieza más pedida para regalar en pareja. Como detalle, la rosa blanca en bote de cristal; y si prefieres un ramo, el ramo preservado multicolor.',
        ],
      },
      {
        h2: 'Un ramo inspirado en el de vuestra boda',
        p: ['Si te gustaría regalar un ramo inspirado en el de vuestra boda, envíame una foto y te digo qué se puede hacer con flor preservada.'],
      },
    ],
    faqs: [
      { q: '¿Qué números se pueden encargar?', a: 'Cualquier cifra: el número se hace por encargo con la que indiques en el carrito.' },
      { q: '¿Se pueden elegir los colores?', a: 'Sí. Las piezas se pueden encargar a medida en colores y tamaño.' },
      { q: '¿Cuánto dura la flor preservada?', a: 'Se mantiene bonita durante años en interior, lejos del sol directo y de la humedad, y sin regarla nunca.' },
    ],
    ver: [{ texto: 'Cumpleaños', href: '/cumpleanos/' }, { texto: 'San Valentín', href: '/san-valentin/' }, { texto: 'Bodas', href: '/bodas/' }],
  },
  {
    slug: 'nacimientos',
    nombre: 'Nacimientos',
    titulo: 'Flores preservadas para nacimientos y bebés',
    h1: 'Flores preservadas para celebrar un nacimiento',
    descripcion: 'Regalos de nacimiento con flor preservada: la inicial del bebé en flor, cestas y detalles que no necesitan agua ni jarrón. Hechos a mano y personalizados.',
    intro: 'La inicial del bebé en flor preservada, cestas y detalles para dar la enhorabuena. No necesitan agua ni jarrón y se quedan en su habitación como recuerdo.',
    tarjeta: { foto: 'letra-d-iluminada.webp', alt: 'Letra D floral iluminada de flor preservada', texto: 'La inicial del bebé y detalles para dar la enhorabuena.' },
    bloques: [
      {
        h2: 'La inicial del bebé',
        p: ['La letra floral se hace por encargo con la inicial o el nombre que indiques, con o sin luces. Es el regalo de nacimiento más personal de la tienda.'],
      },
      {
        h2: 'Un regalo que no da trabajo',
        p: [
          'Un ramo fresco obliga a buscar un jarrón y a cambiar el agua justo en los días con menos tiempo. La flor preservada se coloca sobre un mueble y no pide nada más.',
          'Si la visita es en el hospital, pregunta antes si el centro admite flores en la habitación.',
        ],
      },
      {
        h2: 'En la habitación del bebé',
        p: ['Colócala fuera del alcance del bebé y de los niños pequeños: es una pieza decorativa delicada, no un juguete.'],
      },
    ],
    faqs: [
      { q: '¿Se puede personalizar con el nombre?', a: 'Sí. Las letras florales se hacen con la inicial o el nombre que indiques en el carrito.' },
      { q: '¿Sirve también como regalo de bautizo?', a: 'Sí. Los detalles de bautizo tienen además su propia página, con canastillas y prendidos.' },
      { q: '¿Necesita algún cuidado?', a: 'No hay que regarla. Solo evitar el sol directo y la humedad, y retirar el polvo con un plumero o aire frío.' },
    ],
    ver: [{ texto: 'Bautizos', href: '/bautizos/' }, { texto: 'Letras y números', href: '/letras-y-numeros-florales/' }],
  },
  {
    slug: 'graduaciones',
    nombre: 'Graduaciones',
    titulo: 'Ramos de graduación de flor preservada',
    h1: 'Flores preservadas para graduaciones',
    descripcion: 'Ramos de graduación y detalles de flor preservada que se conservan como recuerdo del día. Hechos a mano y a medida, en los colores que elijas.',
    intro: 'El ramo de graduación que no hay que tirar a la semana: flor preservada para guardar el recuerdo del día junto a la orla.',
    tarjeta: { foto: 'ramo-multicolor.webp', alt: 'Ramo multicolor de flor preservada', texto: 'Ramos y detalles para guardar con la orla.' },
    bloques: [
      {
        h2: 'El ramo de graduación',
        p: [
          'El ramo preservado multicolor y el ramo pequeño son los que mejor encajan. A medida, se pueden preparar en los colores de la beca o de la facultad.',
        ],
      },
      {
        h2: 'Aguanta la ceremonia y las fotos',
        p: ['No necesita agua, así que aguanta el acto, las fotos y la celebración sin estropearse. Solo hay que protegerlo de la lluvia.'],
      },
      {
        h2: 'Un detalle para acompañar',
        p: ['Si prefieres algo más pequeño, el prendido colorido o la rosa blanca en bote de cristal.'],
      },
    ],
    faqs: [
      { q: '¿Con cuánta antelación hay que pedirlo?', a: 'Entre mayo y julio se concentran graduaciones, comuniones y bodas: cuanto antes lo encargues, mejor. Como no se marchita, puedes tenerlo en casa semanas antes.' },
      { q: '¿Se puede hacer en los colores de la beca?', a: 'Sí. Los ramos se pueden encargar a medida en color y tamaño.' },
    ],
    ver: [{ texto: 'Ramos', href: '/ramos-preservados/' }, { texto: 'Regalos para profesores', href: '/regalos-para-profesores/' }],
  },
  {
    slug: 'pedida-de-mano',
    nombre: 'Pedida de mano',
    titulo: 'Flores preservadas para la pedida de mano',
    h1: 'Flores preservadas para la pedida de mano',
    descripcion: 'Ramo y detalles de flor preservada para la pedida de mano: un regalo para la novia o para la anfitriona que se conserva como recuerdo. Hecho a mano y a medida.',
    intro: 'El ramo para la novia o el detalle para la anfitriona, en flor preservada: el primer recuerdo de la boda que se conserva.',
    tarjeta: { foto: 'ramo-novia-rosa-cinta.webp', alt: 'Ramo de flor preservada en tonos rosa con cinta', texto: 'El ramo para la novia o el detalle para la anfitriona.' },
    bloques: [
      {
        h2: 'Qué flores llevar a una pedida',
        p: [
          'En una pedida es habitual llevar flores a la novia o a la anfitriona. Con flor preservada, el detalle no dura una semana: se queda como recuerdo del día.',
          'Las piezas que mejor encajan son el ramo preservado, la cesta de mimbre en tonos rosa y, para la mesa, los centros con velas.',
        ],
      },
      {
        h2: 'A juego con la boda',
        p: ['Si el ramo de novia también va a ser de flor preservada, la pedida es un buen momento para empezar a hablar de colores y estilo.'],
      },
    ],
    faqs: [
      { q: '¿Se puede hacer a juego con el futuro ramo de novia?', a: 'Sí. Cuéntame qué colores tenéis pensados para la boda y lo preparo a medida.' },
      { q: '¿Hay que ponerlo en agua?', a: 'No. La flor preservada nunca se riega: el agua estropea la conservación.' },
    ],
    ver: [{ texto: 'Bodas', href: '/bodas/' }, { texto: 'Ramos', href: '/ramos-preservados/' }],
  },
  {
    slug: 'regalos-para-profesores',
    nombre: 'Regalos para profesores',
    titulo: 'Regalos para profesores de flor preservada',
    h1: 'Regalos para profesores con flor preservada',
    descripcion: 'Regalos de fin de curso para profesores con flor preservada: detalles hechos a mano que no se marchitan en vacaciones. Presupuesto para varias unidades.',
    intro: 'Un detalle de fin de curso que no se marchita durante las vacaciones. Para regalar de parte de una familia o de toda la clase.',
    tarjeta: { foto: 'centros-velas.webp', alt: 'Botes de cristal con una rosa blanca y flor preservada', texto: 'Detalles de fin de curso, de una familia o de toda la clase.' },
    bloques: [
      {
        h2: 'Detalle individual o regalo de toda la clase',
        p: [
          'Como detalle de una familia, la rosa blanca en bote de cristal o el prendido colorido.',
          'Como regalo conjunto de la clase, una cesta de flor preservada o una letra floral con la inicial del profesor o la profesora.',
        ],
      },
      {
        h2: 'Varios profesores',
        p: ['Si hay que regalar a tutores, especialistas y personal del comedor, escríbeme con el número de unidades y la fecha y preparo un presupuesto.'],
      },
      {
        h2: 'El final de curso llega con calor',
        p: ['Un ramo fresco regalado el último día pasa mal el verano. La flor preservada no necesita agua: solo hay que evitar el sol directo.'],
      },
    ],
    faqs: [
      { q: '¿Se pueden encargar varias unidades iguales?', a: 'Sí. Escríbeme con el número de unidades y la fecha y te preparo un presupuesto a medida.' },
      { q: '¿Cuándo hay que pedirlo?', a: 'El final de curso cambia según la comunidad autónoma y el centro. Como no se marchita, se puede comprar con semanas de antelación.' },
    ],
    ver: [{ texto: 'Graduaciones', href: '/graduaciones/' }, { texto: 'Regalos', href: '/regalos/' }],
  },
  {
    slug: 'jubilaciones',
    nombre: 'Jubilaciones',
    titulo: 'Regalos de jubilación con flor preservada',
    h1: 'Regalos de jubilación con flor preservada',
    descripcion: 'Regalos de jubilación con flor preservada hecha a mano: cestas, piezas decorativas y números personalizados para despedir a un compañero o celebrar una nueva etapa.',
    intro: 'Para despedir a una compañera o celebrar el comienzo de una etapa: una pieza hecha a mano que se lleva a casa y se queda.',
    tarjeta: { foto: 'jaula-vintage-flor-preservada.webp', alt: 'Jaula vintage decorada con flor preservada', texto: 'El regalo de los compañeros para una nueva etapa.' },
    bloques: [
      {
        h2: 'El regalo de los compañeros',
        p: [
          'Para un regalo conjunto, la cesta blanca con flores, la jaula vintage o el aro de eucalipto: piezas decorativas que caben en cualquier casa.',
          'Para personalizarlo, un número floral con los años trabajados o una letra con su inicial.',
        ],
      },
      {
        h2: 'Si lo organiza la empresa',
        p: ['Para varias jubilaciones a lo largo del año o un detalle en un evento de despedida, consulta la página de regalos de empresa.'],
      },
    ],
    faqs: [
      { q: '¿Se puede personalizar?', a: 'Sí. Los números y las letras se hacen con la cifra o la inicial que indiques, y el resto de piezas se pueden encargar a medida en colores y tamaño.' },
      { q: '¿Necesita cuidados?', a: 'No necesita agua ni luz especial. Solo hay que evitar el sol directo y la humedad.' },
    ],
    ver: [{ texto: 'Regalos de empresa', href: '/servicios/regalos-de-empresa/' }, { texto: 'Regalos', href: '/regalos/' }],
  },
];

// Fechas señaladas. Textos nuevos (no proceden de la web actual): revisar antes de publicar.
export const festividades = [
  {
    slug: 'navidad',
    nombre: 'Navidad',
    regla: { tipo: 'fija', mes: 12, dia: 25 },
    titulo: 'Flores preservadas para Navidad {anio}',
    h1: 'Flores preservadas para Navidad',
    descripcion: 'Regalos y decoración de Navidad {anio} con flor preservada hecha a mano: centros con velas, aros de eucalipto, cestas y detalles que no se marchitan.',
    gancho: 'Centros con velas, aros y detalles hechos a mano que aguantan todas las fiestas.',
    intro: [
      'La flor preservada es flor natural que conserva su aspecto durante años, sin agua ni mantenimiento. En Navidad eso significa una decoración que se mantiene igual de bonita de principio a fin de las fiestas.',
      'Como regalo tiene además una ventaja práctica: puede comprarse con antelación, porque no se marchita.',
    ],
    bloques: [
      {
        h2: 'Ideas para decorar y regalar en Navidad',
        p: [
          'Para la mesa: los centros con velas en botellas de cristal y las cestas de flor preservada.',
          'Para decorar: el aro de eucalipto y flor preservada, para colgar en casa.',
          'Para regalar: la rosa blanca en bote de cristal o la jaula vintage.',
        ],
      },
      {
        h2: 'Encargos a medida para Navidad',
        p: ['Si buscas una pieza en otros colores o tamaño, cuéntame tu idea: adapto colores, tamaño y estilo a quien lo recibe.'],
      },
    ],
    faqs: [
      { q: '¿Se puede colgar el aro en la puerta de la calle?', a: 'La flor preservada es para interior: conviene evitar la humedad alta, el sol directo y la intemperie.' },
      { q: '¿Hay que regar la flor preservada?', a: 'No. Nunca hay que regarla: el agua estropea la conservación.' },
      { q: '¿Y si el regalo es para Reyes?', a: 'Los regalos para el 6 de enero tienen su propia página, con su fecha límite de pedido.' },
    ],
  },
  {
    slug: 'reyes',
    nombre: 'Reyes',
    regla: { tipo: 'fija', mes: 1, dia: 6 },
    titulo: 'Regalos de Reyes {anio} con flor preservada',
    h1: 'Regalos de Reyes con flor preservada',
    descripcion: 'Regalos de Reyes {anio} con flor preservada hecha a mano: letras con el nombre, corazones y piezas decorativas que se pueden comprar con antelación.',
    gancho: 'Un regalo de Reyes que se puede dejar comprado en diciembre.',
    intro: [
      'El 6 de enero, día de Reyes, es la fecha principal de regalos de las fiestas en España. La flor preservada puede comprarse en diciembre y esperar hasta la mañana de Reyes sin estropearse, porque no necesita agua.',
    ],
    bloques: [
      {
        h2: 'Ideas de regalo para Reyes',
        p: [
          'Una letra floral con el nombre de quien la recibe es un regalo personalizado que se queda a la vista todo el año.',
          'Los corazones de flor preservada y la jaula vintage son piezas decorativas para quien disfruta de tener flores en casa. Como detalle, la rosa blanca en bote de cristal.',
        ],
      },
    ],
    faqs: [
      { q: '¿Cómo guardo el regalo hasta el día 6?', a: 'En un lugar seco, lejos del sol directo y de la humedad. No hay que regarlo.' },
      { q: '¿Se puede personalizar?', a: 'Sí. Las letras y los números se hacen con la inicial o la cifra que indiques, y el resto de piezas se pueden encargar a medida en colores y tamaño.' },
    ],
  },
  {
    slug: 'san-valentin',
    nombre: 'San Valentín',
    regla: { tipo: 'fija', mes: 2, dia: 14 },
    titulo: 'Flores preservadas para San Valentín {anio}',
    h1: 'Flores preservadas para San Valentín',
    descripcion: 'Regalos de San Valentín {anio} con flor preservada: corazones con rosas, rosas en bote de cristal y ramos hechos a mano que no se marchitan.',
    gancho: 'El regalo romántico que perdura.',
    intro: [
      'El 14 de febrero se regalan flores. Un ramo fresco dura unos días; la flor preservada es flor natural que conserva su textura y su color durante años, sin agua.',
      'Por eso un corazón de flor preservada con rosas es una alternativa al ramo de San Valentín: el gesto es el mismo y el regalo se queda.',
    ],
    bloques: [
      {
        h2: 'Qué regalar en San Valentín',
        p: [
          'Los corazones de flor preservada con rosas son la pieza pensada para la fecha.',
          'Como detalle, la rosa blanca en bote de cristal. Y si prefieres un ramo, el ramo preservado multicolor.',
        ],
      },
      {
        h2: 'Hecho a medida',
        p: ['Si quieres el corazón en otros tonos o en otro tamaño, cuéntame tu idea y lo preparo a medida.'],
      },
    ],
    faqs: [
      { q: '¿Cuándo hay que pedir para que llegue antes de San Valentín?', a: 'La fecha límite de pedido de este año aparece al principio de esta página. Cuanto antes se pida, más margen hay.' },
      { q: '¿Cuánto dura la flor preservada?', a: 'Se mantiene bonita durante años en interior, lejos del sol directo y de la humedad, y sin regarla nunca.' },
    ],
  },
  {
    slug: 'dia-de-la-mujer',
    nombre: 'Día de la Mujer',
    regla: { tipo: 'fija', mes: 3, dia: 8 },
    titulo: 'Flores preservadas para el Día de la Mujer {anio}',
    h1: 'Flores preservadas para el Día de la Mujer',
    descripcion: 'Detalles de flor preservada para el 8 de marzo, Día de la Mujer {anio}: prendidos, rosas en bote de cristal, ramos y cestas hechos a mano.',
    gancho: 'Un detalle para el 8 de marzo que no se marchita.',
    intro: [
      'El 8 de marzo es habitual tener un detalle con compañeras, amigas o familiares, y las flores son la elección más repetida. Con flor preservada, nadie tiene que buscar un jarrón ni acordarse del agua.',
    ],
    bloques: [
      {
        h2: 'Detalles para el 8 de marzo',
        p: [
          'Como detalle individual, el prendido colorido o la rosa blanca en bote de cristal.',
          'Para un regalo más personal, el ramo preservado multicolor o una cesta de flor preservada.',
          'Si necesitas varias unidades para un equipo o una asociación, pídeme presupuesto.',
        ],
      },
    ],
    faqs: [
      { q: '¿Se pueden encargar varias unidades iguales?', a: 'Sí. Escríbeme con el número de unidades y la fecha y te preparo un presupuesto a medida.' },
      { q: '¿Necesitan algún cuidado?', a: 'No necesitan agua ni luz especial. Solo hay que evitar el sol directo y la humedad.' },
    ],
  },
  {
    slug: 'sant-jordi',
    nombre: 'Sant Jordi',
    regla: { tipo: 'fija', mes: 4, dia: 23 },
    titulo: 'Rosas preservadas para Sant Jordi {anio}',
    h1: 'Rosas preservadas para Sant Jordi',
    descripcion: 'Sant Jordi {anio}: rosas y corazones de flor preservada hechos a mano para el 23 de abril. Una rosa que no se marchita.',
    gancho: 'La rosa del 23 de abril, para guardarla junto al libro.',
    intro: [
      'El 23 de abril, día de Sant Jordi, en Cataluña se regalan rosas y libros. La rosa preservada cumple la tradición y añade algo que la fresca no puede: seguir en la estantería, junto al libro, cuando llegue el Sant Jordi siguiente.',
    ],
    bloques: [
      {
        h2: 'La rosa de Sant Jordi, en flor preservada',
        p: [
          'La rosa en bote de cristal es el detalle más cercano a la rosa de Sant Jordi. El corazón con rosas rojas es la pieza para un regalo mayor.',
          'Si prefieres la rosa en rojo, como manda la tradición, pídemela a medida.',
        ],
      },
    ],
    faqs: [
      { q: '¿La rosa preservada es una rosa de verdad?', a: 'Sí. La flor preservada es flor 100% natural a la que, en su mejor momento, se sustituye la savia por una solución a base de glicerina vegetal.' },
      { q: '¿Hay que ponerla en agua?', a: 'No. La flor preservada nunca se riega: el agua estropea la conservación.' },
    ],
  },
  {
    slug: 'dia-de-la-madre',
    nombre: 'Día de la Madre',
    regla: { tipo: 'primer-domingo', mes: 5 },
    titulo: 'Flores preservadas para el Día de la Madre {anio}',
    h1: 'Flores preservadas para el Día de la Madre',
    descripcion: 'Regalos para el Día de la Madre {anio} con flor preservada hecha a mano: corazones, ramos, cestas y letras personalizadas que no se marchitan.',
    gancho: 'Flores para mamá que siguen ahí cuando vuelvas a visitarla.',
    intro: [
      'En España el Día de la Madre se celebra el primer domingo de mayo. Las flores son el regalo más repetido de la fecha, y también el más efímero.',
      'La flor preservada es flor natural que conserva su aspecto durante años sin agua ni cuidados: un regalo con sentido para una madre a la que le gusta tener flores en casa.',
    ],
    bloques: [
      {
        h2: 'Ideas de regalo para el Día de la Madre',
        p: [
          'El corazón de flor preservada en rojo y rosa es una pieza pensada para regalar. Si prefiere los ramos, el ramo preservado multicolor; y para decorar, una cesta de mimbre en tonos rosa o el aro de eucalipto.',
          'Para un regalo personalizado, la letra floral con su inicial.',
        ],
      },
      {
        h2: 'El Día de la Madre cae en domingo',
        p: ['El regalo tiene que llegar antes del fin de semana. La fecha límite de pedido de este año aparece al principio de esta página.'],
      },
    ],
    faqs: [
      { q: '¿Qué día es el Día de la Madre en España?', a: 'El primer domingo de mayo. La fecha exacta de este año y el último día para pedir aparecen al principio de esta página.' },
      { q: '¿Puedo pedir un regalo personalizado?', a: 'Sí. Cuéntame tu idea y creo un regalo único, a medida de quien lo recibe.' },
      { q: '¿La flor preservada necesita algún cuidado?', a: 'Casi ninguno: no regarla, no exponerla al sol directo y mantenerla lejos de la humedad. El polvo se retira con un plumero o aire frío, sin frotar.' },
    ],
  },
  {
    slug: 'dia-del-padre',
    nombre: 'Día del Padre',
    regla: { tipo: 'fija', mes: 3, dia: 19 },
    titulo: 'Día del Padre {anio}: regalos de flor preservada',
    h1: 'Regalos para el Día del Padre con flor preservada',
    descripcion: 'Día del Padre {anio}, 19 de marzo: piezas de flor preservada hechas a mano, como el aro de eucalipto o una letra con su inicial. Sin riego ni cuidados.',
    gancho: 'Verde, sobrio y sin riego: flor preservada para el 19 de marzo.',
    intro: [
      'En España el Día del Padre se celebra el 19 de marzo, día de San José. No es la fecha más floral del calendario, y por eso una pieza de flor preservada es un regalo distinto: decora su casa o su despacho y no le da trabajo.',
    ],
    bloques: [
      {
        h2: 'Qué regalar el Día del Padre',
        p: [
          'Las piezas con más verde que flor son las que mejor encajan: el aro de eucalipto preservado, para colgar en casa o en el despacho, y los centros con velas para la mesa.',
          'Para un regalo personalizado, una letra floral con su inicial, o un número floral si coincide con un cumpleaños redondo. Los colores se eligen a medida.',
        ],
      },
      {
        h2: 'Para quien no quiere cuidar plantas',
        p: ['La flor preservada no se riega ni necesita luz especial: solo hay que mantenerla lejos del sol directo y de la humedad.'],
      },
    ],
    faqs: [
      { q: '¿Qué día es el Día del Padre en España?', a: 'El 19 de marzo, festividad de San José. Según el año y la comunidad autónoma puede ser festivo o laborable.' },
      { q: '¿Se pueden pedir las piezas en otros colores?', a: 'Sí. Las piezas se pueden encargar a medida en colores y tamaño: cuéntame tu idea.' },
    ],
  },
  {
    slug: 'dia-de-los-abuelos',
    nombre: 'Día de los Abuelos',
    regla: { tipo: 'fija', mes: 7, dia: 26 },
    titulo: 'Día de los Abuelos {anio}: flores preservadas',
    h1: 'Flores preservadas para el Día de los Abuelos',
    descripcion: 'Día de los Abuelos {anio}, 26 de julio: regalos de flor preservada hechos a mano que no necesitan riego ni cuidados. Cestas, detalles y letras con su inicial.',
    gancho: 'Flores para los abuelos que no hay que regar ni cambiar de agua.',
    intro: [
      'El 26 de julio, festividad de San Joaquín y Santa Ana, se celebra en España el Día de los Abuelos. Cae en pleno verano, cuando un ramo fresco dura menos por el calor. La flor preservada no necesita agua y se mantiene igual todo el verano en interior.',
    ],
    bloques: [
      {
        h2: 'Ideas de regalo para los abuelos',
        p: [
          'Para decorar el salón, una cesta de mimbre en tonos rosa o la cesta multicolor. Como detalle, la rosa blanca en bote de cristal.',
          'Para un regalo de parte de los nietos, una letra floral con la inicial de la abuela o del abuelo.',
        ],
      },
      {
        h2: 'Un regalo sin tareas',
        p: ['No hay que cambiar el agua, podar ni recordar el riego. Solo colocarla lejos del sol directo y de la humedad.'],
      },
    ],
    faqs: [
      { q: '¿Cuándo es el Día de los Abuelos?', a: 'El 26 de julio. La fecha límite de pedido de este año aparece al principio de esta página.' },
      { q: '¿Necesita algún cuidado?', a: 'No necesita agua ni luz especial. El polvo se retira con un plumero o aire frío, sin frotar.' },
    ],
  },
  {
    slug: 'todos-los-santos',
    nombre: 'Todos los Santos',
    regla: { tipo: 'fija', mes: 11, dia: 1 },
    titulo: 'Flores preservadas para Todos los Santos {anio}',
    h1: 'Flores preservadas para Todos los Santos',
    descripcion: 'Todos los Santos {anio}, 1 de noviembre: cuándo sirven las flores preservadas para recordar a un ser querido y cuándo no. Piezas de interior hechas a mano.',
    gancho: 'Para recordar en casa o en un espacio interior, sin agua ni mantenimiento.',
    intro: [
      'El 1 de noviembre es tradición llevar flores a quienes ya no están. Antes de elegir flor preservada para esta fecha conviene saber una cosa: es una flor para interior.',
      'En una lápida o un nicho al aire libre, la lluvia, el rocío y el sol la estropean en poco tiempo. Para el cementerio, la flor fresca o la artificial de exterior son mejor opción. La flor preservada tiene sentido en casa y en espacios interiores y resguardados.',
    ],
    bloques: [
      {
        h2: 'Dónde sí funciona',
        p: [
          'En casa, junto a una fotografía o en un rincón de recuerdo: una pieza que permanece todo el año.',
          'En columbarios y nichos interiores o protegidos de la lluvia y del sol, si el recinto lo permite.',
        ],
      },
      {
        h2: 'Piezas sobrias',
        p: ['La rosa blanca en bote de cristal, los centros con velas y el aro de eucalipto son las piezas más sobrias de la tienda. Una composición solo en blanco y verde se prepara a medida.'],
      },
    ],
    faqs: [
      { q: '¿Sirven las flores preservadas para el cementerio?', a: 'Solo si el lugar está a cubierto. En exterior, la lluvia, la humedad y el sol las estropean: para una lápida al aire libre es mejor la flor fresca o la artificial de exterior.' },
      { q: '¿Cuánto duran en interior?', a: 'Se mantienen bonitas durante años, lejos del sol directo y de la humedad, y sin regarlas nunca.' },
    ],
  },
];

// Textos y tarifas de comprarflorespreservadas.com/talleres.
export const talleres = {
  titulo: 'Talleres de flor preservada presenciales y online',
  h1: 'Talleres de arte floral',
  descripcion: 'Aprende a crear tus propias composiciones de flor preservada en talleres presenciales y online, para todos los niveles. Consulta fechas y reserva tu plaza.',
  intro: 'Aprende a crear tus propias composiciones con flor preservada. Talleres presenciales y online para todos los niveles, sin experiencia previa.',
  modalidades: [
    {
      sobre: 'Presenciales',
      h2: 'Talleres presenciales',
      p: 'Una experiencia creativa en grupo reducido. Te enseño las técnicas paso a paso y te llevas tu propia composición terminada a casa.',
      puntos: ['Todos los materiales incluidos.', 'Grupos reducidos y trato personalizado.', 'Ideal para regalar o para una actividad entre amigas.'],
      foto: 'eucalipto-preservado.webp',
      alt: 'Materiales de flor preservada para un taller',
    },
    {
      sobre: 'Online',
      h2: 'Talleres online',
      p: 'Aprende desde casa, a tu ritmo, con mis talleres online. Te guío en cada paso para que crees tu composición estés donde estés.',
      puntos: ['Acceso cómodo desde cualquier lugar.', 'Explicaciones claras, paso a paso.', 'Opción de kit de materiales (consultar).'],
      foto: 'aro-eucalipto-preservado.webp',
      alt: 'Aro de flor preservada creado en un taller online',
    },
  ],
  tarifas: [
    {
      h3: 'Presenciales',
      filas: [
        { texto: 'Individual · 1 hora', precio: 60 },
        { texto: 'Individual · ramo de novia · 2 horas', precio: 140 },
        { texto: 'En grupo · 1 hora', nota: 'por persona', precio: 50 },
        { texto: 'En grupo · ramo de novia · 2 horas', nota: 'por persona', precio: 120 },
      ],
    },
    {
      h3: 'Online',
      filas: [
        { texto: 'Individual · 1 hora', precio: 50 },
        { texto: 'Individual · ramo de novia · 2 horas', precio: 120 },
      ],
    },
  ],
  notaTarifas: 'Materiales incluidos y te llevas tu propia composición a casa. Plazas limitadas a 4 personas por taller.',
  pasos: [
    { h3: 'Escríbeme', p: 'Cuéntame qué taller te interesa (presencial u online) y para cuántas personas.' },
    { h3: 'Reservamos fecha', p: 'Te confirmo disponibilidad, detalles y forma de reserva.' },
    { h3: 'A crear', p: 'Disfruta de la experiencia y llévate tu propia composición de flor preservada.' },
  ],
};

// Guías. Textos nuevos (no proceden de la web actual): revisar antes de publicar.
export const guias = [
  {
    slug: 'que-son-las-flores-preservadas',
    titulo: 'Qué son las flores preservadas y cómo se hacen',
    descripcion: 'Qué es una flor preservada, cómo es el proceso de preservación y en qué se diferencia de una flor seca o artificial.',
    resumen: 'Flores naturales que conservan su aspecto durante años sin agua: qué son y cómo se consiguen.',
    cuerpo: `
<p>Una flor preservada es una flor natural que ha pasado por un tratamiento para conservar su forma, su color y su tacto durante mucho tiempo sin necesidad de agua ni de luz. No es una flor seca ni una flor artificial: es la misma flor, con su estructura intacta.</p>
<h2>Cómo se preserva una flor</h2>
<p>El proceso, a grandes rasgos, tiene tres pasos:</p>
<ol>
<li><strong>Corte.</strong> La flor se corta en su mejor momento.</li>
<li><strong>Sustitución de la savia.</strong> La savia se sustituye por una solución a base de glicerina vegetal. Es lo que evita que la flor se seque y se marchite.</li>
<li><strong>Color.</strong> Durante el proceso la flor pierde parte de su pigmento, por lo que se añaden colorantes. Por eso existen flores preservadas en colores que no se dan en la naturaleza.</li>
</ol>
<p>El resultado es una flor que conserva su textura, su flexibilidad y su color durante mucho tiempo.</p>
<h2>Qué flores se preservan</h2>
<p>La rosa y la hortensia son de las más habituales, pero también se preservan eucalipto, paniculata, helechos, musgo y otros follajes. No todas las especies responden bien al tratamiento.</p>
<h2>Cuánto duran</h2>
<p>En interior se mantienen bonitas durante años. La humedad alta y el sol directo acortan su duración. Lo explicamos con detalle en la <a href="{base}/guia/cuidados-flores-preservadas/">guía de cuidados</a>.</p>
<h2>Ventajas e inconvenientes</h2>
<ul>
<li><strong>A favor:</strong> no necesitan agua ni mantenimiento, duran años y pueden comprarse con antelación.</li>
<li><strong>En contra:</strong> no tienen el aroma de una flor recién cortada, no son aptas para exterior y son delicadas al roce.</li>
</ul>
`,
  },
  {
    slug: 'cuidados-flores-preservadas',
    titulo: 'Flores preservadas: cuánto duran y cómo cuidarlas',
    descripcion: 'Cuánto dura la flor preservada y qué cuidados necesita: agua, luz, humedad y limpieza.',
    resumen: 'Duración y los cuatro cuidados que marcan la diferencia.',
    cuerpo: `
<p>La flor preservada se mantiene bonita durante años en interior. No hay una cifra exacta: depende sobre todo de la humedad y de la luz del lugar donde esté.</p>
<h2>Los cuatro cuidados básicos</h2>
<ol>
<li><strong>Sin agua.</strong> Nunca las riegues; el agua estropea la conservación.</li>
<li><strong>Lejos del sol directo.</strong> La luz intensa puede desvanecer los colores.</li>
<li><strong>Ambiente seco.</strong> Evita la humedad alta y el exterior a la intemperie.</li>
<li><strong>Limpieza suave.</strong> Retira el polvo con un plumero o aire frío, sin frotar.</li>
</ol>
<h2>Dónde colocarlas</h2>
<p>En un lugar de interior, luminoso pero sin sol directo. Baños y cocinas, por la humedad, no son buenos sitios.</p>
<h2>Cómo guardarlas</h2>
<p>Si quieres guardar una pieza durante un tiempo, hazlo en un lugar seco, sin luz directa y donde no reciba golpes ni roces.</p>
`,
  },
  {
    slug: 'flores-preservadas-secas-o-artificiales',
    titulo: 'Flores preservadas, secas o artificiales',
    descripcion: 'Diferencias entre flores preservadas, flores secas y flores artificiales: origen, aspecto, tacto y cuidados, para saber cuál elegir.',
    resumen: 'Tres opciones que duran más que la flor fresca, comparadas.',
    cuerpo: `
<p>Las tres duran más que una flor fresca, pero son productos distintos. La elección depende de qué aspecto buscas y de dónde vas a colocarlas.</p>
<div class="tabla-scroll"><table>
<thead><tr><th></th><th>Preservadas</th><th>Secas</th><th>Artificiales</th></tr></thead>
<tbody>
<tr><th>Origen</th><td>Flor natural tratada</td><td>Flor natural deshidratada</td><td>Tela, plástico u otros materiales</td></tr>
<tr><th>Aspecto</th><td>El de la flor natural</td><td>Rústico, colores apagados</td><td>Depende de la calidad</td></tr>
<tr><th>Tacto</th><td>Suave y flexible</td><td>Rígido y quebradizo</td><td>Sintético</td></tr>
<tr><th>Agua</th><td>No</td><td>No</td><td>No</td></tr>
<tr><th>Exterior</th><td>No</td><td>No</td><td>Sí, según material</td></tr>
</tbody>
</table></div>
<h2>Cuándo elegir flores preservadas</h2>
<p>Cuando quieres el aspecto y el tacto de la flor natural y que dure años. Es la opción habitual para regalar y para conservar un recuerdo, como un ramo de novia.</p>
<h2>Cuándo elegir flores secas</h2>
<p>Cuando buscas una estética campestre o rústica y no te importa que la flor se vea seca.</p>
<h2>Cuándo elegir flores artificiales</h2>
<p>Para exteriores o para lugares con mucha humedad.</p>
<p>Más detalle sobre el proceso en <a href="{base}/guia/que-son-las-flores-preservadas/">qué son las flores preservadas</a>.</p>
`,
  },
];
