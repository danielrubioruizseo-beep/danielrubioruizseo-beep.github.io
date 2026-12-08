// Diseñador online: el cliente elige pieza, tamaño, colores y flores, ve un esquema orientativo
// y envía el diseño por WhatsApp para recibir presupuesto.
//
// OPCIONES PROVISIONALES, deducidas del catálogo y de las fotos de la web actual. Antes de publicar,
// la titular debe confirmar qué piezas, tamaños, flores, colores y extras ofrece de verdad.
// En particular: la cúpula aparece en la foto de portada, pero no hay ninguna en el catálogo.
// No hay precios: el diseñador pide presupuesto, no vende.

export const disenador = {
  ruta: '/disena-tu-pieza/',
  nombre: 'Diseña tu pieza',
  titulo: 'Diseña tu ramo o letra de flor preservada',
  h1: 'Diseña tu pieza de flor preservada',
  descripcion:
    'Diseñador online de flor preservada: elige pieza, tamaño, colores y flores, mira una vista previa orientativa y envíame tu diseño para recibir presupuesto.',
  intro: 'Elige la pieza, el tamaño, los colores y las flores. Verás un esquema orientativo y me llegará tu idea ya ordenada para prepararte el presupuesto.',

  piezas: [
    {
      id: 'ramo',
      nombre: 'Ramo',
      texto: 'De novia, de dama o para regalar.',
      tipos: ['Ramo de novia', 'Ramo de dama', 'Ramo para regalar'],
      extras: ['Cinta a juego', 'Prendido a juego', 'Cesta a juego'],
    },
    {
      id: 'letra',
      nombre: 'Letra o número',
      texto: 'La inicial o la cifra en flor, con nombre en la base.',
      extras: ['Con luces'],
    },
    {
      id: 'cupula',
      nombre: 'Cúpula',
      texto: 'Una composición protegida bajo cristal.',
      extras: ['Lazo en la base'],
    },
    {
      id: 'corazon',
      nombre: 'Corazón',
      texto: 'Un corazón de flores sobre base de madera.',
      extras: [],
    },
    {
      id: 'cesta',
      nombre: 'Cesta',
      texto: 'De mimbre, con asa, para decorar o para las arras.',
      tipos: ['Cesta de mimbre', 'Canastilla para arras'],
      extras: ['Lazo a juego'],
    },
  ],

  tamanos: ['Pequeño', 'Mediano', 'Grande', 'No lo sé: aconséjame'],

  // Colores de cada paleta: solo sirven para el esquema de la vista previa.
  paletas: [
    { id: 'rosas', nombre: 'Rosas y burdeos', colores: ['#e3a1b0', '#c9748a', '#8c3350', '#f6dde2'] },
    { id: 'blanco', nombre: 'Blanco y verde', colores: ['#fffdf6', '#efe9d8', '#dfe6d2', '#f7f1e3'] },
    { id: 'coral', nombre: 'Coral y melocotón', colores: ['#f08f72', '#f7bb9d', '#fbdcc8', '#dd6a50'] },
    { id: 'rojo', nombre: 'Rojos', colores: ['#b8182f', '#d83a51', '#8a1024', '#f3c2ca'] },
    { id: 'malva', nombre: 'Malva y lila', colores: ['#b89bd2', '#8f6db5', '#e6daf1', '#6f4d97'] },
    { id: 'tierra', nombre: 'Tonos tierra', colores: ['#cfa67c', '#e8d6bb', '#a8744a', '#f5ecdc'] },
    { id: 'multicolor', nombre: 'Multicolor', colores: ['#e4577c', '#f3b53f', '#8a63c9', '#f18c3e', '#fffdf6'] },
  ],

  flores: ['Rosa', 'Hortensia', 'Paniculata', 'Eucalipto'],

  pasos: [
    { h3: 'Diseña', p: 'Elige pieza, tamaño, colores y flores. La vista previa cambia con cada opción.' },
    { h3: 'Envíame el diseño', p: 'Se abre WhatsApp con tu diseño ya escrito. También puedes copiarlo y mandarlo por email.' },
    { h3: 'Recibe el presupuesto', p: 'Te respondo con el presupuesto y, si hace falta, te propongo ajustes. Sin compromiso.' },
  ],

  faqs: [
    { q: '¿La pieza será igual que la vista previa?', a: 'No. La vista previa es un esquema de forma y colores para ponernos de acuerdo, no una foto. Cada pieza se hace a mano y es única.' },
    { q: '¿Diseñar tiene algún coste?', a: 'No. Envías el diseño, te respondo con el presupuesto y decides sin compromiso.' },
    { q: '¿Y si lo que quiero no está entre las opciones?', a: 'Escríbelo en las notas del último paso o usa el formulario de contacto: las opciones son un punto de partida.' },
    { q: '¿Se guardan mis datos?', a: 'No. El diseño solo se envía cuando tú pulsas el botón, por WhatsApp, y no se guarda en esta web.' },
  ],
};
