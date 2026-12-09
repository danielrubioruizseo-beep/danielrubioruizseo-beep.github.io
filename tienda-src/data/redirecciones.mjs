// Qué pasa con las direcciones de la web actual al publicar la tienda en su dominio.
// Fuente: sitemap.xml y páginas de comprarflorespreservadas.com (versión del 22/06/2026).
// El generador comprueba que todos los destinos existen y escribe las reglas en `.htaccess`.

/**
 * Páginas que la web actual tiene en su sitemap → ruta de la tienda que las sustituye.
 * Con `barraFinal: false` en config.mjs la dirección pública es idéntica y no hay redirección.
 */
export const paginasActuales = [
  ['/', '/'],
  ['/flores-preservadas', '/flores-preservadas/'],
  ['/bodas', '/bodas/'],
  ['/comuniones', '/comuniones/'],
  ['/bautizos', '/bautizos/'],
  ['/cumpleanos', '/cumpleanos/'],
  ['/regalos', '/regalos/'],
  ['/talleres', '/talleres/'],
  ['/contacto', '/contacto/'],
  ['/legal/aviso-legal', '/legal/aviso-legal/'],
  ['/legal/politica-privacidad', '/legal/politica-privacidad/'],
  ['/legal/politica-cookies', '/legal/politica-cookies/'],
  ['/legal/condiciones-uso', '/legal/condiciones-uso/'],
];

/** Otras direcciones de la web actual que dejan de existir: a dónde llevan (301). */
export const redirecciones = [
  // Página de «mensaje enviado» del formulario antiguo (no estaba indexada).
  { de: 'gracias', a: '/contacto/' },
];

/**
 * Imágenes: la web actual las sirve en /img/<nombre>-800.webp|jpg (y -1600); la tienda, en
 * /img/fotos/<nombre>.webp. Se redirigen las que siguen existiendo. Estas tres fotos de la web
 * actual no están en la tienda y responderán 404:
 */
export const imagenesSinEquivalente = ['centro-cesta-otonal', 'numero-50-rosa', 'prendido-rosa'];

/** Archivos de marca que cambian de carpeta: /img/<archivo> → /img/marca/<archivo>. */
export const marcaAntigua = ['logo.png', 'logo.webp', 'logo-footer.png', 'logo-footer.webp', 'favicon-16.png', 'favicon-32.png', 'apple-touch-icon.png', 'og-default.jpg'];
