// التورتة ثلاثية الأبعاد: بتتبني من اختيارات الزبون وتتقطع عشان تبان الحشوة.
import { T, TAU, clamp, lerp, smooth, rng, Spring, std, glossy, creamNormals, quiltNormals, grainNormals, canvasTexture, merge, mtx, surface, swirl, heartGeo, heartShape, shadowed, dispose } from './kit.js';
import { COLORS, byId } from './menu.js';

const TIERS = {
  s1: [[.47, .46]], s2: [[.6, .52]], s4: [[.74, .57]], s6: [[.88, .62]], s8: [[1.02, .66]], s12: [[1.16, .7]], s15: [[1.3, .76]],
  s25: [[1.3, .62], [.8, .56]], s30: [[1.42, .6], [.98, .54], [.56, .48]],
};
const CORAL = '#f28b7d', CHOCO = '#4b2c2d';
const CUT = .84, CUT_AT = .92; // زاوية القطعة ومكانها (على يمين الواجهة)
const hex = id => byId(COLORS, id)?.hex ?? id;
const lum = h => { const c = new T.Color(h); return .3 * c.r + .59 * c.g + .11 * c.b; };

export const FILL = {
  caramel: { base: '#c67a26', wet: 1, bits: 'ooze', tint: ['#b5651a', '#d88a34'] },
  lemon: { base: '#ffe25e', wet: 1, bits: 'ooze', tint: ['#ffd93b', '#fff0a0'] },
  krokan: { base: '#f4dfbd', wet: 0, bits: 'nuts', tint: ['#a86a35', '#8a5226', '#c98f52'] },
  lotus: { base: '#b46a34', wet: 0, bits: 'crumb', tint: ['#8f4a1e', '#c98146', '#a5592a'] },
  blueberry: { base: '#7a4fa6', wet: 1, bits: 'berry', tint: ['#3d3a86', '#4a3f9a', '#332c6b'] },
  pineapple: { base: '#fff0c4', wet: 0, bits: 'cube', tint: ['#ffd02e', '#ffc21a', '#ffdf66'] },
  sohila: { base: '#ff8db0', wet: 0, bits: 'berry', tint: ['#4b2c2d', '#ffffff', '#f28b7d'] },
  strawberry: { base: '#ffd3da', wet: 0, bits: 'straw', tint: ['#e2323f', '#f0525a', '#d62436'] },
  mango: { base: '#ffe3ab', wet: 0, bits: 'cube', tint: ['#ff9d1c', '#ffae35', '#ff8c0a'] },
};

/* ---------- هندسة ---------- */
function profile(r, h, b, bb) {
  const p = [[0, 0]];
  for (let i = 0; i <= 3; i++) { const a = -Math.PI / 2 + i / 3 * Math.PI / 2; p.push([r - bb + bb * Math.cos(a), bb + bb * Math.sin(a)]); }
  for (let i = 0; i <= 7; i++) { const a = i / 7 * Math.PI / 2; p.push([r - b + b * Math.cos(a), h - b + b * Math.sin(a)]); }
  p.push([(r - b) * .5, h], [0, h]);
  return p;
}
function bodyGeo(r, h, b, bb, start, len, seg) {
  const pts = profile(r, h, b, bb), g = new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg, start, len);
  const uv = g.attributes.uv, arc = [0], k = Math.max(1, Math.round(TAU * r / 1.6)) / TAU;
  for (let j = 1; j < pts.length; j++) arc.push(arc[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
  for (let i = 0; i <= seg; i++) for (let j = 0; j < pts.length; j++) uv.setXY(i * pts.length + j, (start + i / seg * len) * k, arc[j] / 1.6);
  return g;
}
function faceGeo(r, h, b, bb) {
  const s = new T.Shape(profile(r, h, b, bb).map(p => new T.Vector2(...p))), g = new T.ShapeGeometry(s);
  const P = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / r, P.getY(i) / h);
  return g;
}
const bands = h => { const f = .135 * h, s = (h - .06 - 2 * f) / 3; return { s, f, at: [s + f / 2, 2 * s + 1.5 * f] }; };

