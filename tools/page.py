"""Packs sangria.wasm into web/index.html. Run build.sh first."""
import base64, gzip, json, pathlib, shutil, subprocess
root = pathlib.Path(__file__).resolve().parent.parent
wasm = root / 'sangria.wasm'
opt = shutil.which('wasm-opt')
if opt:
    out = root / 'sangria.min.wasm'
    subprocess.run([opt, wasm, '-Oz', '--all-features', '--converge', '--strip-debug', '--strip-producers', '-o', out], check=True)
    wasm = out
z = gzip.compress(wasm.read_bytes(), 9, mtime=0)
page = (root / 'web/index.src.html').read_text()
js, bridge = (root / 'js/sangria.js').read_text(), (root / 'js/state.js').read_text()
code = lambda t: sum(1 for l in t.splitlines() if l.strip() and not l.strip().startswith('//'))
# The bridge between both versions, the entry points, the bot and the tests are left out of the line count.
blood = '\n'.join((root / f'src/{f}.blood').read_text() for f in ['util', 'canvas', 'textures', 'sprites', 'maps', 'world', 'play', 'render', 'hud', 'audio'])
fact = {'jk': round(len(gzip.compress(js.encode(), 9)) / 1000, 1), 'bk': round(len(z) / 1000, 1), 'jl': code(js), 'bl': code(blood)}
for k, v in {'__WASM__': base64.b64encode(z).decode(), '__FACT__': json.dumps(fact), '__JS__': js + bridge}.items():
    page = page.replace(k, v)
(root / 'web/index.html').write_text(page)
print(fact, 'wasm', wasm.stat().st_size, 'gzip', len(z), 'page', len(page.encode()))
