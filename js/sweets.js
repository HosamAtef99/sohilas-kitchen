// نواعم العيد (١٣ صنف + علبة على ميزان) والحلويات السريعة.
import { T, TAU, clamp, lerp, smooth, rng, Spring, std, glossy, grainNormals, canvasTexture, merge, mtx, surface, swirl, heartGeo, heartShape, shadowed } from './kit.js';

const GOLD = '#dd9d4e', PALE = '#f1c684', SUGAR = '#fffaf1', CHOC = '#5a3121', MILK = '#7d4a2e', JAM = '#c8102e', NUTS = ['#a5683a', '#8a5228', '#c79257'], PIST = ['#8fbf3f', '#6f9e2e', '#b4d264'], GHEE = '#fdf1da';
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const _w = new T.Color();
const sugar = (base, lo, hi, amt = .95) => (c, v) => c.set(base).lerp(_w.set(SUGAR), clamp(smooth(lo, hi, v.y) * amt - (hash(v.x, v.y, v.z) < .2 ? .35 : 0)));

const mats = {};
const matte = () => mats.m ??= std('#fff', { vertexColors: true, roughness: .84 });
const shiny = () => mats.g ??= glossy('#fff', { vertexColors: true, roughness: .16, clearcoat: .7 });

const dome = (h, n = 0, amp = 0, ring = 0) => surface(n ? n * 6 : 40, 22, (u, w, p) => {
  const v = 1 - w, a = u * TAU, t = v * Math.PI * .6;
  const r = Math.pow(Math.sin(t), .82) * (1 + amp * Math.cos(n * a) * smooth(.3, .6, v));
  p[0] = r * Math.sin(a); p[2] = r * Math.cos(a);
  p[1] = Math.max(-.16, h * Math.cos(t)) - ring * Math.exp(-Math.pow((v - .36) / .05, 2)) + amp * .5 * Math.cos(n * a) * smooth(.3, .5, v) * smooth(.95, .7, v);
}, true);
const bend = (g, f) => { const P = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); f(v); P.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
const ball = (r = 1, a = 20, b = 14) => new T.SphereGeometry(r, a, b);
const flat = g => g.rotateX(-Math.PI / 2);
function scallop(R, amp, n, hole) {
  const ring = (q, k, m) => Array.from({ length: 96 }, (_, i) => { const a = i / 96 * TAU, r = q * (1 - k + k * Math.pow(Math.abs(Math.cos(a * m / 2)), .7)); return new T.Vector2(r * Math.cos(a), r * Math.sin(a)); });
  const s = new T.Shape(ring(R, amp, n));
  if (hole) s.holes.push(new T.Path(ring(hole, .2, 8)));
  return s;
}
const slab = (shape, depth, bevel) => flat(new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 12 }));
function scatter(seed, n, r0, y, size, cols, yJit = .06) {
  const R = rng(seed), g = new T.IcosahedronGeometry(1, 0);
  return Array.from({ length: n }, () => { const a = R() * TAU, q = r0 * Math.sqrt(R()), s = size * (.7 + R() * .6); return { g, m: mtx(q * Math.sin(a), y - q * q * .28 + R() * yJit, q * Math.cos(a), R() * 6, R() * 6, 0, s, s * .7, s * .85), c: cols[Math.floor(R() * cols.length)] }; });
}
// يغطي القبة بفتات مكسرات متوزع عليها كلها
function coat(seed, n, h, size, cols, tmax = 1.75) {
  const R = rng(seed), g = new T.BoxGeometry(1.5, 1.5, 1.5);
  return Array.from({ length: n }, (_, i) => { const a = i * 2.39996 + R() * .25, t = Math.acos(1 - (i + R()) / n * (1 - Math.cos(tmax))), q = Math.pow(Math.sin(t), .82), s = size * (.65 + R() * .7); return { g, m: mtx(q * Math.sin(a), Math.max(-.1, h * Math.cos(t)), q * Math.cos(a), R() * 6, R() * 6, 0, s, s * .75, s * .9), c: cols[Math.floor(R() * cols.length)] }; });
}
const ridge = v => .5 + .5 * Math.sin(v.x * 15 + Math.sign(v.z) * 1.6 + v.z * 6);
const walnut = y => [{ g: bend(ball(1, 56, 36), v => { const e = ridge(v), k = 1 - .13 * e, cut = Math.exp(-Math.pow(v.z / .13, 2)); v.set(v.x * .52 * (1 - .06 * e), (v.y * .3 * k - (v.y > 0 ? .13 * cut : 0)), v.z * .4 * k); }), m: mtx(0, y, 0, 0, .5, 0), c: (c, v) => c.set('#e2b87c').lerp(_w.set('#a26a35'), clamp(.75 * smooth(.62, .98, .5 + .5 * Math.sin(v.x / .52 * 15 + Math.sign(v.z) * 1.6 + v.z / .4 * 6)) + .9 * Math.exp(-Math.pow(v.z / .05, 2)))) }];
const almond = (x, y, z, ry, c, s = 1) => ({ g: ball(1, 14, 10), m: mtx(x, y, z, 0, ry, 0, .2 * s, .07 * s, .11 * s), c });

