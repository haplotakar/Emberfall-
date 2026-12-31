#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export TOOLS="${TOOLS:-$HOME/.cache/emberfall}"
export DELIVERY="${DELIVERY:-$PWD/out}"
bash android/bootstrap.sh
bash android/native.sh
# The Blood compiler requires an explicit cross linker for both targets.
export ANDROID_NDK_HOME="$TOOLS/android-ndk-r27c"
ndk="$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/linux-x86_64/bin"
export BLOOD_WASM_LD="${BLOOD_WASM_LD:-$ndk/wasm-ld}"
export BLOOD_CC="${BLOOD_CC:-$ndk/clang}"
export PATH="$ndk:$PATH"
bash android/package.sh
python3 test/verify.py "$DELIVERY/Emberfall-Blood.apk" "$TOOLS/qa-blood"
echo "Built $DELIVERY/Emberfall-Blood.apk"
