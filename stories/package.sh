#!/usr/bin/env bash
set -euo pipefail
project=$(cd "$(dirname "$0")/.." && pwd)
cd "$project"
: "${TOOLS:?Set TOOLS to the Emberfall Android toolchain}"
: "${DELIVERY:=$project/out/stories}"
ndk="$TOOLS/android-ndk-r27c/toolchains/llvm/prebuilt/linux-x86_64/bin"
export BLOOD_WASM_LD="$ndk/wasm-ld" BLOOD_CC="$ndk/clang" PATH="$ndk:$PATH"
bash engine/build.sh
# Build in an empty directory. No app.fableweave classes or other assets can carry over.
mkdir -p "$DELIVERY"
out=$(mktemp -d "$DELIVERY/stories-build.XXXXXXXX")
mkdir "$out/classes" "$out/dex" "$out/sign"
python3 -B stories/assets.py "$out/assets"
sdk="$TOOLS/android-35/android.jar"
cp="$sdk:$TOOLS/android-35/core-for-system-modules.jar"
java -jar "$TOOLS/ecj.jar" -1.8 -nowarn -proc:none -bootclasspath "$cp" -d "$out/classes" stories/Main.java
java -jar "$TOOLS/ecj.jar" -1.8 -proc:none -bootclasspath "$cp" -cp "$TOOLS/apksig.jar" -d "$out/sign" android/Sign.java
java -cp "$TOOLS/r8.jar" com.android.tools.r8.D8 --release --min-api 28 --lib "$sdk" --output "$out/dex" "$out"/classes/app/fableweave/stories/*.class
"$TOOLS/aapt2" compile --dir stories/res -o "$out/resources.zip"
"$TOOLS/aapt2" link -o "$out/app.apk" --manifest stories/AndroidManifest.xml -I "$sdk" -A "$out/assets" "$out/resources.zip"
(cd "$out/dex" && zip -q "$out/app.apk" classes.dex)
if [[ ! -s "$TOOLS/test.p12" ]]; then
  echo "Prepare your local Android build identity first (see README)." >&2
  exit 1
fi
if [[ -z "${BUILD_KEYPASS:-}" ]]; then
  BUILD_KEYPASS=$(cat "$TOOLS/build-keypass")
fi
export BUILD_KEYPASS
java -cp "$out/sign:$TOOLS/apksig.jar" Sign "$TOOLS/test.p12" "$out/app.apk" "$out/Emberfall-Stories.apk"
python3 -B stories/verify.py "$out/Emberfall-Stories.apk"
cp "$out/Emberfall-Stories.apk" "$DELIVERY/Emberfall-Stories.apk"
