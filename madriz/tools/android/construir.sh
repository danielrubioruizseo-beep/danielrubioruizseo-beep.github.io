#!/usr/bin/env bash
# Genera el APK de pruebas de Madriz Gamberro sin Android Studio ni SDK oficial.
# Necesita: Java 17 o superior (javac, keytool), python3, curl, unzip y Linux de 64 bits.
# Las herramientas (aapt2, dx, apksig y las clases de Android) se bajan una vez de Maven Central a .cache/.
# Resultado: salida/madriz-gamberro-pruebas.apk
set -euo pipefail
cd "$(dirname "$0")"
JUEGO=../..; C=.cache; O=salida; T=$O/tmp
MVN=https://repo1.maven.org/maven2
MIN=24; OBJ=34
CODIGO=$(git rev-list --count HEAD 2>/dev/null || date +%y%j%H)
NOMBRE="0.$CODIGO-pruebas"

baja() { [ -s "$C/$1" ] || { echo "bajando $1"; curl -fsSL --retry 3 -o "$C/$1.tmp" "$2"; mv "$C/$1.tmp" "$C/$1"; }; }
mkdir -p "$C"; rm -rf "$T"; mkdir -p "$T/clases" "$T/firma" "$T/assets/madriz"
baja apktool-lib.jar "$MVN/org/apktool/apktool-lib/3.0.3/apktool-lib-3.0.3.jar"
baja dx.jar "$MVN/com/jakewharton/android/repackaged/dalvik-dx/16.0.1/dalvik-dx-16.0.1.jar"
baja apksig.jar "$MVN/com/android/tools/build/apksig/2.3.0/apksig-2.3.0.jar"
baja android.jar "$MVN/org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar"
[ -x "$C/aapt2" ] || { unzip -o -q -j "$C/apktool-lib.jar" prebuilt/linux/aapt2 prebuilt/android-framework.jar -d "$C"; chmod +x "$C/aapt2"; }

# Clave de pruebas (no vale para publicar en una tienda). Mientras sea la misma, cada APK nuevo se instala
# encima del anterior y conserva la partida.
[ -f pruebas.keystore ] || keytool -genkeypair -keystore pruebas.keystore -storetype PKCS12 -storepass android -alias pruebas \
  -keyalg RSA -keysize 2048 -validity 10950 -dname "CN=Madriz Gamberro (pruebas)" >/dev/null

# 1. El juego, tal cual, dentro de assets/madriz
cp "$JUEGO/index.html" "$T/assets/madriz/"; cp -r "$JUEGO/js" "$JUEGO/datos" "$T/assets/madriz/"
python3 herramientas/fuentes.py "$C/fuentes" "$T/assets/madriz"

# 2. Código: Java -> clases -> classes.dex
javac -nowarn --release 8 -cp "$C/android.jar" -d "$T/clases" $(find src -name '*.java') 2>&1 | grep -v "^warning: \[options\]\|^[0-9]* warnings\?$\|^Picked up\|^Note:" || true
java -cp "$C/dx.jar" com.android.dx.command.Main --dex --min-sdk-version=$MIN --output="$T/classes.dex" "$T/clases" 2>&1 | grep -v "^Picked up" || true
[ -s "$T/classes.dex" ] || { echo "ERROR: no se ha generado classes.dex"; exit 1; }

# 3. Recursos y manifiesto
"$C/aapt2" compile --dir res -o "$T/res.zip"
"$C/aapt2" link -o "$T/base.apk" -I "$C/android-framework.jar" --manifest AndroidManifest.xml -A "$T/assets" \
  --min-sdk-version $MIN --target-sdk-version $OBJ --version-code "$CODIGO" --version-name "$NOMBRE" "$T/res.zip"

# 4. Empaquetado alineado y firma
python3 herramientas/empaqueta.py "$T/base.apk" "$T/classes.dex" "$T/alineado.apk"
javac -nowarn -cp "$C/apksig.jar" -d "$T/firma" herramientas/Firma.java 2>&1 | grep -v "^Picked up\|^Note:" || true
java --add-exports java.base/sun.security.x509=ALL-UNNAMED -cp "$C/apksig.jar:$T/firma" Firma pruebas.keystore android pruebas "$T/alineado.apk" "$O/madriz-gamberro-pruebas.apk" $MIN 2>&1 | grep -v "^Picked up"
python3 herramientas/empaqueta.py --comprueba "$O/madriz-gamberro-pruebas.apk"
"$C/aapt2" dump badging "$O/madriz-gamberro-pruebas.apk" | grep -E "^package|^sdkVersion|^targetSdkVersion|^application-label:|^launchable-activity" || true
rm -rf "$T"
ls -la "$O/madriz-gamberro-pruebas.apk"
