// Contenido editorial: categorías, festividades/ocasiones y guías.
// En los textos, {anio} se sustituye por el año de la próxima celebración.

export const categorias = [
  {
    slug: 'rosas-en-cupula',
    nombre: 'Rosas en cúpula',
    titulo: 'Rosas eternas en cúpula de cristal',
    descripcion: 'Rosas preservadas en cúpula de cristal con base de madera. Rojas, rosas, blancas o doradas con luces. No necesitan agua y duran años.',
    intro: 'La rosa eterna bajo cúpula de cristal es el formato más conocido de flor preservada. El cristal la protege del polvo y del roce, y la base de madera la convierte en una pieza lista para colocar.',
    cierre: [
      'Todas las cúpulas llevan rosas naturales preservadas, no artificiales. La diferencia se nota en el tacto del pétalo y en las pequeñas irregularidades de cada flor.',
      'Para elegir tamaño: la mini cúpula (13 cm) funciona como detalle; la estándar (22 cm) es el regalo habitual; la XL (30 cm) está pensada para aniversarios y regalos principales.',
    ],
  },
  {
    slug: 'cajas-de-rosas',
    nombre: 'Cajas de rosas',
    titulo: 'Cajas de rosas eternas preservadas',
    descripcion: 'Cajas de rosas preservadas: sombrereras redondas, cajas corazón y cajas cuadradas con 1, 7, 9, 12 o 16 rosas eternas.',
    intro: 'Rosas preservadas colocadas a mano en caja rígida: redonda, cuadrada o con forma de corazón. Se abren y ya están presentadas; se cierran y quedan protegidas.',
    cierre: [
      'El número de rosas determina el tamaño de la caja: una rosa para un detalle, siete o nueve para un regalo estándar, doce o dieciséis para una ocasión señalada.',
      'Todas las cajas incluyen tarjeta. La dedicatoria se escribe en el carrito, antes de pagar.',
    ],
  },
  {
    slug: 'rosas-eternas',
    nombre: 'Rosas eternas',
    titulo: 'Rosas eternas de tallo largo',
    descripcion: 'Rosas eternas preservadas de tallo largo, sueltas o en trío. La rosa de siempre, sin agua y sin que se marchite.',
    intro: 'La rosa preservada con su tallo y sus hojas: el gesto clásico de regalar una rosa, con una duración de años en lugar de días.',
    cierre: [
      'Una rosa eterna de tallo largo se coloca en un jarrón seco. No hay que cortar el tallo ni cambiar el agua, porque no la necesita.',
    ],
  },
  {
    slug: 'ramos-preservados',
    nombre: 'Ramos preservados',
    titulo: 'Ramos de flores preservadas',
    descripcion: 'Ramos de flores preservadas con hortensia, rosas, lavanda, eucalipto y paniculata. También ramos de novia preservados.',
    intro: 'Ramos compuestos a mano con flores y follaje preservados: hortensia, rosa, lavanda, eucalipto y paniculata. Volumen de ramo fresco, sin fecha de caducidad a una semana.',
    cierre: [
      'Un ramo preservado se coloca en un jarrón sin agua, lejos de la luz solar directa y de la humedad.',
      'Cada ramo se monta a mano: la posición exacta de cada flor cambia ligeramente de una unidad a otra.',
    ],
  },
  {
    slug: 'decoracion',
    nombre: 'Coronas y decoración',
    titulo: 'Coronas, cuadros y centros de flores preservadas',
    descripcion: 'Decoración con flores preservadas: coronas de eucalipto, coronas de Navidad, cuadros de flores y centros de mesa que no necesitan riego.',
    intro: 'Piezas de decoración hechas con flores y follaje preservados: coronas para puerta o pared, cuadros de flores y centros de mesa.',
    cierre: [
      'Todo el material preservado es para interior. En exterior, la lluvia y el sol directo lo estropean en poco tiempo.',
    ],
  },
];

