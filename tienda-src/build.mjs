#!/usr/bin/env node
// Genera la tienda estática. Uso: node tienda-src/build.mjs
// Sin dependencias: solo Node 20+.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

import cfg from './config.mjs';
import { categorias, festividades, guias } from './data/contenido.mjs';
import { ilustrar, iconoRosa } from './lib/ilustraciones.mjs';
import * as F from './lib/fechas.mjs';
import { crearPlantillas, esc } from './lib/plantillas.mjs';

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

// ---------- Datos ----------

const productos = JSON.parse(fs.readFileSync(path.join(AQUI, 'data/productos.json'), 'utf8')).map((p) => ({
  ...p,
  ruta: `/producto/${p.slug}/`,
  imagen: `/img/productos/${p.slug}.svg`,
}));

const fest = festividades.map((f) => {
  const base = { ...f, ruta: `/${f.slug}/` };
  if (!f.regla) return base;
  const fecha = F.proxima(f.regla, hoy);
  // Una campaña de venta (Black Friday) no tiene fecha límite de entrega: cuenta hasta el propio día.
  const limite = f.esVenta ? fecha : F.restarDias(fecha, cfg.envio.margenFestividadDias);
  return { ...base, fecha, limite, anio: fecha.getUTCFullYear(), enPlazo: limite >= hoy };
});
const calendario = fest.filter((f) => f.fecha).sort((a, b) => a.fecha - b.fecha);
const ocasiones = fest.filter((f) => !f.fecha);
const siguiente = calendario.find((f) => f.enPlazo) || calendario[0];

const rellenar = (texto, f) => texto.replaceAll('{anio}', f.anio ?? '').replace(/\s+/g, ' ').trim();
const porSlug = (lista) => Object.fromEntries(lista.map((x) => [x.slug, x]));
const catPorSlug = porSlug(categorias);
const festPorSlug = porSlug(fest);

validar();

function productosDe(f) {
  const lista = productos.filter((p) => p.ocasiones.includes(f.slug) || (f.slug === 'black-friday' && p.precioAnterior));
  return [...lista.filter((p) => p.destacado), ...lista.filter((p) => !p.destacado)];
}

function validar() {
  const slugs = new Set();
  for (const p of productos) {
    if (slugs.has(p.slug)) throw new Error(`Producto duplicado: ${p.slug}`);
    slugs.add(p.slug);
    if (!catPorSlug[p.categoria]) throw new Error(`Categoría desconocida «${p.categoria}» en ${p.slug}`);
    if (!(p.precio > 0)) throw new Error(`Precio no válido en ${p.slug}`);
    for (const o of p.ocasiones) if (!festPorSlug[o]) throw new Error(`Ocasión desconocida «${o}» en ${p.slug}`);
  }
  const rutas = [...categorias, ...fest].map((x) => x.slug);
  if (new Set(rutas).size !== rutas.length) throw new Error('Hay slugs repetidos entre categorías y festividades');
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
  { texto: 'Cúpulas', href: '/rosas-en-cupula/' },
  { texto: 'Cajas de rosas', href: '/cajas-de-rosas/' },
  { texto: 'Rosas eternas', href: '/rosas-eternas/' },
  { texto: 'Ramos', href: '/ramos-preservados/' },
  { texto: 'Decoración', href: '/decoracion/' },
  { texto: 'Regalos por fecha', href: '/calendario-de-regalos/' },
  { texto: 'Guía', href: '/guia/' },
];

const pie = [
  { titulo: 'Tienda', enlaces: [{ texto: 'Todo el catálogo', href: '/catalogo/' }, ...categorias.map((c) => ({ texto: c.nombre, href: `/${c.slug}/` }))] },
  { titulo: 'Regalos por fecha', enlaces: [{ texto: 'Calendario de regalos', href: '/calendario-de-regalos/' }, ...fest.map((f) => ({ texto: f.nombre, href: f.ruta }))] },
  {
    titulo: 'Información',
    enlaces: [
      { texto: 'Guía de flores preservadas', href: '/guia/' },
      { texto: 'Envíos y devoluciones', href: '/envios-y-devoluciones/' },
      { texto: 'Contacto', href: '/contacto/' },
      { texto: 'Aviso legal', href: '/aviso-legal/' },
      { texto: 'Privacidad y cookies', href: '/privacidad/' },
    ],
  },
];

