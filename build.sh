#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_SDK_ROOT:-/tmp/bep-sdk}"
BT="${ANDROID_BUILD_TOOLS:-$SDK/android-15}"
API="${ANDROID_JAR:-$SDK/android-35/android.jar}"
: "${BEP_KEYSTORE:?Set BEP_KEYSTORE to the private signing keystore path}"
: "${BEP_KEY_PASS:?Export BEP_KEY_PASS for signing}"
rm -rf .build/classes .build/dex
mkdir -p .build/{classes,dex} dist
rm -f .build/{unsigned,aligned}.apk dist/Bep-May-ASMR.apk
if command -v javac >/dev/null; then
 javac --release 8 -cp "$API" -d .build/classes java/vn/bepmay/asmr/*.java
else
 java -jar "${ECJ_JAR:-$SDK/ecj.jar}" -source 8 -target 8 -classpath "$API" -d .build/classes java/vn/bepmay/asmr/*.java
fi
"$BT/d8" --lib "$API" --min-api 23 --output .build/dex .build/classes/vn/bepmay/asmr/*.class
"$BT/aapt2" compile --dir res -o .build/res.zip
"$BT/aapt2" link -I "$API" --manifest AndroidManifest.xml -o .build/unsigned.apk .build/res.zip
python3 tools/package_assets.py .build/unsigned.apk --dex .build/dex/classes.dex
"$BT/zipalign" -p -f 4 .build/unsigned.apk .build/aligned.apk
"$BT/apksigner" sign --ks "$BEP_KEYSTORE" --ks-key-alias bep-may --ks-pass env:BEP_KEY_PASS --key-pass env:BEP_KEY_PASS --out dist/Bep-May-ASMR.apk .build/aligned.apk
"$BT/apksigner" verify --verbose --print-certs dist/Bep-May-ASMR.apk
"$BT/zipalign" -c -p 4 dist/Bep-May-ASMR.apk
python3 tools/package_assets.py dist/Bep-May-ASMR.apk
