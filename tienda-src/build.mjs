#!/usr/bin/env node
// Genera la tienda estática. Uso: node tienda-src/build.mjs
// Sin dependencias: solo Node 20+.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

import cfgArchivo from './config.mjs';
import { categorias, ocasiones, festividades, talleres, guias } from './data/contenido.mjs';
import { servicios, serviciosHub, gruposServicios } from './data/servicios.mjs';
import { disenador } from './data/disenador.mjs';
import { paginasActuales, redirecciones, imagenesSinEquivalente, marcaAntigua } from './data/redirecciones.mjs';
import { leerFotos } from './lib/imagenes.mjs';
import * as F from './lib/fechas.mjs';
import { crearPlantillas, esc, iconos } from './lib/plantillas.mjs';

// TIENDA_CONFIG='{"base":"","barraFinal":false}' sobrescribe valores de config.mjs sin tocar el
// archivo: sirve para ensayar la versión de producción en otra carpeta.
const cfg = (() => {
  const extra = process.env.TIENDA_CONFIG ? JSON.parse(process.env.TIENDA_CONFIG) : {};
  const fusion = { ...cfgArchivo };
  for (const [k, v] of Object.entries(extra)) {
    fusion[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...cfgArchivo[k], ...v } : v;
  }
  return fusion;
})();

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '..');
const SALIDA = path.resolve(RAIZ, cfg.salida);
const MARCA_GENERADO = '.generado';

// TIENDA_HOY=2027-02-01 permite previsualizar el sitio en otra fecha.
const hoy = F.hoyUTC(process.env.TIENDA_HOY ? new Date(process.env.TIENDA_HOY) : new Date());

// Las rutas se escriben siempre con barra final ('/bodas/'); `publica` les da el formato de
// config.barraFinal. La portada y los archivos (/img/x.webp) no cambian.
const sinBarra = cfg.barraFinal === false;
const publica = (ruta) => (sinBarra ? ruta.replace(/(?<=.)\/(?=$|[?#])/, '') : ruta);
const url = (ruta) => cfg.base + publica(ruta);
const abs = (ruta) => cfg.dominio + cfg.base + publica(ruta);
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

// Las ocasiones con galería son las de la web actual; el resto son celebraciones nuevas.
const ocas = ocasiones.map((o) => ({ ...o, ruta: `/${o.slug}/`, principal: Boolean(o.galeria) }));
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

// Servicios: {zona} → zona de montaje de config.mjs, en todos los textos.
const conZona = (v) =>
  typeof v === 'string'
    ? v.replaceAll('{zona}', cfg.servicios.zona)
    : Array.isArray(v)
      ? v.map(conZona)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conZona(x)]))
        : v;
const servs = servicios.map((s) => ({ ...conZona(s), ruta: `/servicios/${s.slug}/` }));
const servsPrincipales = servs.filter((s) => s.principal);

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
  const reservadas = ['catalogo', 'producto', 'disena-tu-pieza', 'servicios', 'celebraciones', 'calendario-de-regalos', 'flores-preservadas', 'guia', 'talleres', 'carrito', 'pedido', 'contacto', 'legal', 'envios-y-devoluciones'];
  const rutas = [...categorias, ...destinos].map((x) => x.slug).concat(reservadas);
  if (new Set(rutas).size !== rutas.length) throw new Error('Hay slugs repetidos entre categorías, ocasiones, festividades y rutas reservadas');
  for (const d of destinos) if (!productos.some((p) => p.ocasiones.includes(d.slug))) throw new Error(`«${d.slug}» no tiene ningún producto asignado`);
  const slugsServ = servs.map((s) => s.slug);
  if (new Set(slugsServ).size !== slugsServ.length) throw new Error('Hay servicios con el slug repetido');
  for (const s of servs) {
    if (!gruposServicios.some((g) => g.id === s.grupo)) throw new Error(`Grupo desconocido «${s.grupo}» en el servicio ${s.slug}`);
    if (!fotos[s.foto]) throw new Error(`Falta la foto «${s.foto}» del servicio ${s.slug}`);
    for (const id of s.productos) if (!slugs.has(id)) throw new Error(`Producto desconocido «${id}» en el servicio ${s.slug}`);
  }
  // Los precios de prueba no pueden llegar a Google (resultados enriquecidos con datos falsos).
  if (cfg.indexable && cfg.datosDePrueba) throw new Error('config.mjs: no se puede publicar con indexable = true y datosDePrueba = true');
}

// La cuenta atrás («Faltan N días») la escribe el navegador (tienda.js), no este script:
// así la salida solo cambia cuando cambia una campaña y no hay un commit diario.

// ---------- Plantillas ----------

const version = crypto
  .createHash('sha1')
  .update(fs.readFileSync(path.join(AQUI, 'static/css/tienda.css')))
  .update(fs.readFileSync(path.join(AQUI, 'static/js/tienda.js')))
  .update(fs.readFileSync(path.join(AQUI, 'static/js/disenador.js')))
  .digest('hex')
  .slice(0, 8);

const enlace = (x) => ({ texto: x.nombre, href: x.ruta });
const nav = [
  { texto: 'Tienda', href: '/catalogo/', sub: [...categorias.map((x) => ({ texto: x.nombre, href: `/${x.slug}/` })), { texto: disenador.nombre, href: disenador.ruta }] },
  { texto: 'Celebraciones', href: '/celebraciones/', sub: ocas.map(enlace) },
  { texto: 'Fechas señaladas', href: '/calendario-de-regalos/', sub: fest.map(enlace) },
  { texto: 'Servicios', href: '/servicios/', sub: [...servsPrincipales.map(enlace), { texto: 'Todos los servicios', href: '/servicios/' }] },
  { texto: 'Talleres', href: '/talleres/' },
  { texto: 'Flor preservada', href: '/flores-preservadas/' },
];

