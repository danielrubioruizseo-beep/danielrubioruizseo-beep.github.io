#!/usr/bin/env bash
# Compila el APK de Vía Rápida (contenedor Android del juego web de ../via-rapida).
# Sin Gradle: usa directamente las herramientas del SDK de Android.
#
#   BUILD_TOOLS=/ruta/al/sdk/build-tools/35.0.0 ANDROID_JAR=/ruta/al/sdk/platforms/android-35/android.jar ./build.sh
#
# Resultado: build/via-rapida-<versión>-debug.apk (firmado con una clave de pruebas).
set -euo pipefail
cd "$(dirname "$0")"

: "${BUILD_TOOLS:?Indica BUILD_TOOLS (carpeta build-tools del SDK de Android)}"
: "${ANDROID_JAR:?Indica ANDROID_JAR (android.jar de la plataforma)}"
VERSION_NAME="${VERSION_NAME:-0.20.0}"
VERSION_CODE="${VERSION_CODE:-24}"
MIN_SDK=24
TARGET_SDK=35
KEYSTORE="${KEYSTORE:-build/debug.keystore}"
OUT="build/via-rapida-$VERSION_NAME-debug.apk"

rm -rf build/work && mkdir -p build/work/classes build/work/assets/www build/work/dex

# 1. Juego web → assets/www
cp -r ../via-rapida/. build/work/assets/www/
# Fuera lo que la app no usa: la documentación y el service worker (sw.js). Dentro del APK el juego ya está entero en
# local y game.js no lo registra (IN_APP); sólo sirve a la versión web, para instalarla y jugar sin conexión.
rm -f build/work/assets/www/README.md build/work/assets/www/PENDIENTES.md build/work/assets/www/sw.js

# 2. Recursos y manifiesto
"$BUILD_TOOLS/aapt2" compile --dir res -o build/work/res.zip
"$BUILD_TOOLS/aapt2" link -o build/work/base.apk -I "$ANDROID_JAR" --manifest AndroidManifest.xml \
  --min-sdk-version $MIN_SDK --target-sdk-version $TARGET_SDK --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" \
  -A build/work/assets build/work/res.zip

# 3. Código
javac -source 8 -target 8 -Xlint:-options -bootclasspath "$ANDROID_JAR" -d build/work/classes $(find src -name '*.java')
"$BUILD_TOOLS/d8" --release --min-api $MIN_SDK --lib "$ANDROID_JAR" --output build/work/dex $(find build/work/classes -name '*.class')
(cd build/work/dex && zip -q -j ../base.apk classes.dex)

# 4. Alinear y firmar
"$BUILD_TOOLS/zipalign" -f -p 4 build/work/base.apk build/work/aligned.apk
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storepass android -keypass android -alias debug -keyalg RSA -keysize 2048 \
    -validity 10000 -dname "CN=Via Rapida Debug" >/dev/null 2>&1
fi
"$BUILD_TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-pass pass:android --key-pass pass:android --ks-key-alias debug --out "$OUT" build/work/aligned.apk
"$BUILD_TOOLS/apksigner" verify --min-sdk-version $MIN_SDK "$OUT"
rm -f "$OUT.idsig"
echo "APK: $(pwd)/$OUT"
