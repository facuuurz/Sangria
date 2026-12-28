"""Packs sangria.wasm into web/index.html. Run build.sh first."""
import base64, gzip, pathlib, shutil, subprocess
root = pathlib.Path(__file__).resolve().parent.parent
wasm = root / 'sangria.wasm'
opt = shutil.which('wasm-opt')
if opt:
    out = root / 'sangria.min.wasm'
    subprocess.run([opt, wasm, '-Oz', '--all-features', '--converge', '--strip-debug', '--strip-producers', '-o', out], check=True)
    wasm = out
z = gzip.compress(wasm.read_bytes(), 9, mtime=0)
page = (root / 'web/index.src.html').read_text()
page = page.replace('__WASM__', base64.b64encode(z).decode()).replace('__KB__', str(round(len(z) / 1000)))
(root / 'web/index.html').write_text(page)
print('wasm', wasm.stat().st_size, 'gzip', len(z), 'page', len(page.encode()))
