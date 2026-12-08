// node --test tienda-src/worker/test/index.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { validarPedido, parametrosSesion } from '../src/index.js';

const env = { STRIPE_SECRET_KEY: 'sk_test_x', SITE_ORIGIN: 'https://tienda.test', SITE_BASE: '/flores', PAISES_ENVIO: 'ES' };
const catalogo = {
  moneda: 'EUR',
  envio: { coste: 4.95, gratisDesde: 60 },
  productos: [
    { id: 'rosa', nombre: 'Rosa eterna', precio: 19.9 },
    { id: 'caja', nombre: 'Caja de rosas', precio: 69 },
  ],
};

test('rechaza carritos vacíos, cantidades fuera de rango y repetidos', () => {
  assert.throws(() => validarPedido({ items: [] }));
  assert.throws(() => validarPedido({ items: [{ id: 'rosa', cant: 0 }] }));
  assert.throws(() => validarPedido({ items: [{ id: 'rosa', cant: 21 }] }));
  assert.throws(() => validarPedido({ items: [{ id: 'rosa', cant: 1.5 }] }));
  assert.throws(() => validarPedido({ items: [{ id: 'rosa', cant: 1 }, { id: 'rosa', cant: 1 }] }));
});

test('descarta fechas mal formadas y recorta la dedicatoria', () => {
  const p = validarPedido({ items: [{ id: 'rosa', cant: 1 }], fechaEntrega: 'mañana', dedicatoria: 'x'.repeat(400) });
  assert.equal(p.fechaEntrega, '');
  assert.equal(p.dedicatoria.length, 300);
});

test('usa el precio del catálogo y cobra envío por debajo del umbral', () => {
  const p = parametrosSesion(validarPedido({ items: [{ id: 'rosa', cant: 2, precio: 0.01 }] }), catalogo, env);
  assert.equal(p.get('line_items[0][price_data][unit_amount]'), '1990');
  assert.equal(p.get('line_items[0][quantity]'), '2');
  assert.equal(p.get('line_items[0][price_data][currency]'), 'eur');
  assert.equal(p.get('shipping_options[0][shipping_rate_data][fixed_amount][amount]'), '495');
  assert.equal(p.get('success_url'), 'https://tienda.test/flores/pedido/gracias/?pago=ok&sesion={CHECKOUT_SESSION_ID}');
  assert.equal(p.get('shipping_address_collection[allowed_countries][0]'), 'ES');
});

test('deja la elección de métodos de pago (tarjeta, Bizum…) al panel de Stripe', () => {
  const p = parametrosSesion(validarPedido({ items: [{ id: 'rosa', cant: 1 }] }), catalogo, env);
  assert.equal([...p.keys()].some((k) => k.startsWith('payment_method_types')), false);
  assert.equal(p.get('line_items[0][price_data][currency]'), 'eur'); // Bizum solo admite EUR
});

test('envío gratis al alcanzar el umbral', () => {
  const p = parametrosSesion(validarPedido({ items: [{ id: 'caja', cant: 1 }] }), catalogo, env);
  assert.equal(p.get('shipping_options[0][shipping_rate_data][fixed_amount][amount]'), '0');
});

test('rechaza productos que no están en el catálogo', () => {
  assert.throws(() => parametrosSesion(validarPedido({ items: [{ id: 'inventado', cant: 1 }] }), catalogo, env));
});

test('flujo completo: devuelve la URL de Checkout y no confía en el origen equivocado', async (t) => {
  const llamadas = [];
  t.mock.method(globalThis, 'fetch', async (url, opciones) => {
    llamadas.push({ url: String(url), opciones });
    if (String(url).endsWith('/data/catalogo.json')) return new Response(JSON.stringify(catalogo));
    return new Response(JSON.stringify({ url: 'https://checkout.stripe.com/c/pay/test' }));
  });

  const peticion = (origen) =>
    new Request('https://worker.test/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origen },
      body: JSON.stringify({ items: [{ id: 'rosa', cant: 1 }], dedicatoria: 'Felicidades', fechaEntrega: '2027-02-12' }),
    });

  const mala = await worker.fetch(peticion('https://otro.test'), env);
  assert.equal(mala.status, 403);
  assert.equal(llamadas.length, 0);

  const buena = await worker.fetch(peticion(env.SITE_ORIGIN), env);
  assert.equal(buena.status, 200);
  assert.deepEqual(await buena.json(), { url: 'https://checkout.stripe.com/c/pay/test' });
  assert.equal(llamadas[0].url, 'https://tienda.test/flores/data/catalogo.json');
  assert.equal(llamadas[1].url, 'https://api.stripe.com/v1/checkout/sessions');
  assert.equal(llamadas[1].opciones.headers.Authorization, 'Bearer sk_test_x');
  assert.equal(llamadas[1].opciones.body.get('metadata[dedicatoria]'), 'Felicidades');
  assert.equal(llamadas[1].opciones.body.get('payment_intent_data[metadata][fecha_entrega]'), '2027-02-12');
});
