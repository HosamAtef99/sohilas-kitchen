// أدوات مشتركة للمجسمات: عشوائية ثابتة، حركة زنبركية، خامات، وأشكال متكررة.
import * as T from '../vendor/three-0.186.1.min.js';
export { T };

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function rng(a) {
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export class Spring {
  constructor(v = 0, k = 180, d = 13) { this.v = this.t = v; this.s = 0; this.k = k; this.d = d; }
  step(dt) {
    this.s += ((this.t - this.v) * this.k - this.s * this.d) * dt;
    this.v += this.s * dt;
    return Math.abs(this.s) > .003 || Math.abs(this.t - this.v) > .0008;
  }
  set(v) { this.v = this.t = v; this.s = 0; }
}

/* ---------- خامات ---------- */
export const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .7, ...o });
// الخامات اللامعة بتاخد انعكاس أقوى من باقي المشهد عشان الصوص والمربى يلمعوا.
const ENV = { tex: null, list: [] }; // list: مراجع ضعيفة لكل خامة لامعة
export const glossy = (color, o = {}) => { const m = new T.MeshPhysicalMaterial({ color, roughness: .22, clearcoat: 1, clearcoatRoughness: .08, envMap: ENV.tex, envMapIntensity: .95, ...o }); ENV.list.push(new WeakRef(m)); return m; };
export function setEnv(tex) { ENV.tex = tex; ENV.list = ENV.list.filter(r => { const m = r.deref(); if (m) { m.envMap = tex; m.needsUpdate = true; } return m; }); }

export function envMap(renderer) {
  const s = new T.Scene();
  s.background = new T.Color('#f6e6e2');
  const panel = (w, h, x, y, z, i, tint = '#ffffff') => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(tint).multiplyScalar(i), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(3.4, 2.6, -4.5, 6, 4.5, 17);
  panel(1.1, 6, 7, 3, 2.5, 7, '#fff1ea');
  panel(6, 1.2, 0, 3.4, -7, 4, '#ffe6ee');
  panel(12, 12, 0, -6, 0, .5, '#f7c7bd');
  const g = new T.PMREMGenerator(renderer), rt = g.fromScene(s, .035);
  g.dispose();
  return rt.texture;
}

/* ---------- نقوش ---------- */
function pnoise(px, py, seed) {
  const r = rng(seed), g = Array.from({ length: px * py }, r);
  const f = t => t * t * (3 - 2 * t);
  return (u, v) => {
    const x = (u - Math.floor(u)) * px, y = (v - Math.floor(v)) * py;
    const x0 = Math.floor(x) % px, y0 = Math.floor(y) % py, x1 = (x0 + 1) % px, y1 = (y0 + 1) % py;
    const a = f(x - Math.floor(x)), b = f(y - Math.floor(y));
    return lerp(lerp(g[y0 * px + x0], g[y0 * px + x1], a), lerp(g[y1 * px + x0], g[y1 * px + x1], a), b);
  };
}

