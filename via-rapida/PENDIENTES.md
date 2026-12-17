# Vía Rápida · pendientes

Propuestas anotadas para más adelante (14/12/2026). Ninguna está hecha salvo que se indique.

## Por orden de impacto

1. **Probar en un móvil real antes de añadir más contenido.** Tiempos, estrellas, físicas y rivales están
   calibrados con el piloto automático; no hay datos de rendimiento, del tacto del giro por inclinación ni del
   sonido en un dispositivo real.
2. **Guardar las pruebas en el repositorio.** Los scripts de regresión (países, míticos, callejeras, toques,
   memoria, menús) viven en una carpeta temporal de la sesión de trabajo. Moverlos a `via-rapida/tools/` con un
   comando único.
3. **Dar más aire al primer circuito.** Con el utilitario de salida el piloto automático llega con 0–2 s de margen
   en algunas pasadas de nivel 0 (Marruecos, México). Subir el tiempo inicial de los circuitos de nivel 0.
4. **Revisar la economía.** Comprar los 84 vehículos de pago pide 3.738 estrellas y una pasada completa a los
   países da 117 como mucho. Bajar precios o subir premios.
5. **Coche fantasma (hecho en la 0.20.0)** con la mejor marca propia en cada circuito, en contrarreloj. Por rematar:
   probarlo en un móvil; inclinación de las motos y luces del fantasma; borrar fantasmas desde AJUSTES
   (y las marcas de países hechas antes de fijar la carretera de contrarreloj); fantasmas de otros jugadores (haría falta servidor).
6. **Gas manual opcional** (pedal en AJUSTES): con el acelerador automático la tracción y el deslizamiento de la
   zaga no se pueden dosificar.
7. **Dividir `js/game.js`** (física, rivales, colisiones, menú y finales de carrera en un solo archivo).
8. **Modos nuevos (0.14.0 a 0.16.1), por rematar:** boxes (hechos en la 0.16.0: calle propia, parada a la
   vista; entrada guiada opcional en la 0.16.1): faltan sonidos de taller, equipo animado para todos los rivales a la vez, colisiones dentro de la
   calle y el ajuste de entrada también en el menú de PAUSA; ajustar
   consumo, desgaste, tiempos de parada y equilibrio de rivales con jugadores reales (están calibrados con el
   piloto automático).
9. **Menú «Parrilla» (hecho en la 0.18.0)** con el carrusel de disciplinas: por rematar, probarlo con el dedo
   en un móvil real (deslizar el carrusel, tamaños de botón), animaciones de paso entre pantallas, fotos de
   disciplina a más resolución y música o sonido de menú. Las propuestas siguen en
   `via-rapida-app/propuestas/menu-0.17.html`.
10. **Especialidades (0.17.0), por rematar:** calzada más estrecha en karting (hoy 14 m fijos), derrape
    controlado en tierra y hielo, sonido de rodadura por firme, neumáticos de clavos o de tierra en el garaje y
    ajustar el agarre con jugadores reales.
11. **Condiciones a la carta (0.18.0; en todos los modos desde la 0.18.1), por rematar:** NOCHE y NIEBLA son sólo
    visuales. Faltan: lluvia y nieve a la carta (cambian el agarre: habría que separar récords), niebla por
    bancos (hoy es uniforme) y que los rivales frenen antes con poca visibilidad.
12. **Aspecto gráfico (0.19.0):** se descartaron las propuestas A/B/C y se mejoró el aspecto «de cine» (limpio de
    día, tinte según la luz, destello anamórfico). Por rematar: probarlo en un móvil real (coste de las cinco
    pasadas del destello en GPU modestas; si pesa, quitar pasadas en `Post.render`), y decidir si el resto de
    calidades (sin posprocesado) necesita un etalonaje equivalente, porque hoy esas mejoras sólo se ven en ALTA.

13. **Vibración (0.19.0):** duraciones e intervalos puestos sin móvil real (el motor de cada móvil responde
    distinto a pulsos de 9-34 ms). Por rematar: probar en dos o tres Android y ajustar `buzz`/`hapticStep`; en iOS
    no hay API web de vibración (haría falta el contenedor nativo de Capacitor con su plugin de hápticos).

14. **Música del menú (0.19.1):** compuesta y medida (niveles, sin saturación), no escuchada en un móvil. Por
    rematar: oírla en el altavoz del teléfono y ajustar mezcla o melodía (`MUSIC` en `js/audio.js`); valorar un
    ajuste de volumen o MÚSICA: SÍ/NO aparte de SONIDO, y música propia para la pantalla de resultados.

## Antes de publicar

- Poner `TEST_UNLOCK` en `false` (`js/config.js`).
- Firmar con una clave propia: el APK actual lleva firma de depuración.
- Revisar los nombres de circuitos (posibles marcas), la ambulancia que recuerda a una película y la
  clasificación por edades por las apuestas simuladas.
- Decidir la vía de ingresos: los pagos reales están desactivados y las vallas sólo cuentan impresiones en local.
- Proyecto iOS (Capacitor): ofrecido, sin empezar.
