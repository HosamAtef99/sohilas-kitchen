// الحسابات: كل المعادلات في مكان واحد ومن غير أي رسم، عشان تتراجع وتتجرب لوحدها.
import { byId, totals, lineOf, waits, BISCUIT } from './menu.js';

export const sum = (a, f = x => x) => a.reduce((s, x) => s + (f(x) || 0), 0);
const round = (n, to) => Math.ceil(n / to) * to;

/* ---------- فاتورة أوردر واحد ---------- */
export function bill(m, o) {
  const t = totals(m, o.items), total = Math.max(0, t.known + (o.fee || 0) - (o.off || 0)), paid = sum(o.paid ?? [], p => p.amt);
  return { open: t.open, goods: t.known, total, paid, left: Math.max(0, total - paid), dep: Math.min(total, round(total * m.settings.depositPct / 100, 5)) };
}
export const active = o => o.status !== 'cancelled' && o.status !== 'done';
export const lack = (m, o) => o.items.filter(i => waits(i) ? !i.prices?.some(p => p != null) : lineOf(m, i).price == null).length; // حاجات لسه من غير سعر. الصور يكفيها سعر واحدة منهم

/* ---------- تكلفة الأصناف من الوصفات ---------- */
export const small = u => u === 'كيلو' ? 'جرام' : u === 'لتر' ? 'مللي' : u;    // الوصفات بتتكتب بالجرام والمللي
const per = u => u === 'كيلو' || u === 'لتر' ? 1000 : 1;
export function recipeCost(r, ing) { // تكلفة الوحدة الواحدة من الوصفة: المكونات، وفوقيها التغليف
  let c = 0, missing = 0;
  for (const l of r.lines ?? []) { const g = ing[l.ing]; if (!g || g.price == null || !l.q) { missing++; continue; } c += l.q / per(g.unit) * g.price; }
  const food = c / (r.makes || 1), pack = sum(r.packs ?? [], p => p.price / (p.per || 1)) + (r.extra || 0); // per: علبة بتشيل ٦ قطع يبقى تمنها على ٦. و extra من الوصفات القديمة
  return { cost: food + pack, food, pack, missing };
}
export const recipeOf = (recipes, key) => Object.values(recipes).find(r => r.for === key);
export function itemCost(m, d, i) { // null لو مفيش وصفة تكفي
  const one = key => { const r = recipeOf(d.recipes, key); if (!r) return null; const c = recipeCost(r, d.ingredients); return c.missing ? null : c.cost; };
  if (i.k === 'cake') return one('cake:' + i.size);
  if (i.k === 'eid') { const c = one('eid:' + i.id); return c == null ? null : c * i.kg; }
  if (i.k === 'sweet') { const c = one('sweet:' + i.id); return c == null ? null : c * i.n; }
  if (i.k === 'box') { const b = byId(m.boxes, i.id), cs = b?.has.map(h => one('eid:' + h)); return !cs || cs.some(c => c == null) ? null : sum(cs) / cs.length * b.kg * i.n; }
  return null;
}
export function priceOf(m, key) { const [k, id] = String(key).split(':'); return (k === 'eid' ? byId(m.eid, id) : k === 'sweet' ? byId(m.sweets, id) : null)?.price ?? null; }

