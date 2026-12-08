# Tienda online de Cristina Díaz · Flores Preservadas

Migración de comprarflorespreservadas.com (web de captación por presupuesto) a tienda online.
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
| Editar categorías, celebraciones, festividades, talleres y guías | `data/contenido.mjs` |
| Editar los servicios para negocios y eventos | `data/servicios.mjs` (zona de montaje en `config.mjs → servicios`) |
| Cambiar las opciones del diseñador de piezas (piezas, tamaños, colores, flores, extras) | `data/disenador.mjs` |
| Cambiar el dibujo de la vista previa del diseñador | `static/js/disenador.js` |
| Cambiar a dónde llevan las direcciones de la web anterior | `data/redirecciones.mjs` |
| Cambiar el ID de Analytics o quitar la medición | `config.mjs → medicion` |
| Añadir fotos o cambiar logos | `static/img/fotos/` (WebP), `static/img/marca/` |
| Cambiar el diseño | `static/css/tienda.css`, `lib/plantillas.mjs` |
| Cambiar el carrito o el checkout | `static/js/tienda.js` |
| Generar la vista previa de una sola página | `node tienda-src/herramientas/vista-previa.mjs <carpeta>` |

## Qué viene de la web actual y qué es nuevo

| Origen | Contenido |
|---|---|
| Web actual, tal cual | Logos, favicons, fotos, paleta y tipografías (Cormorant Garamond + Mulish), portada, páginas de ocasión (`/bodas/`, `/comuniones/`, `/bautizos/`, `/cumpleanos/`, `/regalos/`), `/flores-preservadas/`, `/talleres/` con sus tarifas, `/contacto/`, textos legales y datos del titular |
| Nuevo, **a validar** | Productos de la tienda (nombres, descripciones y **precios de prueba**), categorías, páginas de festividades, guías, tarifa y margen de envío. **Servicios** (`/servicios/…`: escaparates, negocios, eventos, regalos de empresa) y su zona de montaje. **Celebraciones nuevas** (aniversarios, nacimientos, graduaciones, pedida de mano, regalos para profesores, jubilaciones) |
| No migrado | Testimonios (el código de la web los marca como genéricos, no verificados), calendario de fechas de talleres (desactualizado), crédito de diseño del pie |

Las URL de la web actual se conservan, pero con barra final (`/bodas` → `/bodas/`). Al sustituir la
web hay que servirlas sin redirección o con un 301 de una a otra.

### Producto

Cada producto de `productos.json` necesita `slug` (único, es su URL), `categoria` (slug de una categoría),
`foto` (archivo de `static/img/fotos/`), `alt`, `precio` y `ocasiones` (slugs de ocasiones o festividades:
decide en qué páginas aparece). `personaliza` (opcional) describe qué debe indicar el cliente en el carrito
(«la letra y el nombre de la base»). El generador se detiene si alguna referencia o foto no existe.

`config.mjs → datosDePrueba: true` añade «precio de prueba» y «tarifa de prueba» en las fichas. Pasarlo a
`false` cuando los precios y el envío sean los reales.

### Ocasión y festividad

En `data/contenido.mjs`:

- `ocasiones`: celebraciones de todo el año. Las cinco de la web actual conservan su URL y llevan
  `tipos` (tarjetas de «encargos a medida») y `galeria`. Las nuevas llevan `bloques`, `faqs` y `ver`
  (enlaces relacionados). Todas muestran los productos que las citan en `ocasiones`, y el generador se
  detiene si una página se queda sin productos.
- `festividades`: fechas señaladas, con `regla` `{ tipo: 'fija', mes, dia }` o
  `{ tipo: 'primer-domingo', mes }` (Día de la Madre en España). `{anio}` en título y descripción se
  sustituye por el año de la próxima celebración.

## Cómo funciona el SEO por festividades

- **URL permanente por festividad** (`/san-valentin/`, sin año): la página acumula autoridad año tras año.
- **Año en `<title>`, H1 y descripción**, calculado en cada compilación.
- **Campaña activa automática**: la portada, la franja superior y las fichas de producto apuntan a la
  siguiente festividad cuyo plazo de pedido sigue abierto (fecha − `envio.margenFestividadDias`).
