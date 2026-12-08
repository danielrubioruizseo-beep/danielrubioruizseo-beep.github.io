#!/usr/bin/env node
// Genera la tienda estática. Uso: node tienda-src/build.mjs
// Sin dependencias: solo Node 20+.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

import cfg from './config.mjs';
import { categorias, ocasiones, festividades, talleres, guias } from './data/contenido.mjs';
import { leerFotos } from './lib/imagenes.mjs';
import * as F from './lib/fechas.mjs';
import { crearPlantillas, esc, iconos } from './lib/plantillas.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '..');
const SALIDA = path.resolve(RAIZ, cfg.salida);
const MARCA_GENERADO = '.generado';

// TIENDA_HOY=2027-02-01 permite previsualizar el sitio en otra fecha.
const hoy = F.hoyUTC(process.env.TIENDA_HOY ? new Date(process.env.TIENDA_HOY) : new Date());

const url = (ruta) => cfg.base + ruta;
const abs = (ruta) => cfg.dominio + cfg.base + ruta;
const moneda = new Intl.NumberFormat(cfg.idioma, { style: 'currency', currency: cfg.moneda });
const eur = (n) => moneda.format(n);
const eurCorto = (n) => `${n} €`;

// ---------- Datos ----------

const fotos = leerFotos(path.join(AQUI, 'static/img/fotos'));
const porSlug = (lista) => Object.fromEntries(lista.map((x) => [x.slug, x]));
const catPorSlug = porSlug(categorias);

const productos = JSON.parse(fs.readFileSync(path.join(AQUI, 'data/productos.json'), 'utf8')).map((p) => ({
  ...p,
  ruta: `/producto/${p.slug}/`,
  imagen: `/img/fotos/${p.foto}`,
  categoriaNombre: catPorSlug[p.categoria]?.nombre,
}));

const ocas = ocasiones.map((o) => ({ ...o, ruta: `/${o.slug}/` }));
const fest = festividades
  .map((f) => {
    const fecha = F.proxima(f.regla, hoy);
    const limite = F.restarDias(fecha, cfg.envio.margenFestividadDias);
    return { ...f, ruta: `/${f.slug}/`, fecha, limite, anio: fecha.getUTCFullYear(), enPlazo: limite >= hoy };
  })
  .sort((a, b) => a.fecha - b.fecha);
const siguiente = fest.find((f) => f.enPlazo) || fest[0];
const destinos = [...ocas, ...fest];
const destinoPorSlug = porSlug(destinos);

const rellenar = (texto, f) => texto.replaceAll('{anio}', f.anio ?? '').replace(/\s+/g, ' ').trim();

validar();

function productosDe(d) {
  const lista = productos.filter((p) => p.ocasiones.includes(d.slug));
  return [...lista.filter((p) => p.destacado), ...lista.filter((p) => !p.destacado)];
}

function validar() {
  const slugs = new Set();
  for (const p of productos) {
    if (slugs.has(p.slug)) throw new Error(`Producto duplicado: ${p.slug}`);
    slugs.add(p.slug);
    if (!catPorSlug[p.categoria]) throw new Error(`Categoría desconocida «${p.categoria}» en ${p.slug}`);
    if (!(p.precio > 0)) throw new Error(`Precio no válido en ${p.slug}`);
    if (!fotos[p.foto]) throw new Error(`Falta la foto «${p.foto}» de ${p.slug} en static/img/fotos`);
    for (const o of p.ocasiones) if (!destinoPorSlug[o]) throw new Error(`Ocasión desconocida «${o}» en ${p.slug}`);
  }
  const rutas = [...categorias, ...destinos].map((x) => x.slug);
  if (new Set(rutas).size !== rutas.length) throw new Error('Hay slugs repetidos entre categorías, ocasiones y festividades');
}

// La cuenta atrás («Faltan N días») la escribe el navegador (tienda.js), no este script:
// así la salida solo cambia cuando cambia una campaña y no hay un commit diario.

// ---------- Plantillas ----------

const version = crypto
  .createHash('sha1')
  .update(fs.readFileSync(path.join(AQUI, 'static/css/tienda.css')))
  .update(fs.readFileSync(path.join(AQUI, 'static/js/tienda.js')))
  .digest('hex')
  .slice(0, 8);

const nav = [
  { texto: 'Tienda', href: '/catalogo/' },
  ...ocas.map((o) => ({ texto: o.nombre, href: o.ruta })),
  { texto: 'Flor preservada', href: '/flores-preservadas/' },
  { texto: 'Talleres', href: '/talleres/' },
];

const pie = [
  { titulo: 'Tienda', enlaces: [{ texto: 'Todo el catálogo', href: '/catalogo/' }, ...categorias.map((c) => ({ texto: c.nombre, href: `/${c.slug}/` }))] },
  { titulo: 'Ocasiones', enlaces: ocas.map((o) => ({ texto: o.nombre, href: o.ruta })) },
  { titulo: 'Fechas para regalar', enlaces: [{ texto: 'Calendario de regalos', href: '/calendario-de-regalos/' }, ...fest.map((f) => ({ texto: f.nombre, href: f.ruta }))] },
  {
    titulo: 'Información',
    enlaces: [
      { texto: 'Flor preservada', href: '/flores-preservadas/' },
      { texto: 'Guía de cuidados', href: '/guia/' },
      { texto: 'Talleres', href: '/talleres/' },
      { texto: 'Envíos y devoluciones', href: '/envios-y-devoluciones/' },
      { texto: 'Contacto', href: '/contacto/' },
    ],
  },
];

const legales = [
  { texto: 'Aviso legal', href: '/legal/aviso-legal/' },
  { texto: 'Privacidad', href: '/legal/politica-privacidad/' },
  { texto: 'Cookies', href: '/legal/politica-cookies/' },
  { texto: 'Condiciones', href: '/legal/condiciones-uso/' },
];

const aviso = siguiente.enPlazo
  ? { href: siguiente.ruta, texto: `${siguiente.nombre}: pide antes del ${F.fechaCorta(siguiente.limite)} para recibirlo a tiempo` }
  : null;

const T = crearPlantillas({ cfg, url, abs, eur, version, nav, pie, legales, aviso, fotos });

const paginas = []; // { ruta, html, enSitemap }
const emitir = (o, enSitemap = true) => paginas.push({ ruta: o.ruta, html: T.pagina(o), enSitemap: enSitemap && !o.noindex });

/** Texto del plazo: último día de pedido para recibirlo antes de la fecha. */
const plazo = (f) => (f.enPlazo ? `Pide antes del ${F.fechaCorta(f.limite)}` : 'Plazo cerrado: consúltame');

