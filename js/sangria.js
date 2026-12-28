// SANGRÍA in JavaScript: the same game as src/*.blood, translated line by line by tools/tojs.py. Do not edit by hand.
'use strict';
const UTF8 = new TextEncoder(), KNOWN = new Map();
// The lettering walks over UTF-8 bytes, as the Blood version does.
function bytes(s) {
  let b = KNOWN.get(s);
  if (!b) { if (KNOWN.size > 500) KNOWN.clear(); KNOWN.set(s, b = UTF8.encode(s)); }
  return b;
}

// ---- util ----
// Packs a colour the way a canvas ImageData stores it (R in the low byte).
function rgb(r, g, b) {
  const rr = clampi(r, 0, 255);
  const gg = clampi(g, 0, 255);
  const bb = clampi(b, 0, 255);
  return (0xff000000 | bb << 16 | gg << 8 | rr) >>> 0;
}
// 0xRRGGBB as written in a style sheet.
function hex(c) {
  return (0xff000000 | (c & 0xff) << 16 | c & 0xff00 | c >>> 16 & 0xff) >>> 0;
}
// Multiplies a colour by `f`, keeping it opaque.
function shade(c, f) {
  return rgb((c & 0xff) * f | 0, (c >>> 8 & 0xff) * f | 0, (c >>> 16 & 0xff) * f | 0);
}
function mix(a, b, t) {
  const s = 1 - t;
  return rgb((a & 0xff) * s + (b & 0xff) * t | 0, (a >>> 8 & 0xff) * s + (b >>> 8 & 0xff) * t | 0, (a >>> 16 & 0xff) * s + (b >>> 16 & 0xff) * t | 0);
}
function hash2(x, y) {
  let h = ((Math.imul(x, 374761393) >>> 0) + (Math.imul(y, 668265263) >>> 0) >>> 0) + 0x9e3779b9 >>> 0;
  h = Math.imul((h ^ h >>> 15) >>> 0, 0x85ebca6b) >>> 0;
  h = Math.imul((h ^ h >>> 13) >>> 0, 0xc2b2ae35) >>> 0;
  return (h ^ h >>> 16) >>> 0;
}
// Hash as a number in 0..1.
function hf(x, y) {
  return (hash2(x, y) & 0xffff) / 65535;
}
function xorshift(s) {
  let x = s;
  x = (x ^ x << 13) >>> 0;
  x = (x ^ x >>> 17) >>> 0;
  return (x ^ x << 5) >>> 0;
}
function fmin(a, b) {
  return a < b ? a : b;
}
function fmax(a, b) {
  return a > b ? a : b;
}
function clampf(x, lo, hi) {
  return fmin(fmax(x, lo), hi);
}
function clampi(x, lo, hi) {
  return x < lo ? lo : x > hi ? hi : x;
}

// ---- canvas ----
// Snaps a light level to five steps with a 2x2 checker between them.
function step_light(l, x, y) {
  const d = (x + y) % 2 === 0 ? 0.3 : 0.7;
  return 0.42 + Math.floor(clampf(l, 0, 1) * 5 + d) * 0.15;
}

// ---- textures ----
const T_STONE = 0;
const T_RACK = 1;
const T_WOOD = 2;
const T_CASK = 3;
const T_BLOODY = 4;
const T_DOOR = 5;
const T_GOLD = 6;
const T_EXIT = 7;
const T_CRACK = 8;
const T_FLOOR = 9;
const T_CEIL = 10;
const TEX_N = 11;
function brick(x, y, cool) {
  const row = y / 16 | 0;
  const xx = (x + row % 2 * 16) % 64;
  const col = xx / 32 | 0;
  const bx = xx % 32;
  const by = y % 16;
  const n = hf(x, y) * 0.16 + hf(x / 3 | 0, (y / 2 | 0) + 90) * 0.14;
  if (bx < 2 || by < 2) return shade(hex(0x2a2430), 0.75 + n);
  const tone = 0.72 + hf(col + 7, row + 31) * 0.3 + n;
  const edge = (bx === 2 || by === 2) ? 1.28 : (bx === 31 || by === 15) ? 0.66 : 1;
  return shade(cool ? hex(0x77707f) : hex(0x7d5f58), tone * edge);
}
function plank(x, y, base) {
  const p = x / 16 | 0;
  const bx = x % 16;
  const wave = Math.sin(y * 0.22 + hf(p, 5) * 9) * 1.6;
  const g = hf((bx + wave | 0) + p * 40, y / 9 | 0) * 0.26;
  const e = bx === 0 ? 0.35 : bx === 1 ? 1.2 : bx === 15 ? 0.7 : 1;
  return shade(base, (0.78 + g + hf(p, 77) * 0.2) * e);
}
function drip(x, y, base) {
  const len = hf(x / 3 | 0, 11) * hf(x / 3 | 0, 12) * 70;
  const yy = y;
  if (yy < len) {
    const f = x % 3 === 0 ? 1.25 : 0.85;
    return mix(base, shade(hex(0x8e0f1c), f), yy > len - 3 ? 1 : 0.86);
  }
  return base;
}
function rack(x, y) {
  const bx = x % 16;
  const by = y % 16;
  if (bx < 2 || by < 2) {
    const e = (bx === 0 || by === 0) ? 0.6 : 1.1;
    return shade(hex(0x7a4a26), e * (0.8 + hf(x, y) * 0.3));
  }
  const k = hf((x / 16 | 0) + 3, (y / 16 | 0) + 5);
  const u = (bx - 8.5) / 6.2;
  const v = (by - 8.5) / 6.2;
  const d = u * u + v * v;
  if (k < 0.16 || d > 1) return shade(hex(0x1a0f12), 0.7 + hf(x, y) * 0.4);
  const glass = k < 0.5 ? hex(0x7c1830) : k < 0.8 ? hex(0x2f5a35) : hex(0xb08a35);
  if (d < 0.2) return shade(glass, 0.55);
  const l = 0.75 - (u + v) * 0.42;
  if (u < -0.2 && v < -0.2 && d > 0.35 && d < 0.6) return shade(glass, 2.1);
  return shade(glass, l);
}
function cask(x, y) {
  const u = x - 31.5;
  const v = y - 30.5;
  const d = Math.sqrt(u * u + v * v);
  if (d > 30) {
    if (y > 53) return plank(y, x, hex(0x5a3319));
    return shade(brick(x, y, false), 0.45);
  }
  if (d > 26.5) return shade(hex(0x6d6a74), 1.15 - (u + v) / 90 - hf(x, y) * 0.2);
  if (d > 25) return hex(0x1c0f0a);
  const wood = plank((y + 5) % 64, x, hex(0xa0642f));
  if (x > 28 && x < 35 && y > 42 && y < 48) return shade(hex(0xc9a14a), 1.2 - (x - 28) * 0.1);
  if (x > 29 && x < 33 && y >= 48) return hex(0xa01022);
  return shade(wood, 1.05 - (u + v) / 130);
}
function door(x, y, gold) {
  if (x < 3 || x > 60 || y < 3) return shade(hex(0x3a2016), 0.8 + hf(x, y) * 0.3);
  const band = y > 9 && y < 17 || y > 46 && y < 54;
  if (band) {
    const rivet = x % 12 > 4 && x % 12 < 8 && (y > 11 && y < 15 || y > 48 && y < 52);
    const m = gold ? hex(0xc79a2e) : hex(0x5c5b68);
    return shade(m, rivet ? 1.4 : (y === 10 || y === 47) ? 1.25 : 0.85 + hf(x, y) * 0.12);
  }
  const u = x - 50;
  const v = y - 32;
  const d = u * u + v * v;
  if (d < 30 && d > 11) return gold ? hex(0xffd95a) : hex(0xa9a7b5);
  if (gold && x > 25 && x < 39 && y > 23 && y < 42) {
    if (x > 30 && x < 34 && y > 28 && y < 38) return hex(0x140a08);
    return shade(hex(0xe0b23c), 1.2 - (y - 23) * 0.03);
  }
  return plank(x, y, hex(0x8a4a24));
}
function exit_tex(x, y) {
  const u = (x - 31.5) / 24;
  const inside = Math.abs(u) < 1 && (y > 26 || u * u + (y - 26) / 20 * ((y - 26) / 20) < 1);
  if (!inside) return brick(x, y, true);
  const s = (63 - y) / 7 | 0;
  const b = 0.45 + s * 0.17 - Math.abs(u) * 0.25;
  const lip = (63 - y) % 7 === 6 ? 1.35 : 1;
  return shade(hex(0x9fe0a8), b * lip);
}
function crack(x, y) {
  const b = brick(x, y, true);
  const cx = 30 + Math.sin(y * 0.35) * 5 + (hf(y / 4 | 0, 3) - 0.5) * 9;
  const d = Math.abs(x - cx);
  if (y > 8 && y < 58 && d < 1.3) return hex(0x120c14);
  if (y > 8 && y < 58 && d < 2.4) return shade(b, 1.4);
  return b;
}
function floor_tex(x, y) {
  const row = y / 16 | 0;
  const xx = (x + row % 2 * 8) % 64;
  const bx = xx % 16;
  const by = y % 16;
  const n = hf(x, y) * 0.2 + hf(x / 4 | 0, (y / 4 | 0) + 50) * 0.16;
  if (bx < 1 || by < 1) return shade(hex(0x241a1c), 0.8 + n);
  const e = (bx === 1 || by === 1) ? 1.2 : (bx === 15 || by === 15) ? 0.75 : 1;
  return shade(hex(0x6a5450), (0.62 + n + hf((xx / 16 | 0) + 9, row) * 0.26) * e);
}
function ceil_tex(x, y) {
  if (y % 32 < 9) {
    const e = y % 32 === 0 ? 0.4 : y % 32 === 8 ? 1.25 : 0.9;
    return shade(plank(y % 32, x, hex(0x55331f)), e);
  }
  return shade(hex(0x3f3238), 0.6 + hf(x, y) * 0.2 + hf(x / 5 | 0, y / 5 | 0) * 0.2);
}
function texel(t, x, y) {
  if (t === T_STONE) return brick(x, y, true);
  if (t === T_RACK) return rack(x, y);
  if (t === T_WOOD) {
    if (y < 5 || y > 36 && y < 41 || y > 58) return shade(hex(0x6e3c1e), (y === 0 || y === 37 || y === 59) ? 1.35 : 0.8 + hf(x / 5 | 0, y) * 0.2);
    return y < 37 ? shade(hex(0x5e1a2a), 0.8 + hf(x, y) * 0.14 + (((x + y) % 16 < 2 || (x + 64 - y) % 16 < 2) ? 0.4 : 0)) : plank(x, y, hex(0x7d4422));
  }
  if (t === T_CASK) return cask(x, y);
  if (t === T_BLOODY) return drip(x, y, brick(x, y, false));
  if (t === T_DOOR) return door(x, y, false);
  if (t === T_GOLD) return door(x, y, true);
  if (t === T_EXIT) return exit_tex(x, y);
  if (t === T_CRACK) return crack(x, y);
  if (t === T_FLOOR) return floor_tex(x, y);
  return ceil_tex(x, y);
}
function make_textures() {
  const v = [];
  for (let t = 0; t < TEX_N; t++) {
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        v.push(texel(t, x, y));
      }
    }
  }
  return v;
}

