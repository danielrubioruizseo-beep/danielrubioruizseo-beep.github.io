#!/usr/bin/env node
// Convierte el sitio generado en una vista previa de una sola página (navegación por #ruta),
// para poder enseñarlo donde no hay servidor de rutas: un artefacto, un archivo adjunto, etc.
// No es la versión para publicar ni para SEO: esa es la carpeta que genera build.mjs.
//
// Uso: node tienda-src/build.mjs && node tienda-src/herramientas/vista-previa.mjs <carpeta-destino>

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cfg from '../config.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ORIGEN = path.join(RAIZ, cfg.salida);
const DESTINO = process.argv[2] && path.resolve(process.argv[2]);
if (!DESTINO) throw new Error('Falta la carpeta de destino.');
if (fs.existsSync(DESTINO) && fs.readdirSync(DESTINO).length && !fs.existsSync(path.join(DESTINO, '.vista-previa'))) {
  throw new Error(`${DESTINO} no está vacía y no es una vista previa anterior. No se toca.`);
}

const RECURSOS = /^\/(css|js|img|fonts|data)\//;
const idDe = (ruta) => (ruta === '/' ? 'inicio' : ruta.replace(/^\/|\/$/g, '').replace(/\//g, '-'));
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Enlaces internos → #ruta; recursos → ruta relativa sin versión. */
function reescribir(html) {
  const re = new RegExp(`(href|src)="${escRe(cfg.base)}(/[^"#?]*)(?:\\?[^"#]*)?(?:#[^"]*)?"`, 'g');
  return html.replace(re, (_, attr, ruta) => (RECURSOS.test(ruta) ? `${attr}="${ruta.slice(1)}"` : `href="#${idDe(ruta)}"`));
}

function paginasHtml(dir, lista = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) paginasHtml(p, lista);
    else if (e.name === 'index.html') lista.push(p);
  }
  return lista;
}

const paginas = paginasHtml(ORIGEN).map((archivo) => {
  const html = fs.readFileSync(archivo, 'utf8');
  const rel = path.relative(ORIGEN, path.dirname(archivo)).split(path.sep).join('/');
  const migas = html.match(/<nav class="migas[\s\S]*?<\/nav>/);
  const main = html.match(/<main id="contenido">([\s\S]*?)<\/main>/);
  if (!main) throw new Error(`Sin <main> en ${archivo}`);
  return { id: idDe(rel ? `/${rel}/` : '/'), h: reescribir((migas ? migas[0] : '') + main[1]).trim() };
});
const ids = new Set(paginas.map((p) => p.id));
if (ids.size !== paginas.length) throw new Error('Hay rutas que colisionan al convertirlas en #ruta.');

// ---------- Página contenedora: cabecera y pie de la portada ----------

const TITULO = `${cfg.marca} · ${cfg.lema} (demo)`;
const BUSQUEDA =
  'Prototipo de tienda online de flores preservadas y rosas eternas con un catálogo de prueba. ' +
  'Se navega por colecciones, fichas de producto, páginas de regalos por festividad y guías, y se puede llenar un carrito y simular un pedido sin pagar. ' +
  'Diseño claro de boutique en tonos crema, verde oscuro y granate, con ilustraciones de producto. Demo de ecommerce, floristería online.';

const ENRUTADOR = `
document.addEventListener('DOMContentLoaded', function () {
  var main = document.getElementById('contenido');
  var paginas = null;
  var actual = null;
  function mostrar() {
    var id = location.hash.slice(1) || 'inicio';
    if (!paginas[id]) {
      if (actual) return; // ancla dentro de la vista actual
      id = 'inicio';
    }
    if (id !== actual) {
      actual = id;
      main.innerHTML = paginas[id]; // HTML generado por build.mjs, no datos de terceros
      window.scrollTo(0, 0);
      document.querySelectorAll('.nav a').forEach(function (a) {
        if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
    }
    window.tiendaVista();
  }
  fetch('data/paginas.json')
    .then(function (r) { return r.json(); })
    .then(function (lista) {
      paginas = {};
      lista.forEach(function (p) { paginas[p.id] = p.h; });
      window.addEventListener('hashchange', mostrar);
      mostrar();
    })
    .catch(function () { main.textContent = 'No se ha podido cargar la tienda. Recarga la página.'; });
});
`;

let contenedor = fs.readFileSync(path.join(ORIGEN, 'index.html'), 'utf8');
contenedor = contenedor
  .replace(/^<!doctype html>/i, '<!DOCTYPE html>')
  .replace(/<title>.*?<\/title>/, `<title>${TITULO}</title>\n<meta name="claude:search" content="${BUSQUEDA}">`)
  .replace(/<link rel="canonical"[^>]*>\n/, '')
  .replace(/<meta (property="og:|name="twitter:)[^>]*>\n/g, '')
  .replace(/<script type="application\/ld\+json">.*?<\/script>\n/g, '')
  .replace(/(<script type="application\/json" id="tienda-config">\{)/, '$1"spa":true,')
  .replace('</body>', `<script>${ENRUTADOR}</script>\n</body>`);
contenedor = reescribir(contenedor);
if (!contenedor.includes('"spa":true') || !contenedor.includes('claude:search')) throw new Error('No se ha podido preparar la página contenedora.');

// ---------- Escritura ----------

fs.rmSync(DESTINO, { recursive: true, force: true });
fs.mkdirSync(DESTINO, { recursive: true });
fs.writeFileSync(path.join(DESTINO, '.vista-previa'), 'Generada por tienda-src/herramientas/vista-previa.mjs\n');
for (const carpeta of ['css', 'js', 'fonts', 'img/productos']) fs.cpSync(path.join(ORIGEN, carpeta), path.join(DESTINO, carpeta), { recursive: true });
fs.copyFileSync(path.join(ORIGEN, 'img/favicon.svg'), path.join(DESTINO, 'img/favicon.svg'));

const catalogo = JSON.parse(fs.readFileSync(path.join(ORIGEN, 'data/catalogo.json'), 'utf8'));
for (const p of catalogo.productos) {
  p.ruta = `#${idDe(p.ruta.slice(cfg.base.length))}`;
  p.imagen = p.imagen.slice(cfg.base.length + 1);
}
fs.mkdirSync(path.join(DESTINO, 'data'));
fs.writeFileSync(path.join(DESTINO, 'data/catalogo.json'), JSON.stringify(catalogo) + '\n');
fs.writeFileSync(path.join(DESTINO, 'data/paginas.json'), `[\n${paginas.map((p) => JSON.stringify(p)).join(',\n')}\n]\n`);
fs.writeFileSync(path.join(DESTINO, 'index.html'), contenedor);

console.log(`Vista previa en ${DESTINO} · ${paginas.length} vistas`);