function tarjetaFecha(f, h = 'h3') {
  return `<a class="fecha-tarjeta" href="${url(f.ruta)}">
  <span class="fecha-dia">${esc(F.fechaLarga(f.fecha))}</span>
  <${h}>${esc(f.nombre)}</${h}>
  <span class="fecha-limite">${esc(plazo(f))}</span>
  <span class="fecha-cuenta" data-cuenta="${F.iso(f.fecha)}" hidden></span>
</a>`;
}

const pildoras = (lista) => `<ul class="pildoras">${lista.map((f) => `<li><a href="${url(f.ruta)}">${esc(f.nombre)}</a></li>`).join('')}</ul>`;
const cabSeccion = (sobre, h2, lead = '') =>
  `<div class="seccion__head"><span class="seccion__eyebrow">${esc(sobre)}</span><h2 class="h2-decorado"><span>${esc(h2)}</span></h2>${lead ? `<p class="seccion__lead">${esc(lead)}</p>` : ''}</div>`;
const listaCheck = (items) => `<ul class="lista-check">${items.map(([t, d]) => `<li><strong>${esc(t)}:</strong> ${esc(d)}</li>`).join('')}</ul>`;

const VENTAJAS = [
  ['Larga duración', 'se mantiene bonita durante años en interior.'],
  ['Cero mantenimiento', 'no necesita agua, riego ni luz especial.'],
  ['Aspecto natural', 'conserva el tacto y la apariencia de la flor fresca.'],
  ['Un recuerdo', 'perfecta para guardar la memoria de una boda o celebración.'],
];
const CUIDADOS = [
  ['Sin agua', 'nunca las riegues; el agua estropea la conservación.'],
  ['Lejos del sol directo', 'la luz intensa puede desvanecer los colores.'],
  ['Ambiente seco', 'evita la humedad alta y el exterior a la intemperie.'],
  ['Limpieza suave', 'retira el polvo con un plumero o aire frío, sin frotar.'],
];

const c = cfg.contacto;
const negocioLd = {
  '@context': 'https://schema.org',
  '@type': 'Florist',
  name: cfg.nombreCompleto,
  url: abs('/'),
  image: abs('/img/marca/og-default.jpg'),
  logo: abs('/img/marca/logo.png'),
  email: c.email,
  telephone: c.telefono,
  areaServed: cfg.pais,
  address: { '@type': 'PostalAddress', streetAddress: c.calle, addressLocality: c.localidad, addressRegion: c.provincia, addressCountry: cfg.pais },
  sameAs: [c.instagram],
  description: cfg.descripcion,
};

// ---------- Inicio ----------
{
  const destacados = productos.filter((p) => p.destacado).slice(0, 8);
  const faqs = [
    { q: '¿Qué es la flor preservada?', a: 'Es flor 100% natural a la que, en su mejor momento, se sustituye la savia por una solución a base de glicerina vegetal. Así conserva su textura, flexibilidad y color durante mucho tiempo, sin secarse ni marchitarse.' },
    { q: '¿Cuánto dura?', a: 'Se mantiene bonita durante años en interior.' },
    { q: '¿Necesita algún cuidado?', a: 'No necesita agua, riego ni luz especial. Hay que evitar el sol directo y la humedad alta, y retirar el polvo con un plumero o aire frío, sin frotar.' },
    { q: '¿Hacéis envíos?', a: 'Sí, hacemos envíos a toda España.' },
    { q: '¿Puedo encargar una pieza a medida?', a: 'Sí. Adaptamos colores, tamaño y estilo a tu evento o a quien lo recibe. Pide presupuesto sin compromiso.' },
  ];
  const usps = [
    ['corazon', 'Hecho a mano', 'Cada arreglo es una pieza única, diseñada y montada artesanalmente.'],
    ['sol', 'Dura años', 'La flor preservada mantiene su belleza sin agua ni cuidados especiales.'],
    ['estrella', 'Diseño a medida', 'Adaptamos colores, tamaño y estilo a tu evento o a quien lo recibe.'],
    ['camion', 'Envíos a toda España', 'Te llevamos tu arreglo de flor preservada a casa, esté donde esté.'],
  ];
  const tarjetasOcasion = [
    ...ocas.map((o) => ({ href: o.ruta, foto: o.tarjeta.foto, alt: o.tarjeta.alt, h3: o.nombre, p: o.tarjeta.texto, mas: `Ver ${o.nombre.toLowerCase()}` })),
    { href: '/talleres/', foto: 'eucalipto-preservado.webp', alt: 'Eucalipto preservado para taller de arte floral', h3: 'Talleres', p: 'Aprende a crear tu propia composición.', mas: 'Ver talleres' },
  ];
  emitir({
    ruta: '/',
    titulo: `Flores preservadas y arte floral | ${cfg.marca}`,
    tituloCompleto: true,
    descripcion: 'Arte floral con flor preservada hecho a mano: ramos de novia, arreglos para bodas y celebraciones, regalos y talleres. Compra online o pide tu diseño a medida.',
    jsonld: [negocioLd, { '@context': 'https://schema.org', '@type': 'WebSite', name: cfg.nombreCompleto, url: abs('/'), inLanguage: cfg.idioma }, T.faqsLd(faqs)],
    contenido: `
<section class="hero">
  <div class="contenedor hero__grid">
    <div>
      <span class="hero__eyebrow">Arte floral · Flor preservada</span>
      <h1>Flores que se quedan <em>para siempre</em></h1>
      <p class="hero__lead">Ramos de novia, arreglos para tus celebraciones y regalos únicos elaborados a mano con flor preservada: toda la belleza de la flor natural, sin marchitarse.</p>
      <div class="hero__ctas">
        <a href="${url('/catalogo/')}" class="btn btn-primary btn-lg">Ver la tienda</a>
        <a href="${url('/contacto/')}" class="btn btn-secondary btn-lg">Pedir presupuesto a medida</a>
      </div>
    </div>
    <div class="hero__media">
      ${T.foto('ramo-novia-conjunto.webp', 'Ramo de novia y prendido de flor preservada en tonos rosa y burdeos', { prioridad: true })}
      <span class="hero__sello">${iconos.corazon} Hecho a mano, pieza a pieza</span>
    </div>
  </div>
</section>

<section class="usps" aria-label="Por qué elegirnos">
  <div class="contenedor usps__grid">
    ${usps.map(([i, t, d]) => `<div class="usp"><span class="usp__icon" aria-hidden="true">${iconos[i]}</span><div><p class="usp__title">${esc(t)}</p><p class="usp__text">${esc(d)}</p></div></div>`).join('\n    ')}
  </div>
</section>

<section class="seccion">
  <div class="contenedor">
    ${cabSeccion('Tienda online', 'Piezas hechas a mano', 'Elige tu pieza y recíbela en casa. Si la quieres en otros colores o tamaño, te la preparo a medida.')}
    ${T.rejilla(destacados)}
    <div class="seccion__cta">
      ${pildoras(categorias.map((x) => ({ nombre: x.nombre, ruta: `/${x.slug}/` })))}
      <p><a href="${url('/catalogo/')}" class="btn btn-primary">Ver todo el catálogo</a></p>
    </div>
  </div>
</section>

<section class="seccion seccion--alt">
  <div class="contenedor">
    ${cabSeccion('Para cada momento', 'Arte floral por ocasión', 'Diseños pensados para acompañar los días que importan.')}
    <div class="ocasiones">
      ${tarjetasOcasion
        .map((o) => `<a href="${url(o.href)}" class="ocasion-card">${T.foto(o.foto, o.alt)}<span class="ocasion-card__overlay"><h3>${esc(o.h3)}</h3><p>${esc(o.p)}</p><span class="ocasion-card__more">${esc(o.mas)} →</span></span></a>`)
        .join('\n      ')}
    </div>
  </div>
</section>

<section class="seccion">
  <div class="contenedor">
    ${cabSeccion('Fechas para regalar', 'Calendario de regalos', 'La flor preservada no se marchita: puedes comprar con antelación y evitar las prisas de última hora.')}
    <div class="fechas">${fest.slice(0, 4).map((f) => tarjetaFecha(f)).join('\n')}</div>
    <p class="seccion__cta"><a href="${url('/calendario-de-regalos/')}" class="btn btn-outline">Ver todas las fechas</a></p>
  </div>
</section>

<section class="seccion seccion--alt">
  <div class="contenedor duo">
    <div class="duo__media">${T.foto('aro-eucalipto-preservado.webp', 'Aro decorativo de eucalipto y flor preservada')}</div>
    <div>
      <span class="seccion__eyebrow">¿Por qué flor preservada?</span>
      <h2>La belleza de la flor natural, para siempre</h2>
      <p>La flor preservada es flor natural tratada para conservar su frescura, textura y color durante años. Ni agua, ni luz especial, ni mantenimiento: solo disfrutarla.</p>
      ${listaCheck([
        ['Larga duración', 'conserva su aspecto natural temporada tras temporada.'],
        ['Sin mantenimiento', 'no necesita riego ni cuidados.'],
        ['Un recuerdo que permanece', 'ideal para guardar la memoria de un día especial.'],
      ])}
      <a href="${url('/flores-preservadas/')}" class="btn btn-outline">Saber más sobre la flor preservada</a>
    </div>
  </div>
</section>

<section class="seccion seccion--vino">
  <div class="contenedor duo">
    <div class="duo__media duo__media--libre">${T.foto('eucalipto-preservado.webp', 'Eucalipto preservado preparado para un taller floral')}</div>
    <div>
      <span class="seccion__eyebrow">Aprende conmigo</span>
      <h2>Talleres de arte floral</h2>
      <p>Descubre el mundo de la flor preservada en talleres <strong>presenciales y online</strong>. Aprende técnicas, juega con el color y crea tu propia composición para llevártela a casa. Para todos los niveles, sin experiencia previa.</p>
      <a href="${url('/talleres/')}" class="btn btn-secondary">Ver talleres y reservar</a>
    </div>
  </div>
</section>

${T.faqsHtml(faqs)}
${T.ctaContacto()}
`,
  });
}