function normalMap(size, strength, height) {
  const h = new Float32Array(size * size), d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height(x / size, y / size);
  const at = (x, y) => h[((y + size) % size) * size + (x + size) % size];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y - 1) - at(x, y + 1)) * strength;
    const l = 1 / Math.hypot(nx, ny, 1), i = (y * size + x) * 4;
    d[i] = (nx * l * .5 + .5) * 255; d[i + 1] = (ny * l * .5 + .5) * 255; d[i + 2] = (l * .5 + .5) * 255; d[i + 3] = 255;
  }
  const t = new T.DataTexture(d, size, size, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter;
  t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

let _cream, _quilt, _grain;
export const creamNormals = () => _cream ??= (() => {
  const a = pnoise(3, 26, 4), b = pnoise(5, 60, 9), c = pnoise(18, 18, 2);
  return normalMap(256, 7, (u, v) => a(u, v) * .75 + b(u, v) * .22 + c(u, v) * .1);
})();
export const quiltNormals = () => _quilt ??= normalMap(256, 9, (u, v) => {
  const a = Math.abs(((u + v) % 1 + 1) % 1 - .5) * 2, b = Math.abs(((u - v) % 1 + 1) % 1 - .5) * 2;
  return Math.pow(clamp(Math.min(1 - a, 1 - b) * 1.6), .42);
});
export const grainNormals = () => _grain ??= (() => {
  const a = pnoise(40, 40, 5), b = pnoise(90, 90, 6);
  return normalMap(256, 5, (u, v) => a(u, v) * .7 + b(u, v) * .4);
})();

export function canvasTexture(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

/* ---------- أشكال ---------- */
// دمج قطع صغيرة ملونة في مجسم واحد، عشان الموبايل يرسمها أسرع.
export function merge(parts) {
  let n = 0, k = 0;
  for (const p of parts) { n += p.g.attributes.position.count; k += p.g.index ? p.g.index.count : p.g.attributes.position.count; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = new Uint32Array(k);
  const v = new T.Vector3(), nm = new T.Matrix4(), c = new T.Color();
  let vo = 0, io = 0;
  for (const p of parts) {
    const P = p.g.attributes.position, N = p.g.attributes.normal, m = p.m ?? new T.Matrix4();
    nm.copy(m).invert().transpose();
    if (typeof p.c !== 'function') c.set(p.c ?? '#ffffff');
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      if (typeof p.c === 'function') p.c(c, v, i, N);
      col.set([c.r, c.g, c.b], (vo + i) * 3);
      v.applyMatrix4(m); pos.set([v.x, v.y, v.z], (vo + i) * 3);
      v.fromBufferAttribute(N, i).transformDirection(nm); nor.set([v.x, v.y, v.z], (vo + i) * 3);
    }
    if (p.g.index) for (let i = 0; i < p.g.index.count; i++) idx[io++] = p.g.index.getX(i) + vo;
    else for (let i = 0; i < P.count; i++) idx[io++] = i + vo;
    vo += P.count;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  g.setIndex(new T.BufferAttribute(idx, 1));
  return g;
}

const _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
export const mtx = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new T.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));

// يشكّل سطح شبكي من دالة (u,v) ويرجع نورمال ناعمة.
export function surface(nu, nv, f, wrapU = false, flip = false) {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3), uv = new Float32Array((nu + 1) * (nv + 1) * 2), idx = [];
  const p = [0, 0, 0];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const k = i * (nv + 1) + j;
    f(i / nu, j / nv, p); pos.set(p, k * 3); uv.set([i / nu, j / nv], k * 2);
    if (i < nu && j < nv) { const a = k, b = k + nv + 1; flip ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  if (wrapU) { // خياطة أول وآخر عمود
    const n = g.attributes.normal, a = new T.Vector3(), b = new T.Vector3();
    for (let j = 0; j <= nv; j++) {
      const e = nu * (nv + 1) + j;
      a.fromBufferAttribute(n, j).add(b.fromBufferAttribute(n, e)).normalize();
      n.setXYZ(j, a.x, a.y, a.z); n.setXYZ(e, a.x, a.y, a.z);
    }
  }
  return g;
}

export const swirl = (R, H, lobes = 7, twist = 2.5, nu = lobes * 6, nv = 16) => surface(nu, nv, (u, v, p) => {
  const a = u * TAU, r = R * Math.pow(1 - v, .72) * (1 + .2 * Math.cos(lobes * a)) * (1 + .1 * Math.sin(v * 9)), t = a - v * twist;
  p[0] = r * Math.sin(t) + .1 * R * v * v; p[1] = H * (v * .94 + .06 * v * v); p[2] = r * Math.cos(t);
}, true);

export function heartShape(s = 1) {
  const h = new T.Shape();
  h.moveTo(0, -.95 * s);
  h.bezierCurveTo(-.35 * s, -.55 * s, -1.08 * s, -.12 * s, -1.02 * s, .42 * s);
  h.bezierCurveTo(-.98 * s, .92 * s, -.3 * s, 1.02 * s, 0, .48 * s);
  h.bezierCurveTo(.3 * s, 1.02 * s, .98 * s, .92 * s, 1.02 * s, .42 * s);
  h.bezierCurveTo(1.08 * s, -.12 * s, .35 * s, -.55 * s, 0, -.95 * s);
  return h;
}
export function heartGeo(s, depth = .5, bevel = .28) {
  const g = new T.ExtrudeGeometry(heartShape(s), { depth: depth * s, bevelEnabled: true, bevelThickness: bevel * s, bevelSize: bevel * s * .8, bevelOffset: -bevel * s * .5, bevelSegments: 8, curveSegments: 32 });
  g.translate(0, 0, -depth * s / 2);
  return g;
}

export const shadowed = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
export function dispose(o) {
  o.traverse(m => {
    if (!m.isMesh) return;
    if (m.isInstancedMesh) m.dispose();
    if (!m.userData.shared) m.geometry.dispose();
    if (m.userData.ownMat) { m.material.map?.dispose(); m.material.dispose(); }
  });
  o.clear();
}