function cutTexture(r, h, fill, coverHex) {
  const W = 640, H = Math.round(W * h / r), k = H / h, { s, f } = bands(h), R = rng(7);
  return canvasTexture(W, H, c => {
    const y = v => H - v * k;
    c.fillStyle = coverHex; c.fillRect(0, 0, W, H);
    const inner = W * (1 - .055 / r);
    const sponge = (y0, y1) => {
      c.save(); c.beginPath(); c.rect(0, y(y1), inner, y(y0) - y(y1)); c.clip();
      const g = c.createLinearGradient(0, y(y1), 0, y(y0)); g.addColorStop(0, '#f6cf83'); g.addColorStop(.5, '#fbdf9f'); g.addColorStop(1, '#edbd6c');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 620; i++) {
        const x = R() * inner, yy = lerp(y(y1), y(y0), R()), q = 1 + R() * R() * 5;
        c.fillStyle = R() < .6 ? `rgba(196,132,58,${.16 + R() * .3})` : `rgba(255,246,214,${.25 + R() * .4})`;
        c.beginPath(); c.ellipse(x, yy, q * 1.3, q, R() * 3, 0, TAU); c.fill();
      }
      c.restore();
    };
    const F = FILL[fill] ?? FILL.lotus;
    for (let i = 0; i < 3; i++) sponge(i * (s + f), i * (s + f) + s);
    for (let i = 0; i < 2; i++) {
      const a = y(i * (s + f) + s + f), b = y(i * (s + f) + s);
      c.fillStyle = F.base; c.beginPath(); c.moveTo(0, a);
      for (let x = 0; x <= inner; x += 16) c.lineTo(x, a - 2 + Math.sin(x * .05 + i) * 3.5);
      for (let x = inner; x >= 0; x -= 16) c.lineTo(x, b + 2 + Math.sin(x * .043 + i * 2) * 3.5);
      c.fill();
      for (let q = 0; q < 90; q++) { c.fillStyle = F.tint[q % F.tint.length] + '88'; c.beginPath(); c.arc(R() * inner, lerp(a, b, .12 + R() * .76), 1.5 + R() * 4, 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(120,60,30,.16)'; c.fillRect(0, b, inner, 4);
    }
    const g = c.createLinearGradient(0, 0, W * .3, 0); g.addColorStop(0, 'rgba(120,60,30,.22)'); g.addColorStop(1, 'rgba(120,60,30,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  });
}

function drips(r, seed, frontCalm) {
  const R = rng(seed), n = Math.round(r * 15) + 4, d = [];
  for (let i = 0; i < n; i++) d.push({ a: (i + .25 + R() * .5) / n * TAU, w: (.34 + R() * .22) * TAU / n, l: (.1 + R() * R() * .3) * (.62 + r * .4) });
  return a => {
    let L = .045 + .012 * Math.sin(a * n) ;
    for (const q of d) {
      let x = Math.abs(a - q.a) % TAU; if (x > Math.PI) x = TAU - x;
      const u = x / q.w; if (u >= 1) continue;
      let l = q.l;
      if (frontCalm) { let f = Math.abs(q.a) % TAU; if (f > Math.PI) f = TAU - f; l *= lerp(.42, 1, smooth(.45, .95, f)); }
      L = Math.max(L, .045 + l * Math.pow(1 - u * u, .55));
    }
    return L;
  };
}
function dripGeo(r, h, b, start, len, L, t = .032) {
  const nu = Math.max(24, Math.round(len / TAU * 420)), nv = 30, arc = b * Math.PI / 2;
  return surface(nu, nv, (u, v, p) => {
    const a = start + u * len, l = L(a), total = (r - b) + arc + l;
    const d = (v < .16 ? v / .16 * (r - b) : (r - b) + (v - .16) / .84 * (arc + l)), left = Math.max(0, total - d);
    let th = t * Math.sqrt(1 - Math.pow(1 - Math.min(1, left / (t * 1.9)), 2));
    th += .02 * Math.exp(-Math.pow((left - .07) / .06, 2)) * smooth(.1, .3, l);
    let x, y;
    if (d <= r - b) { x = d; y = h + th; }
    else if (d <= r - b + arc) { const q = Math.PI / 2 - (d - (r - b)) / b; x = r - b + (b + th) * Math.cos(q); y = h - b + (b + th) * Math.sin(q); }
    else { x = r + th; y = h - b - (d - (r - b) - arc); }
    p[0] = x * Math.sin(a); p[1] = y; p[2] = x * Math.cos(a);
  }, false, true);
}

/* ---------- زينة ---------- */
const cache = {};
const once = (k, f) => cache[k] ??= f();
const G = {
  kiss: () => once('kiss', () => swirl(.115, .2)),
  shell: () => once('shell', () => swirl(.07, .1, 6, 1.6, 30, 9)),
  pearl: () => once('pearl', () => new T.SphereGeometry(1, 18, 12)),
  strawberry: () => once('straw', () => {
    const pr = [[0, 0], [.028, .008], [.06, .05], [.086, .11], [.09, .15], [.07, .182], [.03, .192], [0, .19]].map(p => new T.Vector2(...p));
    const seeds = [], s = new T.SphereGeometry(.0065, 5, 4), R = rng(3);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) {
      const y = .035 + j * .024, a = (i + (j % 2) * .5) / 9 * TAU, q = [.05, .066, .079, .087, .088, .078][j];
      seeds.push({ g: s, m: mtx(q * Math.sin(a), y, q * Math.cos(a), 0, 0, 0, 1, 1.5, 1), c: '#ffd98a' });
    }
    const leaf = new T.ConeGeometry(.022, .085, 4);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; seeds.push({ g: leaf, m: mtx(.04 * Math.sin(a), .196, .04 * Math.cos(a), Math.PI / 2 * .92 * Math.cos(a), 0, -Math.PI / 2 * .92 * Math.sin(a), 1, 1, .4), c: '#5fae4a' }); }
    return merge([{ g: new T.LatheGeometry(pr, 22), c: (c, v) => c.set('#ff5a5a').lerp(new T.Color('#d3182c'), smooth(.19, .05, v.y)) }, ...seeds]);
  }),
  flower: () => once('flower', () => {
    const petal = new T.SphereGeometry(.075, 14, 10), parts = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; parts.push({ g: petal, m: mtx(.078 * Math.sin(a), .026, .078 * Math.cos(a), 0, a, 0, .72, .26, 1), c: '#ffffff' }); }
    parts.push({ g: new T.SphereGeometry(.036, 14, 10), m: mtx(0, .042, 0, 0, 0, 0, 1, .7, 1), c: '#ffc93c' });
    return merge(parts);
  }),
  leaf: () => once('leaf', () => new T.SphereGeometry(.07, 12, 8).applyMatrix4(mtx(0, 0, .05, 0, 0, 0, .5, .14, 1))),
  heart: () => once('heart', () => heartGeo(.2)),
  heartS: () => once('heartS', () => heartGeo(.085)),
};

function inst(geo, mat, list, colors) {
  const m = new T.InstancedMesh(geo, mat, list.length), c = new T.Color();
  m.userData.shared = true;
  list.forEach((q, i) => { m.setMatrixAt(i, q); if (colors) m.setColorAt(i, c.set(colors[i % colors.length])); });
  m.castShadow = m.receiveShadow = true;
  return m;
}
const inCut = a => { let x = Math.abs(((a - CUT_AT) % TAU + TAU + Math.PI) % TAU - Math.PI); return x < CUT / 2; };
const slot = (r, a, y, f) => ({ a, m: f(r * Math.sin(a), y, r * Math.cos(a), a) });

export function makeStand() {
  const g = new T.Group(), coral = std(CORAL, { roughness: .42 }), white = std('#ffffff', { roughness: .5 }), dark = std(CHOCO, { roughness: .4 });
  const R = 1.72, n = 14;
  const top = new T.Mesh(new T.LatheGeometry([[0, -.07], [R - .05, -.07], [R, -.045], [R, -.02], [R - .03, 0], [0, 0]].map(p => new T.Vector2(...p)), 80), coral);
  const skirt = new T.Mesh(surface(n * 14, 5, (u, v, p) => {
    const a = u * TAU, drop = .17 + .075 * Math.pow(Math.abs(Math.sin(a * n / 2)), .7), q = R + .012 + .05 * v;
    p[0] = q * Math.sin(a); p[1] = -.02 - v * drop; p[2] = q * Math.cos(a);
  }, true, true), std(CORAL, { roughness: .42, side: T.DoubleSide }));
  g.add(top, skirt);
  const hs = new T.ShapeGeometry(heartShape(.052)), L = [];
  for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU; L.push(mtx(R * 1.0245 * Math.sin(a), -.125, R * 1.0245 * Math.cos(a), 0, a, 0)); }
  g.add(inst(hs, white, L));
  const stem = [[0, -1.12], [.68, -1.12], [.7, -1.09], [.62, -1.04], [.32, -.94], [.16, -.82], [.12, -.72], [.18, -.56], [.2, -.44], [.15, -.3], [.2, -.18], [.42, -.09], [0, -.07]];
  g.add(new T.Mesh(new T.LatheGeometry(new T.CatmullRomCurve3(stem.map(p => new T.Vector3(p[0], p[1], 0))).getPoints(60).map(p => new T.Vector2(Math.max(0, p.x), p.y)), 48), coral));
  const loop = s => new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0, 0], [.13, .12, .03], [.27, .11, .02], [.25, 0, 0], [.12, -.03, 0]].map(p => new T.Vector3(p[0] * s, p[1], p[2])), true), 32, .017, 8, true);
  const tail = s => new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0, 0], [.06, -.12, .02], [.05, -.26, .03], [.1, -.36, .03]].map(p => new T.Vector3(p[0] * s, p[1], p[2]))), 20, .015, 8);
  const bow = new T.Group();
  for (const s of [1, -1]) bow.add(new T.Mesh(loop(s), dark), new T.Mesh(tail(s), dark));
  bow.add(new T.Mesh(new T.SphereGeometry(.034, 12, 10), dark));
  bow.position.set(0, -.13, R + .1); bow.scale.setScalar(1.15); g.add(bow);
  return shadowed(g);
}

