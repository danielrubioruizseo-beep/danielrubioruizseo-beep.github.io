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