// ---------- Catálogo completo ----------
emitir({
  ruta: '/catalogo/',
  titulo: 'Tienda de flores preservadas',
  descripcion: 'Tienda online de flor preservada hecha a mano: ramos, letras y números florales, centros y cestas, prendidos, corazones y decoración. Envíos a toda España.',
  jsonld: [T.listaLd(productos)],
  contenido: `
${T.cabPagina({
  sobre: 'Tienda online',
  h1: 'Tienda de flores preservadas',
  p: `${productos.length} piezas de flor preservada hechas a mano, con envío a toda España.`,
  migas: [{ texto: 'Tienda', href: '/catalogo/' }],
  extra: pildoras(categorias.map((x) => ({ nombre: x.nombre, ruta: `#${x.slug}` }))),
})}
${categorias
  .map(
    (x, i) => `<section class="seccion${i % 2 ? ' seccion--alt' : ''}" id="${x.slug}">
  <div class="contenedor">
    <div class="seccion-cab"><h2>${esc(x.titulo)}</h2><a href="${url(`/${x.slug}/`)}">Ver ${esc(x.nombre.toLowerCase())}</a></div>
    ${T.rejilla(productos.filter((p) => p.categoria === x.slug), { prioridad: i === 0 })}
  </div>
</section>`,
  )
  .join('\n')}
${T.ctaContacto()}
`.replaceAll(`href="${cfg.base}#`, 'href="#'),
});

// ---------- Categorías ----------
for (const x of categorias) {
  const lista = productos.filter((p) => p.categoria === x.slug);
  const relacionadas = destinos.filter((d) => lista.some((p) => p.ocasiones.includes(d.slug)));
  emitir({
    ruta: `/${x.slug}/`,
    titulo: x.titulo,
    descripcion: x.descripcion,
    jsonld: [T.listaLd(lista)],
    contenido: `
${T.cabPagina({ sobre: 'Tienda online', h1: esc(x.titulo), p: x.intro, migas: [{ texto: 'Tienda', href: '/catalogo/' }, { texto: x.nombre, href: `/${x.slug}/` }] })}
<section class="seccion seccion--pegada">
  <div class="contenedor">
    ${T.rejilla(lista, { h: 'h2', prioridad: true })}
  </div>
</section>
<section class="seccion seccion--alt">
  <div class="contenedor prosa">
    <h2>Sobre ${esc(x.nombre.toLowerCase())}</h2>
    ${x.cierre.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
    <h2>Para regalar en</h2>
    ${pildoras(relacionadas)}
    <h2>Otras colecciones</h2>
    ${pildoras(categorias.filter((y) => y.slug !== x.slug).map((y) => ({ nombre: y.nombre, ruta: `/${y.slug}/` })))}
  </div>
</section>
${T.ctaContacto()}
`,
  });
}