const aviso = siguiente.enPlazo
  ? { href: siguiente.ruta, texto: siguiente.esVenta ? `${siguiente.nombre}: ofertas el ${F.fechaCorta(siguiente.fecha)}` : `${siguiente.nombre}: pide antes del ${F.fechaCorta(siguiente.limite)} para recibirlo a tiempo` }
  : null;

const T = crearPlantillas({ cfg, url, abs, eur, version, nav, pie, aviso });

const paginas = []; // { ruta, html, enSitemap }
const emitir = (o, enSitemap = true) => paginas.push({ ruta: o.ruta, html: T.pagina(o), enSitemap: enSitemap && !o.noindex });

/** Texto del plazo: último día de pedido o, en campañas de venta, el día de las ofertas. */
const plazo = (f) => (f.esVenta ? `Ofertas el ${F.fechaCorta(f.fecha)}` : f.enPlazo ? `Pide antes del ${F.fechaCorta(f.limite)}` : 'Plazo de entrega garantizada cerrado');


function tarjetaFecha(f, h = 'h3') {
  return `<a class="fecha-tarjeta" href="${url(f.ruta)}">
  <span class="fecha-dia">${esc(F.fechaLarga(f.fecha))}</span>
  <${h}>${esc(f.nombre)}</${h}>
  <span class="fecha-limite">${esc(plazo(f))}</span>
  <span class="fecha-cuenta" data-cuenta="${F.iso(f.fecha)}" hidden></span>
</a>`;
}

const pildoras = (lista) => `<ul class="pildoras">${lista.map((f) => `<li><a href="${url(f.ruta)}">${esc(f.nombre)}</a></li>`).join('')}</ul>`;

