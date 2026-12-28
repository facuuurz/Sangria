# SANGRÍA

Un shooter estilo 1992 escrito en [Blood](https://blood-lang.org) y compilado a WebAssembly.
El mismo juego corre también en JavaScript: con `B` cambiás de lenguaje en plena partida y con "Comparar" los medís en tu máquina.
Motor, dibujos, niveles, sonidos y música salen del código: no hay imágenes ni audios.

A 1992-style shooter written in Blood and compiled to WebAssembly.
The same game also runs in JavaScript: `B` swaps the language mid-game and "Compare" benchmarks both on your machine.
Engine, art, levels, sounds and music all come from code: there are no image or audio files.

## Jugar / Play

Abrí `web/index.html` en el navegador. / Open `web/index.html` in a browser.

WASD, mouse, `1` y `2` botellas, `M` mapa, `P` pausa.

## Compilar / Build

Necesita Blood 0.0.25, Clang, `wasm-ld` y Python 3. `wasm-opt` es opcional (achica el módulo).

```sh
python3 tools/maps.py    # solo si cambiás los niveles
blood check && blood test --release
python3 tools/tojs.py    # traduce src/*.blood a js/sangria.js y escribe el puente de estado
./build.sh
node tools/same.js       # juega lo mismo en los dos lenguajes y compara números y píxeles
python3 tools/page.py    # arma web/index.html
```

| Archivo | Qué hace |
|---|---|
| `src/canvas.blood`, `textures.blood`, `sprites.blood` | Dibujan paredes, vampiros, objetos y armas |
| `src/world.blood`, `play.blood` | Estado, luces, niveles, enemigos y disparos |
| `src/render.blood`, `hud.blood` | Vista 3D (raycasting), interfaz y pantallas |
| `src/audio.blood` | Efectos y música |
| `src/bot.blood`, `sangria_tests.blood` | Un bot que termina el juego para probarlo |
| `src/state.blood`, `js/state.js` | Pasan la partida de un lenguaje al otro |
| `js/sangria.js` | La versión en JavaScript, traducida línea por línea por `tools/tojs.py` |
| `tools/maps.py` | Los tres niveles, con chequeo de que se pueden terminar |
