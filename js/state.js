// The whole running game as a list of numbers, to hand it over to the Blood version and back. Written by tools/tojs.py.
function saveGame(g, out) {
  let p = 0;
  for (let i = 0; i < 1024; i++) out[p + i] = g.map[i]; p += 1024;
  for (let i = 0; i < 1024; i++) out[p + i] = g.open[i]; p += 1024;
  for (let i = 0; i < 1024; i++) out[p + i] = g.hold[i]; p += 1024;
  for (let i = 0; i < 1024; i++) out[p + i] = g.seen[i]; p += 1024;
  for (let i = 0; i < 1024; i++) out[p + i] = g.flow[i]; p += 1024;
  for (let i = 0; i < 16384; i++) out[p + i] = g.light[i]; p += 16384;
  for (let i = 0; i < 65536; i++) out[p + i] = g.stain[i]; p += 65536;
  out[p++] = g.en.length; for (const v of g.en) { out[p + 0] = v.kind; out[p + 1] = v.x; out[p + 2] = v.y; out[p + 3] = v.hp; out[p + 4] = v.act; out[p + 5] = v.t; out[p + 6] = v.cool; out[p + 7] = v.anim; out[p + 8] = v.phase; p += 9; }
  out[p++] = g.it.length; for (const v of g.it) { out[p + 0] = v.spr; out[p + 1] = v.x; out[p + 2] = v.y; out[p + 3] = v.on; p += 4; }
  out[p++] = g.bo.length; for (const v of g.bo) { out[p + 0] = v.x; out[p + 1] = v.y; out[p + 2] = v.vx; out[p + 3] = v.vy; out[p + 4] = v.life; out[p + 5] = v.dmg; p += 6; }
  out[p++] = g.ba.length; for (const v of g.ba) { out[p + 0] = v.x; out[p + 1] = v.y; out[p + 2] = v.fuse; out[p + 3] = v.on; p += 4; }
  out[p++] = g.sp.length; for (const v of g.sp) { out[p + 0] = v.x; out[p + 1] = v.y; out[p + 2] = v.z; out[p + 3] = v.vx; out[p + 4] = v.vy; out[p + 5] = v.vz; out[p + 6] = v.life; out[p + 7] = v.col & 0xffffff; p += 8; }
  out[p++] = g.bm.length; for (const v of g.bm) { out[p + 0] = v.x; out[p + 1] = v.y; out[p + 2] = v.t; p += 3; }
  out[p++] = g.px;
  out[p++] = g.py;
  out[p++] = g.pa;
  out[p++] = g.vx;
  out[p++] = g.vy;
  out[p++] = g.hp;
  out[p++] = g.ammo;
  out[p++] = +g.mag;
  out[p++] = g.wep;
  out[p++] = +g.key;
  out[p++] = g.cool;
  out[p++] = g.kick;
  out[p++] = g.bob;
  out[p++] = g.shake;
  out[p++] = g.red;
  out[p++] = g.gold;
  out[p++] = g.muzzle;
  out[p++] = g.state;
  out[p++] = g.t;
  out[p++] = g.clock;
  out[p++] = g.level;
  out[p++] = g.diff;
  out[p++] = +g.en_lang;
  out[p++] = g.score;
  out[p++] = g.time;
  out[p++] = g.total;
  out[p++] = g.kills;
  out[p++] = g.kill_n;
  out[p++] = g.found;
  out[p++] = g.loot_n;
  out[p++] = g.secret;
  out[p++] = g.all_kills;
  out[p++] = g.all_kill_n;
  out[p++] = g.s_hp;
  out[p++] = g.s_ammo;
  out[p++] = +g.s_mag;
  out[p++] = g.s_score;
  out[p++] = g.msg;
  out[p++] = g.msg_t;
  out[p++] = g.ev >>> 16; out[p++] = g.ev & 65535;
  out[p++] = g.prev >>> 16; out[p++] = g.prev & 65535;
  out[p++] = g.rng >>> 16; out[p++] = g.rng & 65535;
  out[p++] = g.flow_at;
  out[p++] = +g.showmap;
  return p;
}
function loadGame(g, s) {
  let p = 0;
  for (let i = 0; i < 1024; i++) g.map[i] = s[p + i]; p += 1024;
  for (let i = 0; i < 1024; i++) g.open[i] = s[p + i]; p += 1024;
  for (let i = 0; i < 1024; i++) g.hold[i] = s[p + i]; p += 1024;
  for (let i = 0; i < 1024; i++) g.seen[i] = s[p + i]; p += 1024;
  for (let i = 0; i < 1024; i++) g.flow[i] = s[p + i]; p += 1024;
  for (let i = 0; i < 16384; i++) g.light[i] = s[p + i]; p += 16384;
  for (let i = 0; i < 65536; i++) g.stain[i] = s[p + i]; p += 65536;
  g.en.length = 0; for (let i = s[p++]; i > 0; i--) { g.en.push(new Enemy(s[p + 0], s[p + 1], s[p + 2], s[p + 3], s[p + 4], s[p + 5], s[p + 6], s[p + 7], s[p + 8])); p += 9; }
  g.it.length = 0; for (let i = s[p++]; i > 0; i--) { g.it.push(new Item(s[p + 0], s[p + 1], s[p + 2], s[p + 3] !== 0)); p += 4; }
  g.bo.length = 0; for (let i = s[p++]; i > 0; i--) { g.bo.push(new Bolt(s[p + 0], s[p + 1], s[p + 2], s[p + 3], s[p + 4], s[p + 5])); p += 6; }
  g.ba.length = 0; for (let i = s[p++]; i > 0; i--) { g.ba.push(new Barrel(s[p + 0], s[p + 1], s[p + 2], s[p + 3] !== 0)); p += 4; }
  g.sp.length = 0; for (let i = s[p++]; i > 0; i--) { g.sp.push(new Speck(s[p + 0], s[p + 1], s[p + 2], s[p + 3], s[p + 4], s[p + 5], s[p + 6], (0xff000000 | s[p + 7]) >>> 0)); p += 8; }
  g.bm.length = 0; for (let i = s[p++]; i > 0; i--) { g.bm.push(new Spot(s[p + 0], s[p + 1], s[p + 2])); p += 3; }
  g.px = s[p++];
  g.py = s[p++];
  g.pa = s[p++];
  g.vx = s[p++];
  g.vy = s[p++];
  g.hp = s[p++];
  g.ammo = s[p++];
  g.mag = s[p++] !== 0;
  g.wep = s[p++];
  g.key = s[p++] !== 0;
  g.cool = s[p++];
  g.kick = s[p++];
  g.bob = s[p++];
  g.shake = s[p++];
  g.red = s[p++];
  g.gold = s[p++];
  g.muzzle = s[p++];
  g.state = s[p++];
  g.t = s[p++];
  g.clock = s[p++];
  g.level = s[p++];
  g.diff = s[p++];
  g.en_lang = s[p++] !== 0;
  g.score = s[p++];
  g.time = s[p++];
  g.total = s[p++];
  g.kills = s[p++];
  g.kill_n = s[p++];
  g.found = s[p++];
  g.loot_n = s[p++];
  g.secret = s[p++];
  g.all_kills = s[p++];
  g.all_kill_n = s[p++];
  g.s_hp = s[p++];
  g.s_ammo = s[p++];
  g.s_mag = s[p++] !== 0;
  g.s_score = s[p++];
  g.msg = s[p++];
  g.msg_t = s[p++];
  g.ev = ((s[p] << 16) | s[p + 1]) >>> 0; p += 2;
  g.prev = ((s[p] << 16) | s[p + 1]) >>> 0; p += 2;
  g.rng = ((s[p] << 16) | s[p + 1]) >>> 0; p += 2;
  g.flow_at = s[p++];
  g.showmap = s[p++] !== 0;
}
