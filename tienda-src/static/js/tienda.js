// Carrito, checkout, cuenta atrás, menú móvil y formulario de contacto. Sin dependencias.
(function () {
  'use strict';

  var cfg = JSON.parse(document.getElementById('tienda-config').textContent);
  var CLAVE = 'tienda.carrito.v1';
  var CLAVE_PEDIDO = 'tienda.pedido-demo';
  var CLAVE_COMPRA = 'tienda.compra';
  var MAX_UNIDADES = 20;
  var moneda = new Intl.NumberFormat('es-ES', { style: 'currency', currency: cfg.moneda });
  var eur = function (n) { return moneda.format(n); };

  // Modo vista previa (cfg.spa): todo el sitio vive en una sola página y se navega con #ruta.
  var spa = !!cfg.spa;
  function enlace(ruta) {
    // cfg.sinBarra: las direcciones públicas no llevan barra final ('/carrito').
    if (!spa) return cfg.base + (cfg.sinBarra ? ruta.replace(/(.)\/(?=$|\?)/, '$1') : ruta);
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

  // ---------- Medición: Google Analytics 4, solo con consentimiento ----------
  // cfg.medicion = { ga4, host }. Mientras no se acepte no se carga nada de Google ni se crea
  // ninguna cookie. Fuera de `host` (prototipo, vista previa) el aviso funciona pero no se mide.

  var CLAVE_COOKIES = 'cdflores_cookies_v1'; // la misma clave que la web anterior: respeta lo ya elegido
  var CADUCIDAD_DIAS = 365; // pasado un año se vuelve a preguntar
  var med = cfg.medicion || null;
  var gaActivo = false;

  function leerConsentimiento() {
    try {
      var d = JSON.parse(localStorage.getItem(CLAVE_COOKIES) || 'null');
      if (!d || !d.timestamp || (Date.now() - d.timestamp) / 86400000 > CADUCIDAD_DIAS) return null;
      return d;
    } catch (e) {
      return null;
    }
  }

  function cargarGA() {
    if (gaActivo || !med || location.hostname !== med.host) return;
    gaActivo = true;
    window['ga-disable-' + med.ga4] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    // Solo analítica: nada de publicidad ni de señales para anuncios.
    window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    window.gtag('js', new Date());
    window.gtag('config', med.ga4);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(med.ga4);
    document.head.appendChild(s);
  }

  /** Al retirar el permiso: deja de medir y borra las cookies de Analytics. */
  function retirarGA() {
    if (!med) return;
    window['ga-disable-' + med.ga4] = true;
    if (window.gtag) window.gtag('consent', 'update', { analytics_storage: 'denied' });
    gaActivo = false;
    document.cookie.split(';').forEach(function (c) {
      var nombre = c.split('=')[0].trim();
      if (nombre !== '_ga' && nombre.indexOf('_ga_') !== 0) return;
      ['', '; domain=' + location.hostname, '; domain=.' + location.hostname].forEach(function (dominio) {
        document.cookie = nombre + '=; Max-Age=0; path=/' + dominio;
      });
    });
  }

  function decidirCookies(analiticas) {
    try {
      localStorage.setItem(CLAVE_COOKIES, JSON.stringify({ necessary: true, analytics: analiticas, marketing: false, timestamp: Date.now() }));
    } catch (e) { /* almacenamiento no disponible: se volverá a preguntar */ }
    if (analiticas) { cargarGA(); verProducto(); } else retirarGA();
    var aviso = document.querySelector('[data-cookies]');
    if (aviso) aviso.hidden = true;
  }

  /** Evento de Analytics. No hace nada si no hay consentimiento. */
  function evento(nombre, datos) {
    if (gaActivo && window.gtag) window.gtag('event', nombre, datos || {});
  }

  /** Evento de comercio con los datos del catálogo: [{ id, cant }] → items de GA4. */
  function eventoProductos(nombre, lineas, extra) {
    if (!gaActivo) return;
    cargarCatalogo().then(function (catalogo) {
      var items = [];
      var valor = 0;
      lineas.forEach(function (l) {
        var p = catalogo.productos.filter(function (x) { return x.id === l.id; })[0];
        if (!p) return;
        items.push({ item_id: p.id, item_name: p.nombre, price: p.precio, quantity: l.cant });
        valor += p.precio * l.cant;
      });
      var datos = { currency: cfg.moneda, value: Math.round(valor * 100) / 100, items: items };
      Object.keys(extra || {}).forEach(function (k) { datos[k] = extra[k]; });
      evento(nombre, datos);
    }).catch(function () { /* sin catálogo no hay evento */ });
  }

  function verProducto() {
    var ficha = document.querySelector('[data-comprar]');
    if (ficha) eventoProductos('view_item', [{ id: ficha.getAttribute('data-comprar'), cant: 1 }]);
  }

  if (med) {
    var previo = leerConsentimiento();
    if (previo && previo.analytics) cargarGA();
    document.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-cookies-aceptar]')) return decidirCookies(true);
      if (ev.target.closest('[data-cookies-rechazar]')) return decidirCookies(false);
      var aviso = document.querySelector('[data-cookies]');
      if (ev.target.closest('[data-cookies-abrir]') && aviso) {
        aviso.hidden = false;
        aviso.querySelector('button').focus();
        return;
      }
      // Contactos: WhatsApp, teléfono, correo e Instagram.
      var a = ev.target.closest('a[href]');
      if (!a) return;
      if (a.hasAttribute('data-compartir')) return evento('share', { method: a.getAttribute('data-compartir'), content_type: 'articulo' });
      var h = a.getAttribute('href');
      var metodo = h.indexOf('https://wa.me/') === 0 ? 'whatsapp' : h.indexOf('tel:') === 0 ? 'telefono' : h.indexOf('mailto:') === 0 ? 'email' : h.indexOf('instagram.com') > 0 ? 'instagram' : '';
      if (metodo) evento('contacto', { metodo: metodo });
    });
    // El diseñador de piezas avisa con este evento cuando alguien envía su diseño.
    document.addEventListener('tienda:presupuesto', function (ev) { evento('generate_lead', { origen: (ev.detail && ev.detail.origen) || 'web' }); });
  }

  // ---------- Copiar enlace (bloque de compartir) ----------

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-copiar-enlace]');
    if (!b) return;
    var hecho = function (texto) {
      var antes = b.textContent;
      b.textContent = texto;
      setTimeout(function () { b.textContent = antes; }, 2500);
    };
    var url = b.getAttribute('data-copiar-enlace');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { hecho('Enlace copiado'); evento('share', { method: 'copiar', content_type: 'articulo' }); }, function () { hecho('No se ha podido copiar'); });
    } else hecho('No se ha podido copiar');
  });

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
    eventoProductos('add_to_cart', [{ id: boton.getAttribute('data-add'), cant: 1 }]);
    avisar('Añadido al carrito.');
  });

  document.addEventListener('submit', function (ev) {
    var form = ev.target.closest('[data-comprar]');
    if (!form) return;
    ev.preventDefault();
    var cant = parseInt(form.elements.cantidad.value, 10);
    if (!(cant >= 1)) cant = 1;
    anadir(form.getAttribute('data-comprar'), cant);
    eventoProductos('add_to_cart', [{ id: form.getAttribute('data-comprar'), cant: cant }]);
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
    eventoProductos('begin_checkout', items);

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
      else location.href = enlace('/pedido/gracias/?demo=1');
      return Promise.resolve();
    }

    if (cfg.pago.proveedor === 'stripe') {
      // Para medir la compra al volver de la pasarela (solo se usa si hay consentimiento).
      try { sessionStorage.setItem(CLAVE_COMPRA, JSON.stringify({ items: items, envio: estado.envio })); } catch (e) { /* almacenamiento no disponible */ }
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
      // Compra medida una sola vez: al enviarla se borra lo guardado antes de ir a la pasarela.
      try {
        var compra = JSON.parse(sessionStorage.getItem(CLAVE_COMPRA) || 'null');
        sessionStorage.removeItem(CLAVE_COMPRA);
        if (compra) eventoProductos('purchase', compra.items, { transaction_id: params.get('sesion') || String(Date.now()), shipping: compra.envio || 0 });
      } catch (e) { /* sin datos de la compra */ }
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

  // La define el bloque del menú; cierra menú y submenús al cambiar de vista.
  var cerrarMenus = function () {};

  function iniciarVista() {
    cerrarMenus();
    pintarContador();
    // Aviso de cookies: se muestra hasta que haya una decisión guardada.
    var avisoCookies = document.querySelector('[data-cookies]');
    if (avisoCookies && med && !leerConsentimiento()) avisoCookies.hidden = false;
    verProducto();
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

  // ---------- Menú y submenús ----------
  // Un submenú se abre con su flecha (o al pasar el ratón, por CSS) y se cierra al elegir un
  // enlace, al abrir otro, al tocar fuera, con Escape, al salir el foco y al cambiar de vista.

  var boton = document.querySelector('.nav-toggle');
  var menu = document.querySelector('.nav');
  if (boton && menu) {
    var subs = Array.prototype.slice.call(menu.querySelectorAll('.nav-item--sub'));
    var plegado = window.matchMedia('(max-width: 1080px)'); // mismo corte que tienda.css
    var ponerSub = function (li, abierto) {
      li.classList.toggle('abierto', abierto);
      var b = li.querySelector('.nav-sub-toggle');
      if (b) b.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    };
    var cerrarSubs = function (excepto) {
      subs.forEach(function (li) { if (li !== excepto) ponerSub(li, false); });
    };
    var abrir = function (abierto) {
      menu.classList.toggle('open', abierto);
      boton.setAttribute('aria-expanded', abierto ? 'true' : 'false');
      boton.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
      if (!abierto) cerrarSubs();
    };
    cerrarMenus = function () { abrir(false); };

    boton.addEventListener('click', function () { abrir(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (ev) {
      var flecha = ev.target.closest('.nav-sub-toggle');
      if (flecha) {
        var li = flecha.parentNode;
        cerrarSubs(li);
        li.classList.remove('cerrado');
        ponerSub(li, !li.classList.contains('abierto'));
        return;
      }
      var enlace = ev.target.closest('a');
      if (!enlace) return;
      // Con ratón el puntero sigue encima tras el clic: `cerrado` lo oculta hasta que salga.
      var padre = enlace.closest('.nav-item--sub');
      if (padre) padre.classList.add('cerrado');
      abrir(false);
    });
    subs.forEach(function (li) {
      li.addEventListener('mouseleave', function () { li.classList.remove('cerrado'); });
      li.addEventListener('focusout', function (ev) {
        // En el menú plegado los submenús ocupan sitio: cerrarlos al cambiar el foco movería
        // los botones bajo el dedo antes de que llegue el clic. Ahí los cierra el propio clic.
        if (plegado.matches) return;
        if (ev.relatedTarget && !li.contains(ev.relatedTarget)) ponerSub(li, false);
      });
    });
    document.addEventListener('click', function (ev) {
      if (!ev.target.closest('.nav-item--sub')) cerrarSubs();
      if (!ev.target.closest('.nav, .nav-toggle')) abrir(false);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      var dentro = document.activeElement && document.activeElement.closest && document.activeElement.closest('.nav-item--sub.abierto');
      abrir(false);
      if (dentro) dentro.querySelector('.nav-sub-toggle').focus();
    });
    // Al volver con el botón «atrás» el navegador puede restaurar la página con el menú abierto.
    window.addEventListener('pageshow', function (ev) { if (ev.persisted) abrir(false); });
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
    evento('generate_lead', { origen: 'formulario' });
  });

  window.addEventListener('storage', function (ev) { if (ev.key === CLAVE) pintarContador(); });
  window.tiendaVista = iniciarVista;
  iniciarVista();
})();
