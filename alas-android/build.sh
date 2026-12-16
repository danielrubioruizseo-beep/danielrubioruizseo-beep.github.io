#!/usr/bin/env bash
# Empaqueta ../alas-de-bretana como APK de Android (un WebView a pantalla completa). Sin Gradle.
#
#   BT=<build-tools/35.x> PLATFORM=<platforms/android-35> KEYSTORE=<almacén.jks> ./build.sh
#
# Necesita JDK 11 o superior, python3, zip y conexión (descarga las fuentes una vez por compilación).
# El almacén de claves NO se guarda en el repositorio. Para pruebas vale uno de depuración:
#   keytool -genkeypair -keystore debug.keystore -storepass android -keypass android -alias androiddebugkey \
#     -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
# Android solo deja actualizar una app instalada si el APK nuevo va firmado con la misma clave.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; GAME="$HERE/../alas-de-bretana"
BT="${BT:?falta BT: ruta a las build-tools de Android}"
JAR="${PLATFORM:?falta PLATFORM: ruta a platforms/android-35}/android.jar"
KS="${KEYSTORE:?falta KEYSTORE: almacén de claves para firmar}"
KS_PASS="${KS_PASS:-android}"; KS_ALIAS="${KS_ALIAS:-androiddebugkey}"
OUT="${OUT:-$HERE/build}"; VER_CODE="${VER_CODE:-2}"; VER_NAME="${VER_NAME:-0.2}"

rm -rf "$OUT"; mkdir -p "$OUT/assets/www/js" "$OUT/gen" "$OUT/classes" "$OUT/dex"
cp "$GAME"/js/*.js "$OUT/assets/www/js/"
python3 "$HERE/prepare.py" "$GAME/index.html" "$OUT/assets/www"

"$BT/aapt2" compile --dir "$HERE/res" -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/unsigned.apk" -I "$JAR" --manifest "$HERE/AndroidManifest.xml" -A "$OUT/assets" --java "$OUT/gen" \
  --min-sdk-version 24 --target-sdk-version 35 --version-code "$VER_CODE" --version-name "$VER_NAME" "$OUT/res.zip"
javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath "$JAR" -d "$OUT/classes" $(find "$HERE/src" "$OUT/gen" -name '*.java')
"$BT/d8" --release --lib "$JAR" --min-api 24 --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')
(cd "$OUT/dex" && zip -q -j ../unsigned.apk classes.dex)
"$BT/zipalign" -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
"$BT/apksigner" sign --ks "$KS" --ks-pass "pass:$KS_PASS" --ks-key-alias "$KS_ALIAS" --out "$OUT/alas-de-bretana.apk" "$OUT/aligned.apk"
"$BT/apksigner" verify "$OUT/alas-de-bretana.apk"
echo "APK: $OUT/alas-de-bretana.apk"
