// Carrito, checkout, cuenta atrás, menú móvil y formulario de contacto. Sin dependencias.
(function () {
  'use strict';

  var cfg = JSON.parse(document.getElementById('tienda-config').textContent);
  var CLAVE = 'tienda.carrito.v1';
  var CLAVE_PEDIDO = 'tienda.pedido-demo';
  var MAX_UNIDADES = 20;
  var moneda = new Intl.NumberFormat('es-ES', { style: 'currency', currency: cfg.moneda });
  var eur = function (n) { return moneda.format(n); };

  // Modo vista previa (cfg.spa): todo el sitio vive en una sola página y se navega con #ruta.
  var spa = !!cfg.spa;
  function enlace(ruta) {
    if (!spa) return cfg.base + ruta;
    return '#' + (ruta === '/' ? 'inicio' : ruta.replace(/^\/|\/$/g, '').replace(/\//g, '-'));
  }
  var ultimoPedido = null;

  // ---------- Almacén ----------

  function leer() {
    try {
      var v = JSON.parse(localStorage.getItem(CLAVE) || '[]');
      return Array.isArray(v) ? v.filter(function (l) { return l && typeof l.id === 'string' && l.cant > 0; }) : [];
    } catch (e) {
      return [];
    }
  }

  function guardar(lineas) {
    try { localStorage.setItem(CLAVE, JSON.stringify(lineas)); } catch (e) { /* almacenamiento no disponible */ }
    pintarContador();
  }

  function anadir(id, cant) {
    var lineas = leer();
    var linea = lineas.find(function (l) { return l.id === id; });
    if (linea) linea.cant = Math.min(MAX_UNIDADES, linea.cant + cant);
    else lineas.push({ id: id, cant: Math.min(MAX_UNIDADES, cant) });
    guardar(lineas);
  }

  function pintarContador() {
    var total = leer().reduce(function (s, l) { return s + l.cant; }, 0);
    document.querySelectorAll('[data-carrito-num]').forEach(function (el) { el.textContent = total; });
  }

  // ---------- Aviso ----------

  var temporizador;
  function avisar(texto) {
    var toast = document.querySelector('[data-toast]');
    if (!toast) return;
    toast.textContent = texto + ' ';
    var a = document.createElement('a');
    a.href = enlace('/carrito/');
    a.textContent = 'Ver carrito';
    toast.appendChild(a);
    toast.hidden = false;
    clearTimeout(temporizador);
    temporizador = setTimeout(function () { toast.hidden = true; }, 4500);
  }

  // ---------- Añadir al carrito ----------

  document.addEventListener('click', function (ev) {
    var boton = ev.target.closest('[data-add]');
    if (!boton) return;
    anadir(boton.getAttribute('data-add'), 1);
    avisar('Añadido al carrito.');
  });

  document.addEventListener('submit', function (ev) {
    var form = ev.target.closest('[data-comprar]');
    if (!form) return;
    ev.preventDefault();
    var cant = parseInt(form.elements.cantidad.value, 10);
    if (!(cant >= 1)) cant = 1;
    anadir(form.getAttribute('data-comprar'), cant);
    avisar(cant === 1 ? 'Añadido al carrito.' : cant + ' unidades añadidas al carrito.');
  });

  // ---------- Cuenta atrás de festividades ----------

  function cuentaAtras() {
    var ahora = new Date();
    var hoy = Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
    document.querySelectorAll('[data-cuenta]').forEach(function (el) {
      var p = el.getAttribute('data-cuenta').split('-');
      var dias = Math.round((Date.UTC(+p[0], +p[1] - 1, +p[2]) - hoy) / 86400000);
      if (dias < 0) return; // página generada antes de la fecha: se corrige en la siguiente compilación
      el.textContent = dias === 0 ? 'Es hoy' : dias === 1 ? 'Falta 1 día' : 'Faltan ' + dias + ' días';
      el.hidden = false;
      var caja = el.closest('[data-cuenta-caja]');
      if (caja) caja.hidden = false;
    });
  }

  // ---------- Página de carrito ----------

  function el(etiqueta, attrs, hijos) {
    var nodo = document.createElement(etiqueta);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') nodo.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') nodo.addEventListener(k.slice(2), attrs[k]);
      else nodo.setAttribute(k, attrs[k]);
    });
    (hijos || []).forEach(function (h) { if (h) nodo.appendChild(h); });
    return nodo;
  }

  function calcular(lineas, catalogo) {
    var porId = {};
    catalogo.productos.forEach(function (p) { porId[p.id] = p; });
    var validas = lineas.filter(function (l) { return porId[l.id]; }).map(function (l) {
      return { producto: porId[l.id], cant: l.cant, total: porId[l.id].precio * l.cant };
    });
    var subtotal = validas.reduce(function (s, l) { return s + l.total; }, 0);
    var envio = subtotal === 0 || subtotal >= catalogo.envio.gratisDesde ? 0 : catalogo.envio.coste;
    return { lineas: validas, subtotal: subtotal, envio: envio, total: subtotal + envio };
  }

  function fechaMinima() {
    var d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().slice(0, 10);
  }

  function pintarCarrito(raiz, catalogo) {
    var estado = calcular(leer(), catalogo);
    raiz.textContent = '';

    if (!estado.lineas.length) {
      raiz.appendChild(el('p', { text: 'Tu carrito está vacío.' }));
      raiz.appendChild(el('p', {}, [el('a', { class: 'btn btn-primary', href: enlace('/catalogo/'), text: 'Ver la tienda' })]));
      return;
    }

    function cambiar(id, delta) {
      var lineas = leer();
      var linea = lineas.find(function (l) { return l.id === id; });
      if (!linea) return;
      linea.cant = Math.min(MAX_UNIDADES, linea.cant + delta);
      guardar(lineas.filter(function (l) { return l.cant > 0; }));
      pintarCarrito(raiz, catalogo);
    }

    var lista = el('div', { class: 'lineas' }, estado.lineas.map(function (l) {
      var p = l.producto;
      return el('div', { class: 'linea' }, [
        el('img', { src: p.imagen, alt: '', width: '96', height: '96' }),
        el('div', {}, [
          el('a', { class: 'linea-nombre', href: p.ruta, text: p.nombre }),
          el('div', { class: 'pequeno', text: eur(p.precio) + ' / unidad' }),
          el('div', { class: 'linea-ctrl' }, [
            el('button', { type: 'button', 'aria-label': 'Quitar una unidad de ' + p.nombre, text: '−', onclick: function () { cambiar(p.id, -1); } }),
            el('span', { class: 'linea-cant', 'aria-label': 'Cantidad', text: String(l.cant) }),
            el('button', { type: 'button', 'aria-label': 'Añadir una unidad de ' + p.nombre, text: '+', onclick: function () { cambiar(p.id, 1); } }),
            el('button', { type: 'button', class: 'quitar', text: 'Eliminar', 'aria-label': 'Eliminar ' + p.nombre, onclick: function () { cambiar(p.id, -l.cant); } }),
          ]),
        ]),
        el('div', { class: 'linea-total', text: eur(l.total) }),
      ]);
    }));

    var falta = catalogo.envio.gratisDesde - estado.subtotal;
    var m = cfg.pago.metodos || ['tarjeta'];
    var metodos = m.length > 1 ? m.slice(0, -1).join(', ') + ' y ' + m[m.length - 1] : m[0];
    var dedicatoria = el('textarea', { id: 'dedicatoria', rows: '3', maxlength: '300', placeholder: 'Letra, nombre, número, colores… (opcional)' });
    var fecha = el('input', { id: 'fecha-entrega', type: 'date', min: fechaMinima() });
    var error = el('p', { class: 'error', role: 'alert', hidden: '' });
    var pagar = el('button', { class: 'btn btn-primary', type: 'button', text: cfg.pago.proveedor === 'demo' ? 'Finalizar pedido (demo)' : 'Pagar de forma segura' });

    pagar.addEventListener('click', function () {
      error.hidden = true;
      pagar.disabled = true;
      iniciarPago(estado, { dedicatoria: dedicatoria.value.trim(), fechaEntrega: fecha.value }).catch(function (e) {
        error.textContent = e && e.message ? e.message : 'No se ha podido iniciar el pago. Inténtalo de nuevo.';
        error.hidden = false;
        pagar.disabled = false;
      });
    });

    var resumen = el('aside', { class: 'resumen', 'aria-label': 'Resumen del pedido' }, [
      el('h2', { text: 'Resumen' }),
      el('dl', {}, [
        el('dt', { text: 'Subtotal' }), el('dd', { text: eur(estado.subtotal) }),
        el('dt', { text: 'Envío' }), el('dd', { text: estado.envio ? eur(estado.envio) : 'Gratis' }),
        el('dt', { class: 'total', text: 'Total' }), el('dd', { class: 'total', text: eur(estado.total) }),
      ]),
      falta > 0 ? el('p', { class: 'pequeno', text: 'Te faltan ' + eur(falta) + ' para el envío gratis.' }) : null,
      el('div', { class: 'campo' }, [el('label', { for: 'dedicatoria', text: 'Personalización y notas' }), dedicatoria]),
      el('div', { class: 'campo' }, [
        el('label', { for: 'fecha-entrega', text: 'Fecha del evento o de entrega deseada' }),
        fecha,
        el('small', { text: 'Opcional.' }),
      ]),
      error,
      pagar,
      el('p', { class: 'pequeno', text: cfg.pago.proveedor === 'demo'
        ? 'Modo demostración: no se realiza ningún cobro. En la tienda real se pagará con ' + metodos + '.'
        : 'Precios con IVA incluido. Pago con ' + metodos + ' en la plataforma segura de Stripe.' }),
    ]);

    raiz.appendChild(el('div', { class: 'carrito-cols' }, [lista, resumen]));
  }

  // ---------- Pago ----------

  function iniciarPago(estado, extras) {
    var items = estado.lineas.map(function (l) { return { id: l.producto.id, cant: l.cant }; });

    if (cfg.pago.proveedor === 'demo') {
      ultimoPedido = {
        lineas: estado.lineas.map(function (l) { return { nombre: l.producto.nombre, cant: l.cant, total: l.total }; }),
        envio: estado.envio,
        total: estado.total,
        dedicatoria: extras.dedicatoria,
        fechaEntrega: extras.fechaEntrega,
      };
      try { sessionStorage.setItem(CLAVE_PEDIDO, JSON.stringify(ultimoPedido)); } catch (e) { /* almacenamiento no disponible */ }
      guardar([]);
      if (spa) location.hash = 'pedido-gracias';
      else location.href = cfg.base + '/pedido/gracias/?demo=1';
      return Promise.resolve();
    }

    if (cfg.pago.proveedor === 'stripe') {
      // El servidor recalcula los precios a partir del catálogo: aquí solo se envían ids y cantidades.
      return fetch(cfg.pago.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: items, dedicatoria: extras.dedicatoria, fechaEntrega: extras.fechaEntrega }),
      })
        .then(function (r) { return r.json().then(function (datos) { return { ok: r.ok, datos: datos }; }); })
        .then(function (r) {
          if (!r.ok || !r.datos.url) throw new Error(r.datos.error || 'No se ha podido iniciar el pago. Inténtalo de nuevo.');
          location.href = r.datos.url;
        });
    }

    return Promise.reject(new Error('Pasarela de pago no configurada.'));
  }

  // ---------- Página de gracias ----------

  function pintarGracias(raiz) {
    var params = new URLSearchParams(location.search);
    if (params.get('demo') === '1' || (spa && cfg.pago.proveedor === 'demo')) {
      var pedido = ultimoPedido;
      if (!pedido) try { pedido = JSON.parse(sessionStorage.getItem(CLAVE_PEDIDO) || 'null'); } catch (e) { /* sin datos */ }
      raiz.textContent = '';
      raiz.appendChild(el('h1', { text: 'Pedido de demostración' }));
      raiz.appendChild(el('p', { text: 'Este es un pedido simulado: no se ha realizado ningún cobro ni se enviará ningún producto.' }));
      if (pedido) {
        raiz.appendChild(el('ul', {}, pedido.lineas.map(function (l) { return el('li', { text: l.cant + ' × ' + l.nombre + ' — ' + eur(l.total) }); })));
        raiz.appendChild(el('p', { text: 'Envío: ' + (pedido.envio ? eur(pedido.envio) : 'gratis') + ' · Total: ' + eur(pedido.total) }));
        if (pedido.dedicatoria) raiz.appendChild(el('p', { text: 'Personalización y notas: «' + pedido.dedicatoria + '»' }));
        if (pedido.fechaEntrega) raiz.appendChild(el('p', { text: 'Fecha del evento o de entrega deseada: ' + pedido.fechaEntrega.split('-').reverse().join('/') }));
      }
      raiz.appendChild(el('p', {}, [el('a', { class: 'btn btn-primary', href: enlace('/'), text: 'Volver a la tienda' })]));
    } else if (params.get('pago') === 'ok') {
      guardar([]); // pago completado en la pasarela: vaciar el carrito
    }
  }

  // ---------- Arranque ----------

  var catalogoCargado = null;
  function cargarCatalogo() {
    if (!catalogoCargado) {
      catalogoCargado = fetch(spa ? 'data/catalogo.json' : cfg.base + '/data/catalogo.json').then(function (r) {
        if (!r.ok) throw new Error('catálogo');
        return r.json();
      });
      catalogoCargado.catch(function () { catalogoCargado = null; });
    }
    return catalogoCargado;
  }

  /** Activa lo que haya en la vista actual. En la vista previa se llama en cada cambio de ruta. */
  // El diseñador de piezas va en su propio archivo y solo se descarga en su página.
  var disenadorPedido = false;
  function cargarDisenador() {
    if (window.tiendaDisenador) return window.tiendaDisenador();
    if (disenadorPedido) return;
    disenadorPedido = true;
    var s = document.createElement('script');
    s.src = (spa ? '' : cfg.base + '/') + 'js/disenador.js?v=' + cfg.version;
    document.head.appendChild(s);
  }

  function iniciarVista() {
    pintarContador();
    cuentaAtras();
    if (document.querySelector('[data-disenador]')) cargarDisenador();

    var gracias = document.querySelector('[data-gracias]');
    if (gracias) pintarGracias(gracias);

    var carrito = document.querySelector('[data-carrito]');
    if (carrito) {
      cargarCatalogo()
        .then(function (catalogo) { pintarCarrito(carrito, catalogo); })
        .catch(function () { carrito.textContent = 'No se ha podido cargar el carrito. Recarga la página.'; });
    }
  }

  // ---------- Menú móvil ----------

  var boton = document.querySelector('.nav-toggle');
  var menu = document.querySelector('.nav');
  if (boton && menu) {
    var abrir = function (abierto) {
      menu.classList.toggle('open', abierto);
      boton.setAttribute('aria-expanded', abierto ? 'true' : 'false');
      boton.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
    };
    boton.addEventListener('click', function () { abrir(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (ev) {
      // Submenús: en móvil se despliegan con su botón.
      var sub = ev.target.closest('.nav-sub-toggle');
      if (sub) {
        var abierto = sub.parentNode.classList.toggle('abierto');
        sub.setAttribute('aria-expanded', abierto ? 'true' : 'false');
        return;
      }
      if (ev.target.closest('a')) abrir(false);
    });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') abrir(false); });
  }

  // ---------- Formulario de contacto sin servidor: abre WhatsApp con el mensaje escrito ----------

  document.addEventListener('submit', function (ev) {
    var form = ev.target.closest('[data-contacto-wa]');
    if (!form) return;
    ev.preventDefault();
    var f = form.elements;
    var lineas = [
      'Hola, soy ' + f.nombre.value.trim() + '.',
      'Necesito: ' + f.tipo.value,
      f.fecha.value ? 'Fecha del evento: ' + f.fecha.value.split('-').reverse().join('/') : '',
      f.mensaje.value.trim(),
      'Email: ' + f.email.value.trim(),
      f.telefono.value.trim() ? 'Teléfono: ' + f.telefono.value.trim() : '',
    ].filter(Boolean);
    window.open('https://wa.me/' + cfg.whatsapp + '?text=' + encodeURIComponent(lineas.join('\n')), '_blank', 'noopener');
  });

  window.addEventListener('storage', function (ev) { if (ev.key === CLAVE) pintarContador(); });
  window.tiendaVista = iniciarVista;
  iniciarVista();
})();
