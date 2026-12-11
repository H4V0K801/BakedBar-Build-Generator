#!/usr/bin/env bash
# Builds the signed BakedBar release AAB + universal APK.
# Usage: scripts/build-release.sh   (needs Node, JDK 21, Android SDK with platform 36 / build-tools 36)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
KEYS="${BAKEDBAR_KEYS_DIR:-/workspace/gwsb/keys}"
BUNDLETOOL="${BUNDLETOOL_JAR:-$ROOT/../tools/bundletool-all-1.18.3.jar}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/android-sdk}" ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-$HOME/android-sdk}"
VERSION=420.69.44

cd "$ROOT"
# Rebuild www/ from the original GWBGE source when it's available; otherwise keep the www/ in this project.
if [ -d "${GWBGE_SRC:-/workspace/gwsb/gwbge-apk/src/assets/public}" ]; then
  node scripts/prepare-www.js > /dev/null
else
  echo "GWBGE source not found; using the www/ folder in this project."
fi
# 420.69.41 changes (tip jar, feedback, phone fixes). Safe to run on an already-patched www/.
node scripts/patch-www.js
# 420.69.42 generator and scoring (tags, new engine). Also safe to run on an already-patched www/.
node scripts/patch-generator.js
npx cap sync android
# Capacitor regenerates a Cordova config.xml with <access origin="*"/>; no Cordova plugins are used, so drop it.
cat > android/app/src/main/res/xml/config.xml <<'XML'
<?xml version='1.0' encoding='utf-8'?>
<widget version="1.0.0" xmlns="http://www.w3.org/ns/widgets" xmlns:cdv="http://cordova.apache.org/ns/1.0">
</widget>
XML
# Capacitor writes empty cordova.js / cordova_plugins.js stubs; nothing loads them (no Cordova plugins).
rm -f android/app/src/main/assets/public/cordova.js android/app/src/main/assets/public/cordova_plugins.js

# signing env from KEYSTORE_INFO.txt (never echoed)
PW="$(awk -F': ' '/^Keystore password:/{print $2}' "$KEYS/KEYSTORE_INFO.txt")"
ALIAS="$(awk -F': ' '/^Key alias:/{print $2}' "$KEYS/KEYSTORE_INFO.txt")"
export BAKEDBAR_STORE_FILE="$KEYS/bakedbar-upload.jks" BAKEDBAR_STORE_PASSWORD="$PW" BAKEDBAR_KEY_PASSWORD="$PW" BAKEDBAR_KEY_ALIAS="$ALIAS"

cd android
./gradlew --no-daemon clean bundleRelease
cd ..
mkdir -p release
cp android/app/build/outputs/bundle/release/app-release.aab "release/BakedBar-$VERSION.aab"
cp android/app/build/outputs/mapping/release/mapping.txt "release/BakedBar-$VERSION-mapping.txt"
rm -f release/universal.apks
java -jar "$BUNDLETOOL" build-apks --bundle="release/BakedBar-$VERSION.aab" --output=release/universal.apks --mode=universal \
  --ks="$BAKEDBAR_STORE_FILE" --ks-key-alias="$ALIAS" --ks-pass="pass:$PW" --key-pass="pass:$PW"
rm -rf release/universal && mkdir -p release/universal && (cd release/universal && unzip -q ../universal.apks)
cp release/universal/universal.apk "release/BakedBar-$VERSION-universal.apk"
rm -rf release/universal release/universal.apks
ls -la release