// ---------- Productos ----------
for (const p of productos) {
  const x = catPorSlug[p.categoria];
  const para = p.ocasiones.map((o) => destinoPorSlug[o]);
  const mismos = productos.filter((y) => y.categoria === p.categoria && y.slug !== p.slug);
  const otros = productos.filter((y) => y.categoria !== p.categoria && y.ocasiones.some((o) => p.ocasiones.includes(o)));
  const relacionados = [...mismos, ...otros].slice(0, 4);
  const envioGratis = p.precio >= cfg.envio.gratisDesde;
  const prueba = cfg.datosDePrueba;
  emitir({
    ruta: p.ruta,
    titulo: p.nombre,
    descripcion: `${p.resumen} Hecho a mano con flor preservada. Envíos a toda España.`,
    tipoOg: 'product',
    imagenOg: p.imagen,
    migas: [{ texto: 'Tienda', href: '/catalogo/' }, { texto: x.nombre, href: `/${x.slug}/` }, { texto: p.nombre, href: p.ruta }],
    jsonld: [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: p.nombre,
        description: p.descripcion.join(' '),
        image: [abs(p.imagen)],
        category: x.nombre,
        brand: { '@type': 'Brand', name: cfg.nombreCompleto },
        offers: {
          '@type': 'Offer',
          url: abs(p.ruta),
          priceCurrency: cfg.moneda,
          price: p.precio.toFixed(2),
          availability: 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
        },
      },
    ],
    contenido: `
<article class="ficha contenedor">
  <div class="ficha-img">${T.foto(p.foto, p.alt, { prioridad: true })}</div>
  <div class="ficha-txt">
    <a class="seccion__eyebrow" href="${url(`/${x.slug}/`)}">${esc(x.nombre)}</a>
    <h1>${esc(p.nombre)}</h1>
    <p class="ficha-precio">${T.precioHtml(p)} <span class="iva">IVA incluido${prueba ? ' · precio de prueba' : ''}</span></p>
    <p class="ficha-resumen">${esc(p.resumen)}</p>
    <form class="comprar" data-comprar="${esc(p.slug)}">
      <label for="cantidad">Cantidad</label>
      <input id="cantidad" name="cantidad" type="number" min="1" max="20" value="1" inputmode="numeric">
      <button class="btn btn-primary" type="submit">Añadir al carrito</button>
    </form>
    <ul class="ficha-envio">
      ${p.personaliza ? `<li><strong>Personalizado:</strong> indica ${esc(p.personaliza)} en el carrito, antes de pagar.</li>` : ''}
      <li><strong>Envíos a toda España:</strong> ${envioGratis ? 'gratis en esta pieza' : `${eur(cfg.envio.coste)}, gratis desde ${eur(cfg.envio.gratisDesde)}`}${prueba ? ' (tarifa de prueba)' : ''}.</li>
      ${siguiente.enPlazo ? `<li><strong>${esc(siguiente.nombre)}:</strong> ${esc(plazo(siguiente).toLowerCase())} para recibirlo a tiempo.</li>` : ''}
      <li><strong>Pago:</strong> ${esc(cfg.pago.metodos.join(' o '))}.</li>
    </ul>
    <div class="prosa">
      <h2>Descripción</h2>
      ${p.descripcion.map((d) => `<p>${esc(d)}</p>`).join('\n      ')}
      <p>Cada arreglo es una pieza única, diseñada y montada artesanalmente.</p>
      <h2>Cuidados</h2>
      ${listaCheck(CUIDADOS)}
      <h2>¿La quieres a medida?</h2>
      <p>Adaptamos colores, tamaño y estilo a tu evento o a quien lo recibe. <a href="${url('/contacto/')}">Pide presupuesto sin compromiso</a> o <a href="${T.wa(`Hola, me interesa «${p.nombre}» a medida`)}" ${T.externo}>escríbeme por WhatsApp</a>.</p>
      <h2>Ideal para</h2>
      ${pildoras(para)}
    </div>
  </div>
</article>
<section class="seccion seccion--alt">
  <div class="contenedor">
    <div class="seccion-cab"><h2>También te puede interesar</h2><a href="${url(`/${x.slug}/`)}">Ver ${esc(x.nombre.toLowerCase())}</a></div>
    ${T.rejilla(relacionados)}
  </div>
</section>
`,
  });
}

// ---------- Ocasiones (URL de la web actual) ----------
for (const o of ocas) {
  const lista = productosDe(o);
  emitir({
    ruta: o.ruta,
    titulo: o.titulo,
    descripcion: o.descripcion,
    jsonld: [T.listaLd(lista)],
    contenido: `
${T.cabPagina({ sobre: o.nombre, h1: esc(o.h1), p: o.intro, migas: [{ texto: o.nombre, href: o.ruta }] })}
<section class="seccion seccion--pegada">
  <div class="contenedor">
    ${cabSeccion('Tienda online', `${o.nombre}: piezas disponibles`)}
    ${T.rejilla(lista, { prioridad: true })}
  </div>
</section>
<section class="seccion seccion--alt">
  <div class="contenedor">
    ${cabSeccion('A medida', 'Encargos a medida', 'Diseños pensados para acompañar los días que importan. Elige el tuyo y pídeme presupuesto sin compromiso.')}
    ${T.tipos(o.tipos)}
  </div>
</section>
<section class="seccion">
  <div class="contenedor">
    ${cabSeccion('Inspiración', o.galeria.h2)}
    ${T.galeria(o.galeria.fotos)}
  </div>
</section>
<section class="seccion seccion--alt">
  <div class="contenedor estrecho centrado">
    <h2>Otras ocasiones y fechas para regalar</h2>
    ${pildoras(destinos.filter((d) => d.slug !== o.slug))}
  </div>
</section>
${T.ctaContacto()}
`,
  });
}

// ---------- Festividades ----------
for (const f of fest) {
  const lista = productosDe(f);
  const migas = [{ texto: 'Fechas para regalar', href: '/calendario-de-regalos/' }, { texto: f.nombre, href: f.ruta }];
  emitir({
    ruta: f.ruta,
    titulo: rellenar(f.titulo, f),
    descripcion: rellenar(f.descripcion, f),
    jsonld: [T.listaLd(lista), T.faqsLd(f.faqs)],
    contenido: `
${T.cabPagina({
  sobre: `${f.nombre} ${f.anio}`,
  h1: `${esc(f.h1)} <em>${f.anio}</em>`,
  p: f.gancho,
  migas,
  extra: `<ul class="fest-datos">
    <li><span>Fecha</span><strong>${esc(F.fechaConDia(f.fecha))} de ${f.anio}</strong></li>
    <li><span>Último día para pedir</span><strong>${f.enPlazo ? esc(F.fechaConDia(f.limite)) : 'Plazo cerrado: consúltame'}</strong></li>
    <li data-cuenta-caja hidden><span>Cuenta atrás</span><strong data-cuenta="${F.iso(f.fecha)}"></strong></li>
  </ul>`,
})}
<section class="seccion seccion--pegada">
  <div class="contenedor prosa">
    ${f.intro.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
  </div>
</section>
<section class="seccion seccion--alt">
  <div class="contenedor">
    ${cabSeccion('Tienda online', `Selección para ${f.nombre}`)}
    ${T.rejilla(lista, { prioridad: true })}
  </div>
</section>
<section class="seccion">
  <div class="contenedor prosa">
    ${f.bloques.map((b) => `<h2>${esc(b.h2)}</h2>\n    ${b.p.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}`).join('\n    ')}
    <p><a href="${url('/contacto/')}" class="btn btn-outline">Pedir presupuesto a medida</a></p>
  </div>
</section>
${T.faqsHtml(f.faqs, `Preguntas frecuentes sobre ${f.nombre}`)}
<section class="seccion seccion--alt">
  <div class="contenedor estrecho centrado">
    <h2>Otras fechas y ocasiones</h2>
    ${pildoras(destinos.filter((d) => d.slug !== f.slug))}
  </div>
</section>
`,
  });
}

