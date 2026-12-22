// المسرح: كاميرا وإضاءة وحركة، وبيبدّل بين التورتة وعلبة العيد وصينية الحلويات.
import { T, TAU, clamp, lerp, Spring, envMap, setEnv, heartGeo, mtx } from './kit.js';
import { Cake, makeStand } from './cake.js';
import { EidBox, SweetTray, cookie } from './sweets.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const VIEWS = { cake: { pitch: .33, y: .34, w: 3.9, h: 3.3 }, eid: { pitch: .8, y: .82, w: 3.5, h: 2.75 }, sweet: { pitch: .72, y: .3, w: 3.9, h: 2.9 } };

class Particles {
  constructor(geo, mat, n) { this.m = new T.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.p = []; this.n = n; this.m.count = 0; }
  add(q) { if (this.p.length < this.n) this.p.push(q); }
  step(dt) {
    this.p = this.p.filter(q => (q.t += dt) < q.life);
    this.p.forEach((q, i) => { q.v.y -= q.g * dt; q.x.addScaledVector(q.v, dt); const k = q.t / q.life, s = q.s * Math.sin(Math.min(1, k * 5) * Math.PI / 2) * (1 - k * k); this.m.setMatrixAt(i, mtx(q.x.x, q.x.y, q.x.z, 0, q.r * (1 + k), q.r * .3, Math.max(.0001, s))); });
    this.m.count = this.p.length; this.m.instanceMatrix.needsUpdate = true;
    return this.p.length > 0;
  }
}

