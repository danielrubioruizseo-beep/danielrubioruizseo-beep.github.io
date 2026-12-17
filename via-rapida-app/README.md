# Vía Rápida · app Android

Contenedor Android del juego web de `../via-rapida/`: una única pantalla con un WebView que sirve el
juego desde los ficheros del propio APK (no necesita conexión), a pantalla completa, bloqueado en
horizontal y sin apagar la pantalla. No usa Gradle ni dependencias: sólo las herramientas del SDK de Android.

## Compilar

Hace falta JDK 17 o superior y el SDK de Android (`build-tools` y una plataforma, p. ej. 35):

```bash
BUILD_TOOLS=$ANDROID_HOME/build-tools/35.0.0 \
ANDROID_JAR=$ANDROID_HOME/platforms/android-35/android.jar \
./build.sh
```

Genera `build/via-rapida-<versión>-debug.apk`. La carpeta `build/` no se sube al repositorio.
`VERSION_NAME` y `VERSION_CODE` se pueden pasar como variables de entorno.

## Instalar en el móvil

1. Pasar el APK al teléfono y abrirlo.
2. Android pedirá permitir «instalar aplicaciones desconocidas» para la app desde la que se abre (Archivos, Chrome…).
3. Play Protect puede avisar de que no reconoce al desarrollador: es lo normal en un APK de pruebas.

## A tener en cuenta

- Es una **versión de pruebas**: va firmada con una clave generada por `build.sh` (`build/debug.keystore`).
  Un APK compilado con otra clave no se instala encima del anterior; hay que desinstalar primero
  (se pierde el progreso guardado).
- Para publicar en Google Play hace falta una clave de firma propia, formato AAB y las compras integradas
  de Google Play si se venden monedas.
- El progreso de la app y el de la versión web son independientes.
- Cualquier cambio en `../via-rapida/` exige recompilar para que llegue a la app.

| Archivo | Qué es |
|---|---|
| `AndroidManifest.xml` | Permisos, orientación horizontal y actividad principal. |
| `src/…/MainActivity.java` | WebView, servidor de ficheros local, pantalla completa, botón atrás. |
| `res/` | Nombre de la app e icono. |
| `build.sh` | Compilación, alineado y firma. |

## Datos del juego en Excel

`docs/via-rapida-datos-0.19.1.xlsx` reúne los 85 vehículos con sus parámetros, los modos de juego y sus reglas,
los 20 circuitos de autor, los 39 países con sus 156 ciudades, los 19 torneos y las constantes del juego. Sale del
propio código, no se escribe a mano:

```sh
cd tools/datos
VR_LANG=es node extract.mjs /tmp/datos.json
python3 build_xlsx.py /tmp/datos.json ../../docs/via-rapida-datos-X.Y.Z.xlsx X.Y.Z
```

Precio, puntuación y prestaciones con mejoras son fórmulas sobre la hoja «Reglas»; `build_xlsx.py` se detiene si
la puntuación o el precio calculados no coinciden con los del juego. Necesita `openpyxl`. Las fórmulas no llevan
valores guardados hasta que el archivo se abre en Excel o LibreOffice (o se recalcula con LibreOffice sin interfaz).