// ---------- Calendario ----------
emitir({
  ruta: '/calendario-de-regalos/',
  titulo: 'Calendario de regalos: fechas para regalar flores',
  descripcion: `Fechas para regalar flores en España: ${fest.map((f) => f.nombre).join(', ')}, con el último día para hacer el pedido.`,
  contenido: `
${T.cabPagina({
  sobre: 'Fechas para regalar',
  h1: 'Calendario de regalos',
  p: 'Las próximas fechas señaladas para regalar flores en España, con el último día para hacer el pedido y recibirlo a tiempo.',
  migas: [{ texto: 'Fechas para regalar', href: '/calendario-de-regalos/' }],
})}
<section class="seccion seccion--pegada">
  <div class="contenedor">
    <h2>Próximas fechas</h2>
    <div class="fechas">${fest.map((f) => tarjetaFecha(f)).join('\n')}</div>
  </div>
</section>
<section class="seccion seccion--alt">
  <div class="contenedor">
    <h2>Regalos por ocasión</h2>
    <div class="fechas">${ocas
      .map((o) => `<a class="fecha-tarjeta" href="${url(o.ruta)}"><span class="fecha-dia">Todo el año</span><h3>${esc(o.nombre)}</h3><span class="fecha-limite">${esc(o.tarjeta.texto)}</span></a>`)
      .join('\n')}</div>
  </div>
</section>
<section class="seccion">
  <div class="contenedor prosa">
    <h2>Cómo se calcula el último día de pedido</h2>
    <p>Restamos ${cfg.envio.margenFestividadDias} días naturales a la fecha de la celebración: es el margen para preparar la pieza y enviarla. Para encargos a medida conviene escribir con más antelación.</p>
    <p>Como la flor preservada no se marchita, no hay inconveniente en recibirla antes de tiempo.</p>
  </div>
</section>
`,
});

// ---------- Flor preservada (URL de la web actual) y guías ----------
emitir({
  ruta: '/flores-preservadas/',
  titulo: 'Qué es la flor preservada y cómo cuidarla',
  descripcion: 'La flor preservada es flor natural que dura años sin agua ni mantenimiento. Descubre sus ventajas, duración y cuidados, y pide tu arreglo a medida.',
  contenido: `
${T.cabPagina({
  sobre: 'Flor preservada',
  h1: '¿Qué es la flor preservada?',
  p: 'Flores naturales que, mediante un proceso de conservación, mantienen su frescura y belleza durante años. Sin agua y sin mantenimiento.',
  migas: [{ texto: 'Flor preservada', href: '/flores-preservadas/' }],
})}
<section class="seccion seccion--pegada">
  <div class="contenedor duo duo--arriba">
    <div class="duo__media">${T.foto('ramo-novia-blanco-hortensia.webp', 'Ramo de flor preservada blanca con hortensia y eucalipto', { prioridad: true })}</div>
    <div class="prosa">
      <p>La flor preservada es flor 100% natural a la que, en su mejor momento, se sustituye la savia por una solución a base de glicerina vegetal. Así conserva su textura, flexibilidad y color durante mucho tiempo, sin secarse ni marchitarse.</p>
      <h2>Ventajas frente a la flor natural</h2>
      ${listaCheck(VENTAJAS)}
      <h2>Cómo cuidar tus flores preservadas</h2>
      ${listaCheck(CUIDADOS)}
      <p class="botones"><a href="${url('/catalogo/')}" class="btn btn-primary">Ver la tienda</a> <a href="${url('/contacto/')}" class="btn btn-outline">Quiero un arreglo a medida</a></p>
    </div>
  </div>
</section>
<section class="seccion seccion--alt">
  <div class="contenedor">
    ${cabSeccion('Guía', 'Para saber más')}
    <div class="fechas fechas--3">${guias
      .map((g) => `<a class="fecha-tarjeta" href="${url(`/guia/${g.slug}/`)}"><span class="fecha-dia">Guía</span><h3>${esc(g.titulo)}</h3><span class="fecha-limite">${esc(g.resumen)}</span></a>`)
      .join('\n')}</div>
  </div>
</section>
${T.ctaContacto()}
`,
});

emitir({
  ruta: '/guia/',
  titulo: 'Guía de flores preservadas',
  descripcion: 'Guía de flores preservadas: qué son, cuánto duran, cómo cuidarlas y en qué se diferencian de las flores secas y artificiales.',
  contenido: `
${T.cabPagina({ sobre: 'Guía', h1: 'Guía de flores preservadas', p: 'Lo que conviene saber antes de comprar o regalar flores preservadas.', migas: [{ texto: 'Flor preservada', href: '/flores-preservadas/' }, { texto: 'Guía', href: '/guia/' }] })}
<section class="seccion seccion--pegada">
  <div class="contenedor">
    <div class="fechas fechas--3">${guias
      .map((g) => `<a class="fecha-tarjeta" href="${url(`/guia/${g.slug}/`)}"><span class="fecha-dia">Guía</span><h2>${esc(g.titulo)}</h2><span class="fecha-limite">${esc(g.resumen)}</span></a>`)
      .join('\n')}</div>
  </div>
</section>
`,
});