// ---- sprites ----
// Four creatures of six poses each come first: walk A, walk B, attack, pain, falling, ashes.
const S_CORKS = 24;
const S_JUG = 25;
const S_GARLIC = 26;
const S_KEY = 27;
const S_MAGNUM = 28;
const S_VINTAGE = 29;
const S_BARREL = 30;
const S_LAMP = 31;
const S_BOLT = 32;
const S_BOOM = 34;
const SPR_N = 37;
const PALE = 0xffb9cfd8;
const INK = 0xff140812;
function fangs(c, x, y, w) {
  c.disc(x, y, w, w * 0.55, hex(0x3a0610));
  c.tri(x - w * 0.6, y - 1, x - w * 0.15, y - 1, x - w * 0.4, y + 2.5, hex(0xffffff));
  c.tri(x + w * 0.15, y - 1, x + w * 0.6, y - 1, x + w * 0.4, y + 2.5, hex(0xffffff));
}
function eyes(c, x, y, gap) {
  c.disc(x - gap, y, 2, 1.4, hex(0x4a0a18));
  c.disc(x + gap, y, 2, 1.4, hex(0x4a0a18));
  c.disc(x - gap, y, 1.1, 1, hex(0xff3b2a));
  c.disc(x + gap, y, 1.1, 1, hex(0xff3b2a));
}
function ashes(c, cloth, w) {
  c.ell(32, 60, w, 4.5, cloth);
  c.ell(30, 57, w * 0.6, 4, hex(0x9a8f98));
  c.ell(38, 59, w * 0.4, 3, hex(0x7d727c));
  c.ell(24, 59.5, 3.5, 3, PALE);
  c.put(23, 59, INK);
  c.put(25, 59, INK);
}
// The waiter: tail coat, burgundy vest, and a glass he should not be throwing.
function waiter(c, pose) {
  if (pose === 5) {
    ashes(c, hex(0x2c1424), 17);
    return;
  }
  const drop = pose === 4 ? 15 : 0;
  const lean = pose === 3 ? 4 : 0;
  const s = pose === 0 ? 3 : pose === 1 ? -3 : 0;
  const foot = 62;
  const top = 22 + (drop | 0);
  c.trap(top, 21 + lean, 43 + lean, 60, 12 - s, 52 - s, hex(0x3b1530));
  c.trap(top + 4, 24 + lean, 40 + lean, 58, 17 - s, 47 - s, hex(0xa3182c));
  if (pose !== 4) {
    c.limb(28, 44, 27 - s * 0.5, 58 + s * 0.4, 3.2, hex(0x2a2433));
    c.limb(36, 44, 37 - s * 0.5, 58 - s * 0.4, 3.2, hex(0x2a2433));
    c.ell(26 - s * 0.5, foot - 1.5, 4.5, 2.4, hex(0x3d3340));
    c.ell(38 - s * 0.5, foot - 1.5, 4.5, 2.4, hex(0x3d3340));
  }
  c.trap(top, 24 + lean, 40 + lean, top + 24, 25, 39, hex(0x7e1c34));
  c.tri(27 + lean, top, 37 + lean, top, 32, top + 14, hex(0xf0e6ea));
  c.tri(28 + lean, top + 1, 28 + lean, top + 6, 32 + lean, top + 3.5, INK);
  c.tri(36 + lean, top + 1, 36 + lean, top + 6, 32 + lean, top + 3.5, INK);
  c.put(32, top + 17, hex(0xffd95a));
  c.put(32, top + 21, hex(0xffd95a));
  const hx = 32 + lean * 1.6;
  const hy = 14 + drop;
  c.tri(23 + lean, top + 2, 17 + lean, hy - 3, 29 + lean, top + 2, hex(0xc02338));
  c.tri(41 + lean, top + 2, 47 + lean, hy - 3, 35 + lean, top + 2, hex(0x8c1527));
  c.tri(hx - 6, hy, hx - 12, hy - 4, hx - 6, hy + 4, PALE);
  c.tri(hx + 6, hy, hx + 12, hy - 4, hx + 6, hy + 4, shade(PALE, 0.7));
  c.ell(hx, hy, 7.5, 9, PALE);
  c.ell(hx, hy - 6.5, 7.8, 4.2, hex(0x2c2238));
  c.tri(hx - 4, hy - 4.5, hx + 4, hy - 4.5, hx, hy + 0.5, hex(0x1c1426));
  eyes(c, hx, hy + 1, 3.2);
  fangs(c, hx, hy + 5.5, (pose === 2 || pose === 3) ? 3.6 : 2.6);
  if (pose === 2) {
    c.limb(41, 26, 51, 13, 3, hex(0x33203a));
    c.ell(52, 11, 2.8, 2.8, PALE);
    c.ell(54, 6, 5, 5, hex(0xe02338));
    c.disc(52.5, 4.5, 1.5, 1.5, hex(0xffb0a0));
    c.limb(23, 26, 13, 34, 3, hex(0x33203a));
    c.ell(12, 35, 2.8, 2.8, PALE);
  } else if (pose === 3) {
    c.limb(24, 27, 14, 18, 3, hex(0x33203a));
    c.limb(42, 27, 52, 20, 3, hex(0x33203a));
    c.ell(13, 16, 2.8, 2.8, PALE);
    c.ell(53, 18, 2.8, 2.8, PALE);
    c.disc(33, 34, 4, 5, hex(0xd01226));
  } else {
    c.limb(23, 26 + drop, 18, 40 + drop, 3, hex(0x33203a));
    c.ell(18, 42 + drop, 2.8, 2.8, PALE);
    c.limb(41, 26 + drop, 47, 35 + drop, 3, hex(0x33203a));
    c.ell(48, 34 + drop, 2.8, 2.8, PALE);
    if (pose !== 4) {
      c.rect(48, 28, 1, 6, hex(0xdfe8f0));
      c.ell(48.5, 25, 3.6, 4.2, hex(0xc21c32));
      c.disc(47.2, 23.5, 1, 1.4, hex(0xffc2b8));
    }
  }
}
function bat(c, pose) {
  const fur = hex(0x6b3f7d);
  const skin = hex(0x96405c);
  if (pose === 5) {
    c.ell(32, 60.5, 13, 3.2, fur);
    c.ell(26, 58.5, 4, 3, skin);
    return;
  }
  const y = pose === 4 ? 48 : 30;
  const up = (pose === 0 || pose === 2) ? -13 : 9;
  for (let i = 0; i < 2; i++) {
    const d = i === 0 ? -1 : 1;
    const k = i === 0 ? skin : shade(skin, 0.72);
    c.tri(32 + d * 5, y - 3, 32 + d * 17, y + up, 32 + d * 15, y + 9 + up * 0.3, k);
    c.tri(32 + d * 17, y + up, 32 + d * 30, y + up * 0.5 + 2, 32 + d * 24, y + 12 + up * 0.4, shade(k, 0.85));
    c.tri(32 + d * 17, y + up, 32 + d * 24, y + 12 + up * 0.4, 32 + d * 13, y + 7, k);
    c.limb(32 + d * 5, y - 3, 32 + d * 17, y + up, 1.3, fur);
    c.limb(32 + d * 17, y + up, 32 + d * 30, y + up * 0.5 + 2, 1.1, fur);
    c.tri(32 + d * 2, y - 6, 32 + d * 8, y - 5, 32 + d * 7, y - 15, fur);
  }
  c.ell(32, y + 2, 8, 9.5, fur);
  eyes(c, 32, y - 1, 3.2);
  fangs(c, 32, y + 5, pose === 2 ? 4.6 : 3.2);
  if (pose === 3 || pose === 4) {
    c.disc(35, y + 3, 3, 3, hex(0xe01428));
  }
}
// The cooper: he wears his work.
function cooper(c, pose) {
  const wood = hex(0xa5672f);
  if (pose === 5) {
    ashes(c, wood, 21);
    c.rect(12, 53, 26, 3, hex(0x6d6a74));
    c.limb(42, 58, 54, 54, 2, wood);
    return;
  }
  const drop = pose === 4 ? 12 : 0;
  const s = pose === 0 ? 2.5 : pose === 1 ? -2.5 : 0;
  if (pose !== 4) {
    c.limb(25, 50, 24, 59 + s * 0.4, 4, hex(0x43384c));
    c.limb(39, 50, 40, 59 - s * 0.4, 4, hex(0x43384c));
    c.ell(23, 61, 5.5, 2.6, hex(0x2c222c));
    c.ell(41, 61, 5.5, 2.6, hex(0x2c222c));
  }
  c.ell(32, 12 + drop, 8.5, 9, PALE);
  c.tri(24, 12 + drop, 17, 8 + drop, 24, 16 + drop, PALE);
  c.tri(40, 12 + drop, 47, 8 + drop, 40, 16 + drop, shade(PALE, 0.7));
  eyes(c, 32, 11 + drop, 3.6);
  fangs(c, 32, 18 + drop, 4);
  c.limb(26, 15.5 + drop, 21, 20 + drop, 1.6, hex(0x5a3020));
  c.limb(38, 15.5 + drop, 43, 20 + drop, 1.6, hex(0x5a3020));
  const y0 = 22 + (drop | 0);
  for (let y = y0; y < 54; y++) {
    const t = (y - y0) / (54 - y0) * 2 - 1;
    const w = 19 - t * t * 5;
    for (let x = 32 - w | 0, xEnd = 32 + w | 0; x < xEnd; x++) {
      const u = (x - 32) / w;
      const stave = ((u * 4 + 8) * 8 | 0) % 8 === 0;
      const hoop = (y - y0) % 14 > 3 && (y - y0) % 14 < 7;
      const l = 1.12 - Math.abs(u + 0.3) * 0.62 + hf(x, y / 5 | 0) * 0.12;
      c.put(x, y, shade(hoop ? hex(0x7d7a86) : wood, (stave && !hoop) ? l * 0.55 : l));
    }
  }
  if (pose === 3) {
    c.disc(30, 38, 5, 5, hex(0xd01226));
  }
  const raise = pose === 2 ? -20 : 0;
  c.limb(14, 28 + drop, 9, 40 + drop, 4.2, PALE);
  c.limb(50, 28 + drop, 55, 39 + drop + raise, 4.2, shade(PALE, 0.86));
  c.limb(55, 42 + drop + raise, 57, 27 + drop + raise, 1.6, hex(0x6a3d1c));
  c.rect(49, 19 + drop + raise | 0, 14, 9, hex(0x8b8896));
  c.rect(49, 19 + drop + raise | 0, 14, 2, hex(0xc9c7d4));
}
// The Count: silver hair, gold trim, bottomless goblet.
function count(c, pose) {
  if (pose === 5) {
    ashes(c, hex(0x5a1650), 24);
    c.ell(44, 57, 4, 4, hex(0xe0b23c));
    return;
  }
  const drop = pose === 4 ? 14 : 0;
  const s = pose === 0 ? 2 : pose === 1 ? -2 : 0;
  const top = 21 + (drop | 0);
  c.trap(top, 17, 47, 63, 5 + s, 59 + s, hex(0x4a1a5c));
  c.trap(top + 3, 21, 43, 62, 13 + s, 51 + s, hex(0xb01830));
  c.trap(top + 1, 23, 41, 60, 22, 42, hex(0x35243f));
  c.rect(31, top + 6, 2, 34 - (drop | 0), hex(0xe0b23c));
  c.tri(26, top, 38, top, 32, top + 15, hex(0xf4ecf0));
  c.ell(32, top + 6, 2.6, 2.6, hex(0xff2b3c));
  const hy = 13 + drop;
  c.tri(20, top + 3, 10, hy - 7, 29, top + 2, hex(0xd02a40));
  c.tri(44, top + 3, 54, hy - 7, 35, top + 2, hex(0x931a2e));
  c.limb(25, hy - 3, 22, hy + 12, 3.2, hex(0xcfcfe0));
  c.limb(39, hy - 3, 42, hy + 12, 3.2, hex(0xa5a5bb));
  c.ell(32, hy, 7.5, 9.5, PALE);
  c.ell(32, hy - 6.5, 8.4, 4.4, hex(0xdcdcec));
  c.tri(28, hy - 4, 36, hy - 4, 32, hy + 0.5, hex(0xc4c4d8));
  eyes(c, 32, hy + 1, 3.3);
  fangs(c, 32, hy + 6, pose === 2 ? 4.2 : 3.2);
  const arm = hex(0x3c1f4c);
  if (pose === 2 || pose === 3) {
    c.limb(20, 26, 8, 14, 3.4, arm);
    c.limb(44, 26, 56, 14, 3.4, arm);
    c.ell(7, 12, 3.2, 3.2, PALE);
    c.ell(57, 12, 3.2, 3.2, PALE);
    if (pose === 2) {
      c.ell(7, 6, 5, 5, hex(0xff3040));
      c.ell(57, 6, 5, 5, hex(0xff3040));
    } else {
      c.disc(32, 36, 5, 5, hex(0xe01428));
    }
  } else {
    c.limb(20, 26 + drop, 15, 40 + drop, 3.4, arm);
    c.ell(15, 42 + drop, 3, 3, PALE);
    c.limb(44, 26 + drop, 51, 33 + drop, 3.4, arm);
    c.ell(52, 32 + drop, 3, 3, PALE);
    c.rect(51, 25 + (drop | 0), 3, 6, hex(0xe0b23c));
    c.ell(52.5, 21 + drop, 5, 5, hex(0xe8bc48));
    c.disc(52.5, 18.5 + drop, 4, 1.6, hex(0xb0142a));
  }
}
function bottle(c, cx, foot, k, glass, foil, label) {
  const y = foot - 20 * k | 0;
  c.trap(y, cx - 5 * k, cx + 5 * k, foot | 0, cx - 5 * k, cx + 5 * k, glass);
  c.ell(cx, foot - 20 * k, 5 * k, 4.5 * k, glass);
  c.trap(foot - 34 * k | 0, cx - 1.8 * k, cx + 1.8 * k, foot - 21 * k | 0, cx - 2.2 * k, cx + 2.4 * k, foil);
  c.trap(foot - 15 * k | 0, cx - 5 * k, cx + 5 * k, foot - 5 * k | 0, cx - 5 * k, cx + 5 * k, label);
}
function item(c, s) {
  if (s === S_CORKS) {
    for (let i = 0; i < 7; i++) {
      const x = 18 + i * 9 % 28;
      const y = 60 - (i / 3 | 0) * 5;
      c.limb(x, y, x + 5, y - 2, 3, hex(0xd8a86a));
      c.ell(x + 6, y - 2.2, 2.4, 2.8, hex(0xf0cf9a));
    }
  } else if (s === S_JUG) {
    c.limb(45, 38, 52, 44, 1.8, hex(0xcfe4ea));
    c.limb(52, 44, 46, 55, 1.8, hex(0xcfe4ea));
    c.trap(32, 20, 44, 62, 17, 47, hex(0xc8dfe6));
    c.trap(39, 21, 43, 60, 19, 45, hex(0xc41a34));
    c.ell(28, 42, 5, 5, hex(0xff9a2e));
    c.disc(28, 42, 3, 3, hex(0xffc766));
    c.ell(38, 48, 4, 4, hex(0xff9a2e));
    c.ell(29, 53, 3, 3, hex(0x9ad25a));
    c.rect(22, 34, 2, 24, hex(0xf4fbff));
  } else if (s === S_GARLIC) {
    c.ell(26, 56, 6, 6.5, hex(0xe9dfe6));
    c.ell(38, 56, 6, 6.5, hex(0xd8cbd6));
    c.ell(32, 55, 7, 7.5, hex(0xfff6fa));
    c.limb(32, 49, 34, 42, 1.5, hex(0xb9c48a));
    c.limb(32, 50, 32, 61, 0.7, hex(0xc9a9c4));
  } else if (s === S_KEY) {
    c.ell(32, 44, 8, 8, hex(0xffd045));
    c.disc(32, 44, 4, 4, 0);
    c.limb(32, 52, 32, 62, 1.8, hex(0xffd045));
    c.rect(34, 55, 5, 2, hex(0xffd045));
    c.rect(34, 60, 6, 2, hex(0xe0aa2c));
  } else if (s === S_MAGNUM) {
    bottle(c, 32, 62, 1.6, hex(0x2c3a2c), hex(0xf0c040), hex(0xf4e6c0));
    c.rect(28, 47, 8, 2, hex(0xa01022));
  } else if (s === S_VINTAGE) {
    bottle(c, 32, 62, 1.05, hex(0x9a1c3c), hex(0xffe07a), hex(0xffd95a));
    c.put(27, 44, hex(0xffffff));
  } else if (s === S_BARREL) {
    for (let y = 22; y < 63; y++) {
      const t = (y - 42) / 20;
      const w = 16 - t * t * 4;
      for (let x = 32 - w | 0, xEnd = 32 + w | 0; x < xEnd; x++) {
        const u = (x - 32) / w;
        const hoop = y > 26 && y < 30 || y > 54 && y < 58;
        const l = 1.15 - Math.abs(u + 0.3) * 0.7 + hf(x / 5 | 0, y / 7 | 0) * 0.16;
        c.put(x, y, shade(hoop ? hex(0x77747f) : hex(0x9c3a2a), l));
      }
    }
    c.disc(32, 22, 12, 3, hex(0x5a2018));
    c.tri(32, 35, 24, 49, 40, 49, hex(0xffd045));
    c.rect(31, 39, 2, 5, INK);
    c.rect(31, 46, 2, 2, INK);
  } else if (s === S_LAMP) {
    c.rect(31, 0, 2, 9, hex(0x4a4652));
    c.tri(32, 6, 23, 14, 41, 14, hex(0x6a6674));
    c.ell(32, 19, 7, 7, hex(0xffd98a));
    c.disc(32, 19.5, 3.6, 4.5, hex(0xfffbe0));
    c.rect(25, 25, 14, 2, hex(0x5a5664));
  } else if (s < S_BOOM) {
    const r = s === S_BOLT ? 11 : 9;
    c.disc(32, 32, r + 4, r + 3, hex(0x7a0a1c));
    c.disc(32, 32, r, r, hex(0xe01c34));
    c.disc(30, 30, r * 0.55, r * 0.55, hex(0xff8a6a));
    c.disc(29, 29, r * 0.25, r * 0.25, hex(0xfff0d0));
    for (let i = 0; i < 5; i++) {
      c.disc(14 + hf(i, s) * 36, 14 + hf(i, 9 + s) * 36, 1.8, 1.8, hex(0xc01428));
    }
  } else {
    const k = s - S_BOOM;
    for (let i = 0; i < 26; i++) {
      const a = hf(i, 3) * 6.283;
      const d = hf(i, 4) * (10 + k * 8);
      const r = 4 + hf(i, 5) * (9 - k * 2.5);
      const col = i % 3 === 0 ? hex(0xffe9a0) : i % 3 === 1 ? hex(0xff7a2a) : hex(0xc01a30);
      c.disc(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, r, r, shade(col, 1 - k * 0.18));
    }
  }
}
function make_sprites() {
  const v = [];
  for (let s = 0; s < SPR_N; s++) {
    const c = Cv.create(64, 64);
    if (s < 6) {
      waiter(c, s);
    } else if (s < 12) {
      bat(c, s - 6);
    } else if (s < 18) {
      cooper(c, s - 12);
    } else if (s < 24) {
      count(c, s - 18);
    } else {
      item(c, s);
    }
    if (s < S_BOLT) {
      c.rim(INK);
    }
    for (let i = 0; i < 4096; i++) {
      v.push(c.px[i]);
    }
  }
  return v;
}
const GUN_W = 144;
const GUN_H = 112;
function fingers(c, x, y, d) {
  const skin = hex(0xd99a72);
  c.limb(x + d * 20, y + 46, x + d * 4, y + 12, 12, hex(0x6d2436));
  c.ell(x, y + 6, 13, 12, skin);
  for (let i = 0; i < 4; i++) {
    c.limb(x + d * 4, y - 4 + i * 6, x - d * 11, y - 6 + i * 6, 3.6, skin);
  }
}
// First person bottle. `big` is the magnum; `fire` adds the foam.
function gun(big, fire) {
  const c = Cv.create(GUN_W, GUN_H);
  const glass = big ? hex(0x24382a) : hex(0x2f6b3c);
  const foil = big ? hex(0xb01c34) : hex(0xe8bc48);
  const k = big ? 1.42 : 1;
  const cx = 72;
  const neck = big ? 26 : 36;
  const kick = fire ? 6 : 0;
  fingers(c, cx + 19 * k, 82 + kick, 1);
  if (big) {
    fingers(c, cx - 21 * k, 92, -1);
  }
  c.trap(neck + 26 + kick, cx - 7 * k, cx + 7 * k, neck + 48 + kick, cx - 21 * k, cx + 21 * k, glass);
  c.trap(neck + 48 + kick, cx - 21 * k, cx + 21 * k, 112, cx - 25 * k, cx + 25 * k, glass);
  c.trap(neck + 3 + kick, cx - 5.5 * k, cx + 5.5 * k, neck + 28 + kick, cx - 7 * k, cx + 7 * k, foil);
  c.trap(neck + kick, cx - 6.5 * k, cx + 6.5 * k, neck + 5 + kick, cx - 6.5 * k, cx + 6.5 * k, shade(foil, 1.2));
  c.trap(neck + 58 + kick, cx - 22.5 * k, cx + 22.5 * k, 108, cx - 24.5 * k, cx + 24.5 * k, hex(0xf2e4c4));
  c.rect(cx - 16 * k | 0, neck + 62 + kick, 32 * k | 0, 2, hex(0x8e0f1c));
  c.ell(cx, neck + 72 + kick, 6 * k, 5 * k, hex(0xb0162c));
  for (let y = neck + 50 + kick; y < 108; y++) {
    c.put(cx - 17 * k | 0, y, hex(0xd8f0d0));
  }
  if (!fire) {
    c.ell(cx, neck - 1, 5 * k, 4.6 * k, hex(0xd9a868));
    c.disc(cx, neck - 3, 4 * k, 2 * k, hex(0xf2d3a0));
  }
  const left = cx + 8 * k | 0;
  for (let i = 0; i < 4; i++) {
    c.limb(cx + 21 * k, 79 + kick + i * 6.5, left, 77 + kick + i * 6.5, 3.4, hex(0xe0a57e));
  }
  c.rim(INK);
  if (fire) {
    for (let i = 0, iEnd = big ? 30 : 16; i < iEnd; i++) {
      const a = hf(i, 21) * 3.1 - 3.1;
      const d = hf(i, 22) * 14 * k;
      const r = 2 + hf(i, 23) * 4 * k;
      c.disc(cx + Math.cos(a) * d, neck + 2 + Math.sin(a) * d * 1.1, r, r, i % 3 === 0 ? hex(0xffe9b0) : hex(0xffffff));
    }
  }
  return c;
}
// Idle and firing frames of both weapons, one after the other.
function make_guns() {
  const v = [];
  for (let k = 0; k < 4; k++) {
    const c = gun(k >= 2, k % 2 === 1);
    for (let i = 0, iEnd = c.px.length; i < iEnd; i++) {
      v.push(c.px[i]);
    }
  }
  return v;
}

