// Configuración única de la tienda. Tras cambiar algo aquí: `node tienda-src/build.mjs`.

export default {
  marca: 'Cristina Díaz',
  lema: 'Flores Preservadas',
  nombreCompleto: 'Cristina Díaz · Flores Preservadas',
  descripcion:
    'Arte floral con flor preservada hecho a mano: ramos de novia, arreglos para bodas y celebraciones, regalos y talleres. Envíos a toda España.',

  // Dónde se publica. En producción: dominio = 'https://comprarflorespreservadas.com' y base = ''.
  dominio: 'https://danielrubioruizseo-beep.github.io',
  base: '/flores-preservadas',
  // Carpeta de salida, relativa a la raíz del repositorio.
  salida: 'flores-preservadas',

  // Formato de las direcciones.
  //   true  → '/bodas/' (carpetas con index.html): lo que necesitan GitHub Pages y la vista previa.
  //   false → '/bodas' (archivos bodas.html servidos sin extensión por el .htaccess generado): es el
  //           formato que la web actual ya tiene en Google. En producción debe ser false para no
  //           cambiar ninguna dirección indexada.
  barraFinal: true,

  // false = todas las páginas llevan noindex. Mantener así hasta sustituir la web actual.
  indexable: false,

  // true = precios y tarifa de envío son de prueba y la tienda lo avisa en cada ficha.
  // Pasar a false cuando los precios de data/productos.json y `envio` sean los reales.
  datosDePrueba: true,

  idioma: 'es-ES',
  moneda: 'EUR',
  pais: 'ES',

  // Valores de prueba: la web actual no publica tarifa ni plazos de envío.
  envio: {
    coste: 4.95,
    gratisDesde: 60,
    // Días naturales de margen antes de una festividad para garantizar la entrega.
    margenFestividadDias: 7,
  },

  pago: {
    // 'demo'  → simula el pedido, no cobra nada.
    // 'stripe' → redirige a Stripe Checkout a través del worker de tienda-src/worker.
    proveedor: 'demo',
    // URL del worker desplegado, p. ej. 'https://tienda-checkout.tu-cuenta.workers.dev'
    endpoint: '',
    // Métodos que se anuncian en la tienda. Cuáles se ofrecen de verdad lo decide el panel de
    // Stripe (Configuración → Métodos de pago): Bizum se activa allí, sin tocar código.
    metodos: ['tarjeta', 'Bizum'],
  },

  // Datos de contacto publicados en comprarflorespreservadas.com.
  contacto: {
    telefono: '+34 622 02 03 04',
    whatsapp: '34622020304',
    email: 'info@comprarflorespreservadas.com',
    instagram: 'https://www.instagram.com/cristina_diaz_florista/',
    calle: 'Calle Los Pinos 48',
    localidad: 'Alcorcón',
    provincia: 'Madrid',
    // URL que recibe el formulario de contacto (POST). La web actual usa '/enviar.php' en su hosting.
    // Vacío = el formulario abre WhatsApp con el mensaje ya escrito.
    formulario: '',
  },

  // Medición. Con `ga4` vacío no se muestra el aviso de cookies ni se carga nada.
  medicion: {
    // Propiedad de Google Analytics 4 de la web actual.
    ga4: 'G-Q1XZGR3KZP',
    // Solo se mide cuando la página se sirve desde este host: el prototipo y la vista previa
    // muestran el aviso, pero no envían nada a Google.
    host: 'comprarflorespreservadas.com',
  },

  // Servicios para negocios y eventos (data/servicios.mjs).
  // PENDIENTE de confirmar con la titular: la web actual no publica zona de montaje.
  servicios: {
    // Texto de la zona de montaje presencial, tal como se lee en las páginas.
    zona: 'Alcorcón y la Comunidad de Madrid',
    // Área para los datos estructurados de los servicios con montaje.
    area: 'Comunidad de Madrid',
  },

  // Titular según el aviso legal de comprarflorespreservadas.com.
  titular: {
    razonSocial: 'Cristina Díaz Saugar',
    nif: '50446155W',
    direccion: 'Calle Los Pinos 48, Alcorcón, Madrid (España)',
    email: 'info@comprarflorespreservadas.com',
    telefono: '+34 622 02 03 04',
  },
};