export class Stage {
  constructor(canvas, { onTap } = {}) {
    this.canvas = canvas; this.onTap = onTap;
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.setClearColor(0, 0);
    this.scene = new T.Scene(); setEnv(this.scene.environment = envMap(r)); this.scene.environmentIntensity = .5;
    this.cam = new T.PerspectiveCamera(26, 1, .5, 60);
    this.scene.add(new T.HemisphereLight('#fffaf6', '#f6b7ab', .55));
    const sun = this.sun = new T.DirectionalLight('#fff4e8', 2.9); sun.position.set(-3.4, 6.4, 4.4); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .025;
    Object.assign(sun.shadow.camera, { left: -2.9, right: 2.9, top: 3, bottom: -3, near: 1, far: 16 }); this.scene.add(sun);
    this.floor = new T.Mesh(new T.PlaneGeometry(14, 14), new T.ShadowMaterial({ color: '#8c3f46', opacity: .13 })); this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true; this.scene.add(this.floor);

    this.cake = new Cake(); this.eid = new EidBox(); this.sweet = new SweetTray();
    this.sets = { cake: new T.Group(), eid: new T.Group(), sweet: new T.Group() };
    this.stand = makeStand(); this.sets.cake.add(this.stand, this.cake.root); this.sets.eid.add(this.eid.root); this.sets.sweet.add(this.sweet.root);
    for (const k in this.sets) { this.sets[k].visible = false; this.scene.add(this.sets[k]); }
    this.puffs = new Particles(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75, depthWrite: false }), 60);
    this.hearts = new Particles(heartGeo(1), new T.MeshStandardMaterial({ color: '#ff5f8f', roughness: .3 }), 26);
    this.scene.add(this.puffs.m, this.hearts.m);

    this.yaw = new Spring(0, 60, 14); this.tilt = new Spring(0, 90, 16); this.zoom = new Spring(1, 70, 15); this.enter = new Spring(1, 110, 12); this.standR = new Spring(1, 120, 13); this.lift = new Spring(0, 70, 15); this.pan = new Spring(0, 70, 15);
    this.name = null; this.last = 0; this.idle = 0; this.on = true;
    this.input();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas.parentElement);
    document.addEventListener('visibilitychange', () => this.wake());
    canvas.addEventListener('webglcontextrestored', () => { setEnv(this.scene.environment = envMap(r)); this.wake(); }); // الموبايل ساعات بيقفل الرسم والصفحة في الخلفية
    this.resize();
  }

  resize() {
    const b = this.canvas.parentElement.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return;
    this.w = b.width; this.h = b.height; this.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.r.setSize(b.width, b.height, false); this.wake();
  }

  show(name) {
    if (this.name === name) return;
    for (const k in this.sets) this.sets[k].visible = k === name;
    this.name = name; this.enter.v = calm.matches ? 1 : .55; this.enter.s = 0; this.enter.t = 1; this.yaw.set(calm.matches ? 0 : name === 'cake' ? -1.3 : -.4); this.yaw.t = 0; this.tilt.set(0); this.zoom.t = 1; this.lift.t = 0; this.pan.t = 0; this.wake();
  }

  // كل خطوة ليها زاوية: القطعة تطلع وقت اختيار الحشوة، والواجهة تقرب وقت الكتابة
  focus(step) {
    const F = { size: [0, 1, 0, 0, 0], filling: [-.72, 1, 1, 0, .3], cover: [.18, .94, 0, .03, 0], deco: [-.12, .92, 0, .1, 0], text: [0, .74, 0, .02, 0], all: [-.2, 1, 0, 0, 0] }[step] ?? [0, 1, 0, 0, 0];
    this.yaw.t = Math.round(this.yaw.v / TAU) * TAU + F[0]; this.zoom.t = F[1]; this.cake.open.t = F[2]; this.lift.t = F[3]; this.pan.t = F[4]; this.wake();
  }

  setCake(spec) { this.cake.set(spec); this.standR.t = clamp(.3 + this.cake.r * .52, .52, 1.03); if (!this.name || this.name !== 'cake') this.standR.set(this.standR.t); this.wake(); }
  setEid(ids, kg, c, r) { this.eid.set(ids, kg, c, r); this.wake(); }
  setSweets(list) { this.sweet.set(list); this.wake(); }

  burst(n = 12) {
    if (calm.matches) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU; this.hearts.add({ x: new T.Vector3(Math.sin(a) * .5, .8 + Math.random() * .4, Math.cos(a) * .5 + .4), v: new T.Vector3(Math.sin(a) * 1.3, 2 + Math.random() * 1.5, Math.cos(a) * .9), g: 3.2, t: 0, life: 1 + Math.random() * .5, s: .05 + Math.random() * .05, r: Math.random() * 2 }); }
    this.wake();
  }
  puff = p => { if (calm.matches) return; for (let i = 0; i < 4; i++) { const a = Math.random() * TAU; this.puffs.add({ x: p.clone().add(new T.Vector3(0, .07, 0)), v: new T.Vector3(Math.sin(a) * .5, .5 + Math.random() * .4, Math.cos(a) * .5), g: 1, t: 0, life: .5, s: .035 + Math.random() * .03, r: 0 }); } };

  input() {
    let id = null, x0 = 0, y0 = 0, lx = 0, moved = 0, vx = 0;
    const c = this.canvas;
    c.addEventListener('pointerdown', e => { id = e.pointerId; x0 = lx = e.clientX; y0 = e.clientY; moved = 0; vx = 0; try { c.setPointerCapture(id); } catch {} });
    c.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const d = e.clientX - lx; lx = e.clientX; moved = Math.max(moved, Math.hypot(e.clientX - x0, e.clientY - y0)); vx = d; const lim = this.name === 'cake' ? 1e9 : .55; this.yaw.t = clamp(this.yaw.t + d * .0105, -lim, lim); this.tilt.t = clamp((e.clientY - y0) * .0016, -.18, .2); this.wake(); });
    const up = e => { if (e.pointerId !== id) return; id = null; this.tilt.t = 0; if (moved < 7 && e.type === 'pointerup') this.tap(e); else if (this.name === 'cake') this.yaw.t += vx * .05; else this.yaw.t = 0; this.wake(); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { this.yaw.t += e.key === 'ArrowLeft' ? -.4 : .4; this.wake(); e.preventDefault(); } });
  }
  tap() {
    if (this.name === 'cake') { this.cake.jiggle(); if (!this.cake.toggleCandles()) this.burst(9); }
    else if (this.name === 'eid') this.eid.hop(); else this.sweet.hop();
    this.onTap?.(this.name); this.wake();
  }

  view() {
    const V = VIEWS[this.name] ?? VIEWS.cake, fit = this.name === 'cake' ? lerp(.62, 1.02, clamp((this.cake.r - .47) / .85)) : 1, tall = this.name === 'cake' ? Math.max(0, this.cake.height - .7) : 0;
    const z = this.zoom.v * fit, w = V.w * z, h = (V.h + tall * .9) * z, t = Math.tan(this.cam.fov * Math.PI / 360), asp = this.w / this.h;
    const d = Math.max(h / 2 / t, w / 2 / t / asp), p = V.pitch + this.tilt.v, y = (this.name === 'cake' ? lerp(.1, V.y, fit) - .12 : V.y) + tall * .42 + this.lift.v;
    this.cam.aspect = asp; const x = this.name === 'cake' ? this.pan.v * this.cake.r : 0; this.cam.position.set(x, y + Math.sin(p) * d, Math.cos(p) * d); this.cam.lookAt(x, y, 0); this.cam.updateProjectionMatrix();
  }

  frame = now => {
    this.raf = 0; if (!this.on || document.hidden || !this.name) return;
    const dt = Math.min(.05, (now - this.last) / 1000 || .016); this.last = now; let busy = false;
    for (let k = 0, n = Math.max(1, Math.ceil(dt / .012)); k < n; k++) busy = [this.yaw, this.tilt, this.zoom, this.enter, this.standR, this.lift, this.pan].map(s => s.step(dt / n)).some(Boolean) || busy;
    const g = this.sets[this.name], e = this.enter.v; g.scale.setScalar(e); g.rotation.y = this.yaw.v;
    if (this.name === 'cake') { const s = this.standR.v; this.stand.scale.set(s, .55 + s * .45, s); this.floor.position.y = -1.12 * (.55 + s * .45); busy = this.cake.step(dt, now / 1000) || busy; }
    else { this.floor.position.y = this.name === 'eid' ? -.08 : -.04; busy = (this.name === 'eid' ? this.eid.step(dt, now / 1000, this.puff) : this.sweet.step(dt)) || busy; }
    busy = this.puffs.step(dt) | this.hearts.step(dt) || busy;
    this.view(); this.r.render(this.scene, this.cam);
    this.idle = busy ? 0 : this.idle + 1;
    if (this.idle < 3) this.wake();
  };
  wake() { if (!this.raf && this.on && !document.hidden) { this.idle = 0; this.raf = requestAnimationFrame(t => { if (t - this.last > 100) this.last = t - 16; this.frame(t); }); } }
  pause(v) { this.on = !v; if (!v) { this.resize(); this.wake(); } }

  // لقطة ثابتة لتورتة (لكارت الأوردر ولوحة الإدارة)
  snapshot(size = 260, type = 'image/webp') {
    const { w, h, name } = this, yaw = this.yaw.v, z = this.zoom.v, pan = this.pan.v, o = this.cake.open.v, en = this.enter.v;
    for (const k in this.sets) this.sets[k].visible = k === 'cake';
    this.name = 'cake'; this.w = this.h = size; this.yaw.v = -.2; this.zoom.v = .92; this.pan.v = 0; this.cake.open.v = 0; this.cake.grow.set(1); this.cake.squash.set(1); for (const p of this.cake.pops) p[0].set(1); this.cake.step(0, 0);
    this.r.setPixelRatio(1); this.r.setSize(size, size, false); const s = this.standR.t; this.stand.scale.set(s, .55 + s * .45, s); this.sets.cake.scale.setScalar(1); this.sets.cake.rotation.y = -.2; this.floor.position.y = -1.12 * (.55 + s * .45);
    this.floor.visible = false; this.view(); this.r.render(this.scene, this.cam); const url = this.canvas.toDataURL(type, .82); this.floor.visible = true;
    Object.assign(this, { w, h, name }); this.yaw.v = yaw; this.zoom.v = z; this.pan.v = pan; this.cake.open.v = o; this.enter.v = en; for (const k in this.sets) this.sets[k].visible = k === name; this.resize();
    return url;
  }
}
export { cookie };
