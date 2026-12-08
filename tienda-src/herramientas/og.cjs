// Genera static/img/og.png (1200×630), la imagen que se muestra al compartir la tienda.
// Requiere Playwright con Chromium. Uso: node tienda-src/herramientas/og.cjs && node tienda-src/build.mjs
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const src = path.resolve(__dirname, '..');
  const { default: cfg } = await import(path.join(src, 'config.mjs'));
  const { ilustrar } = await import(path.join(src, 'lib/ilustraciones.mjs'));
  const productos = JSON.parse(fs.readFileSync(path.join(src, 'data/productos.json'), 'utf8'));
  const elegir = ['cupula-rosa-eterna-roja', 'caja-redonda-12-rosas-pastel', 'ramo-preservado-hortensia-y-eucalipto'];
  const svgs = elegir.map((slug) => ilustrar(productos.find((p) => p.slug === slug)));
  const fuente = fs.readFileSync(path.join(src, 'static/fonts/fraunces-latin-wght-normal.woff2')).toString('base64');
  const html = `<style>
    @font-face { font-family: F; src: url(data:font/woff2;base64,${fuente}); font-weight: 100 900; }
    body { margin: 0; width: 1200px; height: 630px; background: #faf6f0; color: #22302a; display: grid; grid-template-columns: 1fr 1.25fr; font-family: system-ui, sans-serif; }
    .t { padding: 70px 0 70px 70px; display: flex; flex-direction: column; justify-content: center; }
    h1 { font: 460 84px/1 F, serif; letter-spacing: -2px; margin: 0 0 14px; }
    p { margin: 0; font-size: 20px; letter-spacing: 6px; text-transform: uppercase; font-weight: 600; color: #5a665e; }
    .d { margin-top: 44px; font: 400 34px/1.25 F, serif; letter-spacing: 0; text-transform: none; color: #22302a; }
    .i { display: grid; grid-template-columns: 2fr 1fr; grid-template-rows: 1fr 1fr; gap: 6px; padding: 40px 40px 40px 30px; }
    .i div { border-radius: 18px; overflow: hidden; } .i div:first-child { grid-row: 1 / 3; }
    svg { width: 100%; height: 100%; display: block; }
  </style><div class="t"><h1>${cfg.marca}</h1><p>${cfg.lema}</p><p class="d">Rosas eternas y flores naturales que duran años</p></div>
  <div class="i">${svgs.map((s) => `<div>${s.replace('width="800" height="800"', 'preserveAspectRatio="xMidYMid slice"')}</div>`).join('')}</div>`;
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 } });
  await pagina.setContent(html);
  await pagina.evaluate(() => document.fonts.ready);
  const destino = path.join(src, 'static/img/og.png');
  await pagina.screenshot({ path: destino });
  await navegador.close();
  console.log('Escrito', destino);
})();
