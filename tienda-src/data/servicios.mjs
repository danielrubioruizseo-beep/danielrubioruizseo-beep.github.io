// Servicios para negocios, eventos y empresas.
// TEXTOS NUEVOS (no proceden de comprarflorespreservadas.com): antes de publicar hay que validar
// con la titular qué servicios presta, en qué zona hace montaje y con qué condiciones.
// No se publican precios, clientes ni casos: no hay datos reales de ninguno.
// {zona} se sustituye por cfg.servicios.zona.

export const serviciosHub = {
  titulo: 'Servicios de arte floral para negocios y eventos',
  h1: 'Servicios de arte floral',
  descripcion:
    'Diseño de escaparates, decoración floral de negocios y eventos, y regalos de empresa con flor preservada hecha a mano. Proyectos a medida desde Alcorcón (Madrid).',
  intro: 'Además de las piezas de la tienda, diseño proyectos a medida con flor preservada para escaparates, locales, eventos y empresas.',
};

const PASOS = (primero) => [
  primero,
  { h3: 'Propuesta y presupuesto', p: 'Te envío una propuesta de diseño con las piezas y su presupuesto, sin compromiso.' },
  { h3: 'Elaboración a mano', p: 'Preparo cada pieza artesanalmente. Al ser flor preservada, puede estar lista con antelación.' },
  { h3: 'Montaje o envío', p: 'Montaje presencial en {zona}. Para otras zonas, te envío las piezas listas para colocar.' },
];

