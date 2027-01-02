"""Verify the exact installed file set, app sandbox, network isolation, engine and signing inputs."""
import base64
import hashlib
import os
from pathlib import Path
import re
import subprocess
import sys
from zipfile import ZipFile

from assets import files

apk = Path(sys.argv[1])
tools = Path(os.environ['TOOLS'])
badge = subprocess.check_output([tools / 'aapt2', 'dump', 'badging', apk], text=True)
for label in ("name='app.fableweave.stories'", "versionCode='1'", "versionName='0.1.0'",
              "application-label:'Emberfall Stories'", "launchable-activity: name='app.fableweave.stories.Main'",
              "minSdkVersion:'28'", "targetSdkVersion:'35'"):
    assert label in badge, label
assert 'uses-permission' not in badge and 'android.permission.' not in badge
assert 'native-code' not in badge and 'service:' not in badge
paths = files()
with ZipFile(apk) as bundle:
    assert bundle.testzip() is None
    assert len(set(bundle.namelist())) == len(bundle.namelist())
    indexed = {name[7:] for name in bundle.namelist() if name.startswith('assets/')}
    assert indexed == set(paths), indexed ^ set(paths)
    for name, src in paths.items():
        data = bundle.read('assets/' + name)
        assert data == src.read_bytes(), name
    dex = bundle.read('classes.dex')
    assert dex.startswith(b'dex\n')
    assert b"connect-src 'none'" in dex and b"script-src 'self' 'wasm-unsafe-eval'" in dex
    assert b'setBlockNetworkLoads' in dex
    for item in (b'addJavascriptInterface', b'EmberNative', b'KeyVault', b'openrouter.ai',
                 b'ForegroundService', b'ReplyService', b'PortraitService', b'android.permission.INTERNET'):
        assert item not in dex, item
    assert not any(name.startswith('lib/') or name.endswith(('.p12', '.jks', '.pem', '.gguf')) for name in bundle.namelist())
    core = bundle.read('assets/ember-core.js')
    binary = base64.b64decode(re.search(rb"export const binary='([^']+)'", core)[1], validate=True)
    assert binary[:8] == b'\x00asm\x01\x00\x00\x00'
    assert hashlib.sha256(binary).hexdigest().encode() == re.search(rb"export const engineDigest='([0-9a-f]+)'", core)[1]
    if len(sys.argv) > 2:
        dest = Path(sys.argv[2])
        dest.mkdir(parents=True, exist_ok=False)
        for name in sorted(indexed):
            out = dest / name
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_bytes(bundle.read('assets/' + name))
print(badge.splitlines()[0])
print(len(paths), 'verified offline assets, no permissions, no bridge, no model or native jobs')
print('SHA256', hashlib.sha256(apk.read_bytes()).hexdigest())
