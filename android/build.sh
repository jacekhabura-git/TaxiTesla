#!/bin/sh
# Buduje android/build/taxi-tesla.apk bez Gradle.
# Potrzebne: JDK, aapt, dalvik-exchange, zipalign, apksigner (pakiety Ubuntu) i android.jar w wersji API 34.
# Klucz podpisu zostaje poza repozytorium: KEYSTORE=/sciezka/klucz.jks KEYPASS=... ANDROID_JAR=... android/build.sh
set -e
cd "$(dirname "$0")"
: "${KEYSTORE:?podaj KEYSTORE}" "${KEYPASS:?podaj KEYPASS}" "${ANDROID_JAR:?podaj ANDROID_JAR}"
export KEYPASS
rm -rf build && mkdir -p build/classes build/assets/www
cp -r ../index.html ../style.css ../js ../vendor ../fonts build/assets/www/
javac --release 8 -Xlint:-options -cp "$ANDROID_JAR" -d build/classes $(find src -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output=build/classes.dex build/classes
aapt package -f -M AndroidManifest.xml -S res -A build/assets -I "$ANDROID_JAR" -F build/raw.apk
(cd build && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 build/raw.apk build/aligned.apk
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --min-sdk-version 26 --out build/taxi-tesla.apk build/aligned.apk
apksigner verify --verbose build/taxi-tesla.apk