export const servicios = [
  {
    slug: 'diseno-de-escaparates',
    nombre: 'Diseño de escaparates',
    titulo: 'Diseño de escaparates florales en Madrid',
    h1: 'Diseño de escaparates con flor preservada',
    descripcion:
      'Diseño y montaje de escaparates con flor preservada: flor natural que aguanta toda la campaña sin agua ni reposiciones. Proyectos a medida desde Alcorcón (Madrid).',
    intro: 'Escaparates con flor natural que no se marchita: la composición llega al último día de campaña igual que el primero, sin agua ni reposiciones.',
    tipoServicio: 'Diseño de escaparates',
    local: true,
    tipoFormulario: 'Escaparate',
    mensajeWa: 'Hola, me gustaría pedir presupuesto para el escaparate de mi negocio',
    tarjeta: 'Composiciones de flor natural que aguantan toda la campaña.',
    foto: 'aro-eucalipto-preservado.webp',
    alt: 'Aro de eucalipto y flor preservada, una de las piezas que se usan en escaparates',
    incluye: [
      ['Diseño a medida', 'parto de tu marca, de tu producto y de las medidas del escaparate.'],
      ['Piezas hechas a mano', 'aros, guirnaldas, centros, letras y composiciones creadas para tu espacio.'],
      ['Montaje', 'presencial en {zona}; para otras zonas, piezas listas para colocar.'],
      ['Cambio por campaña', 'el diseño se renueva con cada temporada y las piezas se pueden guardar y reutilizar.'],
    ],
    tarjetas: {
      sobre: 'Para qué negocios',
      h2: 'Un escaparate para cada tipo de comercio',
      lista: [
        { h3: 'Moda y complementos', p: 'Composiciones que acompañan al producto sin taparlo y cambian con cada colección.' },
        { h3: 'Novias y ceremonia', p: 'Ramos, aros y centros de flor preservada a juego con los vestidos y los complementos expuestos.' },
        { h3: 'Belleza y estética', p: 'Peluquerías y centros de estética: flor natural en el escaparate y en la recepción.' },
        { h3: 'Pastelerías y cafeterías', p: 'Decoración de temporada para la vitrina y la entrada, lejos de zonas de vapor.' },
      ],
    },
    bloques: [
      {
        h2: 'Por qué flor preservada en un escaparate',
        p: [
          'Un escaparate con flor fresca pide agua y reposición cada pocos días. La flor preservada es flor natural tratada para conservar su aspecto sin agua: no gotea, no se marchita y no hay que reponerla durante la campaña.',
          'Frente a la flor artificial, conserva el tacto y el aspecto de la flor natural, porque lo es.',
        ],
      },
      {
        h2: 'El sol: lo que hay que planificar',
        p: [
          'La luz solar directa desvanece los colores de la flor preservada. En escaparates orientados al sol conviene colocar las piezas fuera de la franja de sol directo, protegerlas con el toldo o prever la renovación de las más expuestas.',
          'También hay que evitar la humedad alta y la condensación en el cristal. Por eso lo primero que pido es la orientación del escaparate y unas fotos a distintas horas.',
        ],
      },
    ],
    campanas: true,
    pasos: PASOS({ h3: 'Cuéntame tu escaparate', p: 'Medidas, fotos, orientación, qué vendes y para qué campaña o fecha lo necesitas.' }),
    faqs: [
      { q: '¿Cuánto cuesta un escaparate con flor preservada?', a: 'Depende del tamaño, del número de piezas y de si incluye montaje. Cada proyecto se presupuesta a medida y sin compromiso.' },
      { q: '¿Cuánto dura la flor preservada en un escaparate?', a: 'En interior y sin sol directo se mantiene durante años. En un escaparate, la duración depende sobre todo de las horas de sol directo que reciba; por eso se estudia la orientación antes de diseñarlo.' },
      { q: '¿Se pueden reutilizar las piezas?', a: 'Sí. Como no se marchitan, se pueden guardar en un lugar seco y sin luz directa y volver a usarse en otra campaña o dentro del local.' },
      { q: '¿Necesita mantenimiento?', a: 'No hay que regar. Basta con retirar el polvo con un plumero o aire frío, sin frotar.' },
      { q: '¿Trabajas fuera de Madrid?', a: 'Trabajo desde Alcorcón (Madrid). Para otras zonas preparo las piezas y las envío listas para colocar: cuéntame dónde está tu negocio.' },
    ],
    productos: ['aro-eucalipto', 'jaula-vintage', 'centros-con-velas', 'letra-floral-iluminada'],
    h2Productos: 'Piezas de la tienda que funcionan en un escaparate',
  },
  {
    slug: 'decoracion-floral-para-negocios',
    nombre: 'Decoración de negocios',
    titulo: 'Decoración floral para negocios en Madrid',
    h1: 'Decoración floral para negocios y locales',
    descripcion:
      'Decoración con flor preservada para tiendas, restaurantes, hoteles, clínicas y oficinas: flor natural sin riego ni mantenimiento, diseñada a medida para tu local.',
    intro: 'Flor natural para recepciones, mostradores, mesas y paredes que no necesita riego, luz especial ni reposición semanal.',
    tipoServicio: 'Decoración floral de locales comerciales',
    local: true,
    tipoFormulario: 'Decoración de negocio',
    mensajeWa: 'Hola, me gustaría pedir presupuesto para decorar mi negocio con flor preservada',
    tarjeta: 'Recepciones, mostradores, mesas y paredes sin riego ni reposición.',
    foto: 'centros-velas-botellas.webp',
    alt: 'Centros con velas y flor preservada en botellas de cristal',
    incluye: [
      ['Estudio del espacio', 'luz, humedad, zonas de paso y estilo del local.'],
      ['Piezas a medida', 'centros de mostrador y de mesa, aros y composiciones de pared, letras con la inicial o el nombre del negocio.'],
      ['Los colores de tu marca', 'adapto colores, tamaño y estilo a la imagen del negocio.'],
      ['Instalación o envío', 'presencial en {zona}; para otras zonas, piezas listas para colocar.'],
    ],
    tarjetas: {
      sobre: 'Por sector',
      h2: 'Dónde encaja la flor preservada',
      lista: [
        { h3: 'Tiendas y showrooms', p: 'Piezas para mostrador, probadores y zona de caja, a juego con el escaparate.' },
        { h3: 'Restaurantes y cafeterías', p: 'Centros de mesa y composiciones de sala que no hay que cambiar cada semana. Siempre lejos de cocinas y zonas de vapor.' },
        { h3: 'Hoteles y alojamientos', p: 'Recepción, zonas comunes y habitaciones con flor natural que no necesita servicio de reposición.' },
        { h3: 'Clínicas y centros de estética', p: 'Salas de espera y recepciones con flor natural, sin agua ni mantenimiento.' },
        { h3: 'Oficinas y despachos', p: 'Recepción, salas de reuniones y zonas comunes.' },
        { h3: 'Inauguraciones', p: 'Decoración para el día de la apertura que después se queda en el local.' },
      ],
    },
    bloques: [
      {
        h2: 'Qué cambia frente a la flor fresca',
        p: [
          'La flor fresca hay que reponerla cada pocos días; la preservada se instala una vez y se mantiene durante años en interior. No necesita jarrón, agua ni luz especial.',
          'A cambio, no tiene el aroma de la flor recién cortada y es delicada al roce: conviene colocarla fuera de las zonas de paso.',
        ],
      },
      {
        h2: 'Dónde funciona y dónde no',
        p: [
          'Funciona en interiores secos y sin sol directo: recepciones, salas, mostradores, estanterías y paredes.',
          'No es para terrazas, fachadas, baños ni cocinas: la intemperie, el vapor y la humedad alta la estropean. Si tu local tiene alguna de estas zonas, lo tenemos en cuenta al decidir dónde va cada pieza.',
        ],
      },
    ],
    pasos: PASOS({ h3: 'Cuéntame tu local', p: 'Tipo de negocio, fotos del espacio, medidas aproximadas y estilo que buscas.' }),
    faqs: [
      { q: '¿Cada cuánto hay que cambiar la decoración?', a: 'Por conservación, no hace falta: en interior y bien ubicada, la flor preservada se mantiene durante años. Se puede renovar por temporada o por cambio de imagen.' },
      { q: '¿Qué mantenimiento necesita?', a: 'Ninguno de riego. Solo hay que retirar el polvo de vez en cuando con un plumero o aire frío, sin frotar.' },
      { q: '¿Se puede colocar en la terraza o en la fachada?', a: 'No. La flor preservada es para interior: la lluvia, la humedad y el sol directo la estropean.' },
      { q: '¿Puedo ver una propuesta antes de decidir?', a: 'Sí. Te preparo una propuesta con presupuesto, sin compromiso.' },
      { q: '¿Cuánto cuesta?', a: 'Depende del número de piezas, de su tamaño y de si incluye instalación. Cada proyecto se presupuesta a medida.' },
    ],
    productos: ['centros-con-velas', 'cesta-blanca-con-flores', 'aro-eucalipto', 'jaula-vintage'],
    h2Productos: 'Piezas de la tienda para decorar un local',
  },
  {
    slug: 'decoracion-floral-de-eventos',
    nombre: 'Decoración de eventos',
    titulo: 'Decoración floral de eventos con flor preservada',
    h1: 'Decoración floral de eventos',
    descripcion:
      'Decoración con flor preservada para bodas, comuniones y eventos de empresa: centros de mesa, photocall y detalles que se conservan después del evento.',
    intro: 'Centros de mesa, composiciones para el photocall y detalles para invitados en flor preservada. Se preparan con antelación y se conservan después del evento.',
    tipoServicio: 'Decoración floral de eventos',
    local: true,
    tipoFormulario: 'Evento',
    mensajeWa: 'Hola, me gustaría pedir presupuesto de decoración floral para un evento',
    tarjeta: 'Centros de mesa, photocall y detalles para invitados.',
    foto: 'canastilla-mimbre.webp',
    alt: 'Canastilla de mimbre decorada con flor preservada rosa',
    incluye: [
      ['Centros de mesa', 'cestas, centros con velas y composiciones para el banquete.'],
      ['Ceremonia', 'aros, canastillas para las arras y detalles para ambientar el espacio.'],
      ['Photocall', 'composiciones florales para el rincón de fotos.'],
      ['Detalles para invitados', 'prendidos, ramilletes y pequeños recuerdos.'],
    ],
    tarjetas: {
      sobre: 'Tipos de evento',
      h2: 'Bodas, celebraciones y eventos de empresa',
      lista: [
        { h3: 'Bodas', p: 'Decoración de ceremonia y banquete a juego con el ramo de novia y los prendidos.', href: '/bodas/' },
        { h3: 'Comuniones', p: 'Letras con el nombre, centros y composiciones para la mesa o el photocall.', href: '/comuniones/' },
        { h3: 'Bautizos', p: 'Canastillas, la inicial del bebé y detalles para padrinos e invitados.', href: '/bautizos/' },
        { h3: 'Aniversarios y cumpleaños', p: 'Números florales para la celebración, centros y detalles de mesa.', href: '/aniversarios/' },
        { h3: 'Eventos de empresa', p: 'Presentaciones, cenas de empresa e inauguraciones con los colores de la marca.' },
        { h3: 'Regalos para asistentes', p: 'Un detalle de flor preservada por invitado o por mesa.', href: '/servicios/regalos-de-empresa/' },
      ],
    },
    bloques: [
      {
        h2: 'Ventajas en un evento',
        p: [
          'La decoración puede estar terminada días o semanas antes: no depende de la flor disponible a última hora y no se marchita durante la celebración.',
          'Después del evento se conserva. Los centros pueden regalarse a los invitados o quedarse en casa como recuerdo.',
        ],
      },
      {
        h2: 'Eventos al aire libre',
        p: [
          'La flor preservada es para interior, pero un evento de unas horas al aire libre no es problema con tiempo seco. Lo que hay que evitar es la lluvia, el rocío y el sol directo prolongado.',
          'Si el evento es en exterior, dímelo desde el principio para decidir qué piezas van a cubierto.',
        ],
      },
    ],
    pasos: PASOS({ h3: 'Cuéntame tu evento', p: 'Fecha, lugar, número de invitados o de mesas y los colores que tienes en mente.' }),
    faqs: [
      { q: '¿Con cuánta antelación hay que encargarlo?', a: 'Cuanto antes, mejor, para reservar fecha. Como la flor preservada no se marchita, las piezas pueden estar terminadas mucho antes del evento.' },
      { q: '¿Qué pasa con la decoración después del evento?', a: 'Se conserva: no hay que tirarla. Puedes quedártela, repartirla entre los invitados o reutilizarla en otra celebración.' },
      { q: '¿Montáis la decoración en el lugar del evento?', a: 'Depende del lugar y de la fecha: trabajo desde Alcorcón (Madrid). También puedo enviar las piezas listas para colocar.' },
      { q: '¿Cuánto cuesta?', a: 'Depende del número de piezas y de su tamaño. Cada evento se presupuesta a medida y sin compromiso.' },
    ],
    productos: ['centros-con-velas', 'canastilla-mimbre-lazo', 'aro-eucalipto', 'prendidos-rosa-y-blanco'],
    h2Productos: 'Piezas de la tienda para eventos',
  },
  {
    slug: 'regalos-de-empresa',
    nombre: 'Regalos de empresa',
    titulo: 'Regalos de empresa con flor preservada',
    h1: 'Regalos de empresa y detalles corporativos',
    descripcion:
      'Regalos de empresa con flor preservada hecha a mano: detalles para clientes y equipos en Navidad, el 8 de marzo o aniversarios. Presupuesto por unidades.',
    intro: 'Detalles para clientes, equipos y colaboradores que no se marchitan ni necesitan cuidados. Pedidos de varias unidades con presupuesto a medida.',
    tipoServicio: 'Regalos de empresa',
    local: false,
    tipoFormulario: 'Regalos de empresa',
    mensajeWa: 'Hola, me gustaría pedir presupuesto de regalos de empresa con flor preservada',
    tarjeta: 'Detalles para clientes y equipos, por unidades.',
    foto: 'centros-velas.webp',
    alt: 'Botes de cristal con una rosa blanca y flor preservada',
    incluye: [
      ['Pedidos por unidades', 'la misma pieza repetida para un equipo o una lista de clientes.'],
      ['Colores a medida', 'adapto colores y estilo a la imagen de la empresa.'],
      ['Sin prisas de última hora', 'la flor preservada no se marchita: se puede encargar y repartir con antelación.'],
      ['Envíos a toda España', 'consúltame el envío a una o a varias direcciones.'],
    ],
    tarjetas: {
      sobre: 'Cuándo regalar',
      h2: 'Fechas y motivos habituales',
      lista: [
        { h3: 'Navidad', p: 'Detalles para clientes y equipos que duran más allá de las fiestas.', href: '/navidad/' },
        { h3: 'Día de la Mujer', p: 'Un detalle para el 8 de marzo que no necesita jarrón.', href: '/dia-de-la-mujer/' },
        { h3: 'Jubilaciones y despedidas', p: 'El regalo de los compañeros para una nueva etapa.', href: '/jubilaciones/' },
        { h3: 'Aniversarios de empresa', p: 'Números florales con los años que cumple la empresa.' },
        { h3: 'Agradecimiento a clientes', p: 'Un detalle hecho a mano para cerrar un proyecto o celebrar una colaboración.' },
        { h3: 'Eventos', p: 'Regalos para asistentes y decoración del evento a juego.', href: '/servicios/decoracion-floral-de-eventos/' },
      ],
    },
    bloques: [
      {
        h2: 'Lo que conviene saber antes de pedir',
        p: [
          'Cada pieza se hace a mano, así que los pedidos grandes necesitan plazo. Para Navidad, consulta con la mayor antelación posible.',
          'Para el presupuesto necesito el número de unidades, la fecha de entrega y un presupuesto orientativo por unidad.',
        ],
      },
    ],
    pasos: PASOS({ h3: 'Cuéntame el pedido', p: 'Número de unidades, fecha de entrega, presupuesto orientativo por unidad y colores.' }).slice(0, 3).concat([
      { h3: 'Entrega', p: 'Envío a la dirección que indiques. Consúltame el envío a varias direcciones.' },
    ]),
    faqs: [
      { q: '¿Hay pedido mínimo?', a: 'Cuéntame cuántas unidades necesitas y te digo plazo y precio.' },
      { q: '¿Se pueden hacer con los colores de la empresa?', a: 'Sí. Adapto colores, tamaño y estilo a la imagen de la empresa.' },
      { q: '¿Con cuánta antelación hay que pedir?', a: 'Son piezas hechas a mano: cuantas más unidades, más plazo. Como la flor preservada no se marchita, no hay inconveniente en recibirlas antes de la fecha.' },
      { q: '¿Hacéis envíos a varias direcciones?', a: 'Consúltame: depende del número de envíos y de los destinos.' },
    ],
    productos: ['rosa-en-bote-de-cristal', 'prendido-colorido', 'centros-con-velas', 'cesta-multicolor'],
    h2Productos: 'Piezas de la tienda para regalar en empresa',
  },
];