const KAHK = () => ({ g: dome(.7, 20, .045, .09), c: (c, v) => { const q = Math.hypot(v.x, v.z), n = Math.cos(20 * Math.atan2(v.x, v.z)) * smooth(.3, .62, q); c.set('#d08a3c').lerp(_w.set(SUGAR), clamp(smooth(.0, .5, v.y + n * .2) * .97 - (hash(v.x, v.y, v.z) < .16 ? .4 : 0) - .75 * Math.exp(-Math.pow((q - .52) / .05, 2)))); } });
// كل صنف: [أجزاء مطفية، أجزاء لامعة]
const RECIPES = {
  kahk: () => [[KAHK()], []],
  kahkMalban: () => [[KAHK()], [[-.14, .1, .4], [.17, -.02, 1.1], [-.01, -.2, .2]].map(([x, z, r]) => ({ g: new T.BoxGeometry(.24, .2, .24), m: mtx(x, .66, z, .1, r, .1), c: '#e5486f' }))],
  kahkFostoq: () => [[KAHK(), ...scatter(4, 34, .5, .66, .085, PIST)], []],
  gawGamal: () => [[{ g: dome(.8), c: '#c98a4a' }, ...coat(9, 300, .8, .085, ['#d9a868', '#b67a3e', '#e8c08a', '#9c6430']), ...walnut(.84)], []],
  gawFostoq: () => [[{ g: dome(.8), c: '#7da53a' }, ...coat(12, 300, .8, .085, ['#a5cc4f', '#7fae35', '#c3de72', '#6b962c'])], [almond(-.13, .85, .03, .9, '#94bf45', 1.25), almond(.15, .85, -.02, -.5, '#7fb03a', 1.25)]],
  petitfour: () => {
    const shell = k => bend(ball(1, 40, 18), v => { const w = 1 + .1 * Math.cos(v.x * 17 + v.z * 3); v.set(v.x * 1.02, v.y * .3 * w * k, v.z * .62 * w); });
    return [[{ g: shell(1), m: mtx(0, .1, 0), c: (c, v) => c.set(PALE).lerp(_w.set(GOLD), smooth(.2, -.1, v.y)) }], [
      { g: ball(1, 24, 10), m: mtx(0, .27, 0, 0, 0, 0, .9, .07, .54), c: JAM },
      { g: shell(1), m: mtx(0, .46, 0), c: (c, v) => c.set(v.x > -.08 + .06 * Math.sin(v.z * 11) ? CHOC : '#f3cb8c') },
      ...Array.from({ length: 22 }, (_, i) => ({ g: new T.BoxGeometry(.12, .035, .035), m: mtx(.12 + hash(i, 2, 3) * .74, .755 - Math.pow(hash(i, 2, 3) * .8, 2) * .32, (hash(i, 5, 1) - .5) * .62, 0, hash(i, 1, 8) * 6, 0), c: ['#ffffff', '#ff8fb0', '#8fdcd5', '#ffd968'][i % 4] })),
    ]];
  },
  milka: () => [[{ g: slab(scallop(.98, .07, 22), .2, .1), c: (c, v) => c.set(PALE).lerp(_w.set(GOLD), smooth(.78, 1, Math.hypot(v.x, v.z))) }], [{ g: flat(heartGeo(.46, .26, .2)), m: mtx(0, .42, .02, 0, 0, 0, 1), c: MILK }]],
  sableJam: () => sable(JAM), sableNutella: () => sable('#4e2714'),
  neshader: () => [Array.from({ length: 8 }, (_, i) => ({ g: new T.CapsuleGeometry(.155, .92, 5, 10), m: mtx((i - 3.5) * .245, .15, 0, Math.PI / 2, 0, 0, 1, 1, 1.05), c: (c, v) => c.set('#e6b064').lerp(_w.set('#b87632'), smooth(.42, .62, Math.abs(v.y)) * .8 + hash(v.x, v.y, i) * .12) })), []],
  ghorayeba: () => [[{ g: dome(.66), c: (c, v) => c.set(GHEE).lerp(_w.set('#f0d3a0'), smooth(.08, -.12, v.y)) }], [almond(0, .69, 0, .6, '#8bb544', 1.1)]],
  ghorayebaNuts: () => [[{ g: bend(new T.TorusGeometry(.62, .37, 16, 40).rotateX(Math.PI / 2), v => { v.y = v.y * .92 + .18; }), c: (c, v) => c.set(GHEE).lerp(_w.set('#f0d3a0'), smooth(.12, -.1, v.y)) }, ...scatter(21, 30, .4, .3, .12, [...NUTS, PIST[0]], .16)], []],
  coffee: () => [[{ g: bend(ball(1, 48, 28), v => { const q = v.z + .13 * Math.sin(v.x * 2.6); v.y = v.y * .52 - (v.y > 0 ? .3 * Math.exp(-Math.pow(q / .11, 2)) * smooth(1, .7, Math.abs(v.x)) : 0); v.y = Math.max(v.y, -.16); v.z *= .74; }), m: mtx(0, .1, 0), c: (c, v) => c.set('#8a5530').lerp(_w.set('#4d2a16'), Math.exp(-Math.pow((v.z / .74 + .13 * Math.sin(v.x * 2.6)) / .14, 2)) * (v.y > -.1 ? 1 : 0)) }], []],
};
RECIPES.biscuit = () => { const [a] = RECIPES.neshader(); a.forEach(p => { p.c = (c, v) => c.set('#f0c988').lerp(_w.set('#cf9450'), smooth(.42, .62, Math.abs(v.y)) * .8); }); return [a, []]; };
function sable(fill) {
  const tint = (lo, hi) => (c, v) => c.set('#e2a860').lerp(_w.set(SUGAR), smooth(lo, hi, v.y) * .95);
  return [[{ g: slab(scallop(1, .1, 16), .1, .07), c: '#dca45c' }, { g: slab(scallop(1, .1, 16, .5), .12, .07), m: mtx(0, .2, 0), c: tint(.02, .2) }], [{ g: ball(1, 30, 12), m: mtx(0, .26, 0, 0, 0, 0, .52, .2, .52), c: fill }]];
}

