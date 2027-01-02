"""Fail closed when a new dependency is introduced into the offline reader."""
from pathlib import Path
import re
import sys

here = Path(__file__).resolve().parent
dist = here.parent / 'dist'
modules = set("""
agenda anime-adventure anime-cast anime-game anime-genres anime-life anime-places
anime-store anime-stories anime-voices atlas atlas-art city-profile degrees ember-core expression
locality name-data names places population regions scenery school snapshot
stories-card stories-creator stories-play stories-ui town-blood town-engine town-format ui
""".split())


def files():
    paths = {name: here / name for name in ('index.html', 'start.js', 'mark.svg')}
    names = [name + '.js' for name in modules] + ['stories.css', 'atlas.css', 'blood-notices.md']
    names += ['fonts/' + name for name in (
        'dm-sans.woff2', 'dm-sans-LICENSE.txt', 'lora.woff2', 'lora-it.woff2', 'lora-LICENSE.txt')]
    names += ['art/' + name + '.webp' for name in ('stories', 'places-anime', 'classmates', 'young-party')]
    pictures = sorted(dist.glob('art/bg-*.webp'))
    if len(pictures) != 256:
        raise ValueError('Review the scenery library before packaging.')
    names.extend('art/' + p.name for p in pictures)
    paths.update({name: dist / name for name in names})
    for name, path in paths.items():
        if not path.is_file() or path.is_symlink():
            raise ValueError(name)
        if name.endswith('.js'):
            text = path.read_text()
            for dep in re.findall(r"""(?:\bimport\s*\{[^}]*\}\s*from\s*|\bimport\s*(?:\(\s*)?|\bexport\s*\{[^}]*\}\s*from\s*)['"]([^'"]+)['"]""", text):
                if not dep.startswith('./') or dep[2:] not in paths:
                    raise ValueError(name + ' imports ' + dep)
            if re.search(r'\b(?:fetch|WebSocket|XMLHttpRequest|sendBeacon|openRouter|EmberNative)\b', text, re.I):
                raise ValueError('Unexpected online or bridge API in ' + name)
    return paths


if __name__ == '__main__':
    target = Path(sys.argv[1])
    target.mkdir(parents=True, exist_ok=False)
    for name, path in files().items():
        out = target / name
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(path.read_bytes())
    print('Offline files staged.')
