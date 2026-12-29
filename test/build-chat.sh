#!/bin/bash
set -eu
export PATH="$TOOLS/tools/cmake/data/bin:$TOOLS/tools/bin:$PATH"
cmake -S "$(dirname "$0")/../android" -B "$TOOLS/hostchat" -G Ninja -DCMAKE_BUILD_TYPE=Release -DCMAKE_CXX_FLAGS="-march=native" -DCMAKE_C_FLAGS="-march=native" -DLLAMA_ROOT="$TOOLS/llama_cpp_python-0.3.16/vendor/llama.cpp"
cmake --build "$TOOLS/hostchat" --target ember -j1
