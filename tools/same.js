// Plays the same input in both languages and compares every number and every pixel. node tools/same.js [file.wasm]
const fs = require('fs'), vm = require('vm'), dir = __dirname + '/../';
globalThis.fs = fs; globalThis.dir = dir;
vm.runInThisContext(['sangria', 'state'].map((f) => fs.readFileSync(dir + 'js/' + f + '.js', 'utf8')).join('\n').replace("'use strict';", ''));
vm.runInThisContext(`(async () => {
  const e = (await WebAssembly.instantiate(fs.readFileSync(process.argv[2] || dir + 'sangria.wasm'), {})).instance.exports; e.__wasm_call_ctors?.();
  const N = 90000, h = e.sg_open(7, 0), op = e.blood_alloc(256000, 16) >>> 0, sp = e.blood_alloc(N * 4, 16) >>> 0, js = Game.create(7);
  const S = () => new Float32Array(e.memory.buffer, sp, N), O = () => new Uint32Array(e.memory.buffer, op, 64000);
  const out = new Uint32Array(64000), mine = new Float32Array(N); let r = 99; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  let nums = 0, bad = 0, px = 0, off = 0, near = 0, seen = {}, sounds = 0, ns = 0, badFrames = 0, art = [0, 0];
  // Art first: painted by each language on its own.
  let turn = 0;
  for (let f = 0; f < 5400; f++) {
    const n = e.sg_state(h, 0, sp, N); loadGame(js, S());
    if (f % 1800 === 5) { js.level = f / 1800 | 0; js.diff = 0; js.enter(js.level); saveGame(js, S()); e.sg_state(h, 1, sp, N); }
    if (f % 1800 > 5 && f % 60 === 0 && js.hp > 0 && f % 1800 < 1500) { js.hp = 100; js.ammo = 60; js.mag = f % 120 === 0; js.key = true; saveGame(js, S()); e.sg_state(h, 1, sp, N); }
    if (f % 40 === 0) turn = (rnd() - 0.5) * 0.09;
    const keys = (f % 90 < 70 ? 1 : 2) | (f % 200 > 150 ? 4 : 0) | (f % 14 < 7 ? 64 : 0) | (f % 700 < 60 ? 512 : 0) | (f % 300 < 4 ? 256 : 0) | (js.state !== 1 && f % 100 === 0 ? 1024 : 0);
    const a = [keys, 0, 0, Math.fround(turn), Math.fround(1 / 60)];
    const ev = e.sg_frame(h, ...a, op, 64000) >>> 0;
    js.ev = 0; js.step(new Input(...a)); js.draw(out); sounds += js.ev !== ev; ns++;
    seen[js.state] = (seen[js.state] || 0) + 1;
    const m = e.sg_state(h, 0, sp, N), k = saveGame(js, mine), s = S(); let b = 0;
    if (m !== k) { b++; if (badFrames < 5) console.log('frame', f, 'length', m, k); }
    else for (let i = 0; i < m; i++) { nums++; if (Math.abs(s[i] - mine[i]) > 2e-3 * Math.max(1, Math.abs(s[i]))) { b++; if (badFrames < 5 && b < 4) console.log('frame', f, 'number', i, s[i], mine[i]); } }
    if (b) { badFrames++; bad += b; }
    const o = O(); for (let i = 0; i < 64000; i++) { px++; if (o[i] !== out[i]) { off++; const d = Math.max(...[0, 8, 16].map((q) => Math.abs((o[i] >>> q & 255) - (out[i] >>> q & 255)))); if (d > 16) near++; } }
  }
  console.log('frames', ns, 'by state', JSON.stringify(seen), '| numbers', nums, 'differ', bad, 'in', badFrames, 'frames | sounds differ', sounds);
  console.log('pixels', px, 'identical', (100 - off / px * 100).toFixed(3) + '%', 'clearly different', (near / px * 100).toFixed(4) + '%');
  const best = (f, k = 7) => { let b = 1e9; for (let i = 0; i < k; i++) { const t = performance.now(); f(); b = Math.min(b, performance.now() - t); } return b; };
  js.level = 1; js.enter(1); saveGame(js, mine); const F = 240;
  const J = () => { loadGame(js, mine); for (let i = 0; i < F; i++) { js.ev = 0; js.step(new Input(i % 14 < 7 ? 65 : 1, 0, 0, 0.012, 1 / 60)); js.draw(out); } };
  const B = () => { S().set(mine); e.sg_state(h, 1, sp, N); for (let i = 0; i < F; i++) e.sg_frame(h, i % 14 < 7 ? 65 : 1, 0, 0, 0.012, 1 / 60, op, 64000); };
  console.log('one frame, µs: js', (best(J) / F * 1000).toFixed(0), 'blood', (best(B) / F * 1000).toFixed(0));
  console.log('all the art, ms: js', best(() => { make_textures(); make_sprites(); make_guns(); }).toFixed(1), 'blood', best(() => e.sg_art(5)).toFixed(1));
  const au = new Float32Array(360000), ap = e.blood_alloc(1440000, 16) >>> 0;
  console.log('music, ms: js', best(() => tune(au), 4).toFixed(0), 'blood', best(() => e.sg_sound(100, ap, 360000), 4).toFixed(0));
})();`);