const pie = [
  { titulo: 'Tienda', enlaces: [{ texto: 'Todo el catálogo', href: '/catalogo/' }, ...categorias.map((x) => ({ texto: x.nombre, href: `/${x.slug}/` })), { texto: disenador.nombre, href: disenador.ruta }] },
  { titulo: 'Celebraciones', enlaces: ocas.map(enlace) },
  { titulo: 'Fechas señaladas', enlaces: [{ texto: 'Calendario de regalos', href: '/calendario-de-regalos/' }, ...fest.map(enlace)] },
  { titulo: 'Servicios', enlaces: [...servsPrincipales.map(enlace), { texto: 'Talleres', href: '/talleres/' }, { texto: 'Todos los servicios', href: '/servicios/' }] },
  {
    titulo: 'Información',
    enlaces: [
      { texto: 'Flor preservada', href: '/flores-preservadas/' },
      { texto: 'Guía de cuidados', href: '/guia/' },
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
const emitir = (o, enSitemap = true) => paginas.push({ ruta: o.ruta, archivo: o.archivo, html: T.pagina(o), enSitemap: enSitemap && !o.noindex });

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
const c = cfg.contacto;

/** Usuario de Instagram a partir de la URL de config.mjs: '@cristina_diaz_florista'. */
const usuarioInstagram = c.instagram ? `@${new URL(c.instagram).pathname.replace(/^\/|\/$/g, '')}` : '';
const seguirInstagram = (clase = 'btn btn-outline') =>
  c.instagram ? `<a class="${clase}" href="${esc(c.instagram)}" ${T.externo}>${iconos.instagram} Seguir a ${esc(usuarioInstagram)}</a>` : '';

/**
 * Bloque social de los artículos del blog: compartir y seguir en Instagram.
 * Son enlaces normales: no cargan scripts ni cookies de las redes.
 */
function social(ruta, titulo) {
  const u = encodeURIComponent(abs(ruta));
  const t = encodeURIComponent(titulo);
  const imagen = encodeURIComponent(abs('/img/marca/og-default.jpg'));
  const redes = [
    ['WhatsApp', 'whatsapp', `https://wa.me/?text=${t}%20${u}`],
    ['Facebook', 'facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ['X', 'x', `https://twitter.com/intent/tweet?url=${u}&text=${t}`],
    ['Pinterest', 'pinterest', `https://pinterest.com/pin/create/button/?url=${u}&media=${imagen}&description=${t}`],
    ['Correo', 'email', `mailto:?subject=${t}&body=${u}`],
  ];
  return `<aside class="social" aria-label="Compartir y seguir">
  <div>
    <p class="social__titulo">Compartir esta guía</p>
    <ul class="pildoras">
      ${redes.map(([nombre, id, href]) => `<li><a href="${esc(href)}" ${id === 'email' ? '' : 'target="_blank" rel="noopener nofollow"'} data-compartir="${id}">${nombre}</a></li>`).join('\n      ')}
      <li><button type="button" data-copiar-enlace="${esc(abs(ruta))}">Copiar enlace</button></li>
    </ul>
  </div>
  ${c.instagram ? `<div>
    <p class="social__titulo">Más flor preservada en Instagram</p>
    ${seguirInstagram()}
  </div>` : ''}
</aside>`;
}

const cabSeccion = (sobre, h2, lead = '') =>
  `<div class="seccion__head"><span class="seccion__eyebrow">${esc(sobre)}</span><h2 class="h2-decorado"><span>${esc(h2)}</span></h2>${lead ? `<p class="seccion__lead">${esc(lead)}</p>` : ''}</div>`;
const listaCheck = (items) => `<ul class="lista-check">${items.map(([t, d]) => `<li><strong>${esc(t)}:</strong> ${esc(d)}</li>`).join('')}</ul>`;

/** Tarjetas de texto; con href son enlaces. */
const tarjetasTexto = (lista, { sobre = '', cols = 3, h = 'h3' } = {}) =>
  `<div class="fechas${cols === 3 ? ' fechas--3' : ''}">${lista
    .map((x) => {
      const dentro = `${sobre || x.sobre ? `<span class="fecha-dia">${esc(x.sobre || sobre)}</span>` : ''}<${h}>${esc(x.h3)}</${h}><span class="fecha-limite">${esc(x.p)}</span>`;
      return x.href ? `<a class="fecha-tarjeta" href="${url(x.href)}">${dentro}</a>` : `<div class="fecha-tarjeta fecha-tarjeta--fija">${dentro}</div>`;
    })
    .join('\n')}</div>`;
/** Tarjetas con foto de fondo (las de «ocasión» de la web actual). */
const tarjetasFoto = (lista, clase = '') =>
  `<div class="ocasiones${clase ? ` ${clase}` : ''}">${lista
    .map((o) => `<a href="${url(o.href)}" class="ocasion-card">${T.foto(o.foto, o.alt)}<span class="ocasion-card__overlay"><h3>${esc(o.h3)}</h3><p>${esc(o.p)}</p><span class="ocasion-card__more">${esc(o.mas)} →</span></span></a>`)
    .join('\n')}</div>`;
const tarjetaOcasion = (o) => ({ href: o.ruta, foto: o.tarjeta.foto, alt: o.tarjeta.alt, h3: o.nombre, p: o.tarjeta.texto, mas: `Ver ${o.nombre.toLowerCase()}` });
const tarjetaServicio = (s) => ({ href: s.ruta, foto: s.foto, alt: s.alt, h3: s.nombre, p: s.tarjeta, mas: 'Ver servicio' });
const bloquesHtml = (bloques) => bloques.map((b) => `<h2>${esc(b.h2)}</h2>\n    ${b.p.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}`).join('\n    ');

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
    ...ocas.filter((o) => o.principal).map(tarjetaOcasion),
    { href: '/talleres/', foto: 'eucalipto-preservado.webp', alt: 'Eucalipto preservado para taller de arte floral', h3: 'Talleres', p: 'Aprende a crear tu propia composición.', mas: 'Ver talleres' },
  ];
  emitir({
    ruta: '/',
    titulo: `Flores preservadas y arte floral | ${cfg.marca}`,
    tituloCompleto: true,
    descripcion: 'Arte floral con flor preservada hecho a mano: ramos de novia, celebraciones, regalos, decoración de negocios y talleres. Compra online o pide tu diseño a medida.',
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

<section class="seccion seccion--vino">
  <div class="contenedor duo">
    <div class="duo__media duo__media--libre">${T.foto('letra-m-rosa.webp', 'Letra M de flor preservada multicolor con un nombre en la base de madera')}</div>
    <div>
      <span class="seccion__eyebrow">A tu medida</span>
      <h2>Diseña tu pieza</h2>
      <p>Elige la pieza, el tamaño, los colores y las flores, mira un esquema de cómo quedaría y envíame tu diseño. Te respondo con el presupuesto, sin compromiso.</p>
      <a href="${url(disenador.ruta)}" class="btn btn-secondary">Abrir el diseñador</a>
    </div>
  </div>
</section>

<section class="seccion seccion--alt">
  <div class="contenedor">
    ${cabSeccion('Para cada momento', 'Arte floral por ocasión', 'Diseños pensados para acompañar los días que importan.')}
    ${tarjetasFoto(tarjetasOcasion)}
    <div class="seccion__cta">
      ${pildoras(ocas.filter((o) => !o.principal))}
      <p><a href="${url('/celebraciones/')}" class="btn btn-outline">Ver todas las celebraciones</a></p>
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
  <div class="contenedor">
    ${cabSeccion('Para negocios y eventos', 'Servicios de arte floral', serviciosHub.intro)}
    ${tarjetasFoto(servsPrincipales.map(tarjetaServicio), 'ocasiones--4')}
    <p class="seccion__cta"><a href="${url('/servicios/')}" class="btn btn-outline">Ver los ${servs.length} servicios</a></p>
  </div>
</section>

<section class="seccion">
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
    <p>¿La quieres en otros colores o tamaño? <a href="${url(disenador.ruta)}">Diseña tu pieza online</a> y te preparo presupuesto.</p>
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
${T.migasHtml([{ texto: 'Tienda', href: '/catalogo/' }, { texto: x.nombre, href: `/${x.slug}/` }, { texto: p.nombre, href: p.ruta }])}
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
      <p>Adaptamos colores, tamaño y estilo a tu evento o a quien lo recibe. <a href="${url(disenador.ruta)}">Diseña tu pieza online</a>, <a href="${url('/contacto/')}">pide presupuesto sin compromiso</a> o <a href="${T.wa(`Hola, me interesa «${p.nombre}» a medida`)}" ${T.externo}>escríbeme por WhatsApp</a>.</p>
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
    jsonld: [T.listaLd(lista), ...(o.faqs ? [T.faqsLd(o.faqs)] : [])],
    contenido: `
${T.cabPagina({ sobre: o.nombre, h1: esc(o.h1), p: o.intro, migas: [{ texto: 'Celebraciones', href: '/celebraciones/' }, { texto: o.nombre, href: o.ruta }] })}
<section class="seccion seccion--pegada">
  <div class="contenedor">
    ${cabSeccion('Tienda online', `${o.nombre}: piezas disponibles`)}
    ${T.rejilla(lista, { prioridad: true })}
  </div>
</section>
${
  o.bloques
    ? `<section class="seccion seccion--alt">
  <div class="contenedor prosa">
    ${bloquesHtml(o.bloques)}
    <p><a href="${url('/contacto/')}" class="btn btn-outline">Pedir presupuesto a medida</a></p>
  </div>
</section>`
    : ''
}
${
  o.tipos
    ? `<section class="seccion seccion--alt">
  <div class="contenedor">
    ${cabSeccion('A medida', 'Encargos a medida', 'Diseños pensados para acompañar los días que importan. Elige el tuyo y pídeme presupuesto sin compromiso.')}
    ${T.tipos(o.tipos)}
  </div>
</section>`
    : ''
}
${
  o.galeria
    ? `<section class="seccion">
  <div class="contenedor">
    ${cabSeccion('Inspiración', o.galeria.h2)}
    ${T.galeria(o.galeria.fotos)}
  </div>
</section>`
    : ''
}
${o.faqs ? T.faqsHtml(o.faqs, `Preguntas frecuentes sobre ${o.nombre.toLowerCase()}`) : ''}
<section class="seccion seccion--alt">
  <div class="contenedor estrecho centrado">
    ${o.ver ? `<h2>Relacionado</h2>\n    ${pildoras(o.ver.map((v) => ({ nombre: v.texto, ruta: v.href })))}` : ''}
    <h2>Otras celebraciones</h2>
    ${pildoras(ocas.filter((d) => d.slug !== o.slug))}
    <h2>Fechas señaladas</h2>
    ${pildoras(fest)}
  </div>
</section>
${T.ctaContacto()}
`,
  });
}

// ---------- Festividades ----------
for (const f of fest) {
  const lista = productosDe(f);
  const migas = [{ texto: 'Fechas señaladas', href: '/calendario-de-regalos/' }, { texto: f.nombre, href: f.ruta }];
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
    ${bloquesHtml(f.bloques)}
    <p><a href="${url('/contacto/')}" class="btn btn-outline">Pedir presupuesto a medida</a></p>
  </div>
</section>
${T.faqsHtml(f.faqs, `Preguntas frecuentes sobre ${f.nombre}`)}
<section class="seccion seccion--alt">
  <div class="contenedor estrecho centrado">
    <h2>Otras fechas señaladas</h2>
    ${pildoras(fest.filter((d) => d.slug !== f.slug))}
    <h2>Celebraciones de todo el año</h2>
    ${pildoras(ocas)}
  </div>
</section>
`,
  });
}

// ---------- Diseñador de piezas ----------
{
  const d = disenador;
  const opcion = (name, valor, dentro, { tipo = 'radio', marcado = false } = {}) =>
    `<label class="opcion"><input type="${tipo}" name="${name}" value="${esc(valor)}"${marcado ? ' checked' : ''}><span>${dentro}</span></label>`;
  const paso = (n, leyenda, dentro, ayuda = '') =>
    `<fieldset class="paso-d"><legend><span class="paso-d__num" aria-hidden="true">${n}</span> ${esc(leyenda)}</legend>${ayuda ? `<p class="paso-d__ayuda">${esc(ayuda)}</p>` : ''}${dentro}</fieldset>`;
  const conExtras = d.piezas.filter((p) => p.extras.length);

  emitir({
    ruta: d.ruta,
    titulo: d.titulo,
    descripcion: d.descripcion,
    jsonld: [T.faqsLd(d.faqs)],
    contenido: `
${T.cabPagina({ sobre: 'A tu medida', h1: esc(d.h1), p: d.intro, migas: [{ texto: 'Tienda', href: '/catalogo/' }, { texto: d.nombre, href: d.ruta }] })}
<section class="seccion seccion--pegada">
  <div class="contenedor disenador" data-disenador>
    <script type="application/json" data-disenador-datos>${JSON.stringify({ whatsapp: c.whatsapp, piezas: d.piezas.map((p) => ({ id: p.id, nombre: p.nombre })), paletas: d.paletas }).replace(/</g, '\\u003c')}</script>
    <aside class="disenador__vista" aria-label="Vista previa del diseño">
      <div class="disenador__lienzo" data-disenador-lienzo></div>
      <div>
        <p class="disenador__titulo" data-disenador-titulo aria-live="polite"></p>
        <p class="disenador__nota">Vista previa orientativa: un esquema de forma y colores, no una foto de la pieza final.</p>
      </div>
    </aside>
    <form class="disenador__form" aria-label="Diseñador de piezas">
      <noscript><p><strong>El diseñador necesita JavaScript.</strong> Si lo prefieres, <a href="${url('/contacto/')}">cuéntame tu idea en el formulario</a>.</p></noscript>
      ${paso(1, 'Elige la pieza', `<div class="opciones opciones--tarjetas">${d.piezas.map((p, i) => opcion('pieza', p.id, `<strong>${esc(p.nombre)}</strong><small>${esc(p.texto)}</small>`, { marcado: i === 0 })).join('')}</div>`)}
      ${paso(
        2,
        'Dale forma',
        `${d.piezas
          .filter((p) => p.tipos)
          .map((p) => `<div class="campo" data-para="${p.id}"><label for="d-tipo-${p.id}">Tipo</label><select id="d-tipo-${p.id}" name="tipo">${p.tipos.map((t) => `<option>${esc(t)}</option>`).join('')}</select></div>`)
          .join('')}
        <div class="campo--row" data-para="letra">
          <div class="campo"><label for="d-texto">Letra o número</label><input id="d-texto" name="texto" type="text" maxlength="3" value="A" autocomplete="off" autocapitalize="characters"></div>
          <div class="campo"><label for="d-base">Nombre en la base (opcional)</label><input id="d-base" name="nombreBase" type="text" maxlength="16" autocomplete="off"></div>
        </div>
        <p class="paso-d__sub">Tamaño</p>
        <div class="opciones">${d.tamanos.map((t) => opcion('tamano', t, esc(t), { marcado: t === 'Mediano' })).join('')}</div>`,
      )}
      ${paso(
        3,
        'Elige los colores',
        `<div class="opciones">${d.paletas
          .map((p, i) => opcion('paleta', p.id, `<span class="muestra" aria-hidden="true">${p.colores.slice(0, 4).map((x) => `<i style="background:${x}"></i>`).join('')}</span>${esc(p.nombre)}`, { marcado: i === 0 }))
          .join('')}</div>
        <div class="campo"><label for="d-color">¿Algún color concreto? (opcional)</label><input id="d-color" name="color" type="text" maxlength="80" placeholder="Por ejemplo: que predomine el burdeos"></div>`,
      )}
      ${paso(
        4,
        'Flores y extras',
        `<div class="opciones">${d.flores.map((f) => opcion('flor', f, esc(f), { tipo: 'checkbox' })).join('')}</div>
        ${conExtras.map((p) => `<div data-para="${p.id}"><p class="paso-d__sub">Extras</p><div class="opciones">${p.extras.map((x) => opcion('extra', x, esc(x), { tipo: 'checkbox' })).join('')}</div></div>`).join('')}`,
        'Marca las que quieras que lleve. Si no marcas ninguna, las elijo yo según los colores.',
      )}
      ${paso(
        5,
        'Para cuándo y para quién',
        `<div class="campo--row">
          <div class="campo"><label for="d-ocasion">Ocasión (opcional)</label><select id="d-ocasion" name="ocasion"><option value="">Sin ocasión concreta</option>${[...ocas, ...fest].map((x) => `<option>${esc(x.nombre)}</option>`).join('')}<option>Otra</option></select></div>
          <div class="campo"><label for="d-fecha">Fecha en la que la necesitas (opcional)</label><input id="d-fecha" name="fecha" type="date"></div>
        </div>
        <div class="campo"><label for="d-notas">Notas (opcional)</label><textarea id="d-notas" name="notas" maxlength="600" placeholder="Para quién es, medidas, estilo, presupuesto orientativo…"></textarea></div>
        <div class="campo"><label for="d-nombre">Tu nombre (opcional)</label><input id="d-nombre" name="nombre" type="text" maxlength="60" autocomplete="given-name"></div>`,
      )}
      <div class="disenador__envio">
        <h2>Tu diseño</h2>
        <ul class="disenador__resumen" data-disenador-resumen></ul>
        <p class="botones"><button class="btn btn-wa" type="submit">${iconos.whatsapp} Enviar diseño por WhatsApp</button> <button class="btn btn-outline" type="button" data-disenador-copiar>Copiar el diseño</button></p>
        <p class="form-nota" data-disenador-aviso role="status" aria-live="polite"></p>
        <p class="form-nota">Sin compromiso: te respondo con el presupuesto. El diseño no se guarda en esta web; solo se envía cuando pulsas el botón. <a href="${url('/legal/politica-privacidad/')}">Política de privacidad</a>.</p>
      </div>
    </form>
  </div>
</section>
<section class="seccion seccion--alt">
  <div class="contenedor">
    ${cabSeccion('Cómo funciona', 'Del diseño al presupuesto')}
    <div class="pasos">${d.pasos.map((p) => `<div class="paso"><h3>${esc(p.h3)}</h3><p>${esc(p.p)}</p></div>`).join('')}</div>
  </div>
</section>
<section class="seccion">
  <div class="contenedor">
    ${cabSeccion('Inspiración', 'Piezas ya hechas', 'Si prefieres partir de una pieza real, mira las de la tienda: todas se pueden adaptar.')}
    ${tarjetasTexto(categorias.map((x) => ({ href: `/${x.slug}/`, sobre: 'Tienda', h3: x.nombre, p: x.intro })), { cols: 3 })}
  </div>
</section>
${T.faqsHtml(d.faqs, 'Preguntas frecuentes sobre el diseñador')}
${T.ctaContacto()}
`,
  });
}

// ---------- Celebraciones (índice) ----------
emitir({
  ruta: '/celebraciones/',
  titulo: 'Flores preservadas para celebraciones',
  descripcion: 'Flores preservadas para cada celebración: bodas, comuniones, bautizos, cumpleaños, aniversarios, nacimientos y graduaciones. Hechas a mano y a medida.',
  jsonld: [{ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: ocas.map((o, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(o.ruta), name: o.nombre })) }],
  contenido: `
${T.cabPagina({
  sobre: 'Para cada momento',
  h1: 'Flores preservadas para celebraciones',
  p: 'Bodas, comuniones, bautizos, cumpleaños, aniversarios y los demás días que merecen flores. Piezas hechas a mano que se conservan como recuerdo.',
  migas: [{ texto: 'Celebraciones', href: '/celebraciones/' }],
})}
<section class="seccion seccion--pegada">
  <div class="contenedor">
    ${tarjetasFoto(ocas.map(tarjetaOcasion))}
  </div>
</section>
<section class="seccion seccion--alt">
  <div class="contenedor prosa">
    <h2>Por qué flor preservada en una celebración</h2>
    <p>La flor preservada es flor natural que conserva su aspecto durante años sin agua. En una celebración eso tiene dos consecuencias prácticas: las piezas pueden estar preparadas con antelación y, cuando termina el día, se guardan como recuerdo en lugar de tirarse.</p>
    <p>Si la celebración tiene fecha fija en el calendario, como el Día de la Madre o San Valentín, consulta el <a href="${url('/calendario-de-regalos/')}">calendario de fechas señaladas</a>, con el último día para hacer el pedido. Para decorar el evento completo, mira la <a href="${url('/servicios/decoracion-floral-de-eventos/')}">decoración floral de eventos</a>.</p>
  </div>
</section>
<section class="seccion">
  <div class="contenedor">
    <div class="seccion-cab"><h2>Próximas fechas señaladas</h2><a href="${url('/calendario-de-regalos/')}">Ver el calendario</a></div>
    <div class="fechas">${fest.slice(0, 4).map((f) => tarjetaFecha(f)).join('\n')}</div>
  </div>
</section>
${T.ctaContacto()}
`,
});

// ---------- Servicios ----------
{
  const migaHub = { texto: 'Servicios', href: '/servicios/' };
  const proveedor = { '@type': 'Florist', name: cfg.nombreCompleto, url: abs('/'), telephone: c.telefono, address: negocioLd.address };
  const pasosHtml = (pasos) => `<div class="pasos${pasos.length === 4 ? ' pasos--4' : ''}">${pasos.map((p) => `<div class="paso"><h3>${esc(p.h3)}</h3><p>${esc(p.p)}</p></div>`).join('')}</div>`;

  emitir({
    ruta: '/servicios/',
    titulo: serviciosHub.titulo,
    descripcion: serviciosHub.descripcion,
    jsonld: [{ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: servs.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(s.ruta), name: s.nombre })) }],
    contenido: `
${T.cabPagina({ sobre: 'Para negocios y eventos', h1: esc(serviciosHub.h1), p: serviciosHub.intro, migas: [migaHub] })}
<section class="seccion seccion--pegada">
  <div class="contenedor">
    ${tarjetasFoto(servsPrincipales.map(tarjetaServicio), 'ocasiones--4')}
  </div>
</section>
${gruposServicios
  .map(
    (g, i) => `<section class="seccion${i % 2 ? '' : ' seccion--alt'}">
  <div class="contenedor">
    ${cabSeccion(g.sobre, g.h2)}
    ${tarjetasTexto(
      [
        ...servs.filter((x) => x.grupo === g.id).map((x) => ({ href: x.ruta, sobre: x.estado || '', h3: x.nombre, p: x.tarjeta })),
        ...(g.id === 'aprender' ? [{ href: '/talleres/', h3: 'Talleres de arte floral', p: 'Presenciales y online, en grupo reducido, con sus tarifas.' }] : []),
      ],
      { cols: 4 },
    )}
  </div>
</section>`,
  )
  .join('\n')}
<section class="seccion seccion--alt">
  <div class="contenedor">
    ${cabSeccion('Cómo trabajo', 'Del primer mensaje al montaje')}
    ${pasosHtml([
      { h3: 'Cuéntame el proyecto', p: 'Qué necesitas, para cuándo, medidas o número de unidades y unas fotos del espacio si las hay.' },
      { h3: 'Propuesta y presupuesto', p: 'Te envío una propuesta de diseño con las piezas y su presupuesto, sin compromiso.' },
      { h3: 'Elaboración a mano', p: 'Preparo cada pieza artesanalmente. Al ser flor preservada, puede estar lista con antelación.' },
      { h3: 'Montaje o envío', p: `Montaje presencial en ${cfg.servicios.zona}. Para otras zonas, te envío las piezas listas para colocar.` },
    ])}
  </div>
</section>
<section class="seccion">
  <div class="contenedor prosa">
    <h2>Qué aporta la flor preservada a un negocio</h2>
    <p>Es flor natural tratada para conservar su aspecto durante años sin agua. Para un local o un evento eso significa que no hay riego, ni reposición semanal, ni jarrones que vigilar.</p>
    <p>Tiene límites que conviene conocer antes de decidir: es para interior, pierde color con el sol directo y no tolera la humedad alta. En cada servicio explico cómo se tienen en cuenta.</p>
  </div>
  <div class="contenedor seccion__cta">
    ${tarjetasTexto([
      { href: '/catalogo/', sobre: 'Tienda online', h3: 'Piezas listas para comprar', p: `${productos.length} piezas hechas a mano con envío a toda España.` },
      { href: '/contacto/', sobre: 'A medida', h3: 'Otro tipo de encargo', p: 'Si lo que necesitas no está aquí, cuéntamelo.' },
    ])}
  </div>
</section>
${T.ctaContacto()}
`,
  });

  for (const s of servs) {
    const piezas = s.productos.map((id) => productos.find((p) => p.slug === id));
    const waServicio = T.wa(s.mensajeWa);
    const delGrupo = servs.filter((y) => y.grupo === s.grupo && y.slug !== s.slug);
    // Fondo alterno entre las secciones que existan en este servicio.
    let n = 0;
    const sec = (dentro, extra = '') => `<section class="seccion${n++ % 2 ? '' : ' seccion--alt'}${extra}">\n  ${dentro}\n</section>`;
    emitir({
      ruta: s.ruta,
      titulo: s.titulo,
      descripcion: s.descripcion,
      noindex: Boolean(s.noindex),
      jsonld: [
        {
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: s.h1,
          serviceType: s.tipoServicio,
          description: s.descripcion,
          url: abs(s.ruta),
          provider: proveedor,
          areaServed: s.local ? { '@type': 'AdministrativeArea', name: cfg.servicios.area } : { '@type': 'Country', name: 'España' },
        },
        T.faqsLd(s.faqs),
      ],
      contenido: `
${T.cabPagina({ sobre: s.estado ? `Servicios · ${s.estado}` : 'Servicios', h1: esc(s.h1), p: s.intro, migas: [migaHub, { texto: s.nombre, href: s.ruta }] })}
<section class="seccion seccion--pegada">
  <div class="contenedor duo duo--arriba">
    <div class="duo__media">${T.foto(s.foto, s.alt, { prioridad: true })}</div>
    <div class="prosa">
      <h2>Qué incluye</h2>
      ${listaCheck(s.incluye)}
      <p class="botones"><a href="${waServicio}" ${T.externo} class="btn btn-primary">${esc(s.textoBoton || 'Pedir presupuesto por WhatsApp')}</a> <a href="${url('/contacto/')}" class="btn btn-outline">Ir al formulario</a></p>
    </div>
  </div>
</section>
${
  s.tarjetas
    ? sec(`<div class="contenedor">
    ${cabSeccion(s.tarjetas.sobre, s.tarjetas.h2)}
    ${tarjetasTexto(s.tarjetas.lista)}
  </div>`)
    : ''
}
${sec(`<div class="contenedor prosa">
    ${bloquesHtml(s.bloques)}
  </div>`)}
${
  s.campanas
    ? sec(`<div class="contenedor">
    ${cabSeccion('Calendario', s.campanas.h2, s.campanas.lead)}
    <div class="fechas">${fest
      .map((f) => `<a class="fecha-tarjeta" href="${url(f.ruta)}"><span class="fecha-dia">${esc(F.fechaLarga(f.fecha))}</span><h3>${esc(f.nombre)}</h3><span class="fecha-cuenta" data-cuenta="${F.iso(f.fecha)}" hidden></span></a>`)
      .join('\n')}</div>
  </div>`)
    : ''
}
${
  s.pasos
    ? sec(`<div class="contenedor">
    ${cabSeccion('Cómo trabajo', 'Paso a paso')}
    ${pasosHtml(s.pasos)}
  </div>`)
    : ''
}
${T.faqsHtml(s.faqs, `Preguntas frecuentes sobre ${s.nombre.toLowerCase()}`)}
${
  piezas.length
    ? `<section class="seccion seccion--alt">
  <div class="contenedor">
    <div class="seccion-cab"><h2>${esc(s.h2Productos)}</h2><a href="${url('/catalogo/')}">Ver la tienda</a></div>
    ${T.rejilla(piezas)}
  </div>
</section>`
    : ''
}
<section class="seccion">
  <div class="contenedor estrecho centrado">
    <h2>Servicios relacionados</h2>
    ${pildoras(delGrupo)}
    <p class="seccion__cta"><a href="${url('/servicios/')}" class="btn btn-outline">Ver todos los servicios</a></p>
  </div>
</section>
${T.ctaContacto()}
`,
    });
  }
}

// ---------- Calendario ----------
emitir({
  ruta: '/calendario-de-regalos/',
  titulo: 'Calendario de regalos: fechas para regalar flores',
  descripcion: 'Fechas señaladas para regalar flores en España, del Día de la Madre a Navidad, con el día exacto de este año y el último día para hacer el pedido.',
  contenido: `
${T.cabPagina({
  sobre: 'Fechas para regalar',
  h1: 'Calendario de regalos',
  p: 'Las próximas fechas señaladas para regalar flores en España, con el último día para hacer el pedido y recibirlo a tiempo.',
  migas: [{ texto: 'Fechas señaladas', href: '/calendario-de-regalos/' }],
})}
<section class="seccion seccion--pegada">
  <div class="contenedor">
    <h2>Próximas fechas</h2>
    <div class="fechas">${fest.map((f) => tarjetaFecha(f)).join('\n')}</div>
  </div>
</section>
<section class="seccion seccion--alt">
  <div class="contenedor">
    <h2>Todas las fechas, de un vistazo</h2>
    <div class="tabla-scroll"><table>
      <thead><tr><th>Fecha señalada</th><th>Día</th><th>Último día para pedir</th></tr></thead>
      <tbody>
        ${fest.map((f) => `<tr><th><a href="${url(f.ruta)}">${esc(f.nombre)}</a></th><td>${esc(F.fechaConDia(f.fecha))} de ${f.anio}</td><td>${f.enPlazo ? esc(F.fechaConDia(f.limite)) : 'Plazo cerrado: consúltame'}</td></tr>`).join('\n        ')}
      </tbody>
    </table></div>
  </div>
</section>
<section class="seccion">
  <div class="contenedor">
    <div class="seccion-cab"><h2>Celebraciones de todo el año</h2><a href="${url('/celebraciones/')}">Ver celebraciones</a></div>
    ${tarjetasTexto(ocas.map((o) => ({ href: o.ruta, h3: o.nombre, p: o.tarjeta.texto })), { sobre: 'Todo el año', cols: 4 })}
  </div>
</section>
<section class="seccion seccion--alt">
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
    ${c.instagram ? `<div class="social social--centro"><div><p class="social__titulo">Más flor preservada en Instagram</p>${seguirInstagram()}</div></div>` : ''}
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
    ${g.cuerpo.replace(/\{base\}(\/[^"]*)/g, (_, r) => url(r)).trim()}
    <h2>Seguir leyendo</h2>
    <ul>${guias.filter((y) => y.slug !== g.slug).map((y) => `<li><a href="${url(`/guia/${y.slug}/`)}">${esc(y.titulo)}</a></li>`).join('')}</ul>
    <p><a class="btn btn-primary" href="${url('/catalogo/')}">Ver la tienda</a></p>
    ${social(ruta, g.titulo)}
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

// ---------- Página no encontrada ----------
// Se escribe como 404.html en la raíz: es el archivo que sirven GitHub Pages y el .htaccess.
emitir(
  {
    ruta: '/404/',
    archivo: '404.html',
    titulo: 'Página no encontrada',
    descripcion: 'La página que buscas no existe o ha cambiado de dirección.',
    noindex: true,
    contenido: `
<section class="seccion">
  <div class="contenedor prosa centrado">
    <h1>Página no encontrada</h1>
    <p>La página que buscas no existe o ha cambiado de dirección. Prueba desde aquí:</p>
    <p class="botones"><a class="btn btn-primary" href="${url('/catalogo/')}">Ver la tienda</a> <a class="btn btn-outline" href="${url('/celebraciones/')}">Celebraciones</a> <a class="btn btn-outline" href="${url('/contacto/')}">Contacto</a></p>
  </div>
</section>
`,
  },
  false,
);

// ---------- Contacto (URL de la web actual) ----------
{
  const conFormulario = Boolean(c.formulario);
  emitir({
    ruta: '/contacto/',
    titulo: `Contacto y presupuesto | ${cfg.nombreCompleto}`,
    tituloCompleto: true,
    descripcion: 'Pide presupuesto de flores preservadas sin compromiso: ramos de novia, celebraciones, regalos, escaparates, eventos y talleres. Por formulario, WhatsApp o teléfono.',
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
            ${servsPrincipales.map((s) => `<option value="${esc(s.tipoFormulario)}">${esc(s.nombre)}</option>`).join('\n            ')}
            <option value="Otro servicio">Otro servicio (indícalo en el mensaje)</option>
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
<h2>Qué guarda esta web en tu dispositivo</h2>
<h3>Necesario para que funcione (no requiere consentimiento)</h3>
<p>No son cookies, sino datos guardados en el almacenamiento de tu navegador. No se envían a nadie.</p>
<div class="tabla-scroll"><table>
  <thead><tr><th>Nombre</th><th>Para qué sirve</th><th>Duración</th></tr></thead>
  <tbody>
    <tr><td><code>tienda.carrito.v1</code></td><td>Recordar los artículos de tu carrito.</td><td>Hasta que vacías el carrito o completas el pedido.</td></tr>
    <tr><td><code>tienda.compra</code>, <code>tienda.pedido-demo</code></td><td>Mostrar la confirmación del pedido al volver de la pasarela de pago.</td><td>Hasta que cierras la pestaña.</td></tr>
    <tr><td><code>cdflores_cookies_v1</code></td><td>Recordar si has aceptado o rechazado las cookies analíticas.</td><td>12 meses.</td></tr>
  </tbody>
</table></div>
${
  cfg.medicion?.ga4
    ? `<h3>Analíticas (solo si las aceptas)</h3>
<p>Si pulsas «Aceptar» en el aviso de cookies, se carga Google Analytics 4, un servicio de Google Ireland Limited que nos permite saber de forma agregada cuántas personas visitan la web, qué páginas ven y si completan un pedido o una petición de presupuesto. Si pulsas «Rechazar», no se carga y no se crea ninguna de estas cookies.</p>
<div class="tabla-scroll"><table>
  <thead><tr><th>Cookie</th><th>Proveedor</th><th>Para qué sirve</th><th>Duración</th></tr></thead>
  <tbody>
    <tr><td><code>_ga</code></td><td>Google Analytics</td><td>Distinguir a unas personas usuarias de otras.</td><td>2 años.</td></tr>
    <tr><td><code>_ga_${esc(cfg.medicion.ga4.replace(/^G-/, ''))}</code></td><td>Google Analytics</td><td>Mantener el estado de la sesión.</td><td>2 años.</td></tr>
  </tbody>
</table></div>
<p>Google puede tratar estos datos fuera del Espacio Económico Europeo. Más información en la <a href="https://policies.google.com/privacy" ${T.externo}>política de privacidad de Google</a>.</p>`
    : '<h3>Analíticas</h3>\n<p>Esta web no utiliza cookies analíticas.</p>'
}
<h3>Publicidad</h3>
<p>Esta web no utiliza cookies publicitarias ni de seguimiento entre sitios.</p>
<h3>Pago</h3>
<p>El pago se realiza en la plataforma de Stripe, fuera de esta web. Stripe utiliza sus propias cookies en su página de pago, necesarias para procesar el cobro y prevenir el fraude.</p>
<h2>Cómo cambiar tu elección</h2>
<p>${cfg.medicion?.ga4 ? 'Puedes aceptar o rechazar las cookies analíticas en cualquier momento: <button type="button" class="btn btn-outline" data-cookies-abrir>Abrir preferencias de cookies</button>' : 'Esta web solo guarda lo necesario para funcionar.'}</p>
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

// Ningún enlace interno puede apuntar a una página que no se genera (p. ej. tras borrar un servicio).
{
  const rutas = new Set(paginas.map((p) => p.ruta));
  const rotos = [];
  for (const p of paginas) {
    for (const m of p.html.matchAll(/href="(\/[^"#?]*)(?:[#?][^"]*)?"/g)) {
      if (!m[1].startsWith(`${cfg.base}/`)) continue;
      const destino = m[1].slice(cfg.base.length);
      if (/\.[a-z0-9]+$/i.test(destino)) continue; // archivo (imagen, hoja de estilos…)
      // Cada enlace debe llevar ya el formato público: así ninguno pasa por una redirección.
      if (destino !== publica(destino) || (!sinBarra && !destino.endsWith('/'))) rotos.push(`${p.ruta} → ${destino} (formato)`);
      else if (!rutas.has(destino === '/' || destino.endsWith('/') ? destino : `${destino}/`)) rotos.push(`${p.ruta} → ${destino}`);
    }
  }
  if (rotos.length) throw new Error(`Enlaces internos rotos:\n${[...new Set(rotos)].join('\n')}`);
}

limpiarSalida();
fs.cpSync(path.join(AQUI, 'static'), SALIDA, { recursive: true });

// Con barra: carpeta/index.html. Sin barra: carpeta.html (el .htaccess la sirve sin extensión).
const archivoDe = (ruta) => (sinBarra && ruta !== '/' ? `${ruta.slice(0, -1)}.html` : path.join(ruta, 'index.html'));
for (const p of paginas) escribir(p.archivo || archivoDe(p.ruta), p.html);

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

// ---------- Archivos de la raíz del dominio ----------
// robots.txt, llms.txt y .htaccess solo tienen efecto en la raíz: se generan cuando la tienda vive ahí.

/** Reglas para el alojamiento (Apache / LiteSpeed). Ver «Redirecciones» en el README. */
function htaccess() {
  const host = new URL(cfg.dominio).hostname;
  const hostRe = host.replaceAll('.', '\\.');
  // Destinos absolutos: la redirección va siempre directa a https, sin saltos intermedios.
  const o = `https://${host}`;
  const antiguas = redirecciones.map((r) => `RewriteRule ^${r.de}/?$ ${o}${publica(r.a)} [R=301,L]`);
  // Páginas actuales cuya dirección cambia (con barraFinal: false no cambia ninguna).
  const cambian = paginasActuales.filter(([de, a]) => de !== publica(a));
  const formato = sinBarra
    ? String.raw`# Formato de las direcciones: sin «.html» y sin barra final.
# (THE_REQUEST es la petición original: evita bucles con la regla que sirve los archivos.)
RewriteCond %{REQUEST_URI} !^/404\.html$
RewriteCond %{THE_REQUEST} \.html[\s?] [NC]
RewriteCond %{DOCUMENT_ROOT}/$1.html -f
RewriteRule ^(.+)\.html$ ${o}/$1 [R=301,L]
RewriteCond %{DOCUMENT_ROOT}/$1.html -f
RewriteRule ^(.+)/$ ${o}/$1 [R=301,L]

# Cada página es un archivo «pagina.html» que se sirve en «/pagina».
RewriteCond %{REQUEST_URI} !^/404$
RewriteCond %{DOCUMENT_ROOT}/$1.html -f
RewriteRule ^(.+)$ $1.html [L]`
    : String.raw`# Formato de las direcciones: carpetas con barra final.
RewriteCond %{THE_REQUEST} /index\.html[\s?] [NC]
RewriteRule ^(.+/)index\.html$ ${o}/$1 [R=301,L]
RewriteCond %{DOCUMENT_ROOT}/$1/index.html -f
RewriteRule ^(.+)\.html$ ${o}/$1/ [R=301,L]
RewriteCond %{DOCUMENT_ROOT}/$1/index.html -f
RewriteRule ^(.*[^/])$ ${o}/$1/ [R=301,L]`;

  // String.raw: las barras invertidas de las expresiones regulares deben llegar tal cual.
  return String.raw`# Generado por tienda-src/build.mjs a partir de config.mjs y data/redirecciones.mjs.
# No editar a mano: se sobrescribe en cada generación.

Options -Indexes -MultiViews
${sinBarra ? 'DirectorySlash Off\n' : ''}AddDefaultCharset utf-8
ErrorDocument 404 /404.html

RewriteEngine On

# Un solo origen: https://${host}
RewriteCond %{HTTPS} !=on
RewriteCond %{HTTP:X-Forwarded-Proto} !https [NC]
RewriteRule ^ https://${host}%{REQUEST_URI} [R=301,L]
RewriteCond %{HTTP_HOST} !^${hostRe}$ [NC]
RewriteRule ^ https://${host}%{REQUEST_URI} [R=301,L]

# Portada: /index y /index.html llevan a /
RewriteCond %{THE_REQUEST} \s/+index(\.html)?[\s?] [NC]
RewriteRule ^ ${o}/ [R=301,L]

# Direcciones de la web anterior que ya no existen.
${antiguas.join('\n')}

# Imágenes de la web anterior (/img/nombre-800.webp) → /img/fotos/nombre.webp
RewriteRule ^img/(${marcaAntigua.map((x) => x.replaceAll('.', '\\.')).join('|')})$ ${o}/img/marca/$1 [R=301,L]
RewriteCond %{DOCUMENT_ROOT}/img/fotos/$1.webp -f
RewriteRule ^img/([a-z0-9-]+)-(?:800|1600)\.(?:webp|jpg)$ ${o}/img/fotos/$1.webp [R=301,L]

${formato}

<IfModule mod_headers.c>
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  # CSS y JS llevan ?v=<versión> en la dirección: se pueden guardar mucho tiempo.
  <FilesMatch "\.(css|js|woff2)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
  <FilesMatch "\.(webp|png|jpg|svg|ico)$">
    Header set Cache-Control "public, max-age=2592000"
  </FilesMatch>
  <FilesMatch "\.(html|json|xml|txt)$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
</IfModule>
`;
}

/** Resumen del sitio para asistentes de IA (la web actual ya publica /llms.txt). */
function llms() {
  const li = (lista, texto) => lista.map((x) => `- [${x.nombre || x.titulo}](${abs(x.ruta)})${texto(x) ? `: ${texto(x)}` : ''}`).join('\n');
  return `# ${cfg.nombreCompleto}

> ${cfg.descripcion}

- **Negocio:** arte floral con flor preservada, hecho a mano por encargo y a medida, con tienda online.
- **Ubicación:** ${c.localidad} (${c.provincia}, España).
- **Contacto:** ${c.email} · teléfono y WhatsApp ${c.telefono} · [Instagram](${c.instagram}).
- **Cómo comprar:** en la [tienda](${abs('/catalogo/')}) (pago con ${cfg.pago.metodos.join(' o ')}) o pidiendo presupuesto a medida por el [formulario](${abs('/contacto/')}), WhatsApp o el [diseñador de piezas](${abs(disenador.ruta)}).

## Tienda
${li(categorias.map((x) => ({ ...x, ruta: `/${x.slug}/` })), (x) => x.intro)}

## Celebraciones
${li(ocas, (x) => x.descripcion)}

## Fechas señaladas
${li(fest, (x) => rellenar(x.descripcion, x))}

## Servicios
${li(servs.filter((x) => !x.noindex), (x) => x.descripcion)}

## Talleres
- [${talleres.h1}](${abs('/talleres/')}): ${talleres.descripcion}

## Flor preservada
- [Qué es la flor preservada](${abs('/flores-preservadas/')})
${li(guias.map((g) => ({ ...g, ruta: `/guia/${g.slug}/` })), (g) => g.descripcion)}

## Optional
${legales.map((e) => `- [${e.texto}](${abs(e.href)})`).join('\n')}
`;
}

// Los destinos de data/redirecciones.mjs deben existir.
{
  const rutas = new Set(paginas.map((p) => p.ruta));
  const sinDestino = [...paginasActuales.map(([, a]) => a), ...redirecciones.map((r) => r.a)].filter((a) => !rutas.has(a));
  if (sinDestino.length) throw new Error(`data/redirecciones.mjs apunta a páginas que no existen: ${sinDestino.join(', ')}`);
  const fotoPerdida = imagenesSinEquivalente.filter((n) => fotos[`${n}.webp`]);
  if (fotoPerdida.length) throw new Error(`data/redirecciones.mjs: estas fotos sí existen en la tienda, quítalas de imagenesSinEquivalente: ${fotoPerdida.join(', ')}`);
}

let resumenUrls = '';
if (cfg.base === '') {
  escribir('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`);
  escribir('llms.txt', llms());
  escribir('.htaccess', htaccess());
  const iguales = paginasActuales.filter(([de, a]) => de === publica(a)).length;
  resumenUrls = ` · URL de la web actual: ${iguales} sin cambios, ${paginasActuales.length - iguales} con redirección 301`;
}

console.log(
  `Tienda generada en ${path.relative(RAIZ, SALIDA)}/ · ${paginas.length} páginas · ${productos.length} productos · fecha ${F.iso(hoy)} · próxima campaña: ${siguiente.nombre} (${F.iso(siguiente.fecha)}) · ${cfg.indexable ? 'INDEXABLE' : 'noindex'}${resumenUrls}`,
);
