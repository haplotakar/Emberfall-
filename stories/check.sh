#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${APK_ASSETS:?Extract the signed Stories APK with stories/verify.py first}"
: "${CAPTURES:?Specify a local screenshot folder}"
mkdir -p "$CAPTURES"
bash -n stories/package.sh
bash -n stories/check.sh
node --check stories/start.js
node --check stories/offline.cjs
python3 -B - <<'PY'
from pathlib import Path
from xml.etree import ElementTree
import os
import subprocess
for path in Path("stories").rglob("*.xml"):
    ElementTree.parse(path)
for path in Path("stories").glob("*.py"):
    compile(path.read_text(),str(path),"exec")
for path in Path(os.environ["APK_ASSETS"]).glob("*.js"):
    subprocess.run(["node","--check",str(path)],check=True)
PY
node test/anime.test.mjs
node test/stories.test.mjs
node test/atlas.test.mjs
node stories/offline.cjs
