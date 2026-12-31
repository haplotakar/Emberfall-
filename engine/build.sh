#!/usr/bin/env bash
# Build the same pure Blood package for WebView and the native Android library.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p ../out/blood
out=$(cd ../out/blood && pwd)
blood check --offline
blood test --offline
blood build ember --release --offline --target wasm32-unknown-unknown --emit cdylib -o "$out/ember.wasm"
node embed.mjs "$out/ember.wasm" ../dist/ember-core.js
case "${1:-web}" in
  web) ;;
  native|android)
    blood build ember --release --offline --emit cdylib --emit-header "$out/host.h" -o "$out/host.so"
    if [ "$1" = android ];then
      blood build ember --release --offline --target android-arm64 --emit cdylib --emit-header "$out/sim.h" -o "$out/libembersim.so"
    fi ;;
  *) echo 'Use web, native or android' >&2;exit 2 ;;
esac