// ---- maps ----
const MAPS = Uint8Array.from('##############################################TTTTTTTTTTT#####################T........oT#####################Tb...k....T#####################T.........T#####################T..v.l....T#####################T.........T#####################T.......b.T#########$..$########T$.......aT#########.l..########TTTTT.TTTTT#########j...########RRRRRDRRRRR###########S#########Ro......o.RWWWWWWW####.#########R.......c.RW....cW##....c#######R..l...v..RW.v..jW##.....WWWWWWWW.........RW...M.W##..l..D...l..W.........D...l..W##.P...W....a.D.........RW.....W##.....WWWWWWWW...v.....RW...b.W##.....#######R......l..RW....$W##############R.........RWWWWWWW##############R.a......oR#####################RRRRDRRRRRR####################BBBBB.BBBBB#####################B.........B#c...j###############B.v.....b.B#.....###############B.........B#.....###############B....l....G...l..X##############B......v..B#.....###############Bo........B#..v..###############Bco......$B#.....###############BBBBBBBBBBB######################################################################################TTTTTTTTTTRRRRRRRR##.....j######T$....a..TR$...jbR##.P....WWWWWWW.v.....vTR......R##......D...a.W........TR..v...R##...l..W..l..D...l....D....l..R##......WWWWWWW........TR......R##a....c######T....t...TR...Mv.R#####D########T.c....b.TR.....cR#RRRR.RRRRR###To......oTRRDRRRRR#Ro......cR###TTTTDTTTTT##.######R..a...v.RTTTTTTT.TTTT###.b#####R........RTbc.......oT$j#..#####R........RT........v.T..S..#####R...l....D...........T$$#l.#####R....t...RT...l......T###..#####R.b......RT..........D.....#####Ro......cRT.......l..T###..#####RRRRDRRRRRT..v.......TBBBDBBBBB#WWWW.WWWWWT..........TBo.....jB#Wo......aWToo......abTB.....v.B#W........WTTTTTTGTTTTTB...l...B#W......v.W######.#####B.......B#W........W#j........o#B.v..b..B#Wa.......W#........v.#B$.....cB#W...l....W#..........#BBBBBBBBB#W........W#....l.....###########W.v......W#.....t....##......$##W....b...W#..v.......D........##W$k.....cW#o......b.c##.v.l...X#WWWWWWWWWW#############c......######################################################################################################BBBBBBBBBBBBBBBBBBBBBB##########Bcj....a......a....jcB##########B..l..............l..B##########B.........C..........B##########B....T..........T....B##########B....................B##########B....................B##########B.b.....l.TT.l.....b.B##########B...o............o...B##########B....................B##########B.......c....c.......B##########B....T..........T....B##########B....................B##########B..l...o......o...l..B##########Bcj................jcB##########BBBBBBBBBB..BBBBBBBBBB####################..#################RRRRRRRRRR###GG###TTTTTTTTTT####Rco.....aR#WW..WW#Tj......cT####R.b.t....R#Wc..cW#T.v.....oT####R.........D...l..D.......v.T####R.....M..R#W....W#T........T###lR$..l....R#WWDDWW#T....l..aT###.S......v.R###..###T...v....T###$R........R#a....a#T.......$T####R.v......R#..l...#T.b...t..T####Rj......cR#......#Tco.....kT####RRRRRRRRRR#..P...#TTTTTTTTTT###############c....c#############################################', (c) => c.charCodeAt(0));

// ---- world ----
const MW = 32;
const MWU = 32;
const K_FWD = 1;
const K_BACK = 2;
const K_LEFT = 4;
const K_RIGHT = 8;
const K_TL = 16;
const K_TR = 32;
const K_FIRE = 64;
const K_W1 = 128;
const K_W2 = 256;
const K_MAP = 512;
const K_START = 1024;
const ST_TITLE = 0;
const ST_PLAY = 1;
const ST_STATS = 2;
const ST_DEAD = 3;
const ST_WIN = 4;
const F_CORK = 0;
const F_MAGNUM = 1;
const F_BONK = 2;
const F_SNARL = 3;
const F_HURT = 4;
const F_DIE = 5;
const F_BOLT = 6;
const F_OUCH = 7;
const F_PICK = 8;
const F_FANFARE = 9;
const F_DOOR = 10;
const F_BOOM = 11;
const F_SCREECH = 12;
const F_WIN = 13;
const F_SECRET = 14;
const F_DENY = 15;
const F_DEATH = 16;
const F_CLINK = 17;
const F_COUNT = 18;
const E_WAITER = 0;
const E_BAT = 1;
const E_COOPER = 2;
const E_COUNT = 3;
const A_IDLE = 0;
const A_CHASE = 1;
const A_WIND = 2;
const A_PAIN = 3;
const A_FALL = 4;
const A_DEAD = 5;
function cell(x, y) {
  const cx = x | 0;
  const cy = y | 0;
  return (x < 0 || y < 0 || cx >= MW || cy >= MW) ? 0 : cy * MW + cx;
}
function is_door(ch) {
  return ch === 68 || ch === 71 || ch === 83;
}

// ---- play ----
// Angle of (x, y), good to a fraction of a degree.
function angle(y, x) {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  const q = fmin(ax, ay) / fmax(fmax(ax, ay), 0.0001);
  const s = q * q;
  const r = ((-0.0464964749 * s + 0.15931422) * s - 0.327622764) * s * q + q;
  const a = ay > ax ? 1.57079637 - r : r;
  const b = x < 0 ? 3.14159274 - a : a;
  return y < 0 ? -b : b;
}
function i32_phase(k) {
  return k * 1.7;
}

// ---- render ----
const SW = 320;
const SH = 200;
const VH = 168;
const PLANE = 0.66;
const SCALE = 242.4;
function lit(c, m) {
  const r = (c & 0xff) * m >>> 8;
  const g = (c >>> 8 & 0xff) * (m - (m >>> 4)) >>> 8;
  const b = (c >>> 16 & 0xff) * (m - (m >>> 3)) >>> 8;
  return (0xff000000 | (b > 255 ? 255 : b) << 16 | (g > 255 ? 255 : g) << 8 | (r > 255 ? 255 : r)) >>> 0;
}
function wall_tex(ch) {
  if (ch === 82) return T_RACK;
  if (ch === 87) return T_WOOD;
  if (ch === 84) return T_CASK;
  if (ch === 66) return T_BLOODY;
  if (ch === 68) return T_DOOR;
  if (ch === 71) return T_GOLD;
  if (ch === 88) return T_EXIT;
  if (ch === 83) return T_CRACK;
  return T_STONE;
}

// ---- hud ----
const GLYPHS = Uint8Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?:-/%'><+", (c) => c.charCodeAt(0));
const FONT = Uint8Array.of(126,17,17,17,126,127,73,73,73,54,62,65,65,65,34,127,65,65,34,28,127,73,73,73,65,127,9,9,9,1,62,65,73,73,122,127,8,8,8,127,0,65,127,65,0,32,64,65,63,1,127,8,20,34,65,127,64,64,64,64,127,2,12,2,127,127,4,8,16,127,62,65,65,65,62,127,9,9,9,6,62,65,81,33,94,127,9,25,41,70,70,73,73,73,49,1,1,127,1,1,63,64,64,64,63,31,32,64,32,31,63,64,56,64,63,99,20,8,20,99,7,8,112,8,7,97,81,73,69,67,62,81,73,69,62,0,66,127,64,0,66,97,81,73,70,33,65,69,75,49,24,20,18,127,16,39,69,69,69,57,60,74,73,73,48,1,113,9,5,3,54,73,73,73,54,6,73,73,41,30,0,96,96,0,0,0,80,48,0,0,0,0,95,0,0,2,1,81,9,6,0,54,54,0,0,8,8,8,8,8,32,16,8,4,2,35,19,8,100,98,0,5,3,0,0,0,65,34,20,8,8,20,34,65,0,8,8,62,8,8);
function dot(out, x, y, w, h, c) {
  for (let yy = clampi(y, 0, SH), yyEnd = clampi(y + h, 0, SH); yy < yyEnd; yy++) {
    for (let xx = clampi(x, 0, SW), xxEnd = clampi(x + w, 0, SW); xx < xxEnd; xx++) {
      out[yy * SW + xx] = c;
    }
  }
}
function glyph(ch) {
  for (let i = 0; i < 48; i++) {
    if (GLYPHS[i] === ch) return i;
  }
  return -1;
}
// Splits a byte into the letter to draw and its accent: 0 none, 1 acute, 2 tilde, 3 upside down.
function plain(b) {
  if (b === 0x81) return [65, 1];
  if (b === 0x89) return [69, 1];
  if (b === 0x8d) return [73, 1];
  if (b === 0x93) return [79, 1];
  if (b === 0x9a) return [85, 1];
  if (b === 0x91) return [78, 2];
  if (b === 0xa1) return [33, 3];
  if (b === 0xbf) return [63, 3];
  return [b, 0];
}
function width(s, k) {
  let n = 0;
  for (let i = 0, iEnd = bytes(s).length; i < iEnd; i++) {
    const b = bytes(s)[i];
    if (b !== 0xc3 && b !== 0xc2) {
      n += 1;
    }
  }
  return n * 6 * k - k;
}
function letters(out, s, x0, y, k, c) {
  let x = x0;
  for (let i = 0, iEnd = bytes(s).length; i < iEnd; i++) {
    const b = bytes(s)[i];
    if (b !== 0xc3 && b !== 0xc2) {
      const [ch, mark] = plain(b);
      const n = glyph(ch);
      if (n >= 0) {
        for (let col = 0; col < 5; col++) {
          const bits = FONT[n * 5 + col];
          for (let row = 0; row < 7; row++) {
            if (bits >> row & 1 === 1) {
              dot(out, x + col * k, y + (mark === 3 ? 6 - row : row) * k, k, k, c);
            }
          }
        }
        if (mark === 1) {
          dot(out, x + 2 * k, y - 2 * k, k, k, c);
          dot(out, x + 3 * k, y - 3 * k, k, k, c);
        }
        if (mark === 2) {
          dot(out, x + k, y - 2 * k, 3 * k, k, c);
        }
      }
      x += 6 * k;
    }
  }
}
function text(out, s, x, y, k, c) {
  letters(out, s, x + k, y + k, k, 0xff0a0408);
  letters(out, s, x, y, k, c);
}
function center(out, s, y, k, c) {
  text(out, s, 160 - (width(s, k) / 2 | 0), y, k, c);
}
const CREAM = 0xffc8e8f8;
const GOLD = 0xff45c8ff;
const WINE = 0xff3c20d8;
function dim(out, f) {
  for (let i = 0; i < 64000; i++) {
    const c = out[i];
    out[i] = (0xff000000 | (c >>> 16 & 0xff) * f >>> 8 << 16 | (c >>> 8 & 0xff) * f >>> 8 << 8 | (c & 0xff) * f >>> 8) >>> 0;
  }
}
function tint(out, r, gg, b, a) {
  const k = a * 256 | 0;
  const q = 256 - k;
  for (let i = 0; i < 53760; i++) {
    const c = out[i];
    out[i] = (0xff000000 | (c >>> 16 & 0xff) * q + b * k >> 8 << 16 | (c >>> 8 & 0xff) * q + gg * k >> 8 << 8 | (c & 0xff) * q + r * k >> 8) >>> 0;
  }
}
function clock_text(t) {
  const s = t | 0;
  const z = s % 60 < 10 ? '0' : '';
  return `${s / 60 | 0}:${z}${s % 60}`;
}
// Wine running down the screen, one length per column.
function curtain(out, t, rows) {
  for (let x = 0; x < SW; x++) {
    const v = 45 + hf(x / 5 | 0, 3) * 80 + hf(x / 17 | 0, 8) * 60;
    const n = clampi(t * v + hf(x, 2) * 3 | 0, 0, rows);
    for (let y = 0, yEnd = n; y < yEnd; y++) {
      const c = (n - y < 4 && n < rows) ? 0xff4a34f0 : x % 5 === 0 ? 0xff2a14a0 : 0xff1c0c78;
      out[y * SW + x] = c;
    }
  }
}

