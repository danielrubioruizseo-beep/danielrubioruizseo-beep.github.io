// Diseñador de piezas: vista previa esquemática en SVG y envío del diseño por WhatsApp.
// Lo carga tienda.js solo en la página que contiene [data-disenador]. Sin dependencias.
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var VERDES = ['#8a9a7b', '#6f8563', '#a9b79a'];
  var MADERA = '#b98a5e';
  var escala = { 'Pequeño': 0.82, 'Mediano': 1, 'Grande': 1.14 };

  // ---------- Utilidades de dibujo ----------

  function el(nombre, attrs, padre) {
    var n = document.createElementNS(NS, nombre);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (padre) padre.appendChild(n);
    return n;
  }

  // Generador pseudoaleatorio con semilla: el mismo diseño se dibuja siempre igual.
  function azar(semilla) {
    var a = 0;
    for (var i = 0; i < semilla.length; i++) a = (a * 31 + semilla.charCodeAt(i)) >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function oscurecer(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var c = [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { return Math.round(v * f); });
    return 'rgb(' + c.join(',') + ')';
  }

  function hoja(g, x, y, r, rnd) {
    var color = VERDES[Math.floor(rnd() * VERDES.length)];
    el('ellipse', { cx: x, cy: y, rx: r * 1.25, ry: r * 0.55, fill: color, transform: 'rotate(' + Math.round(rnd() * 180) + ' ' + x + ' ' + y + ')' }, g);
  }

  function hojaRedonda(g, x, y, r, rnd) {
    el('circle', { cx: x, cy: y, r: r * 0.8, fill: VERDES[Math.floor(rnd() * VERDES.length)], opacity: 0.95 }, g);
  }

  function rosa(g, x, y, r, color) {
    var borde = oscurecer(color, 0.78);
    el('circle', { cx: x, cy: y, r: r, fill: color, stroke: borde, 'stroke-width': 0.8 }, g);
    el('circle', { cx: x + r * 0.08, cy: y - r * 0.05, r: r * 0.62, fill: 'none', stroke: borde, 'stroke-width': 1, opacity: 0.55 }, g);
    el('circle', { cx: x - r * 0.05, cy: y + r * 0.04, r: r * 0.28, fill: borde, opacity: 0.45 }, g);
  }

  function hortensia(g, x, y, r, color, rnd) {
    var borde = oscurecer(color, 0.8);
    for (var i = 0; i < 4; i++) {
      var a = (Math.PI / 2) * i + rnd();
      el('circle', { cx: x + Math.cos(a) * r * 0.5, cy: y + Math.sin(a) * r * 0.5, r: r * 0.55, fill: color, stroke: borde, 'stroke-width': 0.6 }, g);
    }
    el('circle', { cx: x, cy: y, r: r * 0.16, fill: borde }, g);
  }

  function paniculata(g, x, y, r, rnd) {
    for (var i = 0; i < 5; i++) {
      el('circle', { cx: x + (rnd() - 0.5) * r * 2, cy: y + (rnd() - 0.5) * r * 2, r: 1.6 + rnd() * 1.6, fill: '#fffdf6', stroke: '#d9d2c0', 'stroke-width': 0.5 }, g);
    }
  }

  /** Dibuja una flor en (x, y) según las flores elegidas. */
  function flor(g, x, y, r, d, rnd) {
    var tipos = d.flores.length ? d.flores : ['Rosa', 'Hortensia', 'Paniculata', 'Eucalipto'];
    var tipo = tipos[Math.floor(rnd() * tipos.length)];
    var color = d.colores[Math.floor(rnd() * d.colores.length)];
    if (tipo === 'Eucalipto') {
      // El follaje acompaña: una de cada dos veces deja sitio a una flor.
      if (rnd() < 0.5 || tipos.length === 1) return hojaRedonda(g, x, y, r, rnd);
      return rosa(g, x, y, r, color);
    }
    if (tipo === 'Paniculata') {
      if (rnd() < 0.6 || tipos.length === 1) return paniculata(g, x, y, r, rnd);
      return rosa(g, x, y, r * 0.9, color);
    }
    if (tipo === 'Hortensia') return hortensia(g, x, y, r, color, rnd);
    return rosa(g, x, y, r, color);
  }

  /**
   * Rellena una forma con flores: `dentro(x, y)` decide si un punto cae dentro.
   * Usa una malla hexagonal con un pequeño desplazamiento para cubrir sin huecos.
   */
  function sembrar(g, d, rnd, caja, dentro, radio) {
    var paso = radio * 1.4;
    var puntos = [];
    var fila = 0;
    for (var y = caja[1]; y <= caja[1] + caja[3]; y += paso * 0.87, fila++) {
      for (var x = caja[0] + (fila % 2 ? paso / 2 : 0); x <= caja[0] + caja[2]; x += paso) {
        var px = x + (rnd() - 0.5) * paso * 0.5;
        var py = y + (rnd() - 0.5) * paso * 0.5;
        if (dentro(px, py)) puntos.push([px, py]);
      }
    }
    for (var i = puntos.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = puntos[i]; puntos[i] = puntos[j]; puntos[j] = t;
    }
    puntos.forEach(function (p) { if (rnd() < 0.28) hoja(g, p[0], p[1], radio, rnd); });
    puntos.forEach(function (p) { flor(g, p[0], p[1], radio * (0.8 + rnd() * 0.45), d, rnd); });
  }

  var elipse = function (cx, cy, rx, ry) {
    return function (x, y) { return Math.pow((x - cx) / rx, 2) + Math.pow((y - cy) / ry, 2) <= 1; };
  };

  function base(svg, x, y, w, texto) {
    el('rect', { x: x, y: y, width: w, height: 26, rx: 5, fill: MADERA }, svg);
    el('rect', { x: x, y: y + 19, width: w, height: 7, rx: 3, fill: oscurecer(MADERA, 0.82) }, svg);
    if (texto) {
      var t = el('text', { x: x + w / 2, y: y + 17, 'text-anchor': 'middle', 'font-family': 'Mulish, sans-serif', 'font-weight': 800, 'font-size': 13, 'letter-spacing': 2, fill: '#fffdf6' }, svg);
      t.textContent = texto.toUpperCase();
    }
  }

  function lazo(svg, x, y, color) {
    var c = oscurecer(color, 0.92);
    el('path', { d: 'M' + x + ' ' + y + ' q-26 -20 -34 2 q8 20 34 -2 q26 -20 34 2 q-8 20 -34 -2', fill: c }, svg);
    el('path', { d: 'M' + x + ' ' + y + ' l-12 34 M' + x + ' ' + y + ' l12 34', stroke: c, 'stroke-width': 7, 'stroke-linecap': 'round', fill: 'none' }, svg);
    el('circle', { cx: x, cy: y, r: 6, fill: oscurecer(color, 0.8) }, svg);
  }

  // ---------- Piezas ----------

  var dibujar = {
    ramo: function (svg, d, rnd) {
      var k = d.escala;
      for (var i = -4; i <= 4; i++) {
        el('line', { x1: 200 + i * 9, y1: 226, x2: 200 + i * 3.2, y2: 372, stroke: i % 2 ? '#7f9070' : '#a8b48f', 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
      }
      var cinta = d.colores[d.colores.length > 2 ? 2 : 0];
      el('rect', { x: 176, y: 286, width: 48, height: 44, rx: 6, fill: oscurecer(cinta, 0.95) }, svg);
      if (d.extras.indexOf('Cinta a juego') >= 0) lazo(svg, 200, 292, cinta);
      var g = el('g', {}, svg);
      var rx = 112 * k, ry = 96 * k, cy = 168;
      // follaje que asoma por el borde
      for (var j = 0; j < 14; j++) {
        var a = Math.PI + (Math.PI * j) / 13 + (rnd() - 0.5) * 0.2;
        hoja(g, 200 + Math.cos(a) * rx * 1.02, cy + Math.sin(a) * ry * 1.02, 15, rnd);
      }
      el('ellipse', { cx: 200, cy: cy, rx: rx * 0.96, ry: ry * 0.96, fill: VERDES[2] }, g);
      sembrar(g, d, rnd, [200 - rx, cy - ry, rx * 2, ry * 2], elipse(200, cy, rx, ry), 16);
    },

    letra: function (svg, d, rnd, id) {
      var texto = (d.texto || 'A').slice(0, 3).toUpperCase();
      var tam = [0, 290, 200, 138][texto.length] * (0.9 + (d.escala - 1) * 0.6);
      var estilo = { x: 200, y: 318, 'text-anchor': 'middle', 'font-family': 'Mulish, Arial, sans-serif', 'font-weight': 900, 'font-size': tam };
      var defs = el('defs', {}, svg);
      var clip = el('clipPath', { id: id + '-letra' }, defs);
      el('text', estilo, clip).textContent = texto;
      var fondo = el('text', estilo, svg);
      fondo.setAttribute('fill', '#d9b48c');
      fondo.setAttribute('stroke', MADERA);
      fondo.setAttribute('stroke-width', 7);
      fondo.setAttribute('stroke-linejoin', 'round');
      fondo.textContent = texto;
      var g = el('g', { 'clip-path': 'url(#' + id + '-letra)' }, svg);
      el('rect', { x: 0, y: 0, width: 400, height: 400, fill: VERDES[2] }, g);
      sembrar(g, d, rnd, [20, 60, 360, 270], function () { return true; }, 12);
      if (d.extras.indexOf('Con luces') >= 0) {
        for (var i = 0; i < 46; i++) {
          var x = 30 + rnd() * 340, y = 70 + rnd() * 250;
          el('circle', { cx: x, cy: y, r: 6.5, fill: '#fff3b0', opacity: 0.45 }, g);
          el('circle', { cx: x, cy: y, r: 2.6, fill: '#fffbe6' }, g);
        }
      }
      base(svg, 92, 322, 216, d.nombreBase);
    },

    cupula: function (svg, d, rnd) {
      var k = d.escala;
      var h = 190 * k, w = 92 * k, pie = 330;
      var arriba = pie - h;
      base(svg, 200 - w - 22, pie, (w + 22) * 2, '');
      // composición interior
      for (var i = -2; i <= 2; i++) {
        el('line', { x1: 200 + i * 7, y1: pie - h * 0.5, x2: 200 + i * 2.5, y2: pie - 4, stroke: '#8a9a7b', 'stroke-width': 4, 'stroke-linecap': 'round' }, svg);
      }
      var g = el('g', {}, svg);
      var cy = pie - h * 0.56, r = w * 0.66;
      for (var j = 0; j < 8; j++) {
        var a = (Math.PI * 2 * j) / 8;
        hoja(g, 200 + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9, 11, rnd);
      }
      el('ellipse', { cx: 200, cy: cy, rx: r * 0.94, ry: r * 0.85, fill: VERDES[2] }, g);
      sembrar(g, d, rnd, [200 - r, cy - r, r * 2, r * 2], elipse(200, cy, r, r * 0.9), 12);
      rosa(g, 200, cy, 21 * k, d.colores[0]);
      sembrar(g, d, rnd, [200 - w * 0.78, pie - 13, w * 1.56, 6], function () { return true; }, 9);
      // cristal
      var cristal = 'M' + (200 - w) + ' ' + pie + ' V' + (arriba + w) + ' A' + w + ' ' + w + ' 0 0 1 ' + (200 + w) + ' ' + (arriba + w) + ' V' + pie + ' Z';
      el('path', { d: cristal, fill: '#ffffff', 'fill-opacity': 0.28, stroke: '#aebcc2', 'stroke-width': 2.5 }, svg);
      el('path', { d: 'M' + (200 - w * 0.68) + ' ' + (pie - 20) + ' V' + (arriba + w) + ' A' + w * 0.68 + ' ' + w * 0.68 + ' 0 0 1 ' + (200 - w * 0.2) + ' ' + (arriba + w * 0.36), fill: 'none', stroke: '#ffffff', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.8 }, svg);
      el('circle', { cx: 200, cy: arriba - 7, r: 8, fill: '#ffffff', 'fill-opacity': 0.5, stroke: '#aebcc2', 'stroke-width': 2.5 }, svg);
      if (d.extras.indexOf('Lazo en la base') >= 0) lazo(svg, 200, pie + 4, d.colores[d.colores.length > 1 ? 1 : 0]);
    },

    corazon: function (svg, d, rnd) {
      var k = 7.6 * d.escala;
      var cy = 188;
      var punto = function (t, f) {
        var x = 16 * Math.pow(Math.sin(t), 3);
        var y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        return [200 + x * k * f, cy - (y + 2) * k * f + 2 * k];
      };
      // silueta de madera
      var traza = [];
      for (var i = 0; i <= 80; i++) { var q = punto((Math.PI * 2 * i) / 80, 0.9); traza.push((i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)); }
      el('path', { d: traza.join(' ') + ' Z', fill: 'none', stroke: MADERA, 'stroke-width': 30 * d.escala, 'stroke-linejoin': 'round' }, svg);
      base(svg, 200 - 13 * k, cy + 19 * k * 0.98 - 2, 26 * k, '');
      var g = el('g', {}, svg);
      var n = Math.round(46 * d.escala);
      var puntos = [];
      [1.02, 0.86, 0.72].forEach(function (f, vuelta) {
        var m = Math.round(n * f);
        for (var j = 0; j < m; j++) {
          var p = punto((Math.PI * 2 * (j + vuelta * 0.5)) / m, f);
          puntos.push([p[0] + (rnd() - 0.5) * 8, p[1] + (rnd() - 0.5) * 8]);
        }
      });
      for (var z = puntos.length - 1; z > 0; z--) { var w = Math.floor(rnd() * (z + 1)); var tmp = puntos[z]; puntos[z] = puntos[w]; puntos[w] = tmp; }
      puntos.forEach(function (p) { if (rnd() < 0.3) hoja(g, p[0], p[1], 12, rnd); });
      puntos.forEach(function (p) { flor(g, p[0], p[1], 10.5 + rnd() * 5, d, rnd); });
    },

    cesta: function (svg, d, rnd) {
      var k = d.escala;
      var w = 118 * k, arriba = 236, abajo = 356;
      el('path', { d: 'M' + (200 - w * 0.86) + ' ' + arriba + ' C' + (200 - w * 0.86) + ' ' + (60 + (1 - k) * 90) + ' ' + (200 + w * 0.86) + ' ' + (60 + (1 - k) * 90) + ' ' + (200 + w * 0.86) + ' ' + arriba, fill: 'none', stroke: '#c79b6a', 'stroke-width': 9, 'stroke-linecap': 'round' }, svg);
      var cuerpo = 'M' + (200 - w) + ' ' + arriba + ' L' + (200 - w * 0.8) + ' ' + abajo + ' Q200 ' + (abajo + 16) + ' ' + (200 + w * 0.8) + ' ' + abajo + ' L' + (200 + w) + ' ' + arriba + ' Z';
      el('path', { d: cuerpo, fill: '#d9b07e' }, svg);
      for (var i = 1; i < 6; i++) {
        var y = arriba + ((abajo - arriba) * i) / 6;
        el('path', { d: 'M' + (200 - w * (1 - 0.033 * i)) + ' ' + y + ' Q200 ' + (y + 10) + ' ' + (200 + w * (1 - 0.033 * i)) + ' ' + y, fill: 'none', stroke: '#b98a5e', 'stroke-width': 2 }, svg);
      }
      var g = el('g', {}, svg);
      for (var j = 0; j < 12; j++) {
        var a = Math.PI + (Math.PI * j) / 11;
        hoja(g, 200 + Math.cos(a) * w, arriba - 6 + Math.sin(a) * 62 * k, 14, rnd);
      }
      el('path', { d: 'M' + (200 - w * 0.95) + ' ' + (arriba + 2) + ' A' + w * 0.95 + ' ' + 60 * k + ' 0 0 1 ' + (200 + w * 0.95) + ' ' + (arriba + 2) + ' Z', fill: VERDES[2] }, g);
      sembrar(g, d, rnd, [200 - w, arriba - 70 * k, w * 2, 84 * k], elipse(200, arriba - 4, w * 0.98, 62 * k), 15);
      if (d.extras.indexOf('Lazo a juego') >= 0) lazo(svg, 200, arriba + 34, d.colores[d.colores.length > 1 ? 1 : 0]);
    },
  };

  // ---------- Formulario ----------

  var contador = 0;

  function iniciar(raiz) {
    if (raiz.dataset.listo) return;
    raiz.dataset.listo = '1';
    var datos = JSON.parse(raiz.querySelector('[data-disenador-datos]').textContent);
    var form = raiz.querySelector('form');
    var lienzo = raiz.querySelector('[data-disenador-lienzo]');
    var titulo = raiz.querySelector('[data-disenador-titulo]');
    var resumen = raiz.querySelector('[data-disenador-resumen]');
    var aviso = raiz.querySelector('[data-disenador-aviso]');
    var id = 'dis' + ++contador;

    function leer() {
      var f = form.elements;
      var pieza = datos.piezas.filter(function (p) { return p.id === f.pieza.value; })[0];
      var paleta = datos.paletas.filter(function (p) { return p.id === f.paleta.value; })[0];
      var marcados = function (nombre) {
        return Array.prototype.slice.call(form.querySelectorAll('input[name="' + nombre + '"]:checked'))
          .filter(function (i) { return !i.closest('[hidden]'); })
          .map(function (i) { return i.value; });
      };
      var tipo = form.querySelector('[data-para="' + pieza.id + '"] select[name="tipo"]');
      return {
        pieza: pieza,
        tipo: tipo ? tipo.value : '',
        texto: f.texto.value.trim(),
        nombreBase: f.nombreBase.value.trim(),
        tamano: f.tamano.value,
        escala: escala[f.tamano.value] || 1,
        paleta: paleta,
        colores: paleta.colores,
        color: f.color.value.trim(),
        flores: marcados('flor'),
        extras: marcados('extra'),
        ocasion: f.ocasion.value,
        fecha: f.fecha.value,
        notas: f.notas.value.trim(),
        nombre: f.nombre.value.trim(),
      };
    }

    function lineas(d) {
      var esLetra = d.pieza.id === 'letra';
      return [
        ['Pieza', esLetra ? (/^\d+$/.test(d.texto) ? 'Número' : 'Letra') + (d.texto ? ' «' + d.texto.toUpperCase() + '»' : '') : d.tipo || d.pieza.nombre],
        esLetra && d.nombreBase ? ['Nombre en la base', d.nombreBase] : null,
        ['Tamaño', d.tamano],
        ['Colores', d.paleta.nombre + (d.color ? ' · ' + d.color : '')],
        ['Flores', d.flores.length ? d.flores.join(', ') : 'A tu criterio'],
        d.extras.length ? ['Extras', d.extras.join(', ')] : null,
        d.ocasion ? ['Ocasión', d.ocasion] : null,
        d.fecha ? ['Fecha', d.fecha.split('-').reverse().join('/')] : null,
        d.notas ? ['Notas', d.notas] : null,
      ].filter(Boolean);
    }

    function pintar() {
      var d = leer();
      // Campos propios de cada pieza
      Array.prototype.forEach.call(form.querySelectorAll('[data-para]'), function (b) {
        b.hidden = b.getAttribute('data-para').split(' ').indexOf(d.pieza.id) < 0;
      });
      d = leer();

      var svg = el('svg', { viewBox: '0 0 400 400', role: 'img' });
      var descripcion = 'Esquema orientativo: ' + (d.tipo || d.pieza.nombre).toLowerCase() + ' en ' + d.paleta.nombre.toLowerCase();
      el('title', {}, svg).textContent = descripcion;
      el('ellipse', { cx: 200, cy: 378, rx: 130, ry: 9, fill: '#4a2730', opacity: 0.08 }, svg);
      var semilla = [d.pieza.id, d.paleta.id, d.tamano, d.flores.join(), d.texto].join('|');
      dibujar[d.pieza.id](svg, d, azar(semilla), id);
      lienzo.textContent = '';
      lienzo.appendChild(svg);

      var filas = lineas(d);
      titulo.textContent = filas[0][1] + ' · ' + d.paleta.nombre;
      resumen.textContent = '';
      filas.forEach(function (f) {
        var li = document.createElement('li');
        var b = document.createElement('strong');
        b.textContent = f[0] + ': ';
        li.appendChild(b);
        li.appendChild(document.createTextNode(f[1]));
        resumen.appendChild(li);
      });
      return { d: d, filas: filas };
    }

    function mensaje() {
      var r = pintar();
      return ['Hola, he diseñado una pieza en la web:']
        .concat(r.filas.map(function (f) { return '• ' + f[0] + ': ' + f[1]; }))
        .concat([(r.d.nombre ? 'Soy ' + r.d.nombre + '. ' : '') + '¿Me preparas presupuesto?'])
        .join('\n');
    }

    form.addEventListener('input', pintar);
    form.addEventListener('change', pintar);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      window.open('https://wa.me/' + datos.whatsapp + '?text=' + encodeURIComponent(mensaje()), '_blank', 'noopener');
      document.dispatchEvent(new CustomEvent('tienda:presupuesto', { detail: { origen: 'disenador' } }));
    });
    raiz.querySelector('[data-disenador-copiar]').addEventListener('click', function () {
      var texto = mensaje();
      var hecho = function (ok) { aviso.textContent = ok ? 'Diseño copiado: pégalo en un email o en un mensaje.' : 'No se ha podido copiar. Selecciona el resumen y cópialo a mano.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(function () { hecho(true); }, function () { hecho(false); });
      else hecho(false);
    });

    pintar();
    // La letra usa la tipografía del sitio: se redibuja cuando termina de cargar.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(pintar);
  }

  window.tiendaDisenador = function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-disenador]'), iniciar);
  };
  window.tiendaDisenador();
})();