for (const g of guias) {
  const ruta = `/guia/${g.slug}/`;
  emitir({
    ruta,
    titulo: g.titulo,
    descripcion: g.descripcion,
    tipoOg: 'article',
    jsonld: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: g.titulo,
        description: g.descripcion,
        inLanguage: cfg.idioma,
        mainEntityOfPage: abs(ruta),
        author: { '@type': 'Organization', name: cfg.nombreCompleto },
        publisher: { '@type': 'Organization', name: cfg.nombreCompleto },
      },
    ],
    contenido: `
${T.cabPagina({ sobre: 'Guía', h1: esc(g.titulo), migas: [{ texto: 'Flor preservada', href: '/flores-preservadas/' }, { texto: 'Guía', href: '/guia/' }, { texto: g.titulo, href: ruta }] })}
<article class="seccion seccion--pegada">
  <div class="contenedor prosa">
    ${g.cuerpo.replaceAll('{base}', cfg.base).trim()}
    <h2>Seguir leyendo</h2>
    <ul>${guias.filter((y) => y.slug !== g.slug).map((y) => `<li><a href="${url(`/guia/${y.slug}/`)}">${esc(y.titulo)}</a></li>`).join('')}</ul>
    <p><a class="btn btn-primary" href="${url('/catalogo/')}">Ver la tienda</a></p>
  </div>
</article>
`,
  });
}