// ---------- Inicio ----------
{
  const destacados = productos.filter((p) => p.destacado).slice(0, 8);
  const delMomento = productosDe(siguiente).slice(0, 3);
  const faqs = [
    { q: '¿Qué es una flor preservada?', a: 'Una flor natural tratada para conservar su forma, color y tacto durante años sin agua. No es una flor seca ni artificial.' },
    { q: '¿Cuánto dura una rosa eterna?', a: 'Bien cuidada, normalmente entre uno y tres años. La humedad y el sol directo acortan su duración.' },
    { q: '¿Necesitan algún cuidado?', a: 'No hay que regarlas. Basta con mantenerlas lejos del sol directo y de la humedad, y retirar el polvo con un pincel suave.' },
  ];
  emitir({
    ruta: '/',
    titulo: `Flores preservadas y rosas eternas | ${cfg.marca}`,
    tituloCompleto: true,
    descripcion: cfg.descripcion,
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'OnlineStore', name: cfg.marca, url: abs('/'), description: cfg.descripcion, logo: abs('/img/favicon.svg') },
      { '@context': 'https://schema.org', '@type': 'WebSite', name: cfg.marca, url: abs('/'), inLanguage: cfg.idioma },
      T.faqsLd(faqs),
    ],
    contenido: `
<section class="hero">
  <div class="contenedor hero-fila">
    <div class="hero-txt">
      <p class="sobre">Flores naturales que duran años</p>
      <h1>Flores preservadas y rosas eternas</h1>
      <p class="lead">Rosas en cúpula, cajas de rosas, ramos y decoración hechos con flores naturales preservadas. Sin agua, sin mantenimiento y con el aspecto del primer día.</p>
      <p class="hero-botones"><a class="btn" href="${url('/catalogo/')}">Ver el catálogo</a> <a class="btn btn-linea" href="${url('/guia/que-son-las-flores-preservadas/')}">Qué son las flores preservadas</a></p>
    </div>
    <a class="campana" href="${url(siguiente.ruta)}">
      <div class="campana-imgs">${delMomento.map((p, i) => `<img src="${url(p.imagen)}" alt="${esc(p.nombre)}" width="800" height="800"${i === 0 ? ' fetchpriority="high"' : ''}>`).join('')}</div>
      <div class="campana-txt">
        <span class="sobre">Próxima fecha · ${esc(F.fechaLarga(siguiente.fecha))}</span>
        <strong>${esc(siguiente.h1)}</strong>
        <span>${esc(siguiente.gancho)}</span>
        <span class="campana-limite">${esc(plazo(siguiente))} <span aria-hidden="true">→</span></span>
      </div>
    </a>
  </div>
</section>

<section class="seccion contenedor">
  <h2>Colecciones</h2>
  <div class="colecciones">
    ${categorias
      .map((c) => {
        const p = productos.find((x) => x.categoria === c.slug);
        return `<a class="coleccion" href="${url(`/${c.slug}/`)}"><img src="${url(p.imagen)}" alt="" width="800" height="800" loading="lazy" decoding="async"><span>${esc(c.nombre)}</span></a>`;
      })
      .join('\n    ')}
  </div>
</section>

<section class="seccion contenedor">
  <div class="seccion-cab"><h2>Los más regalados</h2><a href="${url('/catalogo/')}">Ver todo el catálogo</a></div>
  ${T.rejilla(destacados)}
</section>

<section class="seccion banda">
  <div class="contenedor">
    <div class="seccion-cab"><h2>Calendario de regalos</h2><a href="${url('/calendario-de-regalos/')}">Ver todas las fechas</a></div>
    <p class="nota">Las flores preservadas no caducan: puedes comprar con semanas de antelación y evitar las prisas de última hora.</p>
    <div class="fechas">${calendario.slice(0, 4).map((f) => tarjetaFecha(f)).join('\n')}</div>
    <h3 class="sub">También para</h3>
    ${pildoras(ocasiones)}
  </div>
</section>

<section class="seccion contenedor">
  <h2>Por qué flores preservadas</h2>
  <div class="ventajas">
    <div><h3>Son flores naturales</h3><p>No son artificiales ni secas. Son flores reales cuya savia se sustituye por una solución conservante, de modo que mantienen su tacto y su forma.</p></div>
    <div><h3>Duran años</h3><p>Lo habitual es entre uno y tres años en buen estado, frente a la semana de un ramo fresco.</p></div>
    <div><h3>No necesitan nada</h3><p>Ni agua ni luz. Solo evitar el sol directo y la humedad.</p></div>
  </div>
  <p><a class="enlace" href="${url('/guia/')}">Leer la guía de flores preservadas</a></p>
</section>

${T.faqsHtml(faqs)}
`,
  });
}

// ---------- Catálogo completo ----------
emitir({
  ruta: '/catalogo/',
  titulo: 'Catálogo de flores preservadas',
  descripcion: 'Todo el catálogo de flores preservadas: rosas eternas en cúpula, cajas de rosas, ramos preservados, coronas y decoración.',
  migas: [{ texto: 'Catálogo', href: '/catalogo/' }],
  jsonld: [T.listaLd(productos)],
  contenido: `
<header class="pagina-cab contenedor">
  <h1>Catálogo de flores preservadas</h1>
  <p class="lead">${productos.length} piezas con flores naturales preservadas, ordenadas por colección.</p>
  ${pildoras(categorias.map((c) => ({ nombre: c.nombre, ruta: `#${c.slug}` })))}
</header>
${categorias
  .map(
    (c, i) => `<section class="seccion contenedor" id="${c.slug}">
  <div class="seccion-cab"><h2>${esc(c.nombre)}</h2><a href="${url(`/${c.slug}/`)}">Ver colección</a></div>
  ${T.rejilla(productos.filter((p) => p.categoria === c.slug), { prioridad: i === 0 })}
</section>`,
  )
  .join('\n')}
`.replaceAll(`href="${cfg.base}#`, 'href="#'),
});

