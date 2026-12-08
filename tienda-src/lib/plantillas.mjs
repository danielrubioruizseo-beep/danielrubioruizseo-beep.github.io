// Plantillas HTML. Funciones puras: reciben datos y devuelven cadenas.

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const jsonParaScript = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');

/** ['tarjeta', 'Bizum'] → «tarjeta y Bizum». */
export const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0] || '');

const trazo = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const relleno = (d) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;

export const iconos = {
  telefono: trazo('<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.86 19.86 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.69 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.33 1.85.56 2.81.69A2 2 0 0 1 22 16.92z"/>'),
  correo: trazo('<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>'),
  lugar: trazo('<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>'),
  menu: trazo('<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>'),
  carrito: trazo('<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>'),
  corazon: trazo('<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>'),
  sol: trazo('<path d="M12 2v4M12 18v4M2 12h4M18 12h4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M19.1 4.9l-2.8 2.8M7.7 16.3l-2.8 2.8"/><circle cx="12" cy="12" r="3.5"/>'),
  estrella: trazo('<path d="M12 3l2.09 4.26L18.8 8l-3.4 3.32.8 4.68L12 13.77 7.8 16l.8-4.68L5.2 8l4.71-.74L12 3z"/>'),
  camion: trazo('<rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>'),
  flecha: trazo('<polyline points="6 9 12 15 18 9"/>'),
  instagram: trazo('<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>'),
  whatsapp: relleno('M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.967-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.626.712.226 1.36.194 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884'),
};