// ---- audio ----
const RATE = 22050;
function noise(i) {
  return (hash2(i, 77) & 0xffff) / 32768 - 1;
}
function saw(p) {
  return (p - Math.floor(p)) * 2 - 1;
}
function sine(p) {
  return Math.sin((p - Math.floor(p)) * 6.2831853);
}
function sqr(p) {
  return p - Math.floor(p) < 0.5 ? 1 : -1;
}
function seconds(id) {
  if (id === F_MAGNUM) return 0.7;
  if (id === F_BOOM || id === F_DEATH) return 1.3;
  if (id === F_FANFARE || id === F_SECRET || id === F_DIE) return 0.75;
  if (id === F_WIN) return 1.8;
  if (id === F_DOOR || id === F_SNARL) return 0.5;
  return 0.3;
}
// Fills `out` with effect `id` and returns how many samples it has.
function effect(id, out) {
  const n = seconds(id) * RATE | 0;
  if (out.length < n) return 0;
  let p = 0;
  let lp = 0;
  for (let i = 0, iEnd = n; i < iEnd; i++) {
    const k = i;
    const t = i / RATE;
    const q = i / n;
    const e = 1 - q;
    let s = 0;
    if (id === F_CORK) {
      p += (260 + 900 * Math.exp(-t * 45)) / RATE;
      lp += (noise(k) - lp) * 0.35;
      s = sine(p) * Math.exp(-t * 26) + lp * Math.exp(-t * 16) * 0.55;
    } else if (id === F_MAGNUM) {
      p += (55 + 260 * Math.exp(-t * 26)) / RATE;
      lp += (noise(k) - lp) * (0.08 + 0.6 * Math.exp(-t * 18));
      s = sine(p) * Math.exp(-t * 8) + lp * Math.exp(-t * 6) * 1.5;
    } else if (id === F_BONK) {
      s = (sine(t * 190) + sine(t * 1330) * 0.5) * Math.exp(-t * 22);
    } else if (id === F_SNARL) {
      p += (95 + 40 * Math.sin(t * 38) - q * 45) / RATE;
      lp += (saw(p) + noise(k) * 0.7 - lp) * 0.22;
      s = lp * Math.sin(q * 3.1416) * 1.3;
    } else if (id === F_HURT) {
      p += (420 - 700 * t) / RATE;
      lp += (sqr(p) + noise(k) * 0.4 - lp) * 0.3;
      s = lp * e * e;
    } else if (id === F_DIE) {
      p += (330 * e * e + 40 + 22 * Math.sin(t * 60)) / RATE;
      lp += (saw(p) + noise(k) * q - lp) * 0.3;
      s = lp * e * 1.1;
    } else if (id === F_BOLT) {
      p += (300 + 500 * q) / RATE;
      lp += (noise(k) - lp) * (0.1 + 0.3 * q);
      s = (lp * 1.2 + sine(p) * 0.4) * Math.sin(q * 3.1416);
    } else if (id === F_OUCH) {
      p += (150 - 180 * t) / RATE;
      lp += (saw(p) + noise(k) * 0.5 - lp) * 0.35;
      s = lp * e * 1.4;
    } else if (id === F_PICK) {
      s = sqr(t * (q < 0.4 ? 660 : 990)) * 0.4 * e;
    } else if (id === F_FANFARE || id === F_WIN || id === F_SECRET) {
      const m = q * (id === F_WIN ? 8 : 4) | 0;
      const up = id === F_SECRET ? m * 3 : m === 0 ? 0 : m === 1 ? 4 : m === 2 ? 7 : m === 4 ? 9 : m === 5 ? 7 : 12;
      const f = 392 * 2 ** (up / 12);
      s = (sqr(t * f) * 0.3 + saw(t * f * 1.005) * 0.3 + sine(t * f * 0.5) * 0.3) * fmin(e * 3, 1);
    } else if (id === F_DOOR) {
      p += (70 + 50 * Math.sin(t * 17) + 30 * q) / RATE;
      lp += (saw(p) * 0.6 + noise(k) * 0.6 - lp) * 0.12;
      s = lp * Math.sin(q * 3.1416) * 1.6;
    } else if (id === F_BOOM) {
      p += (38 + 120 * Math.exp(-t * 12)) / RATE;
      lp += (noise(k) - lp) * (0.05 + 0.5 * Math.exp(-t * 7));
      s = sine(p) * Math.exp(-t * 4) + lp * Math.exp(-t * 3.4) * 1.8;
    } else if (id === F_SCREECH) {
      p += (1900 + 700 * Math.sin(t * 90) - 900 * q) / RATE;
      s = (sine(p) + sqr(p) * 0.3) * 0.45 * e;
    } else if (id === F_DENY) {
      s = sqr(t * (q < 0.5 ? 140 : 105)) * 0.4 * fmin(e * 4, 1);
    } else if (id === F_DEATH) {
      p += (260 * e * e + 32) / RATE;
      lp += (saw(p) + saw(p * 1.01) - lp) * 0.2;
      s = lp * e;
    } else {
      s = (sine(t * 1568) + sine(t * 3730) * 0.4 + sine(t * 5210) * 0.2) * 0.4 * Math.exp(-t * 14);
    }
    out[i] = clampf(s * 0.8 * fmin(e * 20, 1), -1, 1);
  }
  return n;
}
// Root of each bar in semitones from A1, and its third.
const ROOTS = Int32Array.of(0, 0, 5, 5, 8, 3, 7, 7);
const MINOR = Int32Array.of(3, 3, 3, 3, 4, 4, 4, 4);
const LEAD = Int32Array.of(12, 99, 11, 12, 99, 15, 14, 12, 7, 99, 99, 8, 7, 99, 3, 99, 5, 99, 8, 12, 99, 17, 15, 14, 12, 99, 99, 14, 12, 8, 5, 99, 8, 99, 12, 15, 99, 20, 19, 15, 10, 99, 14, 15, 99, 19, 17, 15, 16, 99, 99, 14, 11, 99, 8, 7, 8, 7, 5, 4, 5, 4, 2, 99);
function tune(out) {
  const eighth = 0.23;
  const n = eighth * 64 * RATE | 0;
  if (out.length < n) return 0;
  let lb = 0;
  let ll = 0;
  let since = 9;
  let last = 0;
  let old = -1;
  for (let i = 0, iEnd = n; i < iEnd; i++) {
    const t = i / RATE;
    const q = t / eighth;
    const st = clampi(q | 0, 0, 63);
    const f = (q - st) * eighth;
    const b = st / 8 | 0;
    const k = st % 8;
    if (st !== old) {
      old = st;
      if (LEAD[st] !== 99) {
        last = LEAD[st];
        since = 0;
      }
    }
    since += 1 / RATE;
    const from = k < 3 ? 0 : k < 6 ? 3 : 6;
    const bt = (k - from) * eighth + f;
    const root = ROOTS[b] + (from === 3 ? 7 : 0);
    const bf = 55 * 2 ** (root / 12);
    lb += (saw(t * bf) + saw(t * bf * 1.006) * 0.7 - lb) * (0.05 + 0.18 * Math.exp(-bt * 9));
    let s = lb * 0.42 * Math.exp(-bt * 2.6) * fmin(bt * 400, 1);
    const lf = 220 * 2 ** (last / 12) * (1 + 0.004 * Math.sin(t * 34) * fmin(since * 3, 1));
    ll += (saw(t * lf) * 0.6 + sqr(t * lf * 1.003) * 0.5 - ll) * 0.24;
    s += ll * 0.17 * Math.exp(-since * 2.4) * fmin(since * 90, 1);
    if (k % 2 === 1) {
      const third = MINOR[b];
      for (let c = 0; c < 3; c++) {
        const up = 24 + ROOTS[b] + (c === 0 ? 0 : c === 1 ? third : 7);
        s += sqr(t * 55 * 2 ** (up / 12)) * 0.035 * Math.exp(-f * 15) * fmin(f * 300, 1);
      }
    }
    if (k === 0 || k === 3 || k === 6) {
      s += sine(f * (48 + 60 * Math.exp(-f * 30))) * Math.exp(-f * 13) * 0.5;
    }
    if (k === 4 || st % 16 === 15) {
      s += noise(i) * Math.exp(-f * 24) * 0.2;
    }
    s += noise(i + 9000) * Math.exp(-f * 80) * 0.05;
    out[i] = clampf(s, -1, 1);
  }
  return n;
}

