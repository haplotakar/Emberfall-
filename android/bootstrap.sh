#!/usr/bin/env bash
# Fetch the Linux build dependencies outside the checkout. No model or user data.
set -euo pipefail
base="$(cd "$(dirname "$0")" && pwd)"
: "${TOOLS:=$HOME/.cache/emberfall}"
if [[ "$TOOLS" != /* ]]; then echo "TOOLS must be an absolute path" >&2; exit 2; fi
for c in python3 curl openssl keytool java sha256sum tar unzip zip; do
  command -v "$c" >/dev/null || { echo "Missing $c" >&2; exit 2; }
done
mkdir -p "$TOOLS"
cd "$TOOLS"
verify() {
  local want
  want="$(awk -v file="$1" '$2==file {print $1}' "$base/dependencies.sha256")"
  [[ -n "$want" ]] && printf '%s  %s\n' "$want" "$2" | sha256sum -c - >/dev/null
}
get() {
  if [[ -s "$1" ]] && verify "$1" "$1"; then printf 'Verified %s\n' "$1"; return; fi
  echo "Fetching $1"
  curl --fail --location --retry 3 --proto '=https' --proto-redir '=https' -o "$1.part" "$2"
  verify "$1" "$1.part" || { echo "Unexpected digest for $1" >&2; exit 1; }
  mv "$1.part" "$1"
}
google=https://dl.google.com/dl/android/maven2/com/android/tools
get aapt2.jar "$google/build/aapt2/8.5.2-11315950/aapt2-8.5.2-11315950-linux.jar"
get apksig.jar "$google/build/apksig/8.5.2/apksig-8.5.2.jar"
get r8.jar "$google/r8/8.5.35/r8-8.5.35.jar"
get ecj.jar https://repo.maven.apache.org/maven2/org/eclipse/jdt/ecj/3.39.0/ecj-3.39.0.jar
get api.zip https://dl.google.com/android/repository/platform-35_r02.zip
get ndk.zip https://dl.google.com/android/repository/android-ndk-r27c-linux.zip
get llama.tgz https://files.pythonhosted.org/packages/source/l/llama-cpp-python/llama_cpp_python-0.3.16.tar.gz
get sd.tgz https://files.pythonhosted.org/packages/b1/06/300aba9ac36e2166fbe45b4a29039a76f725ef08796f5472caf3e8c4e08d/stable_diffusion_cpp_python-0.4.7.tar.gz
if [[ ! -x tools/cmake/data/bin/cmake || ! -x tools/bin/ninja ]]; then
  python3 -m pip install --target "$TOOLS/tools" cmake==3.31.6 ninja==1.11.1.4
fi
if [[ ! -x aapt2 ]]; then unzip -p aapt2.jar aapt2 >aapt2; chmod 755 aapt2; fi
if [[ ! -f android-35/android.jar || ! -f android-35/core-for-system-modules.jar ]]; then
  unzip -oq api.zip android-35/android.jar android-35/core-for-system-modules.jar
fi
if [[ ! -e android-ndk-r27c/build/cmake/android.toolchain.cmake ]]; then unzip -oq ndk.zip; fi
if [[ ! -f llama_cpp_python-0.3.16/vendor/llama.cpp/CMakeLists.txt ]]; then tar -xzf llama.tgz; fi
if [[ ! -f stable_diffusion_cpp_python-0.4.7/vendor/stable-diffusion.cpp/CMakeLists.txt ]]; then tar -xzf sd.tgz; fi
test -x android-ndk-r27c/toolchains/llvm/prebuilt/linux-x86_64/bin/llvm-strip
test -f llama_cpp_python-0.3.16/vendor/llama.cpp/CMakeLists.txt
test -f stable_diffusion_cpp_python-0.4.7/vendor/stable-diffusion.cpp/CMakeLists.txt
echo "Toolchain ready in $TOOLS"