export function crearPlantillas({ cfg, url, abs, eur, version, nav, pie, legales, aviso, fotos }) {
  const demo = cfg.pago.proveedor === 'demo';
  const c = cfg.contacto;
  const tel = `tel:${c.telefono.replace(/\s/g, '')}`;

  /** Enlace a WhatsApp con el mensaje ya escrito. */
  const wa = (texto = 'Hola, me gustaría pedir presupuesto de flores preservadas') => `https://wa.me/${c.whatsapp}?text=${encodeURIComponent(texto)}`;
  const externo = 'target="_blank" rel="noopener"';

  /** <img> de una foto de static/img/fotos, con sus medidas reales. */
  function foto(archivo, alt, { prioridad = false } = {}) {
    const m = fotos[archivo];
    if (!m) throw new Error(`Foto no encontrada: ${archivo}`);
    return `<img src="${url(`/img/fotos/${archivo}`)}" alt="${esc(alt)}" width="${m.w}" height="${m.h}" ${prioridad ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`;
  }

  const logo = (archivo) =>
    `<picture><source srcset="${url(`/img/marca/${archivo}.webp`)}" type="image/webp"><img src="${url(`/img/marca/${archivo}.png`)}" alt="${esc(cfg.nombreCompleto)}" width="440" height="147"></picture>`;

  function cabecera() {
    return `<a class="skip" href="#contenido">Saltar al contenido</a>
${demo ? `<div class="demo-aviso" role="note">Tienda en preparación · ${cfg.datosDePrueba ? 'precios de prueba · ' : ''}no se realizan cobros ni envíos</div>` : ''}
<div class="preheader">
  <div class="preheader__inner">
    <ul class="preheader__contacto" aria-label="Contacto">
      <li><a href="${tel}" aria-label="Llamar al ${esc(c.telefono)}">${iconos.telefono} ${esc(c.telefono)}</a></li>
      <li><span class="preheader__sep" aria-hidden="true"></span></li>
      <li><a href="mailto:${esc(c.email)}" aria-label="Escribir a ${esc(c.email)}">${iconos.correo} ${esc(c.email)}</a></li>
    </ul>
    <ul class="preheader__links" aria-label="Redes sociales">
      <li class="preheader__red"><a href="${esc(c.instagram)}" ${externo} aria-label="Instagram de ${esc(cfg.marca)}">${iconos.instagram}</a></li>
    </ul>
  </div>
</div>
<header class="header">
  <div class="header__inner">
    <a href="${url('/')}" class="logo" aria-label="${esc(cfg.nombreCompleto)} - Inicio">${logo('logo')}</a>
    <nav class="nav" id="nav-principal" aria-label="Principal">
      <ul class="nav-list">
        ${nav
          .map((n) =>
            n.sub
              ? `<li class="nav-item--sub"><a href="${url(n.href)}">${esc(n.texto)}</a><button class="nav-sub-toggle" type="button" aria-expanded="false" aria-label="Submenú de ${esc(n.texto)}">${iconos.flecha}</button><ul class="nav-sub">${n.sub
                  .map((x) => `<li><a href="${url(x.href)}">${esc(x.texto)}</a></li>`)
                  .join('')}</ul></li>`
              : `<li><a href="${url(n.href)}">${esc(n.texto)}</a></li>`,
          )
          .join('\n        ')}
      </ul>
    </nav>
    <a class="carrito-link" href="${url('/carrito/')}">${iconos.carrito} <span class="carrito-link__txt">Carrito</span> <span class="carrito-num" data-carrito-num aria-label="artículos en el carrito">0</span></a>
    <button class="nav-toggle" type="button" aria-label="Abrir menú" aria-expanded="false" aria-controls="nav-principal">${iconos.menu}</button>
  </div>
</header>
${aviso ? `<div class="franja"><a href="${url(aviso.href)}">${esc(aviso.texto)} <span aria-hidden="true">→</span></a></div>` : ''}`;
  }

  // Hay medición (y por tanto aviso de cookies) solo si config.mjs trae un ID de Analytics.
  const medir = Boolean(cfg.medicion && cfg.medicion.ga4);

  function piePagina() {
    return `<footer class="footer">
  <div class="contenedor">
    <div class="footer__grid">
      <div>
        <span class="footer__logo">${logo('logo-footer')}</span>
        <p class="footer__intro">Arte floral con flor preservada, hecho a mano. Diseños a medida para bodas, celebraciones, regalos y negocios. Envíos a toda España.</p>
        <ul class="footer__contacto">
          <li><a href="${tel}">${iconos.telefono} ${esc(c.telefono)}</a></li>
          <li><a href="mailto:${esc(c.email)}">${iconos.correo} ${esc(c.email)}</a></li>
          <li><a href="${wa()}" ${externo}>${iconos.whatsapp} WhatsApp</a></li>
        </ul>
        <div class="footer__social"><a href="${esc(c.instagram)}" ${externo} aria-label="Instagram de ${esc(cfg.marca)}">${iconos.instagram}</a></div>
      </div>
      ${pie
        .map(
          (col) => `<nav aria-label="${esc(col.titulo)}"><h3>${esc(col.titulo)}</h3><ul>${col.enlaces
            .map((e) => `<li><a href="${url(e.href)}">${esc(e.texto)}</a></li>`)
            .join('')}</ul></nav>`,
        )
        .join('\n      ')}
    </div>
    <div class="footer__bottom">
      <span>© ${new Date().getUTCFullYear()} ${esc(cfg.nombreCompleto)} · Precios con IVA incluido · Pago con ${esc(lista(cfg.pago.metodos))}</span>
      <ul class="footer__legales">
        ${legales.map((e) => `<li><a href="${url(e.href)}">${esc(e.texto)}</a></li>`).join('')}
        ${medir ? '<li><button type="button" class="footer__boton" data-cookies-abrir>Preferencias de cookies</button></li>' : ''}
      </ul>
    </div>
  </div>
</footer>
<a href="${wa()}" ${externo} class="whatsapp-float" aria-label="Contactar por WhatsApp">${iconos.whatsapp}<span class="whatsapp-float__label">Escríbeme</span></a>
<div class="toast" data-toast role="status" aria-live="polite" hidden></div>${
      medir
        ? `
<aside class="cookies" data-cookies aria-label="Aviso de cookies" hidden>
  <p class="cookies__titulo">Cookies</p>
  <p>Esta web guarda en tu navegador lo imprescindible para que funcione el carrito. Con tu permiso usa, además, cookies analíticas de Google Analytics para saber cómo se utiliza la web. <a href="${url('/legal/politica-cookies/')}">Política de cookies</a>.</p>
  <div class="cookies__acciones">
    <button type="button" class="btn btn-primary" data-cookies-rechazar>Rechazar</button>
    <button type="button" class="btn btn-primary" data-cookies-aceptar>Aceptar</button>
  </div>
</aside>`
        : ''
    }`;
  }

  // cabPagina() se evalúa al montar el contenido, justo antes de pagina(): así las migas visibles
  // y el BreadcrumbList de datos estructurados salen siempre de la misma lista.
  let migasPendientes = null;

  function migasHtml(migas) {
    migasPendientes = migas && migas.length ? migas : null;
    if (!migas || !migas.length) return '';
    const items = [{ texto: 'Inicio', href: '/' }, ...migas];
    return `<nav class="breadcrumbs contenedor" aria-label="Migas de pan"><ol>${items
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
    if (migasPendientes) ld.push(migasLd(migasPendientes, o.ruta));
    migasPendientes = null;
    const noindex = o.noindex || !cfg.indexable;
    const publico = {
      base: cfg.base,
      sinBarra: cfg.barraFinal === false,
      version,
      moneda: cfg.moneda,
      envio: { coste: cfg.envio.coste, gratisDesde: cfg.envio.gratisDesde, margenDias: cfg.envio.margenFestividadDias },
      pago: { proveedor: cfg.pago.proveedor, endpoint: cfg.pago.endpoint, metodos: cfg.pago.metodos },
      whatsapp: c.whatsapp,
      ...(medir ? { medicion: { ga4: cfg.medicion.ga4, host: cfg.medicion.host } } : {}),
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
<meta property="og:site_name" content="${esc(cfg.nombreCompleto)}">
<meta property="og:locale" content="es_ES">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(o.descripcion)}">
<meta property="og:url" content="${abs(o.ruta)}">
<meta property="og:image" content="${abs(o.imagenOg || '/img/marca/og-default.jpg')}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#4a2730">
<meta name="apple-mobile-web-app-title" content="${esc(cfg.marca)}">
<link rel="icon" type="image/png" sizes="32x32" href="${url('/img/marca/favicon-32.png')}">
<link rel="icon" type="image/png" sizes="16x16" href="${url('/img/marca/favicon-16.png')}">
<link rel="apple-touch-icon" sizes="180x180" href="${url('/img/marca/apple-touch-icon.png')}">
<link rel="preload" href="${url('/fonts/cormorant-garamond-latin-wght-normal.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${url('/fonts/mulish-latin-wght-normal.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${url('/css/tienda.css')}?v=${version}">
${ld.map((x) => `<script type="application/ld+json">${jsonParaScript(x)}</script>`).join('\n')}
<script type="application/json" id="tienda-config">${jsonParaScript(publico)}</script>
<script src="${url('/js/tienda.js')}?v=${version}" defer></script>
</head>
<body>
${cabecera()}
<main id="contenido">
${o.contenido}
</main>
${piePagina()}
</body>
</html>
`;
  }

  /** Cabecera de página interior: antetítulo, H1 y entradilla, seguida de las migas. */
  function cabPagina({ sobre, h1, p, migas, extra = '' }) {
    return `<section class="page-hero">
  <div class="contenedor">
    ${sobre ? `<span class="seccion__eyebrow">${esc(sobre)}</span>` : ''}
    <h1>${h1}</h1>
    ${p ? `<p>${esc(p)}</p>` : ''}
    ${extra}
  </div>
</section>
${migasHtml(migas)}`;
  }

  function precioHtml(p) {
    return p.precioAnterior
      ? `<span class="precio"><span class="oculto">Precio actual: </span>${eur(p.precio)} <s><span class="oculto">Precio anterior: </span>${eur(p.precioAnterior)}</s></span>`
      : `<span class="precio">${eur(p.precio)}</span>`;
  }

  function tarjeta(p, { h = 'h3', prioridad = false } = {}) {
    return `<article class="producto-card">
  <a class="producto-card__img" href="${url(p.ruta)}" tabindex="-1" aria-hidden="true">${foto(p.foto, '', { prioridad })}</a>
  <div class="producto-card__body">
    <span class="producto-card__tag">${esc(p.categoriaNombre)}</span>
    <${h}><a href="${url(p.ruta)}">${esc(p.nombre)}</a></${h}>
    <p class="producto-card__precio">${precioHtml(p)}</p>
    <button class="btn btn-secondary" type="button" data-add="${esc(p.slug)}" aria-label="Añadir al carrito: ${esc(p.nombre)}">Añadir al carrito</button>
  </div>
</article>`;
  }

  const rejilla = (productos, opts) => `<div class="productos productos--tienda">${productos.map((p, i) => tarjeta(p, { ...opts, prioridad: opts?.prioridad && i < 2 })).join('\n')}</div>`;

  /** Tarjetas de «tipo de pieza» de las páginas de ocasión: se encargan a medida. */
  const tipos = (lista_) => `<div class="productos">${lista_
    .map(
      (t) => `<article class="producto-card">
  <div class="producto-card__img">${foto(t.foto, t.alt)}</div>
  <div class="producto-card__body"><span class="producto-card__tag">${esc(t.tag)}</span><h3>${esc(t.h3)}</h3><p>${esc(t.p)}</p><a href="${url('/contacto/')}" class="btn btn-secondary">Pedir presupuesto</a></div>
</article>`,
    )
    .join('\n')}</div>`;

  const galeria = (lista_) => `<div class="galeria">${lista_.map((g) => `<figure>${foto(g.foto, g.alt)}<figcaption>${esc(g.pie)}</figcaption></figure>`).join('\n')}</div>`;

  /** Bloque final de contacto de la web original. */
  function ctaContacto() {
    return `<section class="seccion seccion--alt">
  <div class="contenedor">
    <div class="contacto-cta">
      <div>
        <span class="seccion__eyebrow">¿Hablamos?</span>
        <h2>Cuéntame qué tienes en mente</h2>
        <p>Te preparo un presupuesto a medida sin compromiso. Escríbeme por WhatsApp, llámame o rellena el formulario.</p>
      </div>
      <div class="contacto-cta__box">
        <a href="${wa()}" ${externo} class="btn btn-wa">${iconos.whatsapp} Escribir por WhatsApp</a>
        <a href="${tel}" class="btn btn-secondary">${iconos.telefono} ${esc(c.telefono)}</a>
        <a href="${url('/contacto/')}" class="btn btn-claro">Ir al formulario</a>
      </div>
    </div>
  </div>
</section>`;
  }

  function faqsHtml(faqs, titulo = 'Preguntas frecuentes') {
    return `<section class="seccion faq"><div class="contenedor estrecho"><h2>${esc(titulo)}</h2>${faqs
      .map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`)
      .join('')}</div></section>`;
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

  return { pagina, cabPagina, migasHtml, foto, tarjeta, rejilla, tipos, galeria, ctaContacto, precioHtml, faqsHtml, faqsLd, listaLd, wa, tel, externo };
}