- **Enlazado interno**: cada producto enlaza a sus ocasiones, cada categoría a las festividades de sus
  productos, y `/calendario-de-regalos/` y el pie enlazan a todas.
- **Datos estructurados**: `Florist` (el de la web actual), `Product` + `Offer`, `BreadcrumbList`,
  `ItemList`, `FAQPage`, `Article`. No hay valoraciones ni reseñas inventadas.
- **`indexable: false`** en `config.mjs` pone `noindex` en todo el sitio. Debe seguir así hasta que la
  tienda sustituya a la web actual en su dominio.

La cuenta atrás («Faltan N días») la calcula el navegador, de modo que la salida del generador solo
cambia cuando cambia una campaña (al cerrarse el plazo de pedido de una festividad o al pasar su fecha).

**Paso manual pendiente de automatizar:** hay que ejecutar `node tienda-src/build.mjs` y publicar tras
cada cambio de campaña (unas 18 veces al año); si no, la portada y los títulos se quedan en la campaña
anterior. Se puede automatizar con una tarea programada diaria (GitHub Actions o el CI del alojamiento
definitivo) que ejecute el generador y publique solo si la salida cambia.

## Servicios

`data/servicios.mjs` genera `/servicios/` y una página por servicio (19). Cada una lleva: qué incluye,
bloques de texto, preguntas frecuentes y datos estructurados `Service` + `FAQPage`; y, si se definen,
tarjetas por sector o motivo, pasos, piezas relacionadas de la tienda y calendario de fechas (`campanas`).

- `grupo`: sección del índice (`gruposServicios`): negocios, eventos, aprender, profesionales.
- `principal: true`: sale en el menú, en la portada y en el formulario de contacto (los cuatro primeros).
- `noindex: true` + `estado`: servicio que todavía no existe (hoy, el curso online grabado). Se muestra
  como «En preparación» y queda fuera del sitemap.
- **Para descartar un servicio, borra su bloque** del archivo y vuelve a generar: el generador avisa si
  otro contenido lo enlazaba.

Kits y tarjeta regalo son páginas «por encargo», no productos del carrito: para venderlos online hacen
falta contenido, precio y foto reales, y la tarjeta regalo necesita además no cobrar envío.

No hay precios, clientes ni casos publicados porque no hay datos reales. Lo que más valor añadiría a
estas páginas son **fotos de proyectos reales** (escaparates, locales, eventos): hoy se ilustran con
piezas de la tienda, descritas como tales en el `alt`.

## Diseñador de piezas

`/disena-tu-pieza/` es un configurador guiado: pieza → forma y tamaño → colores → flores y extras →
ocasión y fecha. No vende ni calcula precio: monta un resumen y lo envía por WhatsApp como petición de
presupuesto (o lo copia al portapapeles).

- **Opciones**: todas salen de `data/disenador.mjs`. Son provisionales hasta que Cristina las valide
  (piezas, tamaños, paletas, flores y extras). Los extras se muestran solo en la pieza a la que pertenecen.
- **Vista previa**: `static/js/disenador.js` dibuja un esquema en SVG (forma y colores), no una imagen
  de la pieza real; la página lo avisa junto al dibujo. Solo se descarga en esta página.
- **Sin precios**: para mostrar un precio orientativo hace falta una tarifa por pieza y tamaño.
- **Datos**: nada se guarda ni se envía hasta que la persona pulsa el botón; el envío es el propio
  WhatsApp de la persona.
- **Añadir una pieza**: nueva entrada en `piezas` y una función con el mismo `id` en `dibujar`
  (`disenador.js`).

## Direcciones y redirecciones al publicar

La web actual tiene 13 páginas en Google con direcciones **sin barra final** (`/bodas`). La tienda
conserva esas 13 direcciones tal cual si se publica con `barraFinal: false`: ninguna página indexada
cambia de URL y no hace falta redirigirlas.

- `barraFinal: true` (prototipo): `/bodas/`, carpetas con `index.html`. Lo que necesitan GitHub Pages
  y la vista previa.