const built = {};
export function cookie(id) {
  const k = built[id] ??= RECIPES[id] ? RECIPES[id]().map(p => p.length ? merge(p) : null) : null, g = new T.Group();
  if (!k) return g;
  k.forEach((geo, i) => { if (!geo) return; const m = new T.Mesh(geo, i ? shiny() : matte()); m.userData.shared = true; m.castShadow = m.receiveShadow = true; g.add(m); });
  return g;
}

/* ---------- العلبة والميزان ---------- */
const AQUA = '#86d9d2', PINK = '#ff7ba3', CORAL = '#f28b7d', TEAL = '#0f8a86';
const rounded = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };

function giftBox() {
  const g = new T.Group(), body = new T.Mesh(slab(rounded(1.5, 1.05, .08), .42, .03), std(AQUA, { roughness: .5 }));
  const lid = new T.Mesh(slab(rounded(1.6, 1.15, .1), .13, .04), std(PINK, { roughness: .45 })); lid.position.y = .43;
  const rb = std('#fffaf4', { roughness: .4 });
  const a = new T.Mesh(new T.BoxGeometry(.17, .66, 1.18), rb), b = new T.Mesh(new T.BoxGeometry(1.64, .66, .17), rb); a.position.y = b.position.y = .33;
  g.add(body, lid, a, b);
  for (const k of [1, -1]) { const t = new T.Mesh(new T.TorusGeometry(.14, .05, 10, 22), rb); t.position.set(k * .15, .74, 0); t.scale.set(1.15, .75, 1); t.rotation.set(0, k * .35, k * .35); g.add(t); }
  return shadowed(g);
}