// ---------- Talleres (URL de la web actual) ----------
{
  const reservar = T.wa('Hola, me gustaría reservar un taller de flor preservada');
  emitir({
    ruta: '/talleres/',
    titulo: talleres.titulo,
    descripcion: talleres.descripcion,
    contenido: `
${T.cabPagina({ sobre: 'Aprende conmigo', h1: esc(talleres.h1), p: talleres.intro, migas: [{ texto: 'Talleres', href: '/talleres/' }] })}
${talleres.modalidades
  .map(
    (m, i) => `<section class="seccion${i === 0 ? ' seccion--pegada' : ' seccion--alt'}">
  <div class="contenedor duo${i % 2 ? ' duo--invert' : ''}">
    <div class="duo__media duo__media--libre">${T.foto(m.foto, m.alt, { prioridad: i === 0 })}</div>
    <div>
      <span class="seccion__eyebrow">${esc(m.sobre)}</span>
      <h2>${esc(m.h2)}</h2>
      <p>${esc(m.p)}</p>
      <ul class="lista-check">${m.puntos.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <a href="${reservar}" ${T.externo} class="btn ${i === 0 ? 'btn-primary' : 'btn-outline'}">${i === 0 ? 'Ver fechas y reservar' : 'Quiero informarme'}</a>
    </div>
  </div>
</section>`,
  )
  .join('\n')}
<section class="seccion" id="tarifas">
  <div class="contenedor">
    ${cabSeccion('Tarifas', 'Precios de los talleres', talleres.notaTarifas)}
    <div class="precios-grid">
      ${talleres.tarifas
        .map(
          (t) => `<div class="precio-card"><h3>${esc(t.h3)}</h3><ul class="precio-lista">${t.filas
            .map((f) => `<li><span>${esc(f.texto)}${f.nota ? ` <em>(${esc(f.nota)})</em>` : ''}</span><strong>${eurCorto(f.precio)}</strong></li>`)
            .join('')}</ul></div>`,
        )
        .join('\n      ')}
    </div>
    <p class="precio-nota">Las fechas se confirman por WhatsApp: <a href="${reservar}" ${T.externo}>escríbeme</a> y te aviso de las próximas.</p>
  </div>
</section>
<section class="seccion seccion--alt">
  <div class="contenedor">
    ${cabSeccion('Cómo funciona', 'Reservar es muy fácil')}
    <div class="pasos">${talleres.pasos.map((p) => `<div class="paso"><h3>${esc(p.h3)}</h3><p>${esc(p.p)}</p></div>`).join('')}</div>
  </div>
</section>
${T.ctaContacto()}
`,
  });
}

// ---------- Carrito y pedido ----------
emitir({
  ruta: '/carrito/',
  titulo: 'Carrito',
  descripcion: 'Tu carrito de compra.',
  noindex: true,
  contenido: `
<section class="seccion">
  <div class="contenedor">
    <h1>Carrito</h1>
    <div data-carrito><p>Cargando el carrito…</p></div>
    <noscript><p>El carrito necesita JavaScript para funcionar.</p></noscript>
  </div>
</section>
`,
});

emitir({
  ruta: '/pedido/gracias/',
  titulo: 'Pedido recibido',
  descripcion: 'Confirmación de pedido.',
  noindex: true,
  contenido: `
<section class="seccion">
  <div class="contenedor prosa" data-gracias>
    <h1>Gracias por tu pedido</h1>
    <p>He recibido tu pedido. Si tienes cualquier duda, escríbeme por <a href="${T.wa('Hola, acabo de hacer un pedido en la tienda')}" ${T.externo}>WhatsApp</a> o a <a href="mailto:${esc(c.email)}">${esc(c.email)}</a>.</p>
    <p><a class="btn btn-primary" href="${url('/')}">Volver a la tienda</a></p>
  </div>
</section>
`,
});

// ---------- Contacto (URL de la web actual) ----------
{
  const conFormulario = Boolean(c.formulario);
  emitir({
    ruta: '/contacto/',
    titulo: `Contacto y presupuesto | ${cfg.nombreCompleto}`,
    tituloCompleto: true,
    descripcion: 'Pide presupuesto de flores preservadas sin compromiso: ramos de novia, celebraciones, regalos y talleres. Escríbeme por formulario, WhatsApp o teléfono.',
    contenido: `
${T.cabPagina({
  sobre: 'Hablemos',
  h1: 'Pide tu presupuesto',
  p: 'Cuéntame qué necesitas y te preparo una propuesta a medida, sin compromiso. Para encargos de boda y eventos, cuanto antes mejor para reservar fecha.',
  migas: [{ texto: 'Contacto', href: '/contacto/' }],
})}
<section class="seccion seccion--pegada">
  <div class="contenedor contacto-grid">
    <div>
      <h2>Escríbeme</h2>
      <p>Respondo personalmente a cada mensaje. También puedes escribirme por WhatsApp o llamarme.</p>
      <form class="formulario" ${conFormulario ? `action="${esc(c.formulario)}" method="post"` : 'data-contacto-wa'} aria-label="Formulario de presupuesto">
        ${conFormulario ? '<p class="oculto"><label>No rellenar <input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></label></p>' : ''}
        <div class="campo--row">
          <div class="campo"><label for="f-nombre">Nombre *</label><input id="f-nombre" type="text" name="nombre" required autocomplete="name"></div>
          <div class="campo"><label for="f-telefono">Teléfono</label><input id="f-telefono" type="tel" name="telefono" autocomplete="tel"></div>
        </div>
        <div class="campo"><label for="f-email">Email *</label><input id="f-email" type="email" name="email" required autocomplete="email"></div>
        <div class="campo--row">
          <div class="campo"><label for="f-tipo">¿Qué necesitas?</label><select id="f-tipo" name="tipo">
            <option value="Ramo de novia">Ramo de novia</option>
            <option value="Boda (otros)">Boda · prendidos, arras, decoración</option>
            <option value="Celebración">Celebración (comunión, bautizo, cumpleaños…)</option>
            <option value="Regalo">Regalo personalizado</option>
            <option value="Taller">Taller (presencial u online)</option>
            <option value="Otro">Otro</option>
          </select></div>
          <div class="campo"><label for="f-fecha">Fecha del evento (si aplica)</label><input id="f-fecha" type="date" name="fecha"></div>
        </div>
        <div class="campo"><label for="f-mensaje">Cuéntame tu idea</label><textarea id="f-mensaje" name="mensaje" placeholder="Colores, estilo, tamaño, para quién es, presupuesto orientativo…"></textarea></div>
        <label class="campo-check"><input type="checkbox" name="privacidad" required> <span>He leído y acepto la <a href="${url('/legal/politica-privacidad/')}">Política de privacidad</a> y el tratamiento de mis datos para responder a mi solicitud. *</span></label>
        <button class="btn btn-primary" type="submit">${conFormulario ? 'Enviar solicitud' : 'Enviar por WhatsApp'}</button>
        <p class="form-nota">* Campos obligatorios. No compartimos tus datos con terceros.${conFormulario ? '' : ' Al enviar se abre WhatsApp con tu mensaje ya escrito.'}</p>
      </form>
    </div>
    <aside class="contacto-datos">
      <h2>Contacto directo</h2>
      <ul>
        <li>${iconos.telefono} <a href="${T.tel}">${esc(c.telefono)}</a></li>
        <li>${iconos.correo} <a href="mailto:${esc(c.email)}">${esc(c.email)}</a></li>
        <li>${iconos.whatsapp} <a href="${T.wa()}" ${T.externo}>WhatsApp</a></li>
        <li>${iconos.lugar} <span>${esc(c.calle)}, ${esc(c.localidad)} (${esc(c.provincia)})</span></li>
      </ul>
      <h3>Horario de atención</h3>
      <p>Consultas por WhatsApp y email durante todo el día. Pedidos de boda y eventos, con cita previa.</p>
      <h3>Envíos</h3>
      <p>Hacemos envíos a toda España. Consúltame plazos y zonas de entrega.</p>
    </aside>
  </div>
</section>
`,
  });
}

// ---------- Envíos y legales ----------
const t = cfg.titular;
const borrador = (texto) => `<p><mark>[${texto}]</mark></p>`;
const legal = ({ slug, titulo, descripcion, intro, cuerpo }) =>
  emitir({
    ruta: `/legal/${slug}/`,
    titulo: `${titulo} | ${cfg.nombreCompleto}`,
    tituloCompleto: true,
    descripcion,
    noindex: true,
    contenido: `
${T.cabPagina({ sobre: 'Información legal', h1: esc(titulo), p: intro, migas: [{ texto: titulo, href: `/legal/${slug}/` }] })}
<section class="seccion seccion--pegada">
  <div class="contenedor prosa">
    ${cuerpo.trim()}
  </div>
</section>
`,
  });

emitir({
  ruta: '/envios-y-devoluciones/',
  titulo: 'Envíos y devoluciones',
  descripcion: `Envíos y devoluciones de la tienda online de ${cfg.nombreCompleto}.`,
  contenido: `
${T.cabPagina({ sobre: 'Tienda online', h1: 'Envíos y devoluciones', migas: [{ texto: 'Envíos y devoluciones', href: '/envios-y-devoluciones/' }] })}
<section class="seccion seccion--pegada">
  <div class="contenedor prosa">
    ${borrador('Borrador. Completar con las condiciones reales y revisar con un asesor legal antes de abrir la tienda.')}
    <h2>Envíos</h2>
    <ul>
      <li>Hacemos envíos a toda España.</li>
      <li>Coste: ${eur(cfg.envio.coste)}. Gratis en pedidos desde ${eur(cfg.envio.gratisDesde)}.${cfg.datosDePrueba ? ' <mark>[tarifa de prueba]</mark>' : ''}</li>
      <li>Plazo de preparación y entrega: <mark>[pendiente]</mark>.</li>
      <li>En fechas señaladas, consulta el último día de pedido en el <a href="${url('/calendario-de-regalos/')}">calendario de regalos</a>.</li>
    </ul>
    <h2>Devoluciones</h2>
    <p>Dispones de 14 días naturales desde la recepción del pedido para desistir de la compra, conforme a la normativa de consumidores y usuarios. Los productos personalizados o elaborados por encargo quedan excluidos de este derecho.</p>
    <p><mark>[pendiente: procedimiento de devolución, quién asume los portes y qué hacer si el pedido llega dañado]</mark></p>
  </div>
</section>
`,
});

legal({
  slug: 'aviso-legal',
  titulo: 'Aviso legal',
  descripcion: 'Aviso legal e información del titular de comprarflorespreservadas.com.',
  intro: 'Condiciones de uso e información del titular de este sitio web.',
  cuerpo: `
${borrador('Texto de la web actual. Pendiente de adaptar a la venta online y de revisión legal antes de abrir la tienda.')}
<h2>Titular del sitio web</h2>
<p>En cumplimiento de la Ley 34/2002 (LSSI-CE), se informa de los datos del titular:</p>
<ul>
  <li><strong>Titular:</strong> ${esc(t.razonSocial)}</li>
  <li><strong>DNI:</strong> ${esc(t.nif)}</li>
  <li><strong>Domicilio:</strong> ${esc(t.direccion)}</li>
  <li><strong>Email:</strong> ${esc(t.email)}</li>
  <li><strong>Teléfono:</strong> ${esc(t.telefono)}</li>
  <li><strong>Sitio web:</strong> comprarflorespreservadas.com</li>
</ul>
<h2>Objeto</h2>
<p>Este sitio tiene como finalidad mostrar los servicios de arte floral con flor preservada y facilitar el contacto para la solicitud de presupuestos. El uso del sitio implica la aceptación de las presentes condiciones.</p>
<h2>Propiedad intelectual</h2>
<p>Los contenidos, imágenes y diseños son propiedad de su titular o se utilizan con autorización, y están protegidos por la normativa de propiedad intelectual. No está permitida su reproducción sin consentimiento.</p>
<h2>Responsabilidad</h2>
<p>El titular no se hace responsable del mal uso del sitio ni de los daños derivados de su utilización. Se reserva el derecho a modificar los contenidos sin previo aviso.</p>
`,
});

legal({
  slug: 'politica-privacidad',
  titulo: 'Política de privacidad',
  descripcion: 'Política de privacidad y tratamiento de datos personales conforme al RGPD y la LOPDGDD.',
  intro: 'Cómo tratamos tus datos personales conforme al RGPD y la LOPDGDD.',
  cuerpo: `
${borrador('Texto de la web actual. Pendiente de añadir el tratamiento de datos de pedidos y pagos (dirección de envío, pasarela de pago) y de revisión legal.')}
<h2>Responsable del tratamiento</h2>
<p><strong>${esc(t.razonSocial)}</strong>, con domicilio en ${esc(c.calle)}, ${esc(c.localidad)} (${esc(c.provincia)}), y email ${esc(t.email)} (en adelante, la Responsable), es la responsable del tratamiento de los datos personales que nos facilites.</p>
<h2>¿Con qué finalidad tratamos tus datos?</h2>
<p>Tratamos los datos que nos proporcionas a través del formulario de contacto (nombre, email, teléfono y mensaje) con la única finalidad de <strong>atender tu solicitud y enviarte un presupuesto</strong>.</p>
<h2>Legitimación</h2>
<p>La base legal es tu <strong>consentimiento</strong>, que prestas al marcar la casilla de aceptación y enviar el formulario.</p>
<h2>¿Durante cuánto tiempo?</h2>
<p>Conservamos tus datos el tiempo necesario para atender tu solicitud y, posteriormente, durante los plazos legalmente exigibles.</p>
<h2>¿A quién se comunican?</h2>
<p>No se ceden datos a terceros, salvo obligación legal. El correo se gestiona a través del proveedor de email de la Responsable.</p>
<h2>Tus derechos</h2>
<p>Puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a ${esc(t.email)}. También puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>
`,
});

legal({
  slug: 'politica-cookies',
  titulo: 'Política de cookies',
  descripcion: 'Información sobre las cookies que utiliza comprarflorespreservadas.com y cómo gestionarlas.',
  intro: 'Información sobre las cookies que utiliza este sitio web.',
  cuerpo: `
<h2>¿Qué son las cookies?</h2>
<p>Una cookie es un pequeño archivo que se almacena en tu dispositivo al visitar una web y permite recordar información sobre tu visita.</p>
<h2>Cookies que utilizamos</h2>
<ul>
  <li><strong>Necesarias:</strong> imprescindibles para el funcionamiento del sitio. El contenido del carrito se guarda en el almacenamiento local del navegador. No requieren consentimiento.</li>
  <li><strong>Analíticas:</strong> esta versión de la tienda no carga analítica. <mark>[pendiente: trasladar Google Analytics y el aviso de consentimiento de la web actual]</mark></li>
  <li><strong>Marketing:</strong> actualmente no se utilizan.</li>
</ul>
<h2>Cómo desactivarlas en tu navegador</h2>
<p>Puedes bloquear o eliminar las cookies y el almacenamiento local desde la configuración de tu navegador (Chrome, Firefox, Safari, Edge…).</p>
`,
});

legal({
  slug: 'condiciones-uso',
  titulo: 'Condiciones de uso',
  descripcion: 'Condiciones que regulan el uso del sitio web comprarflorespreservadas.com.',
  intro: 'Términos que regulan el uso de este sitio web.',
  cuerpo: `
${borrador('Texto de la web actual. Pendiente de añadir las condiciones de venta online (precios, pago, entrega, desistimiento y garantías) y de revisión legal.')}
<h2>Aceptación</h2>
<p>El acceso y uso de comprarflorespreservadas.com atribuye la condición de usuario e implica la aceptación de estas condiciones.</p>
<h2>Uso del sitio</h2>
<p>El usuario se compromete a utilizar el sitio de forma lícita y a no realizar acciones que puedan dañar, inutilizar o sobrecargar el sitio, o impedir su normal uso.</p>
<h2>Presupuestos y encargos</h2>
<p>Los arreglos a medida se realizan por encargo; las condiciones concretas (precio, plazos y características) se confirman en el presupuesto facilitado tras tu solicitud.</p>
<h2>Enlaces externos</h2>
<p>El sitio puede contener enlaces a terceros (p. ej. WhatsApp o redes sociales). El titular no se responsabiliza de los contenidos ni políticas de dichos sitios.</p>
<h2>Legislación aplicable</h2>
<p>Estas condiciones se rigen por la legislación española.</p>
`,
});

// ---------- Escritura ----------

function limpiarSalida() {
  if (fs.existsSync(SALIDA)) {
    if (!fs.existsSync(path.join(SALIDA, MARCA_GENERADO))) {
      throw new Error(`${SALIDA} existe y no fue generada por este script (falta ${MARCA_GENERADO}). No se borra.`);
    }
    fs.rmSync(SALIDA, { recursive: true });
  }
  fs.mkdirSync(SALIDA, { recursive: true });
  fs.writeFileSync(path.join(SALIDA, MARCA_GENERADO), 'Carpeta generada por tienda-src/build.mjs. No editar a mano.\n');
}

function escribir(rel, contenido) {
  const destino = path.join(SALIDA, rel);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, contenido);
}