export const festividades = [
  {
    slug: 'navidad',
    tipo: 'festividad',
    nombre: 'Navidad',
    regla: { tipo: 'fija', mes: 12, dia: 25 },
    titulo: 'Flores preservadas para Navidad {anio}',
    h1: 'Flores preservadas para Navidad',
    descripcion: 'Decoración y regalos de Navidad {anio} con flores preservadas: coronas de Navidad, centros de mesa y rosas eternas en cúpula con luces.',
    gancho: 'Coronas, centros de mesa y rosas eternas que aguantan todas las fiestas.',
    intro: [
      'La decoración navideña con planta fresca tiene un problema conocido: a mitad de fiestas empieza a secarse y a soltar agujas. El abeto y las flores preservadas mantienen el aspecto del primer día durante toda la temporada, sin riego.',
      'Como regalo de Navidad, una rosa eterna tiene además una ventaja práctica: puede comprarse con semanas de antelación sin que pierda nada por esperar.',
    ],
    bloques: [
      {
        h2: 'Qué regalar en Navidad con flores preservadas',
        p: [
          'Para decorar la casa propia o la de quien invita: la corona de Navidad preservada para la puerta y el centro de mesa para la cena de Nochebuena.',
          'Para regalar: la cúpula con rosa dorada y luces LED es la pieza más navideña de la colección. Para un amigo invisible, la mini caja con una rosa eterna entra en casi cualquier presupuesto.',
        ],
      },
      {
        h2: 'Plazos de entrega en Navidad',
        p: [
          'En diciembre las empresas de transporte van más cargadas y los plazos se alargan. Conviene pedir con margen.',
        ],
      },
    ],
    faqs: [
      { q: '¿La corona de Navidad preservada se puede poner en la puerta de la calle?', a: 'Solo si la puerta está resguardada de la lluvia y del sol directo, como en un rellano o un porche cubierto. A la intemperie el material preservado se deteriora.' },
      { q: '¿Se puede reutilizar la decoración preservada otro año?', a: 'Sí. Guardada en su caja, en un lugar seco y oscuro, una corona o un centro preservado suele aguantar varias temporadas.' },
      { q: '¿Y si el regalo es para Reyes?', a: 'Los regalos para el 6 de enero tienen su propia página en el calendario de regalos, con su fecha límite de pedido.' },
    ],
  },
  {
    slug: 'reyes',
    tipo: 'festividad',
    nombre: 'Reyes',
    regla: { tipo: 'fija', mes: 1, dia: 6 },
    titulo: 'Rosas eternas para regalar en Reyes {anio}',
    h1: 'Rosas eternas para regalar en Reyes',
    descripcion: 'Regalos de Reyes {anio} con rosas eternas y flores preservadas: cúpulas, cajas de rosas y ramos que se pueden comprar con antelación.',
    gancho: 'Un regalo de Reyes que se puede dejar comprado en diciembre.',
    intro: [
      'El 6 de enero, día de Reyes, es en España la fecha principal de regalos de las fiestas. Las flores preservadas tienen aquí una ventaja clara sobre las frescas: pueden comprarse en diciembre y esperar envueltas hasta la mañana de Reyes sin estropearse.',
    ],
    bloques: [
      {
        h2: 'Ideas de regalo para Reyes',
        p: [
          'La cúpula con rosa dorada y luces es la pieza más vistosa para abrir el día 6. La caja de doce rosas en tonos pastel y el cuadro de flores preservadas son regalos pensados para quedarse a la vista en casa.',
          'Como detalle para acompañar otro regalo, la mini caja con una rosa eterna.',
        ],
      },
      {
        h2: 'Plazos de entrega entre Navidad y Reyes',
        p: [
          'Entre el 25 de diciembre y el 6 de enero hay varios festivos sin reparto y el transporte acumula retrasos. Lo prudente es hacer el pedido antes de fin de año.',
        ],
      },
    ],
    faqs: [
      { q: '¿Puedo pedir ahora y recibirlo más cerca de Reyes?', a: 'Sí. En el carrito puedes indicar la fecha de entrega deseada. Aun así, al ser flores preservadas, no hay inconveniente en recibirlas antes y guardarlas en su caja.' },
      { q: '¿Cómo guardo el regalo hasta el día 6?', a: 'En su caja original, cerrada, en un lugar seco y sin luz directa.' },
    ],
  },
  {
    slug: 'san-valentin',
    tipo: 'festividad',
    nombre: 'San Valentín',
    regla: { tipo: 'fija', mes: 2, dia: 14 },
    titulo: 'Rosas eternas para San Valentín {anio}',
    h1: 'Rosas eternas para San Valentín',
    descripcion: 'Regalos de San Valentín {anio} con rosas eternas preservadas: cúpulas de cristal, cajas corazón y rosas de tallo largo que no se marchitan.',
    gancho: 'La rosa roja de San Valentín, sin que dure solo una semana.',
    intro: [
      'El 14 de febrero se regalan rosas rojas. La rosa fresca dura unos días; la rosa preservada es una rosa natural tratada para conservar su forma, color y tacto durante años, sin agua.',
      'Por eso la rosa eterna se ha convertido en una alternativa habitual al ramo de San Valentín: el gesto es el mismo y el regalo permanece.',
    ],
    bloques: [
      {
        h2: 'Qué rosa eterna elegir para San Valentín',
        p: [
          'La cúpula de cristal con rosa roja es la opción clásica. La caja corazón con dieciséis rosas es el regalo de mayor impacto, y la rosa de tallo largo es la más parecida a regalar una rosa de floristería.',
          'Si es un primer San Valentín o buscas un detalle, la mini caja con una rosa eterna cumple sin exagerar.',
        ],
      },
      {
        h2: 'Significado del color de la rosa',
        p: [
          'El rojo se asocia al amor romántico y es el color tradicional del día. El rosa se relaciona con el cariño y la admiración, y el blanco con los comienzos. Son convenciones, no reglas: el color que le guste a quien la recibe es siempre mejor elección.',
        ],
      },
    ],
    faqs: [
      { q: '¿Cuándo hay que pedir para que llegue antes de San Valentín?', a: 'Febrero es temporada alta para las empresas de transporte. La fecha límite de pedido de este año aparece al principio de esta página; cuanto antes se pida, más margen hay ante cualquier incidencia.' },
      { q: '¿Se puede enviar directamente a la persona que recibe el regalo?', a: 'Sí. Indica su dirección como dirección de envío y escribe la dedicatoria en el carrito. El paquete no incluye factura ni precios.' },
      { q: '¿Cuánto dura una rosa eterna?', a: 'Bien cuidada, normalmente entre uno y tres años. Lejos del sol directo y de la humedad, y sin regarla nunca.' },
    ],
  },
  {
    slug: 'dia-de-la-mujer',
    tipo: 'festividad',
    nombre: 'Día de la Mujer',
    regla: { tipo: 'fija', mes: 3, dia: 8 },
    titulo: 'Flores preservadas para el Día de la Mujer {anio}',
    h1: 'Flores preservadas para el Día de la Mujer',
    descripcion: 'Detalles con flores preservadas para el 8 de marzo, Día de la Mujer {anio}: rosas eternas individuales, ramos de lavanda y pedidos para empresas.',
    gancho: 'Un detalle para el 8 de marzo que no acaba en la papelera el día 15.',
    intro: [
      'El 8 de marzo muchas empresas, asociaciones y equipos tienen un detalle con sus compañeras. Las flores son la elección habitual, y las preservadas resuelven el principal inconveniente de la flor fresca en una oficina: nadie tiene que buscar un jarrón ni acordarse del agua.',
    ],
    bloques: [
      {
        h2: 'Detalles individuales y pedidos para equipos',
        p: [
          'Para regalar a varias personas, la mini caja con una rosa eterna es el formato más práctico: mismo detalle para todas, fácil de repartir y de llevarse a casa.',
          'Para un regalo personal, el ramo de lavanda y paniculata o la cúpula en rosa empolvado.',
          'Los pedidos de más de diez unidades tienen precio por cantidad. Escríbenos con el número de unidades y la fecha de entrega.',
        ],
      },
    ],
    faqs: [
      { q: '¿Hacéis pedidos para empresas con factura?', a: 'Sí. Indica los datos fiscales en las notas del pedido o escríbenos antes de comprar si necesitas presupuesto.' },
      { q: '¿Se puede personalizar la tarjeta con el logotipo de la empresa?', a: 'En pedidos por cantidad, sí. Hay que solicitarlo con antelación suficiente para imprimir las tarjetas.' },
    ],
  },
  {
    slug: 'sant-jordi',
    tipo: 'festividad',
    nombre: 'Sant Jordi',
    regla: { tipo: 'fija', mes: 4, dia: 23 },
    titulo: 'Rosas eternas para Sant Jordi {anio}',
    h1: 'Rosas eternas para Sant Jordi',
    descripcion: 'Rosas de Sant Jordi {anio} que no se marchitan: rosas eternas preservadas de tallo largo, en cúpula o en caja, para el 23 de abril.',
    gancho: 'La rosa del 23 de abril, para guardarla junto al libro.',
    intro: [
      'El 23 de abril, día de Sant Jordi, en Cataluña se regalan rosas y libros. La tradición pide una rosa roja; la rosa preservada la cumple y añade algo que la fresca no puede: seguir en la estantería, junto al libro, cuando llegue el Sant Jordi siguiente.',
    ],
    bloques: [
      {
        h2: 'La rosa de Sant Jordi, en versión preservada',
        p: [
          'La rosa eterna de tallo largo es la más fiel a la rosa de parada: una sola rosa roja con su tallo y sus hojas. La cúpula de cristal es la opción para quien quiere convertirla en un objeto decorativo.',
          'Para regalar a compañeras de trabajo, alumnas o clientas, la mini caja con una rosa permite repartir muchas sin que ninguna llegue mustia al final del día.',
        ],
      },
    ],
    faqs: [
      { q: '¿La rosa eterna de Sant Jordi es una rosa de verdad?', a: 'Sí. Es una rosa natural cortada en su mejor momento y sometida a un proceso de preservación que sustituye su savia por una solución conservante.' },
      { q: '¿Se puede regalar una rosa de otro color?', a: 'La tradición es la rosa roja, pero cada vez se regalan más rosas de otros colores. También hay rosa azul, rosa empolvado y blanca.' },
    ],
  },
  {
    slug: 'dia-de-la-madre',
    tipo: 'festividad',
    nombre: 'Día de la Madre',
    regla: { tipo: 'primer-domingo', mes: 5 },
    titulo: 'Flores preservadas para el Día de la Madre {anio}',
    h1: 'Flores preservadas para el Día de la Madre',
    descripcion: 'Regalos para el Día de la Madre {anio}: flores preservadas y rosas eternas en caja, cúpula o ramo. Con dedicatoria y envío a su domicilio.',
    gancho: 'Flores para mamá que siguen ahí cuando vuelvas a visitarla.',
    intro: [
      'En España el Día de la Madre se celebra el primer domingo de mayo. Las flores son el regalo más repetido de la fecha, y también el más efímero: un ramo fresco dura alrededor de una semana.',
      'Las flores preservadas son flores naturales que conservan su aspecto durante años sin agua ni cuidados. Para una madre que vive lejos, o a la que le gusta tener flores en casa pero no ocuparse de ellas, son un regalo que tiene sentido.',
    ],
    bloques: [
      {
        h2: 'Ideas de regalo para el Día de la Madre',
        p: [
          'La caja «Mamá», con siete rosas en rosa y lila y dedicatoria impresa, es la pieza pensada para la fecha. La caja de doce rosas en tonos pastel es la versión grande.',
          'Si prefiere los ramos, el de hortensia y eucalipto tiene el volumen de un ramo de floristería. Y para madres con poco espacio, la cúpula en rosa empolvado cabe en cualquier estantería.',
        ],
      },
      {
        h2: 'Envío directo a casa de tu madre',
        p: [
          'Puedes poner su dirección como dirección de envío y escribir la dedicatoria en el carrito. El paquete se entrega sin factura ni precios.',
          'El Día de la Madre cae siempre en domingo y los transportistas no reparten ese día: el regalo tiene que llegar, como tarde, el viernes o el sábado anterior.',
        ],
      },
    ],
    faqs: [
      { q: '¿Qué día es el Día de la Madre en España?', a: 'El primer domingo de mayo. La fecha exacta de este año y el último día para pedir aparecen al principio de esta página.' },
      { q: '¿Puedo incluir un mensaje personal?', a: 'Sí. En el carrito hay un campo de dedicatoria; el texto se imprime en la tarjeta que acompaña al regalo.' },
      { q: '¿Las flores preservadas necesitan algún cuidado?', a: 'Casi ninguno: no regarlas, no exponerlas al sol directo y mantenerlas lejos de la humedad. El polvo se retira con un pincel suave o con un secador en frío a distancia.' },
    ],
  },
  {
    slug: 'todos-los-santos',
    tipo: 'festividad',
    nombre: 'Todos los Santos',
    regla: { tipo: 'fija', mes: 11, dia: 1 },
    titulo: 'Flores preservadas para Todos los Santos {anio}',
    h1: 'Flores preservadas para Todos los Santos',
    descripcion: 'Flores preservadas para Todos los Santos {anio}: centros y rosas eternas en blanco para recordar a un ser querido, en casa o en un nicho resguardado.',
    gancho: 'Flores de recuerdo que no hay que reponer cada pocas semanas.',
    intro: [
      'El 1 de noviembre, día de Todos los Santos, es tradición llevar flores a quienes ya no están. La flor fresca en un cementerio dura pocos días y la artificial no convence a todo el mundo; la flor preservada es una flor natural que se mantiene mucho más tiempo.',
    ],
    bloques: [
      {
        h2: 'Dónde se puede colocar una flor preservada',
        p: [
          'Conviene ser claro con esto: las flores preservadas no son para exterior. La lluvia, la humedad y el sol directo las estropean.',
          'Funcionan bien en nichos acristalados, panteones y columbarios cubiertos, y en casa, junto a una fotografía. Para una lápida a la intemperie no son la opción adecuada.',
        ],
      },
      {
        h2: 'Piezas en blanco para el recuerdo',
        p: [
          'El centro blanco «Recuerdo», con rosas y hortensia preservadas, es la pieza pensada para esta fecha. La mini cúpula con rosa blanca y la caja de nueve rosas blancas son alternativas más pequeñas para tener en casa.',
        ],
      },
    ],
    faqs: [
      { q: '¿Las flores preservadas aguantan en un cementerio?', a: 'Solo en espacios resguardados: nichos con cristal, panteones o columbarios cubiertos. A la intemperie se deterioran por la humedad y el sol.' },
      { q: '¿Cuánto duran en un nicho acristalado?', a: 'Depende de la humedad y de la luz que reciba. En un espacio cerrado y seco pueden mantenerse más de un año; con sol directo el color se apaga antes.' },
    ],
  },
  {
    slug: 'black-friday',
    tipo: 'festividad',
    nombre: 'Black Friday',
    regla: { tipo: 'black-friday' },
    esVenta: true,
    titulo: 'Black Friday {anio} en flores preservadas',
    h1: 'Black Friday en flores preservadas',
    descripcion: 'Ofertas de Black Friday {anio} en rosas eternas y flores preservadas. Adelanta los regalos de Navidad: las flores preservadas no caducan.',
    gancho: 'Adelanta los regalos de Navidad: una flor preservada no pierde nada por esperar un mes.',
    intro: [
      'El Black Friday se celebra el viernes siguiente al cuarto jueves de noviembre. Para quien regala flores en Navidad es el mejor momento para comprar: al ser preservadas, pueden guardarse en su caja hasta el día de entregarlas.',
    ],
    bloques: [
      {
        h2: 'Cómo guardar una flor preservada hasta Navidad',
        p: [
          'En su caja original, cerrada, en un lugar seco y sin luz directa. No hace falta nada más.',
        ],
      },
    ],
    faqs: [
      { q: '¿Las ofertas son solo el viernes?', a: 'Las fechas exactas de cada campaña se publican en esta página cuando se acerca noviembre.' },
      { q: '¿Se puede devolver un producto comprado en Black Friday?', a: 'Sí, con las mismas condiciones que cualquier otro pedido. Están detalladas en la página de envíos y devoluciones.' },
    ],
  },
  {
    slug: 'aniversario',
    tipo: 'ocasion',
    nombre: 'Aniversario',
    titulo: 'Rosas eternas para aniversario',
    h1: 'Rosas eternas para aniversario',
    descripcion: 'Regalos de aniversario con rosas eternas preservadas: cúpulas de cristal, cajas de rosas y rosas de tallo largo que duran años.',
    gancho: 'Un regalo de aniversario que sigue ahí en el siguiente.',
    intro: [
      'Un aniversario celebra algo que dura. Regalar una flor que también dura tiene cierta lógica: la rosa preservada mantiene su aspecto durante años y se queda en casa como recuerdo de la fecha.',
    ],
    bloques: [
      {
        h2: 'Qué elegir según el aniversario',
        p: [
          'Para los primeros aniversarios, la cúpula con rosa roja o el trío de rosas de tallo largo. Para aniversarios redondos, la cúpula XL con tres rosas o la caja corazón.',
          'Un recurso habitual es regalar tantas rosas como años se cumplen: las cajas de siete, nueve, doce y dieciséis rosas cubren varios de esos números.',
        ],
      },
    ],
    faqs: [
      { q: '¿Se puede programar la entrega para un día concreto?', a: 'En el carrito puedes indicar la fecha de entrega deseada. Si por plazos de transporte no es posible cumplirla, te avisamos antes de enviar.' },
      { q: '¿La rosa eterna pierde color con el tiempo?', a: 'Con los años el tono puede suavizarse ligeramente, sobre todo si recibe luz solar directa. Lejos de la ventana se mantiene mucho mejor.' },
    ],
  },
  {
    slug: 'cumpleanos',
    tipo: 'ocasion',
    nombre: 'Cumpleaños',
    titulo: 'Flores preservadas para regalar en un cumpleaños',
    h1: 'Flores preservadas para cumpleaños',
    descripcion: 'Flores preservadas para regalar en un cumpleaños: ramos, cajas de rosas eternas y cúpulas, con dedicatoria y envío a domicilio.',
    gancho: 'Flores de cumpleaños que duran hasta el siguiente.',
    intro: [
      'Enviar flores por un cumpleaños funciona siempre, sobre todo a distancia. Con flores preservadas el regalo no se marchita a la semana y quien lo recibe no tiene que hacer nada para mantenerlo.',
    ],
    bloques: [
      {
        h2: 'Ideas por presupuesto',
        p: [
          'Hasta 35 €: la mini caja con una rosa eterna, la mini cúpula o el ramo de lavanda y paniculata.',
          'Entre 35 y 75 €: la cúpula clásica, el ramo de hortensia y eucalipto o una caja de siete rosas.',
          'Más de 75 €: la caja de doce rosas en tonos pastel o la cúpula XL.',
        ],
      },
    ],
    faqs: [
      { q: '¿Puedo enviarlo a otra dirección con un mensaje?', a: 'Sí. Pon la dirección de quien cumple años como dirección de envío y escribe la dedicatoria en el carrito.' },
      { q: '¿El paquete indica el precio?', a: 'No. Los envíos se entregan sin factura ni precios a la vista.' },
    ],
  },
  {
    slug: 'boda',
    tipo: 'ocasion',
    nombre: 'Bodas',
    titulo: 'Flores preservadas para bodas y ramos de novia',
    h1: 'Flores preservadas para bodas',
    descripcion: 'Flores preservadas para bodas: ramo de novia preservado, detalles para invitadas y regalos de boda con rosas eternas.',
    gancho: 'El ramo de novia que se puede conservar después de la boda.',
    intro: [
      'El ramo de novia preservado resuelve dos problemas del ramo fresco: puede recibirse semanas antes de la boda, sin depender de una entrega el mismo día, y se conserva después como recuerdo sin necesidad de secarlo.',
    ],
    bloques: [
      {
        h2: 'Ramo de novia, detalles para invitadas y regalos',
        p: [
          'El ramo de novia preservado en blanco y verde se elabora por encargo; conviene pedirlo con al menos un mes de antelación.',
          'Como detalle para invitadas, las mini cajas con una rosa eterna y las mini cúpulas tienen precio por cantidad.',
          'Y como regalo para los novios, la caja de nueve rosas blancas o la corona de eucalipto y rosas.',
        ],
      },
    ],
    faqs: [
      { q: '¿Con cuánta antelación hay que encargar un ramo de novia preservado?', a: 'El ramo se elabora en 7-10 días. Recomendamos pedirlo al menos un mes antes para tener margen ante cualquier cambio.' },
      { q: '¿Se puede adaptar el ramo a los colores de la boda?', a: 'Escríbenos antes de hacer el pedido con los colores y el estilo que buscas y te decimos qué es posible.' },
      { q: '¿Hacéis precio por cantidad para detalles de invitados?', a: 'Sí, a partir de diez unidades. Indícanos cantidad y fecha de la boda.' },
    ],
  },
];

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
<li><strong>Corte.</strong> La flor se corta en su punto óptimo de apertura, cuando su aspecto es el mejor.</li>
<li><strong>Sustitución de la savia.</strong> La flor absorbe una solución conservante, normalmente a base de glicerina, que reemplaza al agua y a la savia de sus tejidos. Es lo que evita que se seque y se vuelva quebradiza.</li>
<li><strong>Color.</strong> Durante el proceso la flor pierde parte de su pigmento, por lo que se añaden colorantes. Por eso existen rosas preservadas en colores que no se dan en la naturaleza, como el azul.</li>
</ol>
<p>El resultado es una flor flexible y de tacto suave, muy parecida a la fresca.</p>
<h2>Qué flores se preservan</h2>
<p>La rosa es la más habitual, pero también se preservan hortensias, lavanda, paniculata, eucalipto, helechos, musgo y otros follajes. No todas las especies responden bien al tratamiento.</p>
<h2>Cuánto duran</h2>
<p>La duración depende de las condiciones: bien cuidadas, lo normal es entre uno y tres años. La humedad alta y el sol directo la acortan. Lo explicamos con detalle en la <a href="{base}/guia/cuidados-flores-preservadas/">guía de cuidados</a>.</p>
<h2>Ventajas e inconvenientes</h2>
<ul>
<li><strong>A favor:</strong> no necesitan agua ni mantenimiento, duran años, no producen polen y pueden comprarse con antelación.</li>
<li><strong>En contra:</strong> cuestan más que la flor fresca, no tienen el aroma de una flor recién cortada, no son aptas para exterior y son delicadas al roce.</li>
</ul>
`,
  },
  {
    slug: 'cuidados-flores-preservadas',
    titulo: 'Cuánto duran las flores preservadas y cómo cuidarlas',
    descripcion: 'Cuánto dura una rosa eterna y qué cuidados necesita: luz, humedad, limpieza y errores que acortan la vida de las flores preservadas.',
    resumen: 'Duración real y los cuatro cuidados que marcan la diferencia.',
    cuerpo: `
