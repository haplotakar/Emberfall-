#!/bin/bash
set -euo pipefail
project=$(cd "$(dirname "$0")/.." && pwd)
# Official APKs always include a freshly compiled, tested town engine.
ndk="$TOOLS/android-ndk-r27c/toolchains/llvm/prebuilt/linux-x86_64/bin"
export BLOOD_WASM_LD="${BLOOD_WASM_LD:-$ndk/wasm-ld}"
export BLOOD_CC="${BLOOD_CC:-$ndk/clang}"
export PATH="$ndk:$PATH"
bash "$project/engine/build.sh"
cd "$TOOLS"
sdk="$TOOLS/android-35/android.jar"
cp="$sdk:$TOOLS/android-35/core-for-system-modules.jar"
out="$TOOLS/apk"
mkdir -p "$out" "$out/classes" "$out/sign" "$out/dex" "$out/lib/arm64-v8a"
if [ ! -f "$out/sign/Sign.class" ] || [ "$project/android/Sign.java" -nt "$out/sign/Sign.class" ]; then
  java -jar ecj.jar -1.8 -proc:none -bootclasspath "$cp" -cp apksig.jar -d "$out/sign" "$project/android/Sign.java"
fi
if [ ! -f "$out/dex/classes.dex" ] || [ "$project/android/Main.java" -nt "$out/dex/classes.dex" ] || [ "$project/android/BackupFile.java" -nt "$out/dex/classes.dex" ] || [ "$project/android/KeyVault.java" -nt "$out/dex/classes.dex" ] || [ "$project/android/Recall.java" -nt "$out/dex/classes.dex" ] || [ "$project/android/ReplyService.java" -nt "$out/dex/classes.dex" ] || [ "$project/android/Models.java" -nt "$out/dex/classes.dex" ] || [ "$project/android/PortraitService.java" -nt "$out/dex/classes.dex" ];then
  java -jar ecj.jar -1.8 -nowarn -proc:none -bootclasspath "$cp" -d "$out/classes" "$project/android/Main.java" "$project/android/BackupFile.java" "$project/android/KeyVault.java" "$project/android/Models.java" "$project/android/Recall.java" "$project/android/ReplyService.java" "$project/android/PortraitService.java"
  java -cp r8.jar com.android.tools.r8.D8 --release --min-api 28 --lib "$sdk" --output "$out/dex" "$out"/classes/app/fableweave/*.class
fi
if [ -z "${BUILD_KEYPASS:-}" ]; then
  if [ ! -s "$TOOLS/build-keypass" ]; then
    if [ -f "$TOOLS/test.p12" ]; then
      echo "Set BUILD_KEYPASS to use your existing signing key." >&2
      exit 1
    fi
    (umask 077; openssl rand -hex 28 > "$TOOLS/build-keypass")
  fi
  BUILD_KEYPASS=$(cat "$TOOLS/build-keypass")
fi
export BUILD_KEYPASS
if [ ! -e "$TOOLS/test.p12" ]; then
  keytool -genkeypair -keystore "$TOOLS/test.p12" -storepass:env BUILD_KEYPASS -keypass:env BUILD_KEYPASS -alias fableweave -dname "CN=Fableweave Local Test, O=Fableweave" -keyalg RSA -keysize 3072 -validity 3650 -storetype PKCS12
fi
if [ "$#" -gt 0 ];then exit 0;fi
cd "$out"
strip="$TOOLS/android-ndk-r27c/toolchains/llvm/prebuilt/linux-x86_64/bin/llvm-strip"
"$strip" --strip-unneeded -o lib/arm64-v8a/libember.so "$TOOLS/build/libember.so"
"$TOOLS/aapt2" compile --dir "$project/android/res" -o "$out/resources.zip"
"$TOOLS/aapt2" link -o "$out/app-raw.apk" --manifest "$project/android/AndroidManifest.xml" -I "$sdk" -A "$project/dist" "$out/resources.zip"
cp dex/classes.dex .
zip -q app-raw.apk classes.dex lib/arm64-v8a/libember.so
java -cp "$out/sign:$TOOLS/apksig.jar" Sign "$TOOLS/test.p12" "$out/app-raw.apk" "$out/Emberfall.apk"
"$TOOLS/aapt2" dump badging "$out/Emberfall.apk" | sed -n '1,18p'
unzip -tq "$out/Emberfall.apk"
mkdir -p "${DELIVERY:-$project/out}"
cp "$out/Emberfall.apk" "${DELIVERY:-$project/out}/Emberfall.apk"