// ---- classes ----
class Cv {
  constructor(w, h, px) {
    this.w = w; this.h = h; this.px = px;
  }
  static create(w, h) {
    return new Cv(w, h, new Uint32Array(w * h));
  }
  put(x, y, col) {
    const c = this;
    if (x < 0 || y < 0 || x >= c.w || y >= c.h) return;
    c.px[y * c.w + x] = col;
  }
  at(x, y) {
    const c = this;
    if (x < 0 || y < 0 || x >= c.w || y >= c.h) return 0;
    return c.px[y * c.w + x];
  }
  // Ellipse lit like a ball from the upper left.
  ell(cx, cy, rx, ry, col) {
    const c = this;
    for (let y = (cy - ry | 0) - 1, yEnd = (cy + ry | 0) + 2; y < yEnd; y++) {
      for (let x = (cx - rx | 0) - 1, xEnd = (cx + rx | 0) + 2; x < xEnd; x++) {
        const u = (x + 0.5 - cx) / rx;
        const v = (y + 0.5 - cy) / ry;
        const d = u * u + v * v;
        if (d <= 1) {
          const n = Math.sqrt(1 - d);
          c.put(x, y, shade(col, step_light(0.12 + n * 0.62 - u * 0.38 - v * 0.46, x, y)));
        }
      }
    }
  }
  // Flat ellipse.
  disc(cx, cy, rx, ry, col) {
    const c = this;
    for (let y = (cy - ry | 0) - 1, yEnd = (cy + ry | 0) + 2; y < yEnd; y++) {
      for (let x = (cx - rx | 0) - 1, xEnd = (cx + rx | 0) + 2; x < xEnd; x++) {
        const u = (x + 0.5 - cx) / rx;
        const v = (y + 0.5 - cy) / ry;
        if (u * u + v * v <= 1) {
          c.put(x, y, col);
        }
      }
    }
  }
  rect(x0, y0, w, h, col) {
    const c = this;
    for (let y = y0, yEnd = y0 + h; y < yEnd; y++) {
      for (let x = x0, xEnd = x0 + w; x < xEnd; x++) {
        c.put(x, y, col);
      }
    }
  }
  // Upright trapezoid between two horizontal edges, darker towards its right side and its foot.
  trap(y0, l0, r0, y1, l1, r1, col) {
    const c = this;
    const h = y1 - y0;
    for (let y = y0, yEnd = y1; y < yEnd; y++) {
      const t = (y - y0) / h;
      const l = l0 + (l1 - l0) * t;
      const r = r0 + (r1 - r0) * t;
      for (let x = l | 0, xEnd = r | 0; x < xEnd; x++) {
        const u = (x - l) / fmax(r - l, 1);
        c.put(x, y, shade(col, step_light(0.95 - u * 0.75 - t * 0.15 + 0.1 * Math.sin(u * 14), x, y)));
      }
    }
  }
  // Thick shaded line with round ends.
  limb(x0, y0, x1, y1, r, col) {
    const c = this;
    const n = (Math.abs(x1 - x0) + Math.abs(y1 - y0) | 0) + 1;
    for (let i = 0, iEnd = n + 1; i < iEnd; i++) {
      const t = i / n;
      c.ell(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, r, col);
    }
  }
  // Filled triangle, flat colour.
  tri(ax, ay, bx, by, dx, dy, col) {
    const c = this;
    const y0 = fmin(ay, fmin(by, dy)) | 0;
    const y1 = (fmax(ay, fmax(by, dy)) | 0) + 1;
    const x0 = fmin(ax, fmin(bx, dx)) | 0;
    const x1 = (fmax(ax, fmax(bx, dx)) | 0) + 1;
    for (let y = y0, yEnd = y1; y < yEnd; y++) {
      for (let x = x0, xEnd = x1; x < xEnd; x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        const a = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
        const b = (dx - bx) * (py - by) - (dy - by) * (px - bx);
        const e = (ax - dx) * (py - dy) - (ay - dy) * (px - dx);
        if (a >= 0 && b >= 0 && e >= 0 || a <= 0 && b <= 0 && e <= 0) {
          c.put(x, y, col);
        }
      }
    }
  }
  // Dark one-pixel rim around everything drawn so far.
  rim(col) {
    const c = this;
    const src = c.px.slice();
    for (let y = 0, yEnd = c.h; y < yEnd; y++) {
      for (let x = 0, xEnd = c.w; x < xEnd; x++) {
        const i = y * c.w + x;
        if (src[i] === 0) {
          const near = x > 0 && src[i - 1] !== 0 || x + 1 < c.w && src[i + 1] !== 0 || y > 0 && src[i - c.w] !== 0 || y + 1 < c.h && src[i + c.w] !== 0;
          if (near) {
            c.px[i] = col;
          }
        }
      }
    }
  }
}
class Enemy {
  constructor(kind, x, y, hp, act, t, cool, anim, phase) {
    this.kind = kind; this.x = x; this.y = y; this.hp = hp; this.act = act; this.t = t; this.cool = cool; this.anim = anim; this.phase = phase;
  }
  copy() { return new Enemy(this.kind, this.x, this.y, this.hp, this.act, this.t, this.cool, this.anim, this.phase); }
}
class Item {
  constructor(spr, x, y, on) {
    this.spr = spr; this.x = x; this.y = y; this.on = on;
  }
  copy() { return new Item(this.spr, this.x, this.y, this.on); }
}
class Bolt {
  constructor(x, y, vx, vy, life, dmg) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.life = life; this.dmg = dmg;
  }
  copy() { return new Bolt(this.x, this.y, this.vx, this.vy, this.life, this.dmg); }
}
class Barrel {
  constructor(x, y, fuse, on) {
    this.x = x; this.y = y; this.fuse = fuse; this.on = on;
  }
  copy() { return new Barrel(this.x, this.y, this.fuse, this.on); }
}
class Speck {
  constructor(x, y, z, vx, vy, vz, life, col) {
    this.x = x; this.y = y; this.z = z; this.vx = vx; this.vy = vy; this.vz = vz; this.life = life; this.col = col;
  }
  copy() { return new Speck(this.x, this.y, this.z, this.vx, this.vy, this.vz, this.life, this.col); }
}
class Spot {
  constructor(x, y, t) {
    this.x = x; this.y = y; this.t = t;
  }
  copy() { return new Spot(this.x, this.y, this.t); }
}
class Input {
  constructor(keys, mx, my, turn, dt) {
    this.keys = keys; this.mx = mx; this.my = my; this.turn = turn; this.dt = dt;
  }
  copy() { return new Input(this.keys, this.mx, this.my, this.turn, this.dt); }
}
class Game {
  constructor(tex, spr, gun, map, open, hold, seen, flow, light, stain, zb, en, it, bo, ba, sp, bm, px, py, pa, vx, vy, hp, ammo, mag, wep, key, cool, kick, bob, shake, red, gold, muzzle, state, t, clock, level, diff, en_lang, score, time, total, kills, kill_n, found, loot_n, secret, all_kills, all_kill_n, s_hp, s_ammo, s_mag, s_score, msg, msg_t, ev, prev, rng, flow_at, showmap) {
    this.tex = tex; this.spr = spr; this.gun = gun; this.map = map; this.open = open; this.hold = hold; this.seen = seen; this.flow = flow; this.light = light; this.stain = stain; this.zb = zb; this.en = en; this.it = it; this.bo = bo; this.ba = ba; this.sp = sp; this.bm = bm; this.px = px; this.py = py; this.pa = pa; this.vx = vx; this.vy = vy; this.hp = hp; this.ammo = ammo; this.mag = mag; this.wep = wep; this.key = key; this.cool = cool; this.kick = kick; this.bob = bob; this.shake = shake; this.red = red; this.gold = gold; this.muzzle = muzzle; this.state = state; this.t = t; this.clock = clock; this.level = level; this.diff = diff; this.en_lang = en_lang; this.score = score; this.time = time; this.total = total; this.kills = kills; this.kill_n = kill_n; this.found = found; this.loot_n = loot_n; this.secret = secret; this.all_kills = all_kills; this.all_kill_n = all_kill_n; this.s_hp = s_hp; this.s_ammo = s_ammo; this.s_mag = s_mag; this.s_score = s_score; this.msg = msg; this.msg_t = msg_t; this.ev = ev; this.prev = prev; this.rng = rng; this.flow_at = flow_at; this.showmap = showmap;
  }
  static create(seed) {
    const g = new Game(Uint32Array.from(make_textures()), Uint32Array.from(make_sprites()), Uint32Array.from(make_guns()), new Uint8Array(1024).fill(35), new Float32Array(1024), new Float32Array(1024), new Uint8Array(1024), new Int32Array(1024).fill(9999), new Float32Array(16384), new Uint8Array(65536), new Float32Array(320), [], [], [], [], [], [], 0, 0, 0, 0, 0, 100, 30, false, 0, false, 0, 0, 0, 0, 0, 0, 0, ST_TITLE, 0, 0, 0, 1, false, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 100, 30, false, 0, 0, 0, 0, 0xffffffff, (seed | 1) >>> 0, -1, false);
    g.load(0);
    return g;
  }
  rnd() {
    const g = this;
    g.rng = xorshift(g.rng);
    return (g.rng >>> 8) / 16777216;
  }
  say(id) {
    const g = this;
    g.msg = id;
    g.msg_t = 2.6;
  }
  snd(id) {
    const g = this;
    g.ev = (g.ev | 1 << id) >>> 0;
  }
  // Whether bodies, shots and sight stop at this cell.
  solid(c) {
    const g = this;
    const ch = g.map[c];
    if (ch === 46) return false;
    if (is_door(ch)) return g.open[c] < 0.65;
    return true;
  }
  load(level) {
    const g = this;
    g.level = level;
    g.en.length = 0;
    g.it.length = 0;
    g.bo.length = 0;
    g.ba.length = 0;
    g.sp.length = 0;
    g.bm.length = 0;
    for (let i = 0; i < 65536; i++) {
      g.stain[i] = 0;
    }
    g.key = false;
    g.time = 0;
    g.kills = 0;
    g.kill_n = 0;
    g.found = 0;
    g.loot_n = 0;
    g.secret = 0;
    g.vx = 0;
    g.vy = 0;
    g.flow_at = -1;
    g.red = 0;
    g.gold = 0;
    g.shake = 0;
    g.msg_t = 0;
    const base = level * 1024;
    for (let i = 0; i < 1024; i++) {
      const ch = MAPS[base + i];
      g.open[i] = 0;
      g.hold[i] = 0;
      g.seen[i] = false;
      const wall = ch === 35 || ch === 82 || ch === 87 || ch === 84 || ch === 66 || ch === 88 || is_door(ch);
      g.map[i] = wall ? ch : 46;
      const x = i % MWU + 0.5;
      const y = (i / MWU | 0) + 0.5;
      if (ch === 80) {
        g.px = x;
        g.py = y;
      } else if (ch === 111) {
        g.ba.push(new Barrel(x, y, -1, true));
      } else if (ch === 118) {
        g.spawn(E_WAITER, x, y);
      } else if (ch === 98) {
        g.spawn(E_BAT, x, y);
      } else if (ch === 116) {
        g.spawn(E_COOPER, x, y);
      } else if (ch === 67) {
        g.spawn(E_COUNT, x, y);
      } else if (!wall && ch !== 46) {
        const spr = ch === 99 ? S_CORKS : ch === 106 ? S_JUG : ch === 97 ? S_GARLIC : ch === 107 ? S_KEY : ch === 77 ? S_MAGNUM : ch === 108 ? S_LAMP : S_VINTAGE;
        if (spr === S_VINTAGE) g.loot_n += 1;
        g.it.push(new Item(spr, x, y, true));
      }
    }
    g.pa = level === 0 ? 0 : level === 1 ? 0.4 : -1.5708;
    g.bake_light();
  }
  spawn(kind, x, y) {
    const g = this;
    const hp = kind === E_WAITER ? 3 : kind === E_BAT ? 1 : kind === E_COOPER ? 9 : 60;
    g.kill_n += 1;
    const a = g.rnd();
    g.en.push(new Enemy(kind, x, y, hp, A_IDLE, a * 0.3, 0.4 + a, a * 4, 0));
  }
  // Four light samples per cell side; lamps cast hard shadows.
  bake_light() {
    const g = this;
    for (let i = 0; i < 16384; i++) {
      g.light[i] = 0;
    }
    for (let k = 0, kEnd = g.it.length; k < kEnd; k++) {
      const l = g.it[k];
      if (l.spr === S_LAMP) {
        for (let sy = 0; sy < 128; sy++) {
          for (let sx = 0; sx < 128; sx++) {
            const x = (sx + 0.5) * 0.25;
            const y = (sy + 0.5) * 0.25;
            const dx = x - l.x;
            const dy = y - l.y;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d < 6.5 && !g.solid(cell(x, y)) && g.sees(l.x, l.y, x, y)) {
              const q = 1 - d / 6.5;
              g.light[sy * 128 + sx] += q * q * 1.25;
            }
          }
        }
      }
    }
  }
  // Straight line between two points with nothing solid on it.
  sees(x0, y0, x1, y1) {
    const g = this;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const n = (Math.sqrt(dx * dx + dy * dy) * 8 | 0) + 1;
    for (let i = 1, iEnd = n; i < iEnd; i++) {
      const t = i / n;
      if (g.solid(cell(x0 + dx * t, y0 + dy * t))) return false;
    }
    return true;
  }
  // Splashes wine-dark spots on the floor. They stay for the whole level.
  splash(x, y, n, spread) {
    const g = this;
    for (let _i = 0, _iEnd = n; _i < _iEnd; _i++) {
      const a = g.rnd() * 6.283;
      const d = g.rnd() * g.rnd() * spread;
      const cx = (x + Math.cos(a) * d) * 8 | 0;
      const cy = (y + Math.sin(a) * d) * 8 | 0;
      const r = g.rnd() < 0.3 ? 2 : 1;
      for (let yy = cy - r, yyEnd = cy + r + 1; yy < yyEnd; yy++) {
        for (let xx = cx - r, xxEnd = cx + r + 1; xx < xxEnd; xx++) {
          if (xx >= 0 && yy >= 0 && xx < 256 && yy < 256 && (xx - cx) * (xx - cx) + (yy - cy) * (yy - cy) <= r * r) {
            const i = yy * 256 + xx;
            g.stain[i] = g.stain[i] > 150 ? 210 : g.stain[i] + 60;
          }
        }
      }
    }
  }
  specks(x, y, z, n, col) {
    const g = this;
    for (let _i = 0, _iEnd = n; _i < _iEnd; _i++) {
      if (g.sp.length > 220) return;
      const a = g.rnd() * 6.283;
      const v = 0.4 + g.rnd() * 1.6;
      const vz = g.rnd() * 2.2;
      const life = 0.35 + g.rnd() * 0.5;
      g.sp.push(new Speck(x, y, z, Math.cos(a) * v, Math.sin(a) * v, vz, life, shade(col, 0.6 + life)));
    }
  }
  // Distance in steps from every reachable cell to the player.
  reflow() {
    const g = this;
    const at = cell(g.px, g.py);
    if (at === g.flow_at) return;
    g.flow_at = at;
    for (let i = 0; i < 1024; i++) {
      g.flow[i] = 9999;
    }
    const q = [at];
    g.flow[at] = 0;
    let head = 0;
    while (head < q.length) {
      const c = q[head];
      head += 1;
      const d = g.flow[c] + 1;
      for (let k = 0; k < 4; k++) {
        const n = c + (k === 0 ? 1 : k === 1 ? -1 : k === 2 ? MW : -MW);
        if (n >= 0 && n < 1024 && g.flow[n] === 9999) {
          const ch = g.map[n];
          if (ch === 46 || ch === 68 || ch === 71 && g.key || is_door(ch) && g.open[n] > 0.6) {
            g.flow[n] = d;
            q.push(n);
          }
        }
      }
    }
  }
  free(x, y, r) {
    const g = this;
    return !(g.solid(cell(x - r, y - r)) || g.solid(cell(x + r, y - r)) || g.solid(cell(x - r, y + r)) || g.solid(cell(x + r, y + r)));
  }
  clear_of_barrels(x, y, r) {
    const g = this;
    for (let i = 0, iEnd = g.ba.length; i < iEnd; i++) {
      const b = g.ba[i];
      const dx = b.x - x;
      const dy = b.y - y;
      if (b.on && dx * dx + dy * dy < r * r) return false;
    }
    return true;
  }
  begin() {
    const g = this;
    g.score = 0;
    g.total = 0;
    g.all_kills = 0;
    g.all_kill_n = 0;
    g.hp = 100;
    g.ammo = g.diff === 0 ? 50 : 30;
    g.mag = false;
    g.wep = 0;
    g.enter(0);
  }
  enter(level) {
    const g = this;
    g.s_hp = g.hp;
    g.s_ammo = g.ammo;
    g.s_mag = g.mag;
    g.s_score = g.score;
    g.load(level);
    g.state = ST_PLAY;
    g.t = 0;
    g.cool = 0.3;
    g.say(10 + level);
  }
  retry() {
    const g = this;
    g.hp = g.s_hp < 60 ? 60 : g.s_hp;
    g.ammo = g.s_ammo < 25 ? 25 : g.s_ammo;
    g.mag = g.s_mag;
    g.wep = g.mag ? g.wep : 0;
    g.score = g.s_score;
    g.enter(g.level);
  }
  finish() {
    const g = this;
    g.total += g.time;
    g.all_kills += g.kills;
    g.all_kill_n += g.kill_n;
    g.state = g.level === 2 ? ST_WIN : ST_STATS;
    g.t = 0;
    g.snd(F_WIN);
  }
  // Advances everything by `inp.dt` seconds.
  step(inp) {
    const g = this;
    const dt = clampf(inp.dt, 0, 0.05);
    const hit = (inp.keys & (g.prev ^ 0xffffffff)) >>> 0;
    g.prev = inp.keys;
    g.t += dt;
    g.clock += dt;
    const go = (hit & (K_FIRE | K_START)) >>> 0 !== 0;
    if (g.state === ST_TITLE) {
      g.pa += dt * 0.12;
      if ((hit & (K_FWD | K_TL)) >>> 0 !== 0) {
        g.diff = (g.diff + 2) % 3;
        g.snd(F_CLINK);
      }
      if ((hit & (K_BACK | K_TR)) >>> 0 !== 0) {
        g.diff = (g.diff + 1) % 3;
        g.snd(F_CLINK);
      }
      if (go && g.t > 0.3) {
        g.snd(F_FANFARE);
        g.begin();
      }
      return;
    }
    if (g.state === ST_STATS) {
      if (go && g.t > 1.2) g.enter(g.level + 1);
      return;
    }
    if (g.state === ST_WIN) {
      if (go && g.t > 2.5) {
        g.state = ST_TITLE;
        g.t = 0;
        g.load(0);
      }
      return;
    }
    if (g.state === ST_DEAD) {
      g.specks_move(dt);
      if (go && g.t > 1.3) g.retry();
      return;
    }
    g.time += dt;
    if ((hit & K_MAP) >>> 0 !== 0) g.showmap = !g.showmap;
    g.fade(dt);
    g.move_player(inp, dt);
    g.doors(dt);
    g.reflow();
    if ((hit & K_W1) >>> 0 !== 0) g.wep = 0;
    if ((hit & K_W2) >>> 0 !== 0 && g.mag) g.wep = 1;
    if ((inp.keys & K_FIRE) >>> 0 !== 0 && g.cool <= 0 && g.t > 0.25) g.shoot();
    g.enemies(dt);
    g.bolts(dt);
    g.barrels(dt);
    g.specks_move(dt);
    g.pickups();
    if (g.state === ST_PLAY && g.hp <= 0) {
      g.hp = 0;
      g.state = ST_DEAD;
      g.t = 0;
      g.snd(F_DEATH);
    }
  }
  fade(dt) {
    const g = this;
    g.cool = fmax(g.cool - dt, 0);
    g.kick = fmax(g.kick - dt * 5, 0);
    g.shake = fmax(g.shake - dt * 3, 0);
    g.red = fmax(g.red - dt * 1.8, 0);
    g.gold = fmax(g.gold - dt * 2.5, 0);
    g.muzzle = fmax(g.muzzle - dt * 9, 0);
    g.msg_t = fmax(g.msg_t - dt, 0);
  }
  move_player(inp, dt) {
    const g = this;
    const k = inp.keys;
    g.pa += inp.turn;
    if ((k & K_TL) >>> 0 !== 0) g.pa -= 2.7 * dt;
    if ((k & K_TR) >>> 0 !== 0) g.pa += 2.7 * dt;
    if (g.pa > 6.2832) g.pa -= 6.2832;
    if (g.pa < 0) g.pa += 6.2832;
    let f = inp.my;
    let s = inp.mx;
    if ((k & K_FWD) >>> 0 !== 0) {
      f += 1;
    }
    if ((k & K_BACK) >>> 0 !== 0) {
      f -= 1;
    }
    if ((k & K_LEFT) >>> 0 !== 0) {
      s -= 1;
    }
    if ((k & K_RIGHT) >>> 0 !== 0) {
      s += 1;
    }
    const n = Math.sqrt(f * f + s * s);
    if (n > 1) {
      f /= n;
      s /= n;
    }
    const c = Math.cos(g.pa);
    const d = Math.sin(g.pa);
    const q = fmin(dt * 11, 1);
    g.vx += ((c * f - d * s) * 3.6 - g.vx) * q;
    g.vy += ((d * f + c * s) * 3.6 - g.vy) * q;
    const nx = g.px + g.vx * dt;
    const ny = g.py + g.vy * dt;
    if (g.free(nx, g.py, 0.24) && (g.clear_of_barrels(nx, g.py, 0.5) || !g.clear_of_barrels(g.px, g.py, 0.5))) {
      g.px = nx;
    } else {
      g.vx = 0;
    }
    if (g.free(g.px, ny, 0.24) && (g.clear_of_barrels(g.px, ny, 0.5) || !g.clear_of_barrels(g.px, g.py, 0.5))) {
      g.py = ny;
    } else {
      g.vy = 0;
    }
    const sp = Math.sqrt(g.vx * g.vx + g.vy * g.vy);
    g.bob += sp * dt * 2.6;
  }
  doors(dt) {
    const g = this;
    const pc = cell(g.px, g.py);
    for (let i = 0; i < 1024; i++) {
      const ch = g.map[i];
      if (is_door(ch)) {
        const x = i % MWU + 0.5;
        const y = (i / MWU | 0) + 0.5;
        const dx = Math.abs(g.px - x);
        const dy = Math.abs(g.py - y);
        const near = dx + dy < 1.35;
        if (ch !== 83) {
          if (near && ch === 71 && !g.key && g.open[i] === 0) {
            if (g.msg_t < 0.2) {
              g.say(1);
              g.snd(F_DENY);
            }
          } else if (near) {
            if (g.hold[i] <= 0 && g.open[i] < 0.5) g.snd(F_DOOR);
            g.hold[i] = 2.5;
          } else if (ch === 68 || g.key) {
            for (let k = 0, kEnd = g.en.length; k < kEnd; k++) {
              const e = g.en[k];
              if (e.act !== A_IDLE && e.act < A_FALL && Math.abs(e.x - x) + Math.abs(e.y - y) < 1.1) {
                if (g.hold[i] <= 0 && g.open[i] < 0.5) g.snd(F_DOOR);
                g.hold[i] = 1.2;
              }
            }
          }
        }
        if (g.hold[i] > 0) {
          g.hold[i] -= dt;
          g.open[i] = fmin(g.open[i] + dt * 2.6, 1);
        } else if (g.open[i] > 0 && i !== pc && dx + dy > 0.95) g.open[i] = fmax(g.open[i] - dt * 2, 0);
      } else if (ch === 88) {
        const dx = Math.abs(i % MWU + 0.5 - g.px);
        const dy = Math.abs((i / MWU | 0) + 0.5 - g.py);
        if (dx + dy < 1.1 && g.state === ST_PLAY) g.finish();
      }
    }
  }
  // Walks a ray until something solid. Returns the distance and the cell that stopped it.
  cast(x, y, dx, dy) {
    const g = this;
    let d = 0;
    while (d < 26) {
      d += 0.05;
      const c = cell(x + dx * d, y + dy * d);
      if (g.solid(c)) return [d, c];
    }
    return [d, 0];
  }
  shoot() {
    const g = this;
    const big = g.wep === 1 && g.ammo >= 2;
    if (g.ammo <= 0) {
      g.cool = 0.42;
      g.kick = 1;
      g.snd(F_BONK);
      g.pellet(g.pa, 1.25, 2);
      return;
    }
    g.ammo -= big ? 2 : 1;
    g.cool = big ? 0.78 : 0.27;
    g.kick = 1;
    g.muzzle = 1;
    g.shake = big ? 0.7 : 0.18;
    g.snd(big ? F_MAGNUM : F_CORK);
    if (big) {
      for (let i = 0; i < 8; i++) {
        const r = g.rnd();
        g.pellet(g.pa + (i - 3.5) * 0.034 + (r - 0.5) * 0.03, 26, 1);
      }
    } else {
      g.pellet(g.pa, 26, 1);
    }
    for (let i = 0, iEnd = g.en.length; i < iEnd; i++) {
      const e = g.en[i];
      if (e.act === A_IDLE && g.flow[cell(e.x, e.y)] < 8 && g.sees(g.px, g.py, e.x, e.y)) g.wake(i);
    }
  }
  pellet(a, reach, dmg) {
    const g = this;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const [wall, at] = g.cast(g.px, g.py, dx, dy);
    let best = fmin(wall, reach);
    let who = -1;
    let keg = -1;
    for (let i = 0, iEnd = g.en.length; i < iEnd; i++) {
      const e = g.en[i];
      if (e.act < A_FALL) {
        const ex = e.x - g.px;
        const ey = e.y - g.py;
        const along = ex * dx + ey * dy;
        const off = Math.abs(ex * dy - ey * dx);
        if (along > 0 && along < best && off < (e.kind === E_COUNT ? 0.6 : 0.4)) {
          best = along;
          who = i;
        }
      }
    }
    for (let i = 0, iEnd = g.ba.length; i < iEnd; i++) {
      const b = g.ba[i];
      if (b.on) {
        const ex = b.x - g.px;
        const ey = b.y - g.py;
        const along = ex * dx + ey * dy;
        if (along > 0 && along < best && Math.abs(ex * dy - ey * dx) < 0.32) {
          best = along;
          keg = i;
        }
      }
    }
    if (keg >= 0) {
      g.ba[keg].fuse = 0.05;
      return;
    }
    if (who >= 0) {
      g.specks(g.px + dx * (best - 0.2), g.py + dy * (best - 0.2), 0.5, 5, hex(0xd0142a));
      g.wound(who, dmg);
      return;
    }
    if (wall < reach) {
      g.specks(g.px + dx * (wall - 0.1), g.py + dy * (wall - 0.1), 0.45, 3, hex(0xb9a58c));
      if (g.map[at] === 83 && g.hold[at] === 0) {
        g.hold[at] = 100000;
        g.secret += 1;
        g.score += 1000;
        g.flow_at = -1;
        g.say(2);
        g.snd(F_SECRET);
      }
    }
  }
  wake(i) {
    const g = this;
    const e = g.en[i];
    if (e.act !== A_IDLE) return;
    g.en[i].act = A_CHASE;
    g.en[i].cool = 0.5 + g.rnd() * 0.8;
    g.snd(e.kind === E_BAT ? F_SCREECH : F_SNARL);
    if (e.kind === E_COUNT) g.say(3);
  }
  wound(i, dmg) {
    const g = this;
    const e = g.en[i].copy();
    if (e.act >= A_FALL) return;
    e.hp -= dmg;
    if (e.act === A_IDLE) e.cool = 0.6;
    g.splash(e.x, e.y, 3, 0.7);
    if (e.hp <= 0) {
      e.act = A_FALL;
      e.t = 0;
      g.kills += 1;
      g.score += e.kind === E_WAITER ? 100 : e.kind === E_BAT ? 50 : e.kind === E_COOPER ? 300 : 5000;
      g.specks(e.x, e.y, 0.5, e.kind === E_COUNT ? 60 : 16, hex(0xd0142a));
      g.splash(e.x, e.y, e.kind === E_COUNT ? 90 : e.kind === E_BAT ? 9 : 26, e.kind === E_COUNT ? 2.6 : 1.3);
      g.snd(F_DIE);
      if (e.kind === E_COUNT) {
        g.shake = 1;
        g.say(4);
        g.bo.length = 0;
      }
    } else {
      g.snd(F_HURT);
      const stun = e.kind === E_WAITER || g.rnd() < 0.12;
      if (stun) {
        e.act = A_PAIN;
        e.t = 0.22;
      } else if (e.act === A_IDLE) e.act = A_CHASE;
    }
    const calls = (e.kind === E_COUNT && (e.phase === 0 && e.hp <= 40 || e.phase === 1 && e.hp <= 20) && e.hp > 0) ? 1 : 0;
    e.phase += calls;
    g.en[i] = e;
    if (calls > 0) {
      g.snd(F_SCREECH);
      for (let k = 0; k < 2; k++) {
        g.spawn(E_BAT, e.x + k * 0.6 - 0.3, e.y);
        const n = g.en.length - 1;
        g.en[n].act = A_CHASE;
      }
    }
  }
  hurt(dmg) {
    const g = this;
    if (g.state !== ST_PLAY) return;
    const d = g.diff === 0 ? (dmg + 1) / 2 | 0 : g.diff === 2 ? dmg * 3 / 2 | 0 : dmg;
    g.hp -= d;
    g.red = fmin(g.red + 0.2 + d * 0.012, 0.55);
    g.shake = fmax(g.shake, 0.5);
    g.snd(F_OUCH);
    g.splash(g.px, g.py, 3, 0.5);
  }
  throw_bolt(x, y, a, v, dmg) {
    const g = this;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    g.bo.push(new Bolt(x + dx * 0.4, y + dy * 0.4, dx * v, dy * v, 5, dmg));
  }
  enemies(dt) {
    const g = this;
    const n = g.en.length;
    for (let i = 0, iEnd = n; i < iEnd; i++) {
      const e = g.en[i].copy();
      if (e.act !== A_DEAD) {
        e.t -= dt;
        e.anim += dt;
        e.cool -= dt;
        const dx = g.px - e.x;
        const dy = g.py - e.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (e.act === A_FALL) {
          if (e.t < -0.45) {
            e.act = A_DEAD;
            if (e.kind === E_COUNT) e.phase = 9;
          }
          g.en[i] = e;
        } else if (e.act === A_IDLE) {
          if (e.t <= 0) {
            e.t = 0.15;
            g.en[i] = e;
            if (d < 13 && g.sees(e.x, e.y, g.px, g.py)) g.wake(i);
          } else {
            g.en[i] = e;
          }
        } else if (e.act === A_PAIN) {
          if (e.t <= 0) e.act = A_CHASE;
          g.en[i] = e;
        } else if (e.act === A_WIND) {
          if (e.t <= 0) {
            e.act = A_CHASE;
            g.en[i] = e;
            g.strike(e, d, angle(dy, dx));
          } else {
            g.en[i] = e;
          }
        } else {
          g.en[i] = g.chase(e, dx, dy, d, dt);
        }
      } else if (e.phase === 9) {
        e.t -= dt;
        g.en[i] = e;
        if (e.t < -2.8 && g.state === ST_PLAY) g.finish();
      }
    }
  }
  strike(e, d, a) {
    const g = this;
    const v = 4.6 + g.diff * 0.8;
    if (e.kind === E_BAT) {
      if (d < 0.95) g.hurt(6);
    } else if (e.kind === E_WAITER) {
      g.throw_bolt(e.x, e.y, a, v, 10);
      g.snd(F_BOLT);
    } else if (e.kind === E_COOPER) {
      if (d < 1.35) {
        g.hurt(20);
      } else {
        for (let k = 0; k < 3; k++) {
          g.throw_bolt(e.x, e.y, a + (k - 1) * 0.24, v * 0.85, 9);
        }
        g.snd(F_BOLT);
      }
    } else {
      const m = e.phase === 0 ? 2 : e.phase === 1 ? 3 : 4;
      for (let k = 0 - m, kEnd = m + 1; k < kEnd; k++) {
        g.throw_bolt(e.x, e.y, a + k * 0.17, v * 0.95, 10);
      }
      g.snd(F_BOLT);
    }
  }
  chase(e0, dx, dy, d, dt) {
    const g = this;
    const e = e0.copy();
    const see = d < 14 && g.sees(e.x, e.y, g.px, g.py);
    const melee = e.kind === E_BAT ? 0.8 : e.kind === E_COOPER ? 1.15 : 0;
    if (e.cool <= 0 && see && (d < melee || e.kind !== E_BAT && d < 11)) {
      e.act = A_WIND;
      e.t = e.kind === E_BAT ? 0.16 : e.kind === E_COUNT ? 0.42 : 0.36;
      e.cool = e.kind === E_BAT ? 0.8 : e.kind === E_WAITER ? 1.5 + g.rnd() * 1.3 : e.kind === E_COOPER ? 1.7 + g.rnd() : 1.35 - e.phase * 0.25 + g.rnd() * 0.5;
      return e;
    }
    let mx = dx / fmax(d, 0.01);
    let my = dy / fmax(d, 0.01);
    if (see) {
      const w = Math.sin(e.anim * (e.kind === E_BAT ? 5 : 1.3) + i32_phase(e.kind)) * (e.kind === E_BAT ? 0.8 : 0.7);
      const keep = (e.kind === E_WAITER && d < 2.4) ? -0.6 : (e.kind === E_COUNT && d < 3.2) ? -0.3 : 1;
      const ax = mx * keep - my * w;
      my = my * keep + mx * w;
      mx = ax;
    } else {
      const c = cell(e.x, e.y);
      let best = g.flow[c];
      let to = c;
      for (let k = 0; k < 4; k++) {
        const n = c + (k === 0 ? 1 : k === 1 ? -1 : k === 2 ? MW : -MW);
        if (n >= 0 && n < 1024 && g.flow[n] < best) {
          best = g.flow[n];
          to = n;
        }
      }
      const tx = to % MW + 0.5 - e.x;
      const ty = (to / MW | 0) + 0.5 - e.y;
      const l = fmax(Math.sqrt(tx * tx + ty * ty), 0.01);
      mx = tx / l;
      my = ty / l;
      if (best >= 9999) return e;
    }
    for (let k = 0, kEnd = g.en.length; k < kEnd; k++) {
      const o = g.en[k];
      const ox = e.x - o.x;
      const oy = e.y - o.y;
      const q = ox * ox + oy * oy;
      if (o.act < A_FALL && q > 0.0001 && q < 0.5) {
        mx += ox * 1.4;
        my += oy * 1.4;
      }
    }
    const v = (e.kind === E_BAT ? 3 : e.kind === E_WAITER ? 1.7 : e.kind === E_COOPER ? 1.5 : 2.1) * dt;
    const close = d < 0.62 && mx * dx + my * dy > 0;
    if (!close) {
      if (g.free(e.x + mx * v, e.y, 0.27)) e.x += mx * v;
      if (g.free(e.x, e.y + my * v, 0.27)) e.y += my * v;
    }
    return e;
  }
  bolts(dt) {
    const g = this;
    let i = 0;
    while (i < g.bo.length) {
      const b = g.bo[i].copy();
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      const dx = b.x - g.px;
      const dy = b.y - g.py;
      const hit = dx * dx + dy * dy < 0.1;
      if (hit) g.hurt(b.dmg);
      if (hit || b.life <= 0 || g.solid(cell(b.x, b.y))) {
        g.specks(b.x - b.vx * 0.03, b.y - b.vy * 0.03, 0.45, 8, hex(0xe01c34));
        g.splash(b.x - b.vx * 0.06, b.y - b.vy * 0.06, 5, 0.5);
        const last = g.bo.length - 1;
        g.bo[i] = g.bo[last];
        g.bo.length = last;
      } else {
        g.bo[i] = b;
        i += 1;
      }
    }
  }
  barrels(dt) {
    const g = this;
    for (let i = 0, iEnd = g.ba.length; i < iEnd; i++) {
      const b = g.ba[i].copy();
      if (b.on && b.fuse > 0) {
        b.fuse -= dt;
        if (b.fuse <= 0) {
          b.on = false;
        }
        g.ba[i] = b;
        if (!b.on) g.blast(b.x, b.y);
      }
    }
    let k = 0;
    while (k < g.bm.length) {
      g.bm[k].t += dt;
      if (g.bm[k].t > 0.42) {
        const last = g.bm.length - 1;
        g.bm[k] = g.bm[last];
        g.bm.length = last;
      } else {
        k += 1;
      }
    }
  }
  blast(x, y) {
    const g = this;
    g.bm.push(new Spot(x, y, 0));
    g.snd(F_BOOM);
    g.splash(x, y, 60, 2.2);
    g.specks(x, y, 0.4, 30, hex(0xff8a3a));
    g.muzzle = 1.4;
    for (let i = 0, iEnd = g.en.length; i < iEnd; i++) {
      const e = g.en[i];
      const dx = e.x - x;
      const dy = e.y - y;
      if (e.act < A_FALL && dx * dx + dy * dy < 5 && g.sees(x, y, e.x, e.y)) g.wound(i, 8);
    }
    for (let i = 0, iEnd = g.ba.length; i < iEnd; i++) {
      const b = g.ba[i];
      const dx = b.x - x;
      const dy = b.y - y;
      if (b.on && b.fuse < 0 && dx * dx + dy * dy < 4.5) g.ba[i].fuse = 0.18;
    }
    const dx = g.px - x;
    const dy = g.py - y;
    const q = Math.sqrt(dx * dx + dy * dy);
    g.shake = fmax(g.shake, 1 - q * 0.08);
    if (q < 2.2 && g.sees(x, y, g.px, g.py)) g.hurt(38 * (1 - q / 2.6) | 0);
  }
  specks_move(dt) {
    const g = this;
    let i = 0;
    while (i < g.sp.length) {
      const s = g.sp[i].copy();
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vz -= 7 * dt;
      s.z += s.vz * dt;
      s.life -= dt;
      if (s.life <= 0 || s.z < 0) {
        const last = g.sp.length - 1;
        g.sp[i] = g.sp[last];
        g.sp.length = last;
      } else {
        g.sp[i] = s;
        i += 1;
      }
    }
  }
  pickups() {
    const g = this;
    for (let i = 0, iEnd = g.it.length; i < iEnd; i++) {
      const t = g.it[i];
      const dx = t.x - g.px;
      const dy = t.y - g.py;
      if (t.on && t.spr !== S_LAMP && dx * dx + dy * dy < 0.3) {
        let take = true;
        if (t.spr === S_CORKS) {
          take = g.ammo < 99;
          if (take) {
            g.ammo = clampi(g.ammo + 12, 0, 99);
            g.say(5);
          }
        } else if (t.spr === S_JUG || t.spr === S_GARLIC) {
          take = g.hp < 100;
          if (take) {
            g.hp = clampi(g.hp + (t.spr === S_JUG ? 30 : 12), 0, 100);
            g.say(t.spr === S_JUG ? 6 : 7);
          }
        } else if (t.spr === S_KEY) {
          g.key = true;
          g.flow_at = -1;
          g.say(8);
        } else if (t.spr === S_MAGNUM) {
          g.ammo = clampi(g.ammo + 10, 0, 99);
          g.mag = true;
          g.wep = 1;
          g.say(9);
        } else {
          g.score += 500;
          g.found += 1;
          g.say(13);
        }
        if (take) {
          g.it[i].on = false;
          g.gold = 0.5;
          g.snd((t.spr === S_KEY || t.spr === S_MAGNUM) ? F_FANFARE : t.spr === S_VINTAGE ? F_CLINK : F_PICK);
        }
      }
    }
  }
  // Light at a spot, already dimmed by distance and rounded to visible steps.
  lum(x, y, d) {
    const g = this;
    const ix = x * 4 | 0;
    const iy = y * 4 | 0;
    const l = (x > 0 && y > 0 && ix < 128 && iy < 128) ? g.light[iy * 128 + ix] : 0;
    const v = (0.3 + l) / (1 + d * 0.085) + g.muzzle * 0.9 / (1 + d * d * 0.16);
    const m = v * 256 | 0;
    return m - m % 14;
  }
  draw_view(out) {
    const g = this;
    const ca = Math.cos(g.pa);
    const sa = Math.sin(g.pa);
    const jolt = Math.sin(g.clock * 61) * g.shake * 5;
    const hor = (VH / 2 | 0) + (jolt | 0) + (Math.sin(g.bob * 2) * 1.2 | 0);
    const top = new Int32Array(320);
    const bot = new Int32Array(320);
    for (let sx = 0; sx < SW; sx++) {
      const cam = 2 * (sx + 0.5) / 320 - 1;
      const rx = ca - sa * PLANE * cam;
      const ry = sa + ca * PLANE * cam;
      const ddx = rx === 0 ? 1.0e6 : Math.abs(1 / rx);
      const ddy = ry === 0 ? 1.0e6 : Math.abs(1 / ry);
      let mx = g.px | 0;
      let my = g.py | 0;
      const stx = rx < 0 ? -1 : 1;
      const sty = ry < 0 ? -1 : 1;
      let sdx = (rx < 0 ? g.px - mx : mx + 1 - g.px) * ddx;
      let sdy = (ry < 0 ? g.py - my : my + 1 - g.py) * ddy;
      let side = 0;
      let dist = 40;
      let u = 0;
      let ch = 35;
      for (let _k = 0; _k < 70; _k++) {
        if (sdx < sdy) {
          sdx += ddx;
          mx += stx;
          side = 0;
        } else {
          sdy += ddy;
          my += sty;
          side = 1;
        }
        if (mx < 0 || my < 0 || mx >= MW || my >= MW) break;
        const at = my * MW + mx;
        const k = g.map[at];
        g.seen[at] = true;
        if (k !== 46) {
          const d = side === 0 ? sdx - ddx : sdy - ddy;
          if (k === 68 || k === 71) {
            const dm = d + (side === 0 ? ddx : ddy) * 0.5;
            const h = side === 0 ? g.py + ry * dm : g.px + rx * dm;
            const f = Math.floor(h);
            const same = f | 0 === (side === 0 ? my : mx);
            if (same && h - f < 1 - g.open[at]) {
              dist = dm;
              u = h - f + g.open[at];
              ch = k;
              break;
            }
          } else {
            const h = side === 0 ? g.py + ry * d : g.px + rx * d;
            const f = h - Math.floor(h);
            if (k !== 83 || f < 1 - g.open[at]) {
              dist = d;
              u = k === 83 ? f + g.open[at] : f;
              ch = k;
              break;
            }
          }
        }
      }
      dist = fmax(dist, 0.02);
      g.zb[sx] = dist;
      const h = SCALE / dist;
      const y0 = hor - h * 0.5 | 0;
      const y1 = (hor + h * 0.5 | 0) + 1;
      const a = clampi(y0, 0, VH);
      const b = clampi(y1, 0, VH);
      top[sx] = a;
      bot[sx] = b;
      let l = g.lum(g.px + rx * (dist - 0.08), g.py + ry * (dist - 0.08), dist);
      if (ch === 88) {
        l += 90;
      }
      if (side === 1) {
        l = l * 13 / 16 | 0;
      }
      const tx = clampi(u * 64 | 0, 0, 63);
      const base = wall_tex(ch) * 4096 + tx;
      const step = 64 / h;
      let ty = (a - (hor - h * 0.5)) * step;
      for (let y = a, yEnd = b; y < yEnd; y++) {
        const v = clampi(ty | 0, 0, 63);
        out[y * SW + sx] = lit(g.tex[base + v * 64], l);
        ty += step;
      }
    }
    for (let y = 0; y < VH; y++) {
      const down = y >= hor;
      const row = down ? y - hor + 0.5 : hor - y - 0.5;
      const d = SCALE * 0.5 / fmax(row, 0.5);
      if (d < 30) {
        const x0 = g.px + (ca + sa * PLANE) * d;
        const y0 = g.py + (sa - ca * PLANE) * d;
        const qx = -sa * PLANE * 2 * d / 320;
        const qy = ca * PLANE * 2 * d / 320;
        const base = down ? T_FLOOR * 4096 : T_CEIL * 4096;
        let l = 0;
        for (let sx = 0; sx < SW; sx++) {
          const i = sx;
          if (down && y >= bot[i] || !down && y < top[i]) {
            const wx = x0 + qx * (sx + 0.5);
            const wy = y0 + qy * (sx + 0.5);
            if (sx % 2 === 0 || l === 0) {
              l = g.lum(wx, wy, d);
            }
            const tx = (wx * 64 | 0) & 63;
            let ty = (wy * 64 | 0) & 63;
            let c = g.tex[base + (ty * 64 + tx)];
            if (down && wx > 0 && wy > 0 && wx < 32 && wy < 32) {
              const s = g.stain[(wy * 8 | 0) * 256 + (wx * 8 | 0)];
              if (s > 0) {
                const k = s;
                const o = 255 - k;
                c = ((c & 0xff) * o + 150 * k >>> 8 & 0xff | (c >>> 8 & 0xff) * o + 8 * k >>> 8 << 8 | (c >>> 16 & 0xff) * o + 22 * k >>> 8 << 16) >>> 0;
              }
            }
            out[y * SW + sx] = lit(c, l);
          }
        }
      } else {
        for (let sx = 0; sx < SW; sx++) {
          const i = sx;
          if (down && y >= bot[i] || !down && y < top[i]) {
            out[y * SW + sx] = 0xff080406;
          }
        }
      }
    }
    g.draw_things(out, hor, ca, sa);
  }
  see(v, x, y, ca, sa, spr, z, size, glow) {
    const g = this;
    const dx = x - g.px;
    const dy = y - g.py;
    const d = dx * ca + dy * sa;
    if (d < 0.15 || d > 26) return;
    const s = (dy * ca - dx * sa) / d;
    if (Math.abs(s) > 1.6) return;
    v.push(new Thing(d, s, spr, z, size, glow, x, y));
  }
  draw_things(out, hor, ca, sa) {
    const g = this;
    const v = [];
    for (let i = 0, iEnd = g.it.length; i < iEnd; i++) {
      const t = g.it[i];
      if (t.on) {
        const lamp = t.spr === S_LAMP;
        const lift = t.spr === S_KEY ? 0.12 + Math.sin(g.clock * 3) * 0.05 : 0;
        g.see(v, t.x, t.y, ca, sa, t.spr, lamp ? 0.5 : lift, lamp ? 0.5 : 0.5, lamp || t.spr === S_KEY);
      }
    }
    for (let i = 0, iEnd = g.ba.length; i < iEnd; i++) {
      const b = g.ba[i];
      if (b.on) g.see(v, b.x, b.y, ca, sa, S_BARREL, 0, 0.8, b.fuse > 0);
    }
    for (let i = 0, iEnd = g.en.length; i < iEnd; i++) {
      const e = g.en[i];
      const pose = e.act === A_DEAD ? 5 : e.act === A_FALL ? 4 : e.act === A_PAIN ? 3 : e.act === A_WIND ? 2 : (e.act === A_IDLE && e.kind !== E_BAT) ? 0 : (e.anim * (e.kind === E_BAT ? 9 : 4.5) | 0) & 1;
      const size = e.kind === E_BAT ? 0.62 : e.kind === E_COUNT ? 1.12 : e.kind === E_COOPER ? 0.9 : 0.84;
      const z = (e.kind === E_BAT && e.act < A_FALL) ? 0.24 + Math.sin(e.anim * 6) * 0.06 : 0;
      g.see(v, e.x, e.y, ca, sa, e.kind * 6 + pose, z, size, false);
    }
    for (let i = 0, iEnd = g.bo.length; i < iEnd; i++) {
      const b = g.bo[i];
      g.see(v, b.x, b.y, ca, sa, S_BOLT + ((g.clock * 14 | 0) & 1), 0.2, 0.52, true);
    }
    for (let i = 0, iEnd = g.bm.length; i < iEnd; i++) {
      const b = g.bm[i];
      g.see(v, b.x, b.y, ca, sa, S_BOOM + clampi(b.t * 7.2 | 0, 0, 2), 0, 1 + b.t, true);
    }
    v.sort((a, b) => b.d - a.d);
    for (let i = 0, iEnd = v.length; i < iEnd; i++) {
      const t = v[i];
      g.blit(out, t, hor);
    }
    for (let i = 0, iEnd = g.sp.length; i < iEnd; i++) {
      const s = g.sp[i];
      const dx = s.x - g.px;
      const dy = s.y - g.py;
      const d = dx * ca + dy * sa;
      if (d > 0.2) {
        const sx = 160 + (dy * ca - dx * sa) / d * 242.4 | 0;
        const sy = hor + ((0.5 - s.z) * SCALE / d | 0);
        const r = d < 1.5 ? 3 : d < 4 ? 2 : 1;
        for (let y = sy, yEnd = sy + r; y < yEnd; y++) {
          for (let x = sx, xEnd = sx + r; x < xEnd; x++) {
            if (x >= 0 && x < SW && y >= 0 && y < VH && g.zb[x] > d) {
              out[y * SW + x] = s.col;
            }
          }
        }
      }
    }
  }
  blit(out, t, hor) {
    const g = this;
    const h = SCALE / t.d;
    const size = h * t.size;
    const foot = hor + (0.5 - t.z) * h;
    const left = 160 + t.s * 242.4 - size * 0.5;
    const head = foot - size;
    const step = 64 / size;
    const m = t.glow ? 256 : g.lum(t.x, t.y, t.d) + 26;
    const x0 = clampi(left | 0, 0, SW);
    const x1 = clampi((left + size | 0) + 1, 0, SW);
    const y0 = clampi(head | 0, 0, VH);
    const y1 = clampi((foot | 0) + 1, 0, VH);
    for (let x = x0, xEnd = x1; x < xEnd; x++) {
      if (g.zb[x] > t.d) {
        const u = (x + 0.5 - left) * step | 0;
        if (u >= 0 && u < 64) {
          for (let y = y0, yEnd = y1; y < yEnd; y++) {
            const w = (y + 0.5 - head) * step;
            if (w >= 0 && w < 64) {
              const c = g.spr[t.spr * 4096 + ((w | 0) * 64 + u)];
              if (c !== 0) {
                out[y * SW + x] = lit(c, m);
              }
            }
          }
        }
      }
    }
  }
  draw_gun(out) {
    const g = this;
    const f = g.wep * 2 + ((g.kick > 0.55 && g.ammo > 0) ? 1 : 0);
    const sway = Math.sin(g.bob) * 5;
    const swing = g.ammo <= 0 ? g.kick * 26 : 0;
    const ox = 160 - (GUN_W / 2 | 0) + 14 + (sway | 0) - (swing | 0);
    const oy = VH - GUN_H + 20 + (Math.abs(Math.sin(g.bob) * 5) | 0) + (g.kick * 9 | 0) - (swing | 0);
    const m = clampi(g.lum(g.px, g.py, 0) + 60, 130, 300);
    for (let y = 0; y < GUN_H; y++) {
      const sy = y + oy;
      if (sy >= 0 && sy < VH) {
        for (let x = 0; x < GUN_W; x++) {
          const c = g.gun[f * (GUN_W * GUN_H) + (y * GUN_W + x)];
          if (c !== 0) {
            out[sy * SW + x + ox] = lit(c, m);
          }
        }
      }
    }
  }
  // Centred text in the player's language.
  both(out, es, en, y, k, c) {
    const g = this;
    if (g.en_lang) {
      center(out, en, y, k, c);
    } else {
      center(out, es, y, k, c);
    }
  }
  bar(out) {
    const g = this;
    for (let y = VH; y < SH; y++) {
      for (let x = 0; x < SW; x++) {
        const c = g.tex[T_WOOD * 4096 + ((41 + (y - VH) % 17) * 64 + x % 64)];
        out[y * SW + x] = shade(c, y === VH ? 1.6 : y === VH + 1 ? 0.4 : 0.62);
      }
    }
    const label = 0xff7a9ac0;
    if (g.en_lang) {
      text(out, 'CELLAR', 8, 173, 1, label);
    } else {
      text(out, 'CAVA', 8, 173, 1, label);
    }
    text(out, `${g.level + 1}`, 14, 183, 2, CREAM);
    if (g.en_lang) {
      text(out, 'SCORE', 56, 173, 1, label);
    } else {
      text(out, 'PUNTOS', 56, 173, 1, label);
    }
    text(out, `${g.score}`, 56, 183, 2, CREAM);
    if (g.en_lang) {
      text(out, 'CORKS', 196, 173, 1, label);
    } else {
      text(out, 'CORCHOS', 196, 173, 1, label);
    }
    text(out, `${g.ammo}`, 202, 183, 2, g.ammo < 6 ? WINE : CREAM);
    const full = g.wep === 0 ? GOLD : 0xff50606e;
    const big = !g.mag ? 0xff201c28 : g.wep === 1 ? GOLD : 0xff50606e;
    text(out, '1', 250, 173, 1, full);
    dot(out, 259, 175, 4, 6, full);
    dot(out, 257, 181, 8, 14, full);
    text(out, '2', 272, 173, 1, big);
    dot(out, 282, 173, 5, 6, big);
    dot(out, 279, 179, 11, 16, big);
    if (g.key) {
      for (let y = 0; y < 24; y++) {
        for (let x = 0; x < 18; x++) {
          const c = g.spr[S_KEY * 4096 + ((38 + y) * 64 + 23 + x)];
          if (c !== 0) {
            dot(out, 299 + x, 172 + y, 1, 1, c);
          }
        }
      }
    }
    g.glass(out);
  }
  // Health is the wine left in the glass.
  glass(out) {
    const g = this;
    const cx = 160;
    const level = 187 - g.hp * 0.27;
    const slosh = Math.sin(g.bob * 2) * 1.6 + Math.sin(g.clock * 20) * g.red * 3;
    for (let y = 157; y < 189; y++) {
      const v = (y - 157) / 31;
      const w = 13 * Math.sqrt(fmax(1 - v * v * v, 0)) * (0.86 + 0.14 * Math.sin(v * 3.1));
      for (let x = (cx - w | 0) - 1, xEnd = (cx + w | 0) + 2; x < xEnd; x++) {
        const u = x + 0.5 - cx;
        const a = Math.abs(u);
        const i = y * SW + x;
        if (a > w - 0.6 && a <= w + 0.9) {
          out[i] = 0xffe0e8f0;
        } else if (a <= w) {
          const line = level + slosh * u / 13;
          if (y > line) {
            out[i] = y < line + 1.6 ? 0xff6050ff : u < -w * 0.45 ? 0xff4830e8 : 0xff2814a8;
          } else {
            out[i] = (u < -w * 0.5 && u > -w * 0.72) ? 0xffc8d0d8 : mix(out[i], 0xffb0b8c0, 0.18);
          }
        }
      }
    }
    dot(out, 159, 188, 2, 8, 0xffd8e0e8);
    dot(out, 151, 196, 18, 2, 0xffe8f0f8);
    text(out, `${g.hp}`, 176, 187, 1, g.hp < 30 ? WINE : CREAM);
  }
  message(out) {
    const g = this;
    if (g.msg_t <= 0) return;
    const m = g.msg;
    const y = 24;
    if (m === 1) g.both(out, 'NECESITÁS LA LLAVE', 'YOU NEED THE KEY', y, 1, GOLD);
    if (m === 2) g.both(out, '¡PASADIZO SECRETO! +1000', 'SECRET PASSAGE! +1000', y, 1, GOLD);
    if (m === 3) g.both(out, '¿QUIÉN LO INVITÓ?', 'WHO INVITED YOU?', y, 2, WINE);
    if (m === 4) g.both(out, 'EL CONDE SE HIZO POLVO', 'THE COUNT IS DUST', y, 2, GOLD);
    if (m === 5) g.both(out, '+12 CORCHOS', '+12 CORKS', y, 1, CREAM);
    if (m === 6) g.both(out, 'JARRA DE SANGRÍA +30', 'JUG OF SANGRIA +30', y, 1, CREAM);
    if (m === 7) g.both(out, 'AJO +12', 'GARLIC +12', y, 1, CREAM);
    if (m === 8) g.both(out, 'LLAVE DE ORO', 'GOLD KEY', y, 1, GOLD);
    if (m === 9) g.both(out, '¡MAGNUM! 1,5 LITROS', 'MAGNUM! 1.5 LITRES', y, 2, GOLD);
    if (m === 10) g.both(out, '1 - LA CAVA', '1 - THE CELLAR', y, 2, CREAM);
    if (m === 11) g.both(out, '2 - LOS TONELES', '2 - THE CASKS', y, 2, CREAM);
    if (m === 12) g.both(out, '3 - LA RESERVA DEL CONDE', "3 - THE COUNT'S RESERVE", y, 2, CREAM);
    if (m === 13) g.both(out, 'GRAN RESERVA +500', 'VINTAGE +500', y, 1, GOLD);
  }
  minimap(out) {
    const g = this;
    for (let i = 0; i < 1024; i++) {
      if (g.seen[i]) {
        const ch = g.map[i];
        const c = ch === 46 ? 0xff2a2030 : ch === 68 ? 0xff3c78c0 : ch === 71 ? GOLD : ch === 88 ? 0xff80e090 : 0xff8a8090;
        dot(out, 96 + i % MWU * 4, 20 + (i / MWU | 0) * 4, 4, 4, c);
      }
    }
    const x = 96 + (g.px * 4 | 0);
    const y = 20 + (g.py * 4 | 0);
    dot(out, x - 1, y - 1, 3, 3, WINE);
    dot(out, x + (Math.cos(g.pa) * 4 | 0), y + (Math.sin(g.pa) * 4 | 0), 1, 1, 0xffffffff);
  }
  title(out) {
    const g = this;
    dim(out, 92);
    const k = 7;
    const w = width('SANGRÍA', k);
    const x0 = 160 - (w / 2 | 0);
    const y0 = 34;
    letters(out, 'SANGRÍA', x0 + 3, y0 + 3, k, 0xff08020a);
    letters(out, 'SANGRÍA', x0, y0, k, 0xff2a16c4);
    for (let y = 12, yEnd = y0 + 7 * k; y < yEnd; y++) {
      for (let x = x0, xEnd = x0 + w; x < xEnd; x++) {
        const i = y * SW + x;
        if (out[i] === 0xff2a16c4) {
          const f = 1.5 - (y - y0) * 0.017;
          out[i] = (out[i - 320] === 0xff08020a || (y - y0) % 7 === 0) ? shade(0xff4a34ff, f) : shade(0xff2c18d0, f);
        }
      }
    }
    const foot = y0 + 7 * k;
    for (let x = x0, xEnd = x0 + w; x < xEnd; x++) {
      const above = out[(foot - 1) * SW + x];
      if (above & 0xff > 110 && above >>> 16 & 0xff < 90) {
        const n = hf(x / 3 | 0, 40) * hf(x / 3 | 0, 41) * 46;
        const len = n * (0.75 + 0.25 * Math.sin(g.clock * 0.7 + hf(x / 3 | 0, 42) * 6)) | 0;
        dot(out, x, foot, 1, len, x % 3 === 0 ? 0xff3a24d8 : 0xff2010a0);
      }
    }
    g.both(out, 'UNA BODEGA. MIL VAMPIROS. UNA BOTELLA.', 'ONE CELLAR. TOO MANY VAMPIRES. ONE BOTTLE.', 106, 1, CREAM);
    g.both(out, 'ELEGÍ LA DIFICULTAD', 'CHOOSE THE DIFFICULTY', 121, 1, 0xffffffff);
    for (let i = 0; i < 3; i++) {
      const y = 134 + i * 12;
      const c = i === g.diff ? GOLD : 0xff7a7488;
      if (i === 0) g.both(out, 'FÁCIL: ABSTEMIO', 'EASY: DESIGNATED DRIVER', y, 1, c);
      if (i === 1) g.both(out, 'NORMAL: UN VASITO', 'NORMAL: JUST ONE GLASS', y, 1, c);
      if (i === 2) g.both(out, 'DIFÍCIL: DAMAJUANA', 'HARD: THE WHOLE BARREL', y, 1, c);
      if (i === g.diff) {
        text(out, '>', 76 + (Math.sin(g.clock * 6) * 2 | 0), y, 1, GOLD);
        text(out, '<', 238 - (Math.sin(g.clock * 6) * 2 | 0), y, 1, GOLD);
      }
    }
    if ((g.clock * 1.6 | 0) % 4 !== 3) g.both(out, 'DISPARÁ PARA EMPEZAR', 'FIRE TO START', 178, 1, 0xffffffff);
  }
  row(out, es, en, v, y) {
    const g = this;
    if (g.en_lang) {
      text(out, en, 72, y, 1, 0xffa8b8d0);
    } else {
      text(out, es, 72, y, 1, 0xffa8b8d0);
    }
    text(out, v, 248 - width(v, 1), y, 1, CREAM);
  }
  report(out) {
    const g = this;
    const fin = g.state === ST_WIN;
    dim(out, 70);
    if (fin) {
      g.both(out, 'LA BODEGA ES TUYA', 'THE CELLAR IS YOURS', 26, 2, GOLD);
    } else {
      g.both(out, 'CAVA LIMPIA', 'CELLAR CLEARED', 26, 2, GOLD);
    }
    const t = g.t;
    if (t > 0.3) g.row(out, 'TIEMPO', 'TIME', clock_text(fin ? g.total : g.time), 62);
    if (t > 0.6) g.row(out, 'VAMPIROS', 'VAMPIRES', fin ? `${g.all_kills}/${g.all_kill_n}` : `${g.kills}/${g.kill_n}`, 78);
    if (t > 0.9 && !fin) g.row(out, 'GRAN RESERVA', 'VINTAGES', `${g.found}/${g.loot_n}`, 94);
    if (t > 0.9 && !fin) g.row(out, 'SECRETOS', 'SECRETS', `${g.secret}/1`, 110);
    if (t > 1.2) g.row(out, 'PUNTOS', 'SCORE', `${g.score}`, fin ? 94 : 126);
    if (fin && t > 1.8) g.both(out, 'NO QUEDÓ NI UNA GOTA.', 'NOT A DROP LEFT.', 122, 1, 0xff7060ff);
    if (t > (fin ? 2.5 : 1.3) && (g.clock * 1.6 | 0) % 4 !== 3) g.both(out, 'DISPARÁ PARA SEGUIR', 'FIRE TO CONTINUE', 156, 1, 0xffffffff);
  }
  // Draws the whole 320x200 picture for the current state.
  draw(out) {
    const g = this;
    if (out.length < 64000) return;
    g.draw_view(out);
    if (g.state === ST_TITLE) {
      for (let i = 53760; i < 64000; i++) {
        out[i] = 0xff080406;
      }
      g.title(out);
      return;
    }
    if (g.state === ST_PLAY) {
      g.draw_gun(out);
      if (g.t < 0.5) {
        tint(out, 10, 4, 8, 1 - g.t * 2);
      }
      const cx = 160;
      for (let k = 3; k < 6; k++) {
        out[80 * 320 + cx + k + 320 * 4] = CREAM;
        out[80 * 320 + cx - k + 320 * 4] = CREAM;
        out[(84 + k) * 320 + cx] = CREAM;
        out[(84 - k) * 320 + cx] = CREAM;
      }
    }
    if (g.red > 0) {
      tint(out, 200, 8, 20, g.red);
    }
    if (g.gold > 0) {
      tint(out, 255, 210, 90, g.gold * 0.35);
    }
    if (g.state === ST_PLAY) {
      if (g.showmap) g.minimap(out);
      g.message(out);
    }
    if (g.state === ST_DEAD) {
      curtain(out, g.t, VH);
    }
    g.bar(out);
    if (g.state === ST_DEAD && g.t > 1.1) {
      g.both(out, 'TE QUEDASTE SECO', 'YOU RAN DRY', 62, 3, CREAM);
      if (g.t > 1.3) g.both(out, 'DISPARÁ PARA OTRA RONDA', 'FIRE FOR ANOTHER ROUND', 104, 1, GOLD);
    }
    if (g.state === ST_STATS || g.state === ST_WIN) g.report(out);
  }
}
class Thing {
  constructor(d, s, spr, z, size, glow, x, y) {
    this.d = d; this.s = s; this.spr = spr; this.z = z; this.size = size; this.glow = glow; this.x = x; this.y = y;
  }
  copy() { return new Thing(this.d, this.s, this.spr, this.z, this.size, this.glow, this.x, this.y); }
}