<p>Una flor preservada bien cuidada dura normalmente entre uno y tres años. No hay una cifra exacta: depende sobre todo de la humedad y de la luz del lugar donde esté.</p>
<h2>Los cuatro cuidados básicos</h2>
<ol>
<li><strong>No regarlas.</strong> Es el error más frecuente. El agua estropea la flor preservada: no la necesita y la daña.</li>
<li><strong>Evitar el sol directo.</strong> La luz solar directa apaga el color. Mejor en un lugar luminoso pero sin sol.</li>
<li><strong>Evitar la humedad.</strong> Baños, cocinas y exteriores no son buenos sitios. Con humedad alta los pétalos pueden volverse translúcidos o soltar colorante.</li>
<li><strong>No tocarlas más de lo necesario.</strong> Los pétalos son delicados; el roce continuado los marca.</li>
</ol>
<h2>Cómo quitarles el polvo</h2>
<p>Con un pincel de pelo suave o con un secador en aire frío, a baja potencia y a unos 30 cm de distancia. Nunca con un paño húmedo. Las flores en cúpula o en caja cerrada apenas acumulan polvo.</p>
<h2>Señales de que algo no va bien</h2>
<ul>
<li><strong>Pétalos translúcidos o con gotas:</strong> exceso de humedad. Cambia la flor a una estancia más seca.</li>
<li><strong>Color apagado:</strong> demasiada luz directa.</li>
<li><strong>Pétalos quebradizos:</strong> ambiente muy seco y caluroso, por ejemplo junto a un radiador.</li>
</ul>
<h2>Cómo guardarlas</h2>
<p>Si quieres guardar una pieza, por ejemplo una corona de Navidad hasta el año siguiente, hazlo en su caja, en un lugar seco, oscuro y sin cambios bruscos de temperatura.</p>
`,
  },
  {
    slug: 'flores-preservadas-secas-o-artificiales',
    titulo: 'Flores preservadas, secas o artificiales: diferencias',
    descripcion: 'Diferencias entre flores preservadas, flores secas y flores artificiales: aspecto, duración, precio y cuidados, para saber cuál elegir.',
    resumen: 'Tres opciones que duran más que la flor fresca, comparadas.',
    cuerpo: `