limpiarSalida();
fs.cpSync(path.join(AQUI, 'static'), SALIDA, { recursive: true });

for (const p of paginas) escribir(path.join(p.ruta, 'index.html'), p.html);

// Catálogo público: lo usan el carrito (navegador) y el worker de pago (precios en servidor).
escribir(
  'data/catalogo.json',
  JSON.stringify(
    {
      moneda: cfg.moneda,
      envio: { coste: cfg.envio.coste, gratisDesde: cfg.envio.gratisDesde },
      productos: productos.map((p) => ({ id: p.slug, nombre: p.nombre, precio: p.precio, ruta: url(p.ruta), imagen: url(p.imagen) })),
    },
    null,
    1,
  ) + '\n',
);

const enSitemap = paginas.filter((p) => p.enSitemap);
escribir(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${enSitemap.map((p) => `<url><loc>${abs(p.ruta)}</loc></url>`).join('\n')}\n</urlset>\n`,
);

// robots.txt solo tiene efecto en la raíz del dominio: se genera cuando la tienda vive ahí.
if (cfg.base === '') {
  escribir('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`);
}

console.log(
  `Tienda generada en ${path.relative(RAIZ, SALIDA)}/ · ${paginas.length} páginas · ${productos.length} productos · fecha ${F.iso(hoy)} · próxima campaña: ${siguiente.nombre} (${F.iso(siguiente.fecha)}) · ${cfg.indexable ? 'INDEXABLE' : 'noindex'}`,
);
