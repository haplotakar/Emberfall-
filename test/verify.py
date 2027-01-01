"""Confirm that the signed Android package contains the complete release."""
from pathlib import Path
from zipfile import ZipFile
import struct,hashlib,sys,subprocess,os,re,base64
src=Path(__file__).resolve().parent.parent
apk=Path(sys.argv[1]).resolve()
assets=src/'dist'
sdk=Path(os.environ['TOOLS'])
badge=subprocess.check_output([str(sdk/'aapt2'),'dump','badging',apk],text=True)
for required in ("application-label:'Emberfall'","name='app.fableweave'","versionName='0.3.39'","versionCode='43'","native-code: 'arm64-v8a'","launchable-activity: name='app.fableweave.Main'","minSdkVersion:'28'","targetSdkVersion:'35'","android.permission.FOREGROUND_SERVICE_SPECIAL_USE"):assert required in badge,required
for permission in ('READ_CONTACTS','WRITE_CONTACTS','READ_SMS','SEND_SMS','RECEIVE_SMS','RECORD_AUDIO','CALL_PHONE','READ_PHONE_STATE','READ_CALL_LOG','WRITE_CALL_LOG'):
 assert 'android.permission.'+permission not in badge,permission
print(badge.splitlines()[0])
with apk.open('rb') as stream,ZipFile(apk) as bundle:
 assert bundle.testzip() is None
 names=bundle.namelist()
 assert len(names)==len(set(names))
 assert not any(name.endswith(('.p12','.gguf','.safetensors','.jks','.pem')) for name in names)
 expected={str(p.relative_to(assets)) for p in assets.rglob('*') if p.is_file()}
 actual={name[7:] for name in names if name.startswith('assets/')}
 assert actual==expected,actual^expected
 for key in expected:assert bundle.read('assets/'+key)==(assets/key).read_bytes(),key
 core=bundle.read('assets/ember-core.js')
 binary=base64.b64decode(re.search(rb"export const binary='([^']+)'",core)[1],validate=True)
 assert binary[:8]==b'\x00asm\x01\x00\x00\x00' and b'ember_town' in binary
 assert hashlib.sha256(binary).hexdigest().encode()==re.search(rb"export const engineDigest='([0-9a-f]+)'",core)[1]
 assert 'blood-notices.md' in actual
 dex=bundle.read('classes.dex')
 assert b"script-src 'self' 'wasm-unsafe-eval'" in dex and b"'unsafe-eval'" not in dex
 for token in [b'BackupFile',b'beginSave',b'savePart',b'finishSave',b'cancelSave',b'EmberNative',b'hasApiKey',b'forgetApiKey',b'saveApiKey',b'AndroidKeyStore',b'https://openrouter.ai/api/v1/images',b'input_references',b'ReplyService',b'readReply',b'startReply',b'startAlternateReply',b'openrouter2',b'PortraitService',b'newPicture',b'listPictures',b'readPicture',b'Emberfall']:assert token in dex,token
 r=bundle.getinfo('resources.arsc');stream.seek(r.header_offset+26)
 assert not r.compress_type and (r.header_offset+30+sum(struct.unpack('<HH',stream.read(4))))%4==0
 assert [n for n in names if n.endswith('.so')]==['lib/arm64-v8a/libember.so']
 for token in [b'fableart',b'MeinaPastel',b'hasArt',b'drawPortrait']:assert token not in dex,token
 for token in [b'9:16',b'wardrobe',b'aspectRatio',b'openai/gpt-image-2',b'oldImageBytes',b'clearOldImageDownload']:assert token in dex,token
 for name,symbols in [('libember.so',['localReply','stopLocal','releaseLocal'])]:
  lib=bundle.read('lib/arm64-v8a/'+name)
  assert lib[:6]==b'\x7fELF\x02\x01' and struct.unpack_from('<H',lib,18)[0]==183
  offset=struct.unpack_from('<Q',lib,32)[0]
  stride,num=struct.unpack_from('<HH',lib,54)
  for i in range(num):
   header=struct.unpack_from('<IIQQQQQQ',lib,offset+i*stride)
   if header[0]==1:assert header[7]>=16384,name
  for sym in symbols:assert ('Java_app_fableweave_Main_'+sym).encode() in lib,sym
 if len(sys.argv)>2:
  for path in actual:
   dest=Path(sys.argv[2])/path
   dest.parent.mkdir(parents=True,exist_ok=True)
   dest.write_bytes(bundle.read('assets/'+path))
print(len(expected),'assets match source, Android resource alignment, DEX, JNI and 16 KB ARM64 pages verified')
print('Size',apk.stat().st_size)
print('SHA256',hashlib.sha256(apk.read_bytes()).hexdigest())
