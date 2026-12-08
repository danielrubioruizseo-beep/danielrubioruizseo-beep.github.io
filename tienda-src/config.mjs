// Configuración única de la tienda. Tras cambiar algo aquí: `node tienda-src/build.mjs`.

export default {
  // Nombre provisional: no se ha comprobado disponibilidad de marca ni de dominio.
  marca: 'Perenne',
  lema: 'Flores preservadas',
  descripcion: 'Rosas eternas y flores preservadas: cúpulas, cajas de rosas, ramos y decoración que duran años sin agua.',

  // Dónde se publica. Con dominio propio: dominio = 'https://tudominio.es' y base = ''.
  dominio: 'https://danielrubioruizseo-beep.github.io',
  base: '/flores-preservadas',
  // Carpeta de salida, relativa a la raíz del repositorio.
  salida: 'flores-preservadas',

  // false = todas las páginas llevan noindex. Mantener así mientras el catálogo sea de prueba.
  indexable: false,

  idioma: 'es-ES',
  moneda: 'EUR',
  pais: 'ES',

  // Valores de ejemplo: ajustar a la tarifa real del transportista.
  envio: {
    coste: 4.95,
    gratisDesde: 60,
    plazo: '24-72 h laborables (Península)',
    // Días naturales de margen antes de una festividad para garantizar la entrega.
    margenFestividadDias: 4,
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

  // Datos del titular: obligatorios por ley (LSSI) antes de vender. Sin rellenar a propósito.
  titular: {
    razonSocial: '',
    nif: '',
    direccion: '',
    email: '',
    telefono: '',
  },
};