<p>Las tres duran más que una flor fresca, pero son productos distintos. La elección depende de qué aspecto buscas, dónde vas a colocarlas y cuánto quieres gastar.</p>
<div class="tabla-scroll"><table>
<thead><tr><th></th><th>Preservadas</th><th>Secas</th><th>Artificiales</th></tr></thead>
<tbody>
<tr><th>Origen</th><td>Flor natural tratada</td><td>Flor natural deshidratada</td><td>Tela, plástico u otros materiales</td></tr>
<tr><th>Aspecto</th><td>Muy parecido a la flor fresca</td><td>Rústico, colores apagados</td><td>Depende de la calidad</td></tr>
<tr><th>Tacto</th><td>Suave y flexible</td><td>Rígido y quebradizo</td><td>Sintético</td></tr>
<tr><th>Duración orientativa</th><td>De uno a tres años</td><td>En torno a un año, con desprendimiento</td><td>Indefinida</td></tr>
<tr><th>Exterior</th><td>No</td><td>No</td><td>Sí, según material</td></tr>
<tr><th>Precio</th><td>El más alto</td><td>Medio</td><td>Muy variable</td></tr>
</tbody>
</table></div>
<h2>Cuándo elegir flores preservadas</h2>
<p>Cuando quieres el aspecto de una flor fresca, sobre todo en rosas, y que dure. Es la opción habitual para regalar.</p>
<h2>Cuándo elegir flores secas</h2>
<p>Cuando buscas una estética campestre o rústica y no te importa que la flor se vea seca. Encajan bien en ramos decorativos de gran volumen.</p>
<h2>Cuándo elegir flores artificiales</h2>
<p>Para exteriores, para lugares con mucha humedad o cuando la durabilidad es el único criterio.</p>
<p>Más detalle sobre el proceso en <a href="{base}/guia/que-son-las-flores-preservadas/">qué son las flores preservadas</a>.</p>
`,
  },
];
