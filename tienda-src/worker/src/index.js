// Cloudflare Worker: crea una sesión de Stripe Checkout a partir del carrito.
//
// El navegador solo envía ids y cantidades. Los precios se leen aquí del catálogo
// publicado por la tienda (data/catalogo.json), de modo que no se pueden manipular
// desde el cliente.
//
// Variables (wrangler.toml / panel de Cloudflare):
//   STRIPE_SECRET_KEY  secreto: `wrangler secret put STRIPE_SECRET_KEY`
//   SITE_ORIGIN        p. ej. https://tudominio.es
//   SITE_BASE          p. ej. /flores-preservadas  ('' con dominio propio)
//   PAISES_ENVIO       códigos ISO separados por comas, p. ej. ES

const MAX_LINEAS = 50;
const MAX_UNIDADES = 20;

const centimos = (euros) => Math.round(euros * 100);

function respuesta(cuerpo, estado, origen) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': origen,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
    },
  });
}

/** Valida el cuerpo de la petición y devuelve líneas normalizadas, o lanza un Error con mensaje para el cliente. */
export function validarPedido(cuerpo) {
  if (!cuerpo || !Array.isArray(cuerpo.items) || cuerpo.items.length === 0) throw new Error('El carrito está vacío.');
  if (cuerpo.items.length > MAX_LINEAS) throw new Error('Demasiados artículos en el carrito.');
  const vistos = new Set();
  const items = cuerpo.items.map((i) => {
    const cant = Number(i && i.cant);
    if (!i || typeof i.id !== 'string' || !Number.isInteger(cant) || cant < 1 || cant > MAX_UNIDADES) {
      throw new Error('Hay un artículo no válido en el carrito.');
    }
    if (vistos.has(i.id)) throw new Error('Hay un artículo repetido en el carrito.');
    vistos.add(i.id);
    return { id: i.id, cant };
  });
  const dedicatoria = typeof cuerpo.dedicatoria === 'string' ? cuerpo.dedicatoria.trim().slice(0, 300) : '';
  const fechaEntrega = typeof cuerpo.fechaEntrega === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(cuerpo.fechaEntrega) ? cuerpo.fechaEntrega : '';
  return { items, dedicatoria, fechaEntrega };
}

/** Construye los parámetros de la sesión de Checkout con los precios del catálogo. */
export function parametrosSesion(pedido, catalogo, env) {
  const sitio = env.SITE_ORIGIN + (env.SITE_BASE || '');
  const porId = new Map(catalogo.productos.map((p) => [p.id, p]));
  const moneda = catalogo.moneda.toLowerCase();
  const p = new URLSearchParams();
  let subtotal = 0;

  // No se fija payment_method_types: Stripe muestra los métodos activados en su panel
  // (tarjeta, Bizum, Apple Pay…) que sean válidos para el importe, la moneda y el país del cliente.
  p.set('mode', 'payment');
  p.set('locale', 'es');
  // Stripe sustituye {CHECKOUT_SESSION_ID} por el identificador de la sesión: la tienda lo usa
  // como número de transacción al medir la compra.
  p.set('success_url', `${sitio}/pedido/gracias/?pago=ok&sesion={CHECKOUT_SESSION_ID}`);
  p.set('cancel_url', `${sitio}/carrito/`);
  p.set('phone_number_collection[enabled]', 'true');
  p.set('billing_address_collection', 'auto');

  pedido.items.forEach((item, n) => {
    const producto = porId.get(item.id);
    if (!producto) throw new Error('Un artículo del carrito ya no está disponible. Actualiza el carrito.');
    const unidad = centimos(producto.precio);
    subtotal += unidad * item.cant;
    p.set(`line_items[${n}][quantity]`, String(item.cant));
    p.set(`line_items[${n}][price_data][currency]`, moneda);
    p.set(`line_items[${n}][price_data][unit_amount]`, String(unidad));
    p.set(`line_items[${n}][price_data][product_data][name]`, producto.nombre);
    p.set(`line_items[${n}][price_data][product_data][metadata][id]`, producto.id);
  });

  (env.PAISES_ENVIO || 'ES').split(',').forEach((pais, n) => {
    p.set(`shipping_address_collection[allowed_countries][${n}]`, pais.trim().toUpperCase());
  });

  const gratis = subtotal >= centimos(catalogo.envio.gratisDesde);
  p.set('shipping_options[0][shipping_rate_data][type]', 'fixed_amount');
  p.set('shipping_options[0][shipping_rate_data][display_name]', gratis ? 'Envío gratis' : 'Envío estándar');
  p.set('shipping_options[0][shipping_rate_data][fixed_amount][amount]', String(gratis ? 0 : centimos(catalogo.envio.coste)));
  p.set('shipping_options[0][shipping_rate_data][fixed_amount][currency]', moneda);

  // La dedicatoria y la fecha viajan como metadatos: se ven en el pedido dentro del panel de Stripe.
  for (const destino of ['metadata', 'payment_intent_data[metadata]']) {
    if (pedido.dedicatoria) p.set(`${destino}[dedicatoria]`, pedido.dedicatoria);
    if (pedido.fechaEntrega) p.set(`${destino}[fecha_entrega]`, pedido.fechaEntrega);
  }

  return p;
}

export default {
  async fetch(request, env) {
    const origen = env.SITE_ORIGIN;
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: respuesta({}, 204, origen).headers });
    if (request.method !== 'POST') return respuesta({ error: 'Método no permitido.' }, 405, origen);
    if (request.headers.get('Origin') !== origen) return respuesta({ error: 'Origen no permitido.' }, 403, origen);
    if (!env.STRIPE_SECRET_KEY) return respuesta({ error: 'Pasarela de pago no configurada.' }, 500, origen);

    let parametros;
    try {
      const pedido = validarPedido(await request.json().catch(() => null));
      const r = await fetch(`${origen}${env.SITE_BASE || ''}/data/catalogo.json`, { cf: { cacheTtl: 300, cacheEverything: true } });
      if (!r.ok) return respuesta({ error: 'No se ha podido leer el catálogo. Inténtalo de nuevo.' }, 502, origen);
      parametros = parametrosSesion(pedido, await r.json(), env);
    } catch (e) {
      return respuesta({ error: e.message }, 400, origen);
    }

    const stripe = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: parametros,
    });
    const sesion = await stripe.json().catch(() => ({}));
    if (!stripe.ok || !sesion.url) {
      console.error('Stripe', stripe.status, sesion.error && sesion.error.message);
      return respuesta({ error: 'No se ha podido iniciar el pago. Inténtalo de nuevo.' }, 502, origen);
    }
    return respuesta({ url: sesion.url }, 200, origen);
  },
};
