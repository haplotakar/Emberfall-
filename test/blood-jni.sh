#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
root=$(pwd)
out="$root/out/blood"
test -s "$out/host.so"
dest="$out/jni"
mkdir -p "$dest"
# The NDK header uses the same primitive types and JNI method table on Linux.
# For the test only, provide the Android annotation without requiring a device.
mkdir -p "$dest/android/webkit"
printf '%s\n' 'package android.webkit; public @interface JavascriptInterface {}' > "$dest/android/webkit/JavascriptInterface.java"
cp "$ANDROID_NDK_HOME/toolchains/llvm/prebuilt/linux-x86_64/sysroot/usr/include/jni.h" "$dest/"
cc -std=c11 -O2 -Wall -Werror -fPIC -shared -I"$out" -I"$dest" \
   -Wl,-z,defs -o "$dest/libbloodbridge.so" android/blood-bridge.c "$out/host.so"
java -jar "$TOOLS/ecj.jar" -17 -proc:none -d "$dest" "$dest/android/webkit/JavascriptInterface.java" android/BloodEngine.java test/BloodBridgeTest.java
node test/blood-packets.mjs | java -Xcheck:jni -Djava.library.path="$dest" -classpath "$dest" app.fableweave.BloodBridgeTest
