#!/bin/bash
set -eu
export PATH="$TOOLS/tools/cmake/data/bin:$TOOLS/tools/bin:$PATH"
cmake -S "$(dirname "$0")" -B "$TOOLS/artbuild" -G Ninja -DANDROID_PLATFORM=android-28 -DANDROID_ABI=arm64-v8a -DANDROID_STL=c++_static -DANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON -DCMAKE_BUILD_TYPE=Release -DCMAKE_TOOLCHAIN_FILE="$TOOLS/android-ndk-r27c/build/cmake/android.toolchain.cmake" -DSD_ROOT="$TOOLS/stable_diffusion_cpp_python-0.4.7/vendor/stable-diffusion.cpp" -DGGML_CPU_ARM_ARCH=armv8-a+dotprod
cmake --build "$TOOLS/artbuild" --target "${1:-fableart}" -j3