export class EidBox {
  constructor() {
    this.root = new T.Group(); this.slots = []; this.fx = []; this.kg = new Spring(0, 60, 6); this.sink = new Spring(0, 260, 10); this.extra = []; this.range = 5; this.cols = 6; this.rows = 4;
    this.scale(); this.box();
    for (let i = 0; i < 6; i++) {
      const g = giftBox(), s = new Spring(.001, 170, 12), side = i % 2 ? 1 : -1, lvl = Math.floor(i / 2);
      g.position.set(side * (lvl === 1 ? 1.0 : lvl === 2 ? 1.02 : 1.08), lvl === 1 ? .62 : lvl === 2 ? 1.24 : 0, -1.75 + lvl * .05); g.rotation.y = side * (.18 - lvl * .16); g.scale.setScalar(.001); g.visible = false;
      this.root.add(g); this.extra.push([s, g]);
    }
  }
  scale() {
    const g = this.stand = new T.Group();
    const body = new T.Mesh(new T.ExtrudeGeometry((() => { const s = new T.Shape(); s.moveTo(-1.02, 0); s.quadraticCurveTo(-1.1, .02, -1.07, .12); s.lineTo(-.78, .82); s.quadraticCurveTo(-.74, .92, -.62, .92); s.lineTo(.62, .92); s.quadraticCurveTo(.74, .92, .78, .82); s.lineTo(1.07, .12); s.quadraticCurveTo(1.1, .02, 1.02, 0); s.closePath(); return s; })(), { depth: 1.1, bevelEnabled: true, bevelThickness: .08, bevelSize: .06, bevelSegments: 5 }), std(CORAL, { roughness: .36 }));
    body.position.z = -.55; g.add(body);
    this.dial = new T.Mesh(new T.CircleGeometry(.385, 48), new T.MeshStandardMaterial({ roughness: .5 })); this.dial.position.set(0, .47, .64);
    const rim = new T.Mesh(new T.TorusGeometry(.395, .032, 12, 56), std('#fffaf4', { roughness: .25 })); rim.position.copy(this.dial.position);
    this.needle = new T.Group(); const nd = new T.Mesh(new T.ConeGeometry(.022, .31, 4), std('#c02535', { roughness: .4 })); nd.position.y = .13; const hub = new T.Mesh(ball(.04), std('#4b2c2d', { roughness: .3 }));
    this.needle.add(nd, hub); this.needle.position.set(0, .47, .665); g.add(this.dial, rim, this.needle);
    for (const [x, z] of [[-.8, .4], [.8, .4], [-.8, -.4], [.8, -.4]]) { const f = new T.Mesh(new T.CylinderGeometry(.09, .1, .09, 16), std('#4b2c2d', { roughness: .6 })); f.position.set(x, -.03, z); g.add(f); }
    this.root.add(shadowed(g)); this.face(5);
  }
  face(max) {
    this.range = max; this.dial.material.map?.dispose();
    this.dial.material.map = canvasTexture(320, 320, c => {
      c.fillStyle = '#fffdf8'; c.fillRect(0, 0, 320, 320); c.translate(160, 160); c.strokeStyle = c.fillStyle = '#4b2c2d'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let i = 0; i <= 50; i++) { const a = -2.5 + i / 50 * 5, b = i % 10 === 0, s = Math.sin(a), k = -Math.cos(a); c.lineWidth = b ? 6 : 2.5; c.beginPath(); c.moveTo(s * 146, k * 146); c.lineTo(s * (b ? 122 : 134), k * (b ? 122 : 134)); c.stroke(); if (b) { c.font = '700 34px Marhey, sans-serif'; c.fillText(String(i / 50 * max).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]), s * 98, k * 98); } }
      c.font = '700 30px Marhey, sans-serif'; c.fillStyle = TEAL; c.fillText('كيلو', 0, 88);
    });
    this.dial.material.needsUpdate = true;
  }
  box() {
    const g = this.tray = new T.Group(), out = std(AQUA, { roughness: .5 }), W = 2.72, D = 1.86, H = .34;
    const plate = new T.Mesh(slab(rounded(2.5, 1.7, .3), .05, .03), std('#fffaf4', { roughness: .25 })); plate.position.y = .97; g.add(plate);
    const inside = std('#fff8f0', { roughness: .8 }), y0 = 1.06;
    const wall = (w, d, x, z) => { const m = new T.Mesh(new T.BoxGeometry(w, H, d), out); m.position.set(x, y0 + H / 2, z); g.add(m); };
    const floor = new T.Mesh(new T.BoxGeometry(W, .04, D), inside); floor.position.y = y0; g.add(floor);
    wall(W + .1, .05, 0, D / 2 + .025); wall(W + .1, .05, 0, -D / 2 - .025); wall(.05, D, W / 2 + .025, 0); wall(.05, D, -W / 2 - .025, 0);
    // دانتيل ورق حوالين العلبة
    const lace = std('#ffffff', { roughness: .85, side: T.DoubleSide });
    const strip = (len, n) => surface(n * 10, 3, (u, v, p) => { p[0] = (u - .5) * len; p[1] = v * (.1 + .07 * Math.pow(Math.abs(Math.sin(u * n * Math.PI)), .6)); p[2] = v * .07; });
    for (const [len, n, x, z, r] of [[W, 14, 0, D / 2 - .01, 0], [W, 14, 0, -D / 2 + .01, Math.PI], [D, 10, W / 2 - .01, 0, Math.PI / 2], [D, 10, -W / 2 + .01, 0, -Math.PI / 2]]) { const m = new T.Mesh(strip(len, n), lace); m.position.set(x, y0 + H - .06, z); m.rotation.y = r; g.add(m); }
    const hs = heartShape(.055), hg = new T.ShapeGeometry(hs); for (let i = 0; i < 9; i++) { const m = new T.Mesh(hg, std('#ffffff', { roughness: .5 })); m.position.set((i - 4) * .29, y0 + .15, D / 2 + .053); g.add(m); }
    this.y0 = y0 + .1; this.W = W; this.D = D; this.root.add(shadowed(g));
    this.cups = null; this.items = new T.Group(); g.add(this.items); this.grid(6, 4);
  }
  grid(cols, rows) {
    if (this.cups && this.cols === cols && this.rows === rows) return;
    for (const s of this.slots) if (s) this.items.remove(s.g);
    this.slots = []; this.cols = cols; this.rows = rows;
    if (this.cups) { this.tray.remove(this.cups); this.cups.geometry.dispose(); this.cups.dispose(); }
    const cw = this.W / cols, cd = this.D / rows; this.cell = Math.min(cw, cd);
    const cup = surface(72, 2, (u, v, p) => { const a = u * TAU, r = (.385 + .085 * v + .016 * Math.cos(a * 24)) * this.cell; p[0] = r * Math.sin(a); p[1] = v * .3 * this.cell; p[2] = r * Math.cos(a); }, true);
    this.cups = new T.InstancedMesh(cup, mats.cup ??= std('#fff', { side: T.DoubleSide, roughness: .8 }), cols * rows); const c = new T.Color();
    for (let i = 0; i < cols * rows; i++) { const [x, z] = this.at(i); this.cups.setMatrixAt(i, mtx(x, this.y0, z)); this.cups.setColorAt(i, c.set((i % cols + Math.floor(i / cols)) % 2 ? '#ffffff' : '#ffd3de')); }
    this.cups.receiveShadow = true; this.tray.add(this.cups);
  }
  at(i) { const c = i % this.cols, r = Math.floor(i / this.cols); return [(this.cols / 2 - .5 - c) * this.W / this.cols, (r - this.rows / 2 + .5) * this.D / this.rows]; }

  // ids: صنف كل خانة (أو null)، kg: الوزن الكلي على الميزان
  set(ids, kg, cols = 6, rows = 4) {
    this.grid(cols, rows);
    let d = 0;
    for (let i = 0; i < cols * rows; i++) {
      const id = ids[i] ?? null, cur = this.slots[i];
      if ((cur?.id ?? null) === id) continue;
      if (cur) this.fx.push({ g: cur.g, out: 0 });
      if (!id) { this.slots[i] = null; continue; }
      const g = cookie(id), [x, z] = this.at(i), s = this.cell * .425;
      g.scale.setScalar(s); g.position.set(x, 9, z); g.rotation.y = hash(i, 3, 1) * 6; if (id === 'neshader' || id === 'biscuit' || id === 'petitfour' || id === 'coffee') g.rotation.y = .5 + hash(i, 3, 1) * .3;
      this.items.add(g); this.slots[i] = { id, g }; this.fx.push({ g, y: this.y0 + this.cell * .1, h: 1.5 + hash(i, 9, 2) * .5, wait: d * .045, t: 0, s, spin: (hash(i, 4, 4) - .5) * 3, ry: g.rotation.y, id }); d++;
    }
    const need = kg > 10 ? 20 : kg > 5 ? 10 : 5; if (need !== this.range) this.face(need);
    this.kg.t = Math.min(kg, 20); const n = clamp(Math.ceil(kg / 2) - 1, 0, 6);
    this.extra.forEach(([s, g], i) => { s.t = i < n ? 1 : .001; if (i < n) g.visible = true; });
  }
  hop(id) { for (const s of this.slots) if (s && (!id || s.id === id) && !this.fx.some(f => f.g === s.g)) this.fx.push({ g: s.g, hop: 0, y: this.y0 + this.cell * .1, wait: Math.random() * .12 }); }
  step(dt, time, puff) {
    let busy = this.kg.step(dt) | this.sink.step(dt);
    this.needle.rotation.z = 2.5 - this.kg.v / this.range * 5; this.tray.position.y = this.sink.v;
    for (const [s, g] of this.extra) { if (g.visible) { busy |= s.step(dt); g.scale.setScalar(Math.max(.001, s.v * .8)); if (s.t < .01 && s.v < .02) g.visible = false; } }
    this.fx = this.fx.filter(f => {
      if (f.wait > 0) { f.wait -= dt; return true; }
      if (f.out != null) { f.out += dt * 5; f.g.scale.multiplyScalar(.8); f.g.position.y += dt * 1.6; if (f.out >= 1) { this.items.remove(f.g); return false; } return true; }
      if (f.hop != null) { f.hop += dt * 3.2; const q = Math.min(1, f.hop); f.g.position.y = f.y + Math.sin(q * Math.PI) * .22; return q < 1; }
      f.t += dt; const fall = .36, k = Math.min(1, f.t / fall);
      f.g.position.y = f.y + f.h * (1 - k * k); f.g.rotation.y = f.ry + f.spin * (1 - k);
      if (k < 1) return true;
      if (!f.hit) { f.hit = 1; this.sink.s -= .35; if (puff && /kahk|sable/.test(f.id)) puff(f.g.getWorldPosition(new T.Vector3())); }
      const q = f.t - fall, b = Math.exp(-q * 13) * Math.cos(q * 30); f.g.scale.set(f.s * (1 + .28 * b), f.s * (1 - .38 * b), f.s * (1 + .28 * b));
      if (q > .45) { f.g.scale.setScalar(f.s); return false; } return true;
    });
    return !!busy || this.fx.length > 0;
  }
}