- `barraFinal: false` (producción): `/bodas`, archivos `bodas.html` que el `.htaccess` sirve sin extensión.
- Con `base: ''` el generador escribe además en la raíz `.htaccess`, `robots.txt` y `llms.txt`.

El `.htaccess` (Apache / LiteSpeed, el servidor del alojamiento actual) hace esto:

| Petición | Respuesta |
|---|---|
| `http://…`, `www.…` | 301 a `https://comprarflorespreservadas.com/…` |
| `/bodas/`, `/bodas.html`, `/index.html` | 301 a `/bodas`, `/bodas`, `/` |
| `/gracias` (página del formulario antiguo) | 301 a `/contacto` |
| `/img/<foto>-800.webp` o `.jpg` | 301 a `/img/fotos/<foto>.webp` |
| `/img/logo.png` y demás archivos de marca | 301 a `/img/marca/…` |
| Dirección que no existe | 404 con la página `404.html` |

Tres fotos de la web actual no están en la tienda (`data/redirecciones.mjs → imagenesSinEquivalente`)
y darán 404. El generador se detiene si una redirección apunta a una página que no existe.

Ensayo de producción sin tocar `config.mjs`:

```bash
TIENDA_CONFIG='{"dominio":"https://comprarflorespreservadas.com","base":"","barraFinal":false,"salida":"/tmp/ensayo"}' node tienda-src/build.mjs
```

Probado con Apache 2.4 en local (direcciones antiguas, variantes con barra y `.html`, imágenes, 404 y
rastreo completo sin redirecciones internas). No está probado en el servidor real (LiteSpeed): tras
subirlo hay que repetir la comprobación de las 13 direcciones.

Al subir la tienda hay que **borrar los archivos de la web anterior** (`css/`, `js/`, `img/*.jpg|webp`
sueltos, su `.htaccess`). `enviar.php` solo se conserva si se usa en `contacto.formulario`.

El worker de pago devuelve a `/pedido/gracias/?pago=ok…`; con `barraFinal: false` esa dirección da un
301 a `/pedido/gracias?pago=ok…` y conserva los parámetros.

## Medición

Google Analytics 4 con el mismo ID que la web actual (`config.mjs → medicion.ga4`), cargado **solo
si la persona acepta** en el aviso de cookies:

- Antes de aceptar no se carga ningún script de Google ni se crea ninguna cookie.
- Aceptar y rechazar tienen el mismo peso visual; la decisión se guarda 12 meses con la misma clave
  que usaba la web anterior y se cambia en «Preferencias de cookies» (pie de página).
- Al retirar el permiso se desactiva Analytics y se borran las cookies `_ga`.
- Solo se mide en el host de `medicion.host`: el prototipo y la vista previa muestran el aviso pero
  no envían nada.
- Solo analítica: las señales de publicidad van denegadas (`ad_storage`, `ad_user_data`,
  `ad_personalization`).

| Evento | Cuándo |
|---|---|
| `page_view` | cada página (automático) |
| `view_item` | ficha de producto |
| `add_to_cart` | añadir al carrito |
| `begin_checkout` | pulsar pagar |
| `purchase` | al volver de Stripe con el pago hecho (una vez por pedido) |
| `generate_lead` | formulario de contacto y diseño enviado desde el diseñador |
| `contacto` (`metodo`) | clic en WhatsApp, teléfono, correo o Instagram |
| `share` (`method`) | compartir un artículo del blog |

Limitaciones: `purchase` depende de que la persona vuelva a la tienda tras pagar y haya aceptado las
cookies, así que contará menos pedidos que Stripe (la cifra buena es la de Stripe). En modo demo no se
envía. Para marcar `purchase` y `generate_lead` como conversiones hay que hacerlo en la propiedad de GA4.

## Blog y redes sociales

Los artículos de `/guia/` llevan al final un bloque para compartir (WhatsApp, Facebook, X, Pinterest,
correo y copiar enlace) y el enlace al perfil de Instagram de `config.mjs → contacto.instagram`, que
es la única red que publica la web actual. Son enlaces normales: no cargan scripts ni cookies de las
redes. El perfil también va en la barra superior, el pie y los datos estructurados (`sameAs`).

## Directrices de Google que sigue el sitio

Criterios aplicados al generar páginas (Google Search Essentials y políticas de spam):