export class Cake {
  constructor() {
    this.root = new T.Group(); this.main = new T.Group(); this.slice = new T.Group(); this.plate = new T.Group();
    this.plate.add(this.slice); this.root.add(this.main, this.plate);
    this.open = new Spring(0, 90, 13); this.squash = new Spring(1, 240, 9); this.grow = new Spring(1, 120, 11);
    this.pops = []; this.flames = []; this.known = new Set();
    this.mat = {
      cover: std('#fff', { roughness: .62 }), drip: glossy('#fff', { side: T.DoubleSide }), kiss: std('#fffaf4', { roughness: .55 }),
      pearl: glossy('#fff', { roughness: .16 }), paint: std('#fff', { vertexColors: true, roughness: .38 }), petal: std('#fff', { vertexColors: true, roughness: .6 }),
      heart: glossy('#f3588a', { roughness: .16 }), stick: std('#fff', { roughness: .6 }), leaf: std('#6fbf73', { roughness: .6 }), bow: std('#fff', { roughness: .4 }),
      wet: glossy('#fff', { roughness: .12 }), dry: std('#fff', { roughness: .85 }),
      flame: new T.MeshBasicMaterial({ color: new T.Color('#ffb52e').multiplyScalar(1.5), toneMapped: false }),
    };
    this.lit = true;
  }

