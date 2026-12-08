// Plantillas HTML. Funciones puras: reciben datos y devuelven cadenas.

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const jsonParaScript = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');

/** ['tarjeta', 'Bizum'] → «tarjeta y Bizum». */
export const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0] || '');

export function crearPlantillas({ cfg, url, abs, eur, version, nav, pie, aviso }) {
  const demo = cfg.pago.proveedor === 'demo';

  function cabecera() {
    return `<a class="saltar" href="#contenido">Saltar al contenido</a>
${demo ? `<div class="demo-aviso" role="note">Tienda de demostración · catálogo de prueba · no se realizan cobros ni envíos</div>` : ''}
${aviso ? `<div class="franja"><a href="${url(aviso.href)}">${esc(aviso.texto)} <span aria-hidden="true">→</span></a></div>` : ''}
<header class="cabecera">
  <div class="contenedor cabecera-fila">
    <a class="logo" href="${url('/')}" aria-label="${esc(cfg.marca)}, inicio">${esc(cfg.marca)}<small>${esc(cfg.lema)}</small></a>
    <nav class="nav" aria-label="Principal">
      ${nav.map((n) => `<a href="${url(n.href)}">${esc(n.texto)}</a>`).join('\n      ')}
    </nav>
    <a class="carrito-link" href="${url('/carrito/')}">Carrito <span class="carrito-num" data-carrito-num aria-label="artículos en el carrito">0</span></a>
  </div>
</header>`;
  }

  function piePagina() {
    return `<footer class="pie">
  <div class="contenedor pie-cols">
    <div>
      <p class="logo logo-pie">${esc(cfg.marca)}<small>${esc(cfg.lema)}</small></p>
      <p>${esc(cfg.descripcion)}</p>
    </div>
    ${pie
      .map(
        (col) => `<nav aria-label="${esc(col.titulo)}"><h2>${esc(col.titulo)}</h2><ul>${col.enlaces
          .map((e) => `<li><a href="${url(e.href)}">${esc(e.texto)}</a></li>`)
          .join('')}</ul></nav>`,
      )
      .join('\n    ')}
  </div>
  <div class="contenedor pie-legal">
    <p>© ${new Date().getUTCFullYear()} ${esc(cfg.marca)}. Precios con IVA incluido. Pago con ${esc(lista(cfg.pago.metodos))}.</p>
    ${demo ? '<p>Sitio de demostración: los productos, precios e imágenes son de prueba.</p>' : ''}
  </div>
</footer>
<div class="toast" data-toast role="status" aria-live="polite" hidden></div>`;
  }

  function migasHtml(migas) {
    if (!migas || !migas.length) return '';
    const items = [{ texto: 'Inicio', href: '/' }, ...migas];
    return `<nav class="migas contenedor" aria-label="Migas de pan"><ol>${items
      .map((m, i) =>
        i === items.length - 1
          ? `<li aria-current="page">${esc(m.texto)}</li>`
          : `<li><a href="${url(m.href)}">${esc(m.texto)}</a></li>`,
      )
      .join('')}</ol></nav>`;
  }

  function migasLd(migas, ruta) {
    const items = [{ texto: 'Inicio', href: '/' }, ...migas];
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items.map((m, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: m.texto,
        item: abs(i === items.length - 1 ? ruta : m.href),
      })),
    };
  }

  /**
   * Documento completo.
   * @param {{ruta:string,titulo:string,descripcion:string,contenido:string,migas?:Array,jsonld?:Array,noindex?:boolean,tipoOg?:string,tituloCompleto?:boolean}} o
   */
  function pagina(o) {
    const titulo = o.tituloCompleto ? o.titulo : `${o.titulo} | ${cfg.marca}`;
    const ld = [...(o.jsonld || [])];
    if (o.migas && o.migas.length) ld.push(migasLd(o.migas, o.ruta));
    const noindex = o.noindex || !cfg.indexable;
    const publico = {
      base: cfg.base,
      moneda: cfg.moneda,
      envio: { coste: cfg.envio.coste, gratisDesde: cfg.envio.gratisDesde, margenDias: cfg.envio.margenFestividadDias },
      pago: { proveedor: cfg.pago.proveedor, endpoint: cfg.pago.endpoint, metodos: cfg.pago.metodos },
    };
    return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(o.descripcion)}">
<link rel="canonical" href="${abs(o.ruta)}">
${noindex ? '<meta name="robots" content="noindex,follow">\n' : ''}<meta property="og:type" content="${o.tipoOg || 'website'}">
<meta property="og:site_name" content="${esc(cfg.marca)}">
<meta property="og:locale" content="es_ES">
<meta property="og:title" content="${esc(o.titulo)}">
<meta property="og:description" content="${esc(o.descripcion)}">
<meta property="og:url" content="${abs(o.ruta)}">
<meta property="og:image" content="${abs('/img/og.png')}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#faf6f0">
<link rel="icon" href="${url('/img/favicon.svg')}" type="image/svg+xml">
<link rel="preload" href="${url('/fonts/fraunces-latin-wght-normal.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${url('/css/tienda.css')}?v=${version}">
${ld.map((x) => `<script type="application/ld+json">${jsonParaScript(x)}</script>`).join('\n')}
<script type="application/json" id="tienda-config">${jsonParaScript(publico)}</script>
<script src="${url('/js/tienda.js')}?v=${version}" defer></script>
</head>
<body>
${cabecera()}
${migasHtml(o.migas)}
<main id="contenido">
${o.contenido}
</main>
${piePagina()}
</body>
</html>
`;
  }

  function precioHtml(p) {
    return p.precioAnterior
      ? `<span class="precio"><span class="oculto">Precio actual: </span>${eur(p.precio)} <s><span class="oculto">Precio anterior: </span>${eur(p.precioAnterior)}</s></span>`
      : `<span class="precio">${eur(p.precio)}</span>`;
  }

  function tarjeta(p, { h = 'h3', prioridad = false } = {}) {
    return `<article class="tarjeta">
  <a class="tarjeta-img" href="${url(p.ruta)}" tabindex="-1" aria-hidden="true"><img src="${url(p.imagen)}" alt="" width="800" height="800" ${prioridad ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}></a>
  ${p.precioAnterior ? '<span class="etiqueta">Oferta</span>' : ''}
  <div class="tarjeta-txt">
    <${h}><a href="${url(p.ruta)}">${esc(p.nombre)}</a></${h}>
    ${precioHtml(p)}
  </div>
  <button class="btn btn-linea" type="button" data-add="${esc(p.slug)}" aria-label="Añadir al carrito: ${esc(p.nombre)}">Añadir al carrito</button>
</article>`;
  }

  const rejilla = (productos, opts) => `<div class="rejilla">${productos.map((p, i) => tarjeta(p, { ...opts, prioridad: opts?.prioridad && i < 2 })).join('\n')}</div>`;

  function faqsHtml(faqs, titulo = 'Preguntas frecuentes') {
    return `<section class="seccion faq contenedor estrecho"><h2>${esc(titulo)}</h2>${faqs
      .map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`)
      .join('')}</section>`;
  }

  const faqsLd = (faqs) => ({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  });

  const listaLd = (productos) => ({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: productos.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(p.ruta), name: p.nombre })),
  });

  return { pagina, tarjeta, rejilla, precioHtml, faqsHtml, faqsLd, listaLd };
}