- **Una página por intención, no por variante.** No se generan páginas por ciudad o barrio
  («escaparates en Móstoles», «en Leganés»…): serían páginas puerta. La zona se indica dentro de cada
  servicio.
- **Contenido propio en cada página.** Cada festividad, celebración y servicio tiene texto y selección
  de productos distintos. Una fecha que no encaje con el catálogo no se publica.
- **Se dice lo que el producto no hace.** Interior, sin sol directo ni humedad; no apto para cementerio
  al aire libre, terrazas o cocinas. Evita promesas que generen devoluciones y reseñas negativas.
- **Sin datos inventados.** Ni reseñas, ni valoraciones, ni clientes, ni «años de experiencia», ni
  precios de servicios. Los datos estructurados solo describen lo que se ve en la página.
- **Los precios de prueba no se indexan.** El generador se niega a compilar con `indexable: true` y
  `datosDePrueba: true` a la vez.
- **Migas visibles = `BreadcrumbList`.** Salen de la misma lista en todas las páginas.
- **Títulos ≤ 65 caracteres y descripciones ≤ 165**, únicos, y un solo H1 por página.
- **Carrito, confirmación y legales** llevan `noindex` y no entran en el sitemap.

Pendiente de decidir antes de publicar: `availability` de los productos (`InStock` hoy; si todo se hace
por encargo, valorar `MadeToOrder`) y los plazos de envío reales para los datos de comerciante.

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

Las piezas personalizadas (letras, números) se piden con el campo «Personalización y notas» del carrito,
que llega a Stripe como metadato del pedido. Los talleres no se venden en el carrito: se reservan por
WhatsApp, como en la web actual.

Limitaciones actuales: no hay control de stock ni correo de pedido propio (los pedidos se gestionan desde
el panel de Stripe, que puede enviar el recibo al cliente). El worker no se ha probado contra la API real
de Stripe, solo con tests unitarios.

## Antes de abrir la tienda

- [ ] Precios reales en `data/productos.json` y revisión de nombres y descripciones con Cristina.
- [ ] Validar con Cristina qué servicios de `data/servicios.mjs` presta, la zona de montaje
      (`config.mjs → servicios`) y las celebraciones nuevas; borrar lo que no ofrezca.
- [ ] Validar con Cristina las opciones del diseñador (`data/disenador.mjs`): piezas que acepta a medida,
      tamaños, colores, flores y extras.
- [ ] Sustituir las fotos de las páginas de servicios por fotos de proyectos reales.
- [ ] Tarifa y plazos de envío reales en `config.mjs → envio`; después `datosDePrueba: false`.
- [ ] Revisar con un asesor los textos legales para venta online: condiciones de venta, desistimiento,
      privacidad (pedidos y pagos) y cookies. Hoy son los de la web actual, marcados como pendientes.
- [ ] Formulario de contacto: `contacto.formulario` vacío = abre WhatsApp. Para usar el `enviar.php` del
      alojamiento actual, poner ahí su URL.
- [ ] Medición: comprobar en GA4 (Tiempo real) que llegan los eventos tras aceptar las cookies y marcar
      `purchase` y `generate_lead` como conversiones.
- [ ] Activar la pasarela (Stripe + Bizum) y hacer un pedido de prueba completo.
- [ ] Publicar en el dominio: `dominio: 'https://comprarflorespreservadas.com'`, `base: ''`,
      `barraFinal: false`, `indexable: true`; borrar los archivos de la web anterior, subir la carpeta
      generada (incluido `.htaccess`), comprobar las 13 direcciones antiguas y enviar `sitemap.xml` en
      Search Console.

**Alojamiento.** La carpeta generada es HTML, CSS y JS: se puede subir al alojamiento actual de
comprarflorespreservadas.com. GitHub Pages sirve para el prototipo, pero su documentación indica que no
está pensado para alojar un sitio de comercio electrónico.

## Licencias

Tipografías Cormorant Garamond y Mulish (SIL Open Font License 1.1), en `static/fonts/` junto a sus licencias.
Fotos y logotipos: propiedad de Cristina Díaz, tomados de comprarflorespreservadas.com.