// ---------- Categorías ----------
for (const c of categorias) {
  const lista = productos.filter((p) => p.categoria === c.slug);
  const relacionadas = fest.filter((f) => lista.some((p) => p.ocasiones.includes(f.slug)));
  emitir({
    ruta: `/${c.slug}/`,
    titulo: c.titulo,
    descripcion: c.descripcion,
    migas: [{ texto: c.nombre, href: `/${c.slug}/` }],
    jsonld: [T.listaLd(lista)],
    contenido: `
<header class="pagina-cab contenedor">
  <h1>${esc(c.titulo)}</h1>
  <p class="lead">${esc(c.intro)}</p>
</header>
<section class="seccion contenedor">
  ${T.rejilla(lista, { h: 'h2', prioridad: true })}
</section>
<section class="seccion contenedor estrecho prosa">
  <h2>Sobre ${esc(c.nombre.toLowerCase())}</h2>
  ${c.cierre.map((p) => `<p>${esc(p)}</p>`).join('\n  ')}
  <h2>Para regalar en</h2>
  ${pildoras(relacionadas)}
</section>
`,
  });
}

// ---------- Productos ----------
for (const p of productos) {
  const c = catPorSlug[p.categoria];
  const para = p.ocasiones.map((o) => festPorSlug[o]);
  const mismos = productos.filter((x) => x.categoria === p.categoria && x.slug !== p.slug);
  const otros = productos.filter((x) => x.categoria !== p.categoria && x.ocasiones.some((o) => p.ocasiones.includes(o)));
  const relacionados = [...mismos, ...otros].slice(0, 4);
  const envioGratis = p.precio >= cfg.envio.gratisDesde;
  emitir({
    ruta: p.ruta,
    titulo: p.nombre,
    descripcion: `${p.resumen} ${eur(p.precio)}. ${envioGratis ? 'Envío gratis.' : `Envío gratis desde ${eur(cfg.envio.gratisDesde)}.`}`,
    tipoOg: 'product',
    migas: [{ texto: c.nombre, href: `/${c.slug}/` }, { texto: p.nombre, href: p.ruta }],
    jsonld: [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: p.nombre,
        description: p.descripcion.join(' '),
        sku: p.sku,
        image: [abs(p.imagen)],
        color: p.color,
        category: c.nombre,
        brand: { '@type': 'Brand', name: cfg.marca },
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
  <div class="ficha-img"><img src="${url(p.imagen)}" alt="${esc(p.nombre)}" width="800" height="800" fetchpriority="high"></div>
  <div class="ficha-txt">
    <p class="sobre"><a href="${url(`/${c.slug}/`)}">${esc(c.nombre)}</a></p>
    <h1>${esc(p.nombre)}</h1>
    <p class="ficha-precio">${T.precioHtml(p)} <span class="iva">IVA incluido</span></p>
    <p class="lead">${esc(p.resumen)}</p>
    <form class="comprar" data-comprar="${esc(p.slug)}">
      <label for="cantidad">Cantidad</label>
      <input id="cantidad" name="cantidad" type="number" min="1" max="20" value="1" inputmode="numeric">
      <button class="btn" type="submit">Añadir al carrito</button>
    </form>
    <ul class="ficha-envio">
      <li>Envío ${esc(cfg.envio.plazo)}${envioGratis ? ' · gratis en este producto' : ` · ${eur(cfg.envio.coste)}, gratis desde ${eur(cfg.envio.gratisDesde)}`}</li>
      <li>Dedicatoria y fecha de entrega: se indican en el carrito</li>
      ${siguiente.enPlazo ? `<li>${esc(siguiente.nombre)}: ${esc(plazo(siguiente).toLowerCase())}</li>` : ''}
    </ul>
    <div class="prosa">
      <h2>Descripción</h2>
      ${p.descripcion.map((d) => `<p>${esc(d)}</p>`).join('\n      ')}
      <h2>Detalles</h2>
      <dl class="datos">
        <dt>Color</dt><dd>${esc(p.color)}</dd>
        <dt>Medidas</dt><dd>${esc(p.medidas)}</dd>
        <dt>Referencia</dt><dd>${esc(p.sku)}</dd>
      </dl>
      <ul>${p.detalles.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
      <h2>Cuidados</h2>
      <p>No regar. Mantener lejos del sol directo y de la humedad. <a href="${url('/guia/cuidados-flores-preservadas/')}">Guía de cuidados</a>.</p>
      <h2>Ideal para</h2>
      ${pildoras(para)}
    </div>
  </div>
</article>
<section class="seccion contenedor">
  <h2>También te puede interesar</h2>
  ${T.rejilla(relacionados)}
</section>
`,
  });
}

// ---------- Festividades y ocasiones ----------
for (const f of fest) {
  const lista = productosDe(f);
  const otras = fest.filter((x) => x.slug !== f.slug);
  const cabFecha = f.fecha
    ? `<ul class="fest-datos">
    <li><span>Fecha</span><strong>${esc(F.fechaConDia(f.fecha))} de ${f.anio}</strong></li>
    <li><span>${f.esVenta ? 'Campaña' : 'Último día para pedir'}</span><strong>${f.esVenta ? 'Ofertas en productos seleccionados' : f.enPlazo ? esc(F.fechaConDia(f.limite)) : 'Plazo cerrado: consúltanos'}</strong></li>
    <li data-cuenta-caja hidden><span>Cuenta atrás</span><strong data-cuenta="${F.iso(f.fecha)}"></strong></li>
  </ul>`
    : '';
  emitir({
    ruta: f.ruta,
    titulo: rellenar(f.titulo, f),
    descripcion: rellenar(f.descripcion, f),
    migas: [{ texto: 'Regalos por fecha', href: '/calendario-de-regalos/' }, { texto: f.nombre, href: f.ruta }],
    jsonld: [T.listaLd(lista), T.faqsLd(f.faqs)],
    contenido: `
<header class="pagina-cab fest-cab">
  <div class="contenedor">
    <p class="sobre">${f.fecha ? `${esc(f.nombre)} ${f.anio}` : 'Regalos por ocasión'}</p>
    <h1>${esc(f.h1)}${f.fecha ? ` <span class="anio">${f.anio}</span>` : ''}</h1>
    <p class="lead">${esc(f.gancho)}</p>
    ${cabFecha}
  </div>
</header>
<section class="seccion contenedor estrecho prosa">
  ${f.intro.map((p) => `<p>${esc(p)}</p>`).join('\n  ')}
</section>
<section class="seccion contenedor">
  <h2>${f.fecha ? `Selección para ${esc(f.nombre)}` : `Selección para ${esc(f.nombre.toLowerCase())}`}</h2>
  ${T.rejilla(lista, { prioridad: true })}
</section>
<section class="seccion contenedor estrecho prosa">
  ${f.bloques.map((b) => `<h2>${esc(b.h2)}</h2>\n  ${b.p.map((p) => `<p>${esc(p)}</p>`).join('\n  ')}`).join('\n  ')}
</section>
${T.faqsHtml(f.faqs, `Preguntas frecuentes sobre ${f.nombre}`)}
<section class="seccion contenedor estrecho">
  <h2>Otras fechas y ocasiones</h2>
  ${pildoras(otras)}
</section>
`,
  });
}

// ---------- Calendario ----------
emitir({
  ruta: '/calendario-de-regalos/',
  titulo: 'Calendario de regalos: fechas para regalar flores',
  descripcion: 'Fechas para regalar flores en España: San Valentín, Sant Jordi, Día de la Madre, Todos los Santos y Navidad, con el último día para hacer el pedido.',
  migas: [{ texto: 'Regalos por fecha', href: '/calendario-de-regalos/' }],
  contenido: `
<header class="pagina-cab contenedor">
  <h1>Calendario de regalos</h1>
  <p class="lead">Las próximas fechas señaladas para regalar flores en España, con el último día para hacer el pedido y recibirlo a tiempo.</p>
</header>
<section class="seccion contenedor">
  <h2>Próximas fechas</h2>
  <div class="fechas">${calendario.map((f) => tarjetaFecha(f)).join('\n')}</div>
</section>
<section class="seccion contenedor">
  <h2>Regalos por ocasión</h2>
  <div class="fechas">${ocasiones
    .map((f) => `<a class="fecha-tarjeta" href="${url(f.ruta)}"><span class="fecha-dia">Todo el año</span><h3>${esc(f.nombre)}</h3><span class="fecha-limite">${esc(f.gancho)}</span></a>`)
    .join('\n')}</div>
</section>
<section class="seccion contenedor estrecho prosa">
  <h2>Cómo se calcula el último día de pedido</h2>
  <p>Restamos ${cfg.envio.margenFestividadDias} días naturales a la fecha de la celebración. Es un margen de seguridad sobre el plazo de envío habitual (${esc(cfg.envio.plazo)}), porque en campañas señaladas el transporte va más cargado.</p>
  <p>Como las flores preservadas no se marchitan, no hay inconveniente en recibirlas antes de tiempo: se guardan en su caja hasta el día de regalarlas.</p>
</section>
`,
});

// ---------- Guías ----------
emitir({
  ruta: '/guia/',
  titulo: 'Guía de flores preservadas',
  descripcion: 'Guía de flores preservadas: qué son, cuánto duran, cómo cuidarlas y en qué se diferencian de las flores secas y artificiales.',
  migas: [{ texto: 'Guía', href: '/guia/' }],
  contenido: `
<header class="pagina-cab contenedor">
  <h1>Guía de flores preservadas</h1>
  <p class="lead">Lo que conviene saber antes de comprar o regalar flores preservadas.</p>
</header>
<section class="seccion contenedor">
  <div class="fechas">${guias
    .map((g) => `<a class="fecha-tarjeta" href="${url(`/guia/${g.slug}/`)}"><span class="fecha-dia">Guía</span><h2>${esc(g.titulo)}</h2><span class="fecha-limite">${esc(g.resumen)}</span></a>`)
    .join('\n')}</div>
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
    migas: [{ texto: 'Guía', href: '/guia/' }, { texto: g.titulo, href: ruta }],
    jsonld: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: g.titulo,
        description: g.descripcion,
        inLanguage: cfg.idioma,
        mainEntityOfPage: abs(ruta),
        author: { '@type': 'Organization', name: cfg.marca },
        publisher: { '@type': 'Organization', name: cfg.marca },
      },
    ],
    contenido: `
<article class="contenedor estrecho prosa articulo">
  <h1>${esc(g.titulo)}</h1>
  ${g.cuerpo.replaceAll('{base}', cfg.base).trim()}
  <h2>Seguir leyendo</h2>
  <ul>${guias.filter((x) => x.slug !== g.slug).map((x) => `<li><a href="${url(`/guia/${x.slug}/`)}">${esc(x.titulo)}</a></li>`).join('')}</ul>
  <p><a class="btn" href="${url('/catalogo/')}">Ver el catálogo</a></p>
</article>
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
<section class="contenedor seccion">
  <h1>Carrito</h1>
  <div data-carrito><p>Cargando el carrito…</p></div>
  <noscript><p>El carrito necesita JavaScript para funcionar.</p></noscript>
</section>
`,
});

emitir({
  ruta: '/pedido/gracias/',
  titulo: 'Pedido recibido',
  descripcion: 'Confirmación de pedido.',
  noindex: true,
  contenido: `
<section class="contenedor estrecho seccion prosa" data-gracias>
  <h1>Gracias por tu pedido</h1>
  <p>Hemos recibido tu pedido. Te llegará un correo de confirmación con el detalle y el seguimiento del envío.</p>
  <p><a class="btn" href="${url('/')}">Volver a la tienda</a></p>
</section>
`,
});

// ---------- Información y legales ----------
const t = cfg.titular;
const pendiente = (v) => (v ? esc(v) : '<mark>[pendiente]</mark>');

emitir({
  ruta: '/envios-y-devoluciones/',
  titulo: 'Envíos y devoluciones',
  descripcion: `Plazos y costes de envío de ${cfg.marca} y condiciones de devolución.`,
  migas: [{ texto: 'Envíos y devoluciones', href: '/envios-y-devoluciones/' }],
  contenido: `
<article class="contenedor estrecho prosa articulo">
  <h1>Envíos y devoluciones</h1>
  <h2>Envíos</h2>
  <ul>
    <li>Plazo de entrega: ${esc(cfg.envio.plazo)}.</li>
    <li>Coste: ${eur(cfg.envio.coste)}. Gratis en pedidos desde ${eur(cfg.envio.gratisDesde)}.</li>
    <li>Zona de envío: España peninsular. Baleares, Canarias, Ceuta y Melilla: <mark>[pendiente de definir]</mark>.</li>
    <li>En fechas señaladas, consulta el último día de pedido en el <a href="${url('/calendario-de-regalos/')}">calendario de regalos</a>.</li>
  </ul>
  <h2>Devoluciones</h2>
  <p>Dispones de 14 días naturales desde la recepción del pedido para desistir de la compra, conforme a la normativa de consumidores y usuarios. Los productos personalizados o elaborados por encargo quedan excluidos de este derecho.</p>
  <p>Si el pedido llega dañado, escríbenos con una fotografía del paquete y del producto en las 48 horas siguientes a la entrega.</p>
  <p><mark>[Borrador: completar con el procedimiento, la dirección de devolución y quién asume los portes, y revisar con un asesor legal antes de abrir la tienda.]</mark></p>
</article>
`,
});

emitir({
  ruta: '/contacto/',
  titulo: 'Contacto',
  descripcion: `Contacto de ${cfg.marca}: consultas sobre pedidos, pedidos por cantidad y encargos.`,
  migas: [{ texto: 'Contacto', href: '/contacto/' }],
  contenido: `
<article class="contenedor estrecho prosa articulo">
  <h1>Contacto</h1>
  <p>Para consultas sobre pedidos, pedidos por cantidad (empresas, bodas y eventos) y encargos a medida:</p>
  <dl class="datos">
    <dt>Correo</dt><dd>${t.email ? `<a href="mailto:${esc(t.email)}">${esc(t.email)}</a>` : pendiente('')}</dd>
    <dt>Teléfono</dt><dd>${pendiente(t.telefono)}</dd>
  </dl>
</article>
`,
});

emitir({
  ruta: '/aviso-legal/',
  titulo: 'Aviso legal',
  descripcion: `Aviso legal de ${cfg.marca}.`,
  noindex: true,
  migas: [{ texto: 'Aviso legal', href: '/aviso-legal/' }],
  contenido: `
<article class="contenedor estrecho prosa articulo">
  <h1>Aviso legal</h1>
  <p><mark>[Borrador sin validez legal. Completar con los datos del titular y revisar con un asesor antes de abrir la tienda.]</mark></p>
  <h2>Titular del sitio</h2>
  <dl class="datos">
    <dt>Titular</dt><dd>${pendiente(t.razonSocial)}</dd>
    <dt>NIF</dt><dd>${pendiente(t.nif)}</dd>
    <dt>Domicilio</dt><dd>${pendiente(t.direccion)}</dd>
    <dt>Correo</dt><dd>${pendiente(t.email)}</dd>
  </dl>
  <h2>Condiciones de venta</h2>
  <p><mark>[pendiente: precios, formas de pago, proceso de compra, garantías y resolución de conflictos]</mark></p>
</article>
`,
});

emitir({
  ruta: '/privacidad/',
  titulo: 'Privacidad y cookies',
  descripcion: `Política de privacidad y cookies de ${cfg.marca}.`,
  noindex: true,
  migas: [{ texto: 'Privacidad y cookies', href: '/privacidad/' }],
  contenido: `
<article class="contenedor estrecho prosa articulo">
  <h1>Privacidad y cookies</h1>
  <p><mark>[Borrador sin validez legal. Completar y revisar con un asesor antes de abrir la tienda.]</mark></p>
  <h2>Qué datos se tratan</h2>
  <p>Los necesarios para gestionar el pedido: nombre, dirección de envío, correo y teléfono. El pago se realiza en la plataforma de la pasarela de pago; este sitio no recibe ni almacena datos de tarjeta.</p>
  <h2>Cookies y almacenamiento local</h2>
  <p>Este sitio no usa cookies de analítica ni de publicidad. El contenido del carrito se guarda en el almacenamiento local del navegador (<code>localStorage</code>), no se envía a ningún servidor hasta que se inicia el pago y se puede borrar vaciando el carrito.</p>
  <h2>Responsable</h2>
  <p>${pendiente(t.razonSocial)} · ${pendiente(t.email)}</p>
</article>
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
for (const p of productos) escribir(p.imagen, ilustrar(p));
escribir('img/favicon.svg', iconoRosa());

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
