#!/usr/bin/env bash
# Compile only the town simulation. Keep the Android and browser assets identical.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p ../out/blood
out=$(cd ../out/blood && pwd)
blood check --offline
blood test --offline
blood build ember --release --offline --target wasm32-unknown-unknown --emit cdylib -o "$out/ember.wasm"
node embed.mjs "$out/ember.wasm" ../dist/ember-core.js