/* ---------- الحلويات السريعة ---------- */
const dough = (c, v, t) => c.set('#e3a258').lerp(_w.set('#8d4a1c'), t);
function cinnamonParts() {
  const turns = 3.1, A = turns * TAU, H = .52, th = .15, at = t => { const a = t * A + .4, r = .07 + .155 * a / TAU * 1.02; return [r * Math.sin(a), r * Math.cos(a), a]; };
  const roll = surface(240, 14, (u, v, p) => {
    const [x, z, a] = at(u), q = v * TAU, cs = Math.cos(q), sn = Math.sin(q), pw = (n, e) => Math.sign(n) * Math.pow(Math.abs(n), e), taper = smooth(0, .03, u) * smooth(1, .97, u);
    const rr = pw(cs, .55) * th * .5 * taper, y = pw(sn, .6) * H * .5 * (.55 + .45 * taper) * (1 - .1 * u);
    p[0] = x + rr * Math.sin(a); p[2] = z + rr * Math.cos(a); p[1] = y + H / 2 + (1 - u) * .07;
  });
  const icing = [], R = rng(8);
  for (let k = 0; k < 5; k++) {
    const pts = []; const x = -.42 + k * .21, w = Math.sqrt(Math.max(.05, .3 - x * x));
    for (let i = 0; i <= 8; i++) { const q = i / 8 * 2 - 1, e = Math.abs(q) > .9; pts.push(new T.Vector3(x + Math.sin(i * 1.4 + k) * .045, .57 + .03 * (1 - q * q) - (e ? .1 + R() * .16 : 0), q * w * (e ? 1.13 : 1))); }
    icing.push({ g: new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .044, 12), c: '#fffdf8' });
    for (const e of [pts[0], pts[8]]) icing.push({ g: ball(.052, 14, 10), m: mtx(e.x, e.y, e.z), c: '#fffdf8' });
  }
  for (let i = 0; i < 12; i++) { const a = R() * TAU, r = .42 * Math.sqrt(R()); icing.push({ g: ball(1, 14, 8), m: mtx(r * Math.sin(a), .585, r * Math.cos(a), 0, 0, 0, .1 + R() * .05, .028, .08 + R() * .05), c: '#fffdf8' }); }
  return [[{ g: roll, c: (c, v) => dough(c, v, clamp(smooth(.5, .3, v.y) * .75 + (hash(v.x, v.y, v.z) - .5) * .12)) }], icing];
}
function tiramisuParts() {
  const layer = (y, h, c) => ({ g: slab(rounded(1.02, .74, .08), h - .04, .02), m: mtx(0, y, 0), c });
  const finger = Array.from({ length: 6 }, (_, i) => ({ g: new T.CapsuleGeometry(.075, .5, 4, 8), m: mtx((i - 2.5) * .165, .125, .12, Math.PI / 2, 0, 0, 1, 1, .8), c: '#c08a55' }));
  return [[layer(0, .1, '#9a6237'), ...finger, layer(.18, .13, '#fff3dc'), layer(.31, .08, '#9a6237'), layer(.39, .13, '#fff6e4'), { g: slab(rounded(1, .72, .08), .02, .015), m: mtx(0, .52, 0), c: (c, v) => c.set('#5b3420').lerp(_w.set('#7b4a2e'), hash(v.x, v.y, v.z)) },
    ...[[-.28, .14], [.02, -.1], [.3, .12]].map(([x, z]) => ({ g: swirl(.15, .19, 7, 2.2, 42, 12), m: mtx(x, .545, z), c: '#fffaf0' })), ...scatter(31, 40, .34, .6, .016, ['#5b3420'], .1)], [almond(-.02, .57, .2, .5, '#3d2010', .7), almond(.16, .57, -.2, 1.2, '#3d2010', .7), almond(-.22, .57, -.17, 2, '#3d2010', .7)]];
}
const cupParts = () => [[{ g: surface(80, 3, (u, v, p) => { const a = u * TAU, r = .3 + .1 * v + .016 * Math.cos(a * 20); p[0] = r * Math.sin(a); p[1] = v * .36; p[2] = r * Math.cos(a); }, true), c: '#ff9bb8' }, { g: dome(.2), m: mtx(0, .35, 0, 0, 0, 0, .41), c: '#c98647' }, { g: swirl(.38, .5, 8, 2.8), m: mtx(0, .38, 0), c: '#fff4ee' }], [{ g: ball(.075), m: mtx(.03, .87, 0), c: JAM }]];
RECIPES.cinnamon = cinnamonParts; RECIPES.tiramisu = tiramisuParts; RECIPES.cupcake = cupParts;

