#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export TOOLS="${TOOLS:-$HOME/.cache/emberfall}"
export DELIVERY="${DELIVERY:-$PWD/out}"
bash android/bootstrap.sh
bash android/native.sh
bash android/image/native.sh
bash android/package.sh
python3 test/verify.py "$DELIVERY/Emberfall.apk" "$TOOLS/qa"
echo "Built $DELIVERY/Emberfall.apk"