/* ---------- حساب الشهر ---------- */
const KIND = { cake: 'تورت', eid: 'نواعم العيد', box: 'نواعم العيد', sweet: 'حلويات', other: 'حاجات تانية' };
export function month(m, d, mon) {
  const orders = Object.values(d.orders), mine = orders.filter(o => o.date?.startsWith(mon)), done = mine.filter(o => o.status === 'done');
  const sales = sum(done, o => bill(m, o).total), exp = Object.values(d.expenses).filter(e => e.date?.startsWith(mon)), spent = sum(exp, e => e.amt), fixed = sum(Object.values(d.fixed), f => f.amt);
  // الهدر عمره ما بيدخل المبيعات. ولو خاماته متسجلة في المصاريف (inn) بيبان بس من غير ما يتخصم مرتين
  const lost = Object.values(d.waste ?? {}).filter(w => w.date?.startsWith(mon)), waste = sum(lost, w => w.amt), cut = sum(lost, w => w.inn ? 0 : w.amt), gone = {};
  for (const w of lost) gone[w.name] = (gone[w.name] || 0) + w.amt;
  const kinds = {};
  for (const o of done) {
    const b = bill(m, o), k = b.goods ? (b.total - (o.fee || 0)) / b.goods : 0; // الخصم بيتوزع على الأصناف بنسبتها
    for (const i of o.items) { const p = lineOf(m, i).price || 0; kinds[KIND[i.k] ?? KIND.other] = (kinds[KIND[i.k] ?? KIND.other] || 0) + p * k; }
    if (o.fee) kinds['توصيل'] = (kinds['توصيل'] || 0) + o.fee;
  }
  const cats = {}; for (const e of exp) cats[e.cat] = (cats[e.cat] || 0) + e.amt;
  const coming = mine.filter(o => o.status === 'confirmed' || o.status === 'ready');
  return { sales, count: done.length, spent, fixed, waste, cut, gone: rank(gone), net: sales - spent - cut - fixed, cover: sales - spent - cut, coming: sum(coming, o => bill(m, o).total), comingCount: coming.length, kinds: rank(kinds), cats: rank(cats) };
}
const rank = o => Object.entries(o).filter(([, v]) => v > .5).sort((a, b) => b[1] - a[1]);

// فلوس لسه بره: باقي حساب الأوردرات المتأكدة، وعربون مقبوض لحاجات لسه ما اتسلمتش
export function open(m, d) {
  const live = Object.values(d.orders).filter(o => o.status === 'confirmed' || o.status === 'ready');
  const late = Object.values(d.orders).filter(o => o.status === 'done' && bill(m, o).left > 0);
  return { owed: sum(live, o => bill(m, o).left) + sum(late, o => bill(m, o).left), held: sum(live, o => bill(m, o).paid), late: late.length };
}

/* ---------- موسم الكحك ---------- */
// العلب المشكلة بتتقسم على أصنافها بالتساوي
export function kilosOf(m, items) {
  const k = {};
  for (const i of items) {
    if (i.k === 'eid') k[i.id] = (k[i.id] || 0) + i.kg;
    if (i.k === 'box') { const b = byId(m.boxes, i.id); if (b) for (const h of b.has) k[h] = (k[h] || 0) + b.kg * i.n / b.has.length; }
  }
  return k;
}
export function season(m, d, only) { // only: المتأكد بس
  const list = Object.values(d.orders).filter(o => active(o) && (!only || o.status === 'confirmed' || o.status === 'ready') && o.items.some(i => i.k === 'eid' || i.k === 'box'));
  const kinds = {}, byDay = {}, boxes = {}; let value = 0;
  for (const o of list) {
    const k = kilosOf(m, o.items), kg = sum(Object.values(k)); for (const id in k) kinds[id] = (kinds[id] || 0) + k[id];
    const x = byDay[o.date] ??= { kg: 0, n: 0 }; x.kg += kg; x.n++;
    for (const i of o.items) { if (i.k === 'box') boxes[i.id] = (boxes[i.id] || 0) + i.n; if (i.k === 'box' || i.k === 'eid') value += lineOf(m, i).price || 0; }
  }
  const name = id => (byId(m.eid, id) ?? BISCUIT).name;
  return { count: list.length, value, kg: sum(Object.values(kinds)), kinds: rank2(kinds).map(([id, kg]) => ({ id, name: name(id), kg })), days: Object.entries(byDay).sort(), boxes };
}
const rank2 = o => Object.entries(o).sort((a, b) => b[1] - a[1]);

export function shopping(d, kinds) { // خامات الكمية المطلوبة، بوحدة الشرا
  const need = {}, noRecipe = [];
  for (const k of kinds) {
    const r = recipeOf(d.recipes, 'eid:' + k.id); if (!r) { noRecipe.push(k.name); continue; }
    for (const l of r.lines ?? []) { const g = d.ingredients[l.ing]; if (g && l.q) need[l.ing] = (need[l.ing] || 0) + l.q / per(g.unit) / (r.makes || 1) * k.kg; }
  }
  const rows = Object.entries(need).map(([id, q]) => { const g = d.ingredients[id], got = d.bought[id]?.q || 0; return { id, name: g.name, unit: g.unit, q, left: Math.max(0, q - got), done: q - got < .005, cost: q * (g.price || 0) }; }).sort((a, b) => b.cost - a.cost);
  return { rows, noRecipe, cost: sum(rows, r => r.cost) };
}