export class SweetTray {
  constructor() {
    this.root = new T.Group(); this.items = []; this.key = '';
    const tray = new T.Mesh(slab(rounded(3.3, 1.95, .5), .07, .05), std('#fffaf4', { roughness: .3 })), rim = new T.Mesh(slab(rounded(3.42, 2.07, .54), .05, .04), std(CORAL, { roughness: .4 }));
    tray.position.y = .05; this.root.add(shadowed(rim), shadowed(tray));
  }
  // list: [[id, n], ...]
  set(list) {
    const want = []; const shown = list.filter(([, n]) => n > 0), use = shown.length ? shown : list.slice(0, 2).map(([id]) => [id, 1]);
    const cols = Math.min(3, use.length);
    use.slice(0, 3).forEach(([id, n], c) => {
      const max = cols === 1 ? 6 : 4, k = Math.min(n, max), w = 3.1 / cols, cx = (cols / 2 - .5 - c) * w, per = cols === 1 ? 3 : cols === 2 && k > 1 ? 2 : 1, rows = Math.ceil(k / per);
      for (let i = 0; i < k; i++) { const r = Math.floor(i / per), inRow = Math.min(per, k - r * per), q = i % per; want.push({ id, key: id + i, x: cx + (inRow / 2 - .5 - q) * (cols === 1 ? 1.02 : .8), z: (r - (rows - 1) / 2) * .86, s: cols === 1 ? 1 : k > 1 ? .8 : 1.3 }); }
    });
    for (const it of this.items) if (!want.some(w => w.key === it.key)) it.s.t = .001;
    for (const w of want) {
      let it = this.items.find(i => i.key === w.key);
      if (!it) { const g = cookie(RECIPES[w.id] ? w.id : 'cupcake'); g.rotation.y = w.id === 'tiramisu' ? -.12 : hash(w.x, w.z, 1) * .8 - .4; it = { key: w.key, g, s: new Spring(.001, 200, 12), x: new Spring(w.x, 120, 16), z: new Spring(w.z, 120, 16) }; this.root.add(g); this.items.push(it); }
      it.s.t = w.s; it.x.t = w.x; it.z.t = w.z;
    }
  }
  hop() { for (const i of this.items) i.s.s = 4; }
  step(dt) {
    let busy = 0;
    this.items = this.items.filter(i => { busy |= i.s.step(dt) | i.x.step(dt) | i.z.step(dt); const v = Math.max(.001, i.s.v); i.g.scale.set(v, v * (1 + i.s.s * .02), v); i.g.position.set(i.x.v, .17, i.z.v); if (i.s.t < .01 && i.s.v < .02) { this.root.remove(i.g); return false; } return true; });
    return !!busy;
  }
}
