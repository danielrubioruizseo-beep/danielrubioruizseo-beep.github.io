# Tienda de flores preservadas

Tienda estática generada con Node (sin dependencias). El código vive en `tienda-src/` y el resultado
se escribe en `flores-preservadas/`, que es lo que sirve GitHub Pages.

```
node tienda-src/build.mjs                          # genera la tienda
TIENDA_HOY=2027-02-01 node tienda-src/build.mjs    # previsualiza otra fecha (campañas)
node --test tienda-src/worker/test/index.test.mjs  # tests del worker de pago
python3 -m http.server 8000                        # ver en http://localhost:8000/flores-preservadas/
```

`flores-preservadas/` se regenera entera en cada ejecución: no editar a mano.

## Qué tocar para cada cosa

| Quiero… | Archivo |
|---|---|
| Cambiar marca, dominio, envío, pasarela, activar indexación | `config.mjs` |
| Añadir o editar productos | `data/productos.json` |
| Editar categorías, festividades, ocasiones y guías | `data/contenido.mjs` |
| Cambiar el diseño | `static/css/tienda.css`, `lib/plantillas.mjs` |
| Cambiar el carrito o el checkout | `static/js/tienda.js` |
| Cambiar la imagen al compartir (`og.png`) | `node tienda-src/herramientas/og.cjs` (requiere Playwright) |

### Producto

Cada producto de `productos.json` necesita `slug` (único, es su URL), `categoria` (slug de una categoría) y
`ocasiones` (slugs de festividades u ocasiones: decide en qué landings aparece). `precioAnterior` lo marca
como oferta y lo incluye en la página de Black Friday. El generador se detiene si alguna referencia no existe.

Las imágenes actuales son ilustraciones generadas por `lib/ilustraciones.mjs` a partir del campo
`ilustracion`. Para usar fotos reales: guardarlas en `static/img/productos/<slug>.webp`, cambiar en
`build.mjs` la línea `imagen:` y quitar la línea que escribe los SVG.

### Festividad

En `data/contenido.mjs`, una entrada con `regla` es una festividad con fecha:

- `{ tipo: 'fija', mes, dia }`
- `{ tipo: 'primer-domingo', mes }` (Día de la Madre en España)
- `{ tipo: 'black-friday' }`

Sin `regla` es una ocasión de todo el año (aniversario, boda…). `{anio}` en título y descripción se
sustituye por el año de la próxima celebración.

## Cómo funciona el SEO por festividades

- **URL permanente por festividad** (`/san-valentin/`, sin año): la página acumula autoridad año tras año.
- **Año en `<title>`, H1 y descripción**, calculado en cada compilación.
- **Campaña activa automática**: la portada, la franja superior y las fichas de producto apuntan a la
  siguiente festividad cuyo plazo de pedido sigue abierto (fecha − `envio.margenFestividadDias`).
- **Enlazado interno**: cada producto enlaza a sus ocasiones, cada categoría a las festividades de sus
  productos, y `/calendario-de-regalos/` y el pie enlazan a todas.
- **Datos estructurados**: `Product` + `Offer`, `BreadcrumbList`, `ItemList`, `FAQPage`, `Article`,
  `OnlineStore`. No hay valoraciones ni reseñas inventadas.
- **`indexable: false`** en `config.mjs` pone `noindex` en todo el sitio. Debe seguir así mientras el
  catálogo sea de prueba.

La cuenta atrás («Faltan N días») la calcula el navegador, de modo que la salida del generador solo
cambia cuando cambia una campaña (al cerrarse el plazo de pedido de una festividad o al pasar su fecha).

**Paso manual pendiente de automatizar:** hay que ejecutar `node tienda-src/build.mjs` y publicar tras
cada cambio de campaña (unas 16 veces al año); si no, la portada y los títulos se quedan en la campaña
anterior. Se puede automatizar con una tarea programada diaria (GitHub Actions o el CI del alojamiento
definitivo) que ejecute el generador y publique solo si la salida cambia.

## Pasarela de pago

`config.mjs → pago.proveedor`:

- `demo` (actual): el botón de pago simula el pedido. No cobra.
- `stripe`: el carrito envía ids y cantidades al worker de `worker/`, que lee los precios de
  `data/catalogo.json` (no se fía del navegador), crea una sesión de Stripe Checkout y devuelve la URL.

Activar Stripe:

1. Crear cuenta en Stripe y activar los métodos de pago deseados en su panel.
2. `cd tienda-src/worker`, revisar `wrangler.toml` (`SITE_ORIGIN`, `SITE_BASE`, `PAISES_ENVIO`).
3. `npx wrangler secret put STRIPE_SECRET_KEY` (primero la clave de prueba `sk_test_…`).
4. `npx wrangler deploy` y copiar la URL del worker en `config.mjs → pago.endpoint`; `proveedor: 'stripe'`.
5. `node tienda-src/build.mjs`, publicar y hacer un pedido con una tarjeta de prueba de Stripe.

### Bizum

Stripe admite Bizum como método de pago nativo desde mayo de 2026 (según su registro de cambios; no he
podido abrir la documentación oficial desde este entorno). No requiere código: se activa en el panel de
Stripe (Configuración → Métodos de pago) y Checkout lo muestra junto a la tarjeta cuando el pago es en
EUR y el cliente está en España. El worker no fija `payment_method_types` precisamente para eso.

Pendiente de confirmar en el panel al dar de alta la cuenta: que Bizum esté disponible para el tipo de
cuenta, su comisión, y los límites de importe por operación.

Limitaciones actuales: no hay control de stock ni correo de pedido propio (los pedidos se gestionan desde
el panel de Stripe, que puede enviar el recibo al cliente). El worker no se ha probado contra la API real
de Stripe, solo con tests unitarios.

## Antes de abrir la tienda

- [ ] Sustituir catálogo, precios, textos de política comercial e imágenes de prueba por los reales.
- [ ] Rellenar `config.mjs → titular` y revisar con un asesor: aviso legal, privacidad, envíos y devoluciones.
- [ ] Ajustar `envio` (coste, umbral, plazo, margen de festividad) a la tarifa real del transportista.
- [ ] Dominio propio y alojamiento apto para uso comercial (ver nota). Con dominio propio:
      `dominio: 'https://…'`, `base: ''`; el generador escribe entonces `robots.txt`.
- [ ] Activar la pasarela y hacer un pedido de prueba completo.
- [ ] `indexable: true`, regenerar, dar de alta en Search Console y enviar `sitemap.xml`.

**Alojamiento.** La documentación de GitHub indica que GitHub Pages no está pensado para alojar un negocio
online o un sitio de comercio electrónico. Sirve para el prototipo; para vender, mover la carpeta generada
a un alojamiento estático con dominio propio. El sitio no depende de GitHub: es HTML, CSS y JS.

## Licencias

Tipografía Fraunces (SIL Open Font License 1.1), en `static/fonts/` junto a su licencia.