  set(spec) {
    const o = this.spec, changed = k => !o || JSON.stringify(o[k]) !== JSON.stringify(spec[k]);
    const shape = changed('size') || changed('cover') || changed('deco') || !!(o?.text) !== !!spec.text;
    const oldR = o ? this.r : null;
    this.spec = structuredClone(spec);
    if (shape) this.build();
    if (shape || changed('filling')) this.buildCut();
    if (shape || changed('text') || changed('color')) this.buildText();
    this.paint();
    if (oldR && changed('size')) { this.grow.v = oldR / this.r; this.grow.s = 0; this.grow.t = 1; }
    if (o && (shape || changed('filling') || changed('color') || changed('accent'))) this.squash.s = -2.2;
  }

  build() {
    dispose(this.main); dispose(this.slice); this.flames = []; this.pops = [];
    const { size, cover, deco, text } = this.spec, M = this.mat, on = d => deco.includes(d), seen = new Set(deco);
    const tiers = TIERS[size] ?? TIERS.s6, fond = cover === 'fondant', b = fond ? .035 : .06, bb = .02;
    this.r = tiers[0][0]; this.tiers = tiers; this.b = b;
    M.cover.normalMap = fond ? null : creamNormals(); M.cover.roughness = fond ? .4 : .66; M.cover.needsUpdate = true;
    this.cutParts = new T.Group(); this.sliceCut = new T.Group();
    this.main.add(this.cutParts); this.slice.add(this.sliceCut);
    const layer = d => { const g = new T.Group(), s = new T.Group(); this.main.add(g); this.slice.add(s); if (this.known.size && !this.known.has(d)) { const p = new Spring(.001, 190, 12); p.t = 1; this.pops.push([p, g, s]); g.scale.setScalar(.001); s.scale.setScalar(.001); } return [g, s]; };
    const put = ([g, s], geo, mat, list, colors) => {
      const A = [], B = [], ca = [], cb = [];
      list.forEach((q, i) => { const w = inCut(q.a); (w ? B : A).push(q.m); if (colors) (w ? cb : ca).push(colors[i % colors.length]); });
      if (A.length) g.add(inst(geo, mat, A, colors && ca)); if (B.length) s.add(inst(geo, mat, B, colors && cb));
    };
    const L = Object.fromEntries(['base', ...deco].map(d => [d, layer(d === 'base' ? 'base' : d)]));
    let y = 0;
    tiers.forEach(([r, h], t) => {
      const top = t === tiers.length - 1, start = CUT_AT + CUT / 2;
      for (const [g, a, len, seg] of [[this.main, start, TAU - CUT, 96], [this.slice, CUT_AT - CUT / 2, CUT, 16]]) {
        const m = new T.Mesh(bodyGeo(r, h, b, bb, a, len, seg), M.cover);
        m.position.y = y; m.castShadow = m.receiveShadow = true; g.add(m);
      }
      if (on('drip')) {
        const f = drips(r, 11 + t * 7, !!text && t === 0);
        for (const [g, a, len] of [[L.drip[0], start, TAU - CUT], [L.drip[1], CUT_AT - CUT / 2, CUT]]) {
          const m = new T.Mesh(dripGeo(r, h, b, a, len, f), M.drip); m.position.y = y; m.castShadow = m.receiveShadow = true; g.add(m);
        }
      }
      // حرف سفلي: صدف كريمة، أو شريطة لعجينة السكر، أو لولي
      if (on('pearls')) {
        const q = .05 + r * .012, n = Math.round(TAU * (r + q * .6) / (q * 1.72)), R = rng(5 + t), list = [];
        for (let i = 0; i < n; i++) { const e = q * (.72 + R() * .46), a = i / n * TAU; list.push(slot(r + e * .75, a, y + e * .92, (x, yy, z) => mtx(x, yy, z, 0, 0, 0, e))); }
        for (let i = 0; i < n * .55; i++) { const e = q * (.4 + R() * .3), a = R() * TAU; list.push(slot(r + e * .5, a, y + q * 1.7 + R() * q * 1.5, (x, yy, z) => mtx(x, yy, z, 0, 0, 0, e))); }
        put(L.pearls, G.pearl(), M.pearl, list, ['#ff6f9c', '#ffe07a', '#ffffff', '#f9b4c4', '#ffd23f']);
      } else if (!fond) {
        const n = Math.round(TAU * r / .13), list = [];
        for (let i = 0; i < n; i++) list.push(slot(r + .03, i / n * TAU, y + .012, (x, yy, z, a) => mtx(x, yy, z, .5 * Math.cos(a), 0, -.5 * Math.sin(a), 1)));
        put(L.base, G.shell(), M.kiss, list);
      } else {
        for (const [g, a, len] of [[L.base[0], start, TAU - CUT], [L.base[1], CUT_AT - CUT / 2, CUT]]) {
          const m = new T.Mesh(new T.LatheGeometry([[r - .01, .02], [r + .014, .03], [r + .016, .13], [r - .01, .14]].map(p => new T.Vector2(...p)), 60, a, len), M.bow);
          m.position.y = y; m.receiveShadow = true; g.add(m);
        }
      }
      const rim = r - .13 * Math.min(1, r / .7), ty = y + h + (on('drip') ? .028 : 0);
      if (on('kisses')) {
        const sc = clamp(r * 1.05, .62, 1.12), n = Math.max(6, Math.round(TAU * rim / (.27 * sc))), list = [];
        for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU; list.push(slot(rim, a, ty - .01, (x, yy, z) => mtx(x, yy, z, 0, i * 1.7, 0, sc))); }
        put(L.kisses, G.kiss(), M.kiss, list);
      }
      if (top) this.dressTop(L, on, r, ty);
      if (t === 0 && on('bow')) this.addBow(L.bow[0], r, y);
      y += h;
    });
    this.height = y; this.known = seen; this.known.add('base');
  }

  addBow(g, r, y) {
    const M = this.mat.bow, s = clamp(r, .6, 1.15), w = new T.Group();
    const wing = k => new T.Mesh(surface(26, 10, (u, v, p) => {
      const a = u * TAU, q = (v - .5) * .17 * (1 - .35 * Math.cos(a));
      p[0] = k * (.13 - .13 * Math.cos(a)) * 1.05; p[1] = .085 * Math.sin(a) * (1 - .2 * Math.cos(a)); p[2] = q;
      [p[1], p[2]] = [q * 1.15, p[1]];
    }, true), new T.MeshStandardMaterial());
    for (const k of [1, -1]) { const m = wing(k); m.material.dispose(); m.material = M; M.side = T.DoubleSide; w.add(m); }
    const knot = new T.Mesh(G.pearl(), M); knot.userData.shared = true; knot.scale.set(.048, .062, .06); w.add(knot);
    for (const k of [1, -1]) {
      const m = new T.Mesh(surface(3, 12, (u, v, p) => { p[0] = k * (.03 + v * .13) + (u - .5) * .085; p[1] = -.03 - v * .22 + Math.abs(u - .5) * .05 * (v > .95 ? 1 : 0); p[2] = -.02 + .02 * Math.sin(v * 5); }), M);
      w.add(m);
    }
    w.position.set(0, y + .1, r + .06); w.scale.setScalar(s * .8); g.add(shadowed(w));
  }

  buildCut() {
    dispose(this.cutParts); dispose(this.sliceCut);
    const F = FILL[this.spec.filling] ?? FILL.lotus, cover = hex(this.spec.color);
    let y = 0;
    this.tiers.forEach(([r, h], t) => {
      const tex = cutTexture(r, h, this.spec.filling, cover), m = std('#fff', { map: tex, roughness: .85, side: T.DoubleSide, normalMap: grainNormals(), normalScale: new T.Vector2(.5, .5) }), g = faceGeo(r, h, this.b, .02);
      for (const [grp, sgn, own] of [[this.cutParts, 1, 1], [this.cutParts, -1, 0], [this.sliceCut, 1, 0], [this.sliceCut, -1, 0]]) {
        const a = CUT_AT + sgn * CUT / 2, f = new T.Mesh(g, m); f.rotation.y = a - Math.PI / 2; f.position.y = y; f.receiveShadow = true; f.userData.shared = !own; f.userData.ownMat = own; grp.add(f);
        this.bits(grp, a, sgn * (grp === this.cutParts ? -1 : 1), r, h, y, F, t * 40 + sgn + (own ? 0 : 9));
      }
      y += h;
    });
  }

  bits(grp, a, side, r, h, y, F, seed) { // حبيبات بارزة على وش القطع عشان الحشوة تبان مليانة
    const R = rng(100 + seed), { f, at } = bands(h), list = [], cols = [], nx = Math.cos(a) * side, nz = -Math.sin(a) * side, end = r - .075;
    const dens = { ooze: 9, nuts: 26, crumb: 30, berry: 9, cube: 10, straw: 8 }[F.bits] * r;
    for (const c of at) for (let i = 0; i < dens; i++) {
      const x = .05 + (i + .2 + R() * .6) / dens * (end - .05), px = x * Math.sin(a), pz = x * Math.cos(a), off = (R() - .5) * f * .5, k = R();
      const P = (dy, o) => [px + nx * o, y + c + dy, pz + nz * o];
      if (F.bits === 'ooze') { const l = f * (.32 + k * .45); list.push(mtx(...P(-l * .4, .004), 0, a, 0, f * .3, l, f * .22)); }
      else if (F.bits === 'berry') list.push(mtx(...P(off * .6, .004), k * 3, k * 5, 0, f * .5 * (.8 + k * .3)));
      else if (F.bits === 'cube') list.push(mtx(...P(off * .5, .006), k * 3, k * 4, k * 2, f * .5, f * .42, f * .46));
      else if (F.bits === 'straw') list.push(mtx(...P(off * .3, .006), 0, a - Math.PI / 2, (k - .5) * .9, f * .62, f * .5, f * .2));
      else { const q = f * (F.bits === 'nuts' ? .16 + k * .16 : .1 + k * .14); list.push(mtx(...P(off * 1.5, .003), k * 6, k * 9, k * 4, q, q * .8, q * .9)); }
      cols.push(F.tint[Math.floor(R() * F.tint.length)]);
    }
    const geo = F.bits === 'cube' ? once('cube', () => new T.BoxGeometry(1, 1, 1, 1)) : F.bits === 'nuts' || F.bits === 'crumb' ? once('ico', () => new T.IcosahedronGeometry(1, 0)) : G.pearl();
    grp.add(inst(geo, F.bits === 'nuts' || F.bits === 'crumb' ? this.mat.dry : this.mat.wet, list, cols));
    if (F.bits === 'straw') { // قلب الفراولة الفاتح
      grp.add(inst(G.pearl(), this.mat.wet, list.map(m => m.clone().multiply(mtx(0, 0, -side * .35, 0, 0, 0, .45, .5, .9))), ['#ffd9d6']));
    }
  }

  buildText() {
    if (this.label) { this.main.remove(this.label); this.label.geometry.dispose(); this.label.material.map.dispose(); this.label.material.dispose(); this.label = null; }
    const { text, color, accent } = this.spec; if (!text) return;
    const [r, h] = this.tiers[0], span = Math.min(1.24, 1.1 + .1 / r), tall = h * .5, W = 1024, H = Math.round(W * tall / (r * span));
    const light = lum(hex(color)) > .42, ink = light ? (lum(hex(accent)) < .32 ? hex(accent) : CHOCO) : '#fffaf4';
    const tex = canvasTexture(W, H, c => {
      const face = s => `700 ${s}px Marhey, "Readex Pro", sans-serif`;
      const fit = ls => { let q = H * .66 / (ls.length * .98); c.font = face(q); const w = Math.max(...ls.map(l => c.measureText(l).width)); return w > W * .96 ? q * W * .96 / w : q; };
      const words = text.split(/\s+/); let lines = [text], s = fit(lines);
      for (let i = 1; i < words.length; i++) { const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')], q = fit(two); if (q > s * 1.08) { s = q; lines = two; } }
      c.font = face(s); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.lineJoin = 'round';
      const each = f => lines.forEach((l, i) => f(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * s * 1.12));
      c.fillStyle = c.strokeStyle = light ? 'rgba(80,30,30,.18)' : 'rgba(0,0,0,.25)'; c.lineWidth = s * .05;
      each((l, x, y) => { c.fillText(l, x + s * .025, y + s * .05); c.strokeText(l, x + s * .025, y + s * .05); });
      c.fillStyle = c.strokeStyle = ink; c.lineWidth = s * .035;
      each((l, x, y) => { c.fillText(l, x, y); c.strokeText(l, x, y); });
    });
    const g = new T.CylinderGeometry(r + .014, r + .014, tall, 40, 1, true, -span / 2, span);
    this.label = new T.Mesh(g, new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: .35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.label.position.y = h * (this.spec.deco.includes('bow') ? .56 : this.spec.deco.includes('drip') ? .41 : .5); this.main.add(this.label);
  }

  paint() {
    const M = this.mat, c = hex(this.spec.color), a = hex(this.spec.accent), light = lum(c) > .8;
    M.cover.color.set(c); M.drip.color.set(a); M.bow.color.set(a);
    M.kiss.color.set(light ? (this.spec.deco.includes('drip') ? '#fffaf4' : a) : '#fffaf4');
    M.heart.color.set(a === hex('hot') || c === hex('hot') ? '#c02535' : '#f3588a');
    M.drip.clearcoat = lum(a) > .75 ? .45 : 1;
  }

  jiggle() { this.squash.s = -3.4; }
  toggleCandles() { if (!this.flames.length) return false; this.lit = !this.lit; for (const f of this.flames) f.visible = this.lit; return true; }

  step(dt, time) {
    let busy = this.open.step(dt) | this.squash.step(dt) | this.grow.step(dt);
    const o = this.open.v, s = this.squash.v, g = this.grow.v;
    this.root.scale.set(g / Math.sqrt(s), g * s, g / Math.sqrt(s));
    // القطعة بتخرج لقدام وتلف حوالين نفسها عشان وش الحشوة يبقى ناحية الزبون
    const c0 = this.r * .6, at = CUT_AT + o * .5, c1 = this.r * (.6 + .74 * o);
    this.slice.position.set(-Math.sin(CUT_AT) * c0, 0, -Math.cos(CUT_AT) * c0);
    this.plate.position.set(Math.sin(at) * c1, Math.max(0, o) * .1, Math.cos(at) * c1); this.plate.rotation.y = o * 1.36;
    const vis = o > .004; this.cutParts.visible = this.sliceCut.visible = vis;
    for (const [p, a, b] of this.pops) { busy |= p.step(dt); a.scale.setScalar(Math.max(.001, p.v)); b.scale.setScalar(Math.max(.001, p.v)); }
    if (this.flames.length && this.lit) { busy = true; this.flames.forEach((f, i) => { const q = 1 + .14 * Math.sin(time * 11 + i * 2) + .08 * Math.sin(time * 23 + i); f.scale.set(1, q, 1); f.rotation.z = .1 * Math.sin(time * 7 + i * 3); }); }
    return !!busy;
  }

  // زينة السطح: قلب، شمع، ورد، فواكه.
  dressTop(L, on, r, y) {
    const M = this.mat, s = clamp(r * 1.12, .5, 1.12), g = d => L[d][0];
    if (on('heart')) {
      const k = new T.Group(), big = new T.Mesh(G.heart(), M.heart); big.userData.shared = true; big.position.y = .42; big.rotation.z = -.12;
      const stick = new T.Mesh(new T.CylinderGeometry(.013, .013, .34, 8), M.stick); stick.position.y = .13;
      const small = new T.Mesh(G.heartS(), M.heart); small.userData.shared = true; small.position.set(-.33, .19, .08); small.rotation.z = .3;
      const st2 = new T.Mesh(new T.CylinderGeometry(.009, .009, .2, 8), M.stick); st2.position.set(-.31, .06, .08);
      k.add(big, stick, small, st2);
      const ball = new T.Mesh(G.pearl(), glossy('#ffd23f', { roughness: .14 })); ball.userData.shared = true; ball.scale.setScalar(.1); ball.position.set(.32, .09, .1); k.add(ball);
      k.scale.setScalar(s); k.position.set(0, y, -r * .1); g('heart').add(shadowed(k));
    }
    if (on('candles')) {
      const n = 3, stripe = once('stripe', () => canvasTexture(64, 64, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#ff6f9c'; c.lineWidth = 15; for (let i = -1; i < 3; i++) { c.beginPath(); c.moveTo(-10, i * 32 + 42); c.lineTo(74, i * 32 - 10); c.stroke(); } }, true));
      stripe.repeat.set(1, 5);
      const mat = once('candleMat', () => std('#fff', { map: stripe, roughness: .45 })), geo = once('candle', () => new T.CylinderGeometry(.026, .026, .4, 14)), fl = once('flame', () => new T.LatheGeometry([[0, 0], [.018, .012], [.026, .035], [.02, .065], [.008, .1], [0, .12]].map(p => new T.Vector2(...p)), 12));
      for (let i = 0; i < n; i++) {
        const a = Math.PI + (i - 1) * .62, k = new T.Group(), c = new T.Mesh(geo, mat); c.userData.shared = true; c.position.y = .2; c.castShadow = true;
        const f = new T.Mesh(fl, M.flame); f.userData.shared = true; f.position.y = .425; f.visible = this.lit; this.flames.push(f);
        const w = new T.Mesh(once('wick', () => new T.CylinderGeometry(.004, .004, .04, 6)), M.leaf); w.userData.shared = true; w.position.y = .415;
        k.add(c, w, f); k.position.set(Math.sin(a) * r * .5, y - .02, Math.cos(a) * r * .42); k.scale.setScalar(s); g('candles').add(k);
      }
    }
    const cluster = (d, at, items) => { const k = new T.Group(); for (const [geo, mat, x, yy, z, rx, ry, rz, sc, col] of items) { const m = new T.Mesh(geo, mat); m.userData.shared = true; m.position.set(x, yy, z); m.rotation.set(rx, ry, rz); m.scale.setScalar(sc); k.add(m); } k.scale.setScalar(s); k.position.set(Math.sin(at) * r * .45, y, Math.cos(at) * r * .45); k.rotation.y = at; g(d).add(shadowed(k)); };
    if (on('fruits')) {
      const S = G.strawberry(), P = M.paint, B = once('blue', () => glossy('#3b3f8f', { roughness: .4, clearcoat: .3 })), pe = G.pearl();
      cluster('fruits', on('flowers') ? .75 : .2, [[S, P, 0, .02, .06, .25, 0, .15, 1.15], [S, P, -.19, .05, 0, 1.2, .4, .5, 1], [S, P, .2, .06, -.02, 1.1, -.7, -.4, 1.05], [pe, B, .1, .05, .19, 0, 0, 0, .05], [pe, B, -.09, .05, .2, 0, 0, 0, .055], [pe, B, .24, .05, .13, 0, 0, 0, .048], [pe, B, -.25, .05, .14, 0, 0, 0, .05], [pe, B, .02, .05, .26, 0, 0, 0, .047]]);
    }
    if (on('flowers')) {
      const F = G.flower(), P = M.petal, lf = G.leaf(), Q = M.leaf;
      const pk = once('petalPink', () => std('#ffb3c7', { vertexColors: true, roughness: .6 })), pu = once('petalLilac', () => std('#d9c2f2', { vertexColors: true, roughness: .6 }));
      cluster('flowers', on('fruits') ? -.85 : -.35, [[F, P, 0, .03, .05, .35, 0, 0, 1.35], [F, pk, -.2, .02, -.02, .3, .5, .35, 1.1], [F, pu, .19, .02, 0, .3, .2, -.35, 1.05], [F, pk, .08, .01, .21, .75, .4, -.1, .8], [F, pu, -.12, .01, .19, .7, .9, .1, .78], [lf, Q, .28, .01, .08, 0, 1.4, 0, 1.2], [lf, Q, -.29, .01, .05, 0, -1.5, 0, 1.2], [lf, Q, 0, .01, .28, 0, .2, 0, 1.1]]);
    }
  }
}
