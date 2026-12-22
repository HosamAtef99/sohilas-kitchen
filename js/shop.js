// صفحة الزباين: تصميم التورتة، علبة العيد، الحلويات، وبعدين الأوردر.
import { byId, COVERS, COLORS, LOOK, BISCUIT, NEW_CAKE, MAX_PICS, quote, numberPics, picNo, picCount, picsOf, ar, en, num, egp, kilo, nextKg, prevKg, esc, iso, day, today, plus, diff, dLong, dMonth, dDay, sizeOf, fillName, cakeLines, lineOf, totals, kgOf, cakesOf, leadOf } from './menu.js';
import { store, local, submitOrder, newId, uploadPhoto } from './store.js';
import { $, morph, toast, clicks, copy, openPanel, shrink, stamp, blobOf, savePics, loadPics } from './ui.js';
import { BACK, icon } from './art.js';
import { toText, waLink, phoneOk } from './message.js';

const STEPS = [
  ['size', 'الحجم', 'اختار الحشوة'],
  ['filling', 'الحشوة', 'ضيف صورة الشكل'],
  ['shape', 'الشكل', 'اختار اللون'],
  ['cover', 'اللون', 'اكتب عليها'],
  ['text', 'الكتابة', 'ضيفها للأوردر'],
];
const WISHES = ['كل سنة وانت طيب', 'كل سنة وانتي طيبة', 'عقبال ١٠٠ سنة', 'مبروك التخرج', 'مبروك الخطوبة', 'نورت الدنيا', 'بحبك'];
const POSTER = { cake: 'hero-cake', eid: 'hero-eid', sweet: 'hero-sweet' };

const fresh = () => ({ world: 'cake', step: 0, cake: structuredClone(NEW_CAKE), paint: 'color', edit: -1, eid: 'box', box: 'box1', items: [], date: '', month: '', slot: '', how: '', name: '', phone: '', addr: '', note: '', order: null, sent: false });
export const S = fresh();
export function adopt(x) { // اللي اتحفظ قبل كده، حتى لو من نسخة أقدم من الصفحة
  const tidy = c => { const { deco, ...y } = { ...structuredClone(NEW_CAKE), ...c }; return y; };
  Object.assign(S, x, { order: null, told: false, view: null }); S.cake = tidy(S.cake); S.items = S.items.map(i => i.k === 'cake' ? tidy(i) : i); if (!STEPS[S.step]) S.step = 0;
}
adopt({ ...local.get('shop', {}), step: 0, edit: -1 });
let stage = null, photos = {}, loading = 0, files = null, cells = [], errors = {}, saver; // photos: صور كل تورتة برقمها، files: صور الأوردر مترقمة وجاهزة للإرسال
const m = () => store.menu, cart = $('#cart');
const items = () => S.items;

const keep = () => { clearTimeout(saver); saver = setTimeout(() => { const { order, told, view, ...s } = S; local.set('shop', s); }, 250); };

/* ---------- صور الشكل ---------- */
// الصور مش بتدخل في رسالة واتساب: بتفضل على موبايل الزبون لحد ما يبعتها بنفسه في المحادثة
const shotsOf = c => photos[c.pid] ?? [];
const cakes = () => items().filter(i => i.k === 'cake');
function count() { for (const c of [S.cake, ...cakes()]) c.pics = shotsOf(c).length; numberPics(items()); S.cake.at = picCount(S.edit >= 0 ? items().slice(0, S.edit) : items()); }
async function addPics(list) {
  const c = S.cake, room = MAX_PICS - shotsOf(c).length, take = [...list].slice(0, room); let bad = 0;
  c.pid ??= newId(); if (list.length > room) toast(`أقصى حاجة ${num(MAX_PICS)} صور للتورتة`);
  loading = take.length; render();
  for (const f of take) { try { const url = await shrink(f); photos[c.pid] = [...shotsOf(c), url]; } catch { bad++; } loading--; render(); }
  savePics(photos); if (bad) toast(bad === take.length ? 'الصورة دي مش راضية تفتح، جرب صورة تانية' : 'فيه صور ما فتحتش، جرب غيرها'); else stage?.burst(8);
}
const pic = (n, alt = '') => `<img src="img/${n}.webp" alt="${alt}" width="216" height="180" loading="lazy">`;
const KNOWN = new Set(['kahk', 'kahkMalban', 'kahkFostoq', 'gawGamal', 'gawFostoq', 'petitfour', 'milka', 'sableJam', 'sableNutella', 'neshader', 'ghorayeba', 'ghorayebaNuts', 'coffee', 'cinnamon', 'tiramisu', 'box1', 'box15', 'special']);
export const art = id => KNOWN.has(id) ? id : 'cupcake';

/* ---------- الكمية ---------- */
const field = k => k === 'eid' ? 'kg' : 'n';
const qty = (k, id) => items().find(i => i.k === k && i.id === id)?.[field(k)] ?? 0;
function setQty(k, id, q) {
  const i = items().findIndex(x => x.k === k && x.id === id);
  if (q <= 0) { if (i >= 0) items().splice(i, 1); } else if (i >= 0) items()[i][field(k)] = q; else items().push({ k, id, [field(k)]: q });
}
const stepper = (k, id, name, q) => !q ? `<button class="add" data-act="more" data-k="${k}" data-v="${esc(id)}" aria-label="ضيف ${esc(name)}">ضيف</button>` : `<div class="step"><button data-act="less" data-k="${k}" data-v="${esc(id)}" aria-label="قلل ${esc(name)}">−</button><output>${k === 'eid' ? kilo(q) : num(q)}</output><button data-act="more" data-k="${k}" data-v="${esc(id)}" aria-label="زود ${esc(name)}">+</button></div>`;

/* ---------- المسرح ---------- */
// الأصناف بتفضل في مكانها والجديد بس هو اللي بينزل
function arrange(prev, want, cols, rows) {
  const n = cols * rows, left = new Map(want), out = Array(n).fill(null), order = [];
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) order.push(r * cols + c);
  if (prev.length === n) prev.forEach((id, i) => { const c = left.get(id); if (id && c > 0) { out[i] = id; left.set(id, c - 1); } });
  const rest = want.flatMap(([id]) => Array(Math.max(0, left.get(id))).fill(id));
  for (const i of order) if (!out[i] && rest.length) out[i] = rest.shift();
  return out;
}
function boxCells(b) {
  const h = b.has, cols = b.kg <= 1 ? 5 : 6, rows = 4;
  return [Array.from({ length: cols * rows }, (_, i) => h.length > cols ? h[(i + Math.floor(i / 12) * 5) % h.length] : h[i % cols % h.length]), cols, rows];
}
function kiloCells() { // كل ١٢٥ جرام بقطعة، ولما العلبة تتملي بتتقسم بالنسبة
  const list = items().filter(i => i.k === 'eid'), kg = list.reduce((s, i) => s + i.kg, 0); let want = list.map(i => [i.id, Math.round(i.kg * 8)]);
  if (kg > 3) { want = list.map(i => [i.id, Math.max(1, Math.floor(i.kg / kg * 24))]); let k = want.reduce((s, w) => s + w[1], 0); for (let i = 0; k < 24; i++, k++) want[i % want.length][1]++; while (k > 24) { want.reduce((a, b) => b[1] > a[1] ? b : a)[1]--; k--; } }
  return [arrange(cells, want, 6, 4), 6, 4];
}
export function paint() {
  if ($('#shop').hidden) return;
  const w = S.world, st = STEPS[S.step][0];
  document.body.dataset.world = w; $('#poster').src = `img/${POSTER[w]}.webp`;
  if ($('#backdrop').dataset.w !== w) { $('#backdrop').dataset.w = w; $('#backdrop').innerHTML = BACK[w]; }
  const tag = $('#tag'); let t = '';
  if (w === 'cake') { const z = sizeOf(m(), S.cake.size); t = `${ar(z.label)}<small>${esc(fillName(m(), S.cake))}، ${byId(COVERS, S.cake.cover).name}${z.from ? `، من ${egp(z.from)}` : ''}</small>`; }
  if (w === 'eid') { const e = items().filter(i => i.k === (S.eid === 'box' ? 'box' : 'eid')), kg = kgOf(m(), e); t = kg ? `${kilo(kg)}<small>${egp(totals(m(), e).known)}</small>` : ''; }
  if (w === 'sweet') { const e = items().filter(i => i.k === 'sweet'), n = e.reduce((s, i) => s + i.n, 0); t = n ? `${num(n)} في الصينية` : ''; }
  const pins = w === 'cake' && st !== 'text' ? shotsOf(S.cake).slice(-3) : []; morph($('#pinned'), pins.map(u => `<img src="${u}" alt="">`).join(''));
  tag.hidden = !t; if (tag.innerHTML !== t) tag.innerHTML = t;
  $('#lucky').hidden = w !== 'cake' || S.cake.pics > 0;
  if (!stage) return;
  if (w === 'cake') { stage.setCake({ ...S.cake, deco: LOOK, filling: S.cake.filling || 'lotus' }); stage.show('cake'); stage.focus(st); }
  if (w === 'eid') {
    const on = m().boxes.filter(b => b.on), b = byId(on, S.box) ?? on[0], e = items().filter(i => i.k === (S.eid === 'box' ? 'box' : 'eid'));
    const [c, cols, rows] = S.eid === 'box' && b ? boxCells(b) : kiloCells(); cells = c;
    stage.setEid(c, kgOf(m(), e) || (S.eid === 'box' && b ? b.kg : 0), cols, rows); stage.show('eid');
  }
  if (w === 'sweet') { stage.setSweets(m().sweets.filter(s => s.on).map(s => [s.id, qty('sweet', s.id)])); stage.show('sweet'); }
}
export function setStage(s) { stage = s; paint(); $('#stage').classList.add('live'); }

/* ---------- الكارت السفلي ---------- */
const PIN = '<svg viewBox="0 0 64 80" aria-hidden="true"><path d="M32 1.500C49 1.500 62 14 62 31 62 45 53 55 43 59 38 61 36 70 34.500 78 28 74 27 62 21 59 10 54 2 45 2 31 2 14 15 1.500 32 1.500Z"/><path d="M8.500 22.500l3.500 2M7 31h4M8.500 39.500l3.500-2M55.500 22.500l-3.500 2M57 31h-4M55.500 39.500l-3.500-2" stroke="#e9fffc" stroke-width="2.200" stroke-linecap="round"/></svg>';
const cakeStep = {
  size: () => `<div class="top"><h1>التورتة لكام واحد؟</h1></div><div class="pins" role="radiogroup" aria-label="حجم التورتة">${m().sizes.map(z => `<button class="pin" role="radio" data-act="size" data-v="${esc(z.id)}" aria-checked="${S.cake.size === z.id}" aria-label="${ar(esc(z.label))}">${PIN}<b>${ar(esc(z.n))}</b><span>${esc(z.sub)}</span></button>`).join('')}</div><p class="hint note-line">الحجز قبل المناسبة بـ${m().settings.lead.cake === 7 ? 'أسبوع' : num(m().settings.lead.cake) + ' أيام'}، والسعر النهائي بنأكده معاك حسب الديزاين.</p>`,
  filling: () => { const f = byId(m().fillings, S.cake.filling); return `<div class="top"><h1>نحشيها إيه؟</h1>${f?.opts ? `<div class="seg">${f.opts.map(o => `<button data-act="opt" data-v="${esc(o)}" aria-pressed="${S.cake.opt === o}">${esc(o)}</button>`).join('')}</div>` : ''}</div><div class="chips" role="radiogroup" aria-label="الحشوة">${m().fillings.map(f => `<button class="chip" role="radio" data-act="filling" data-v="${esc(f.id)}" aria-checked="${S.cake.filling === f.id}" ${f.on ? '' : 'disabled'}>${pic('f-' + (FILLS.has(f.id) ? f.id : 'sohila'))}${esc(f.name)}${f.season ? `<em>${f.on ? 'في موسمها' : 'مش موسمها'}</em>` : ''}</button>`).join('')}</div>`; },
  shape: () => {
    const list = shotsOf(S.cake), n = list.length, add = (cls, html) => `<label class="${cls}">${icon.photo}${html}<input id="cake-photo" type="file" accept="image/*" multiple data-file></label>`;
    if (!n && !loading) return `<div class="top"><h1>عايزها زي صورة معينة؟</h1></div>${add('drop', '<span><b>ضيف صورة أو أكتر</b><small>محتار بين كذا شكل؟ ضيفهم كلهم ونقولك سعر كل واحد.</small></span>')}<p class="hint note-line">مفيش صورة؟ كمل واختار الألوان بس.</p>`;
    return `<div class="top"><h1>${n < 2 ? 'هنعملها زي دي' : S.cake.ask ? 'هنقولك سعر كل صورة' : 'تورتة واحدة من دول'}</h1><p class="hint">${num(n)} من ${num(MAX_PICS)}</p></div><ul class="pics">${list.map((u, x) => `<li data-key="p${x}"><img src="${u}" alt="صورة ${picNo(S.cake, x)}"><b>${picNo(S.cake, x)}</b><button data-act="unpic" data-v="${x}" aria-label="شيل صورة ${picNo(S.cake, x)}">${icon.x}</button></li>`).join('')}${'<li class="soon" data-key="soon"></li>'.repeat(loading)}${n + loading < MAX_PICS ? `<li data-key="add">${add('plus', '<span>كمان</span>')}</li>` : ''}</ul>${n > 1 ? `<div class="seg full" role="group" aria-label="الصور دي">${[[1, 'عايز سعر كل صورة'], ['', 'كلهم لتورتة واحدة']].map(([v, t]) => `<button data-act="ask" data-v="${v}" aria-pressed="${!!S.cake.ask === !!v}">${t}</button>`).join('')}</div><p class="hint note-line">${S.cake.ask ? 'نفس الحجم والحشوة، والشكل بس اللي بيختلف.' : 'اكتب في الطلب الخاص عايز إيه من كل صورة.'}</p>` : '<p class="hint note-line">محتار بين كذا شكل؟ ضيفهم وهنقولك سعر كل واحد.</p>'}`;
  },
  cover: () => {
    const pics = S.cake.pics > 0, own = !pics || !S.cake.like;
    return `<div class="top"><h1>كريمة ولا عجينة سكر؟</h1></div><div class="covers" role="radiogroup" aria-label="التغطية">${COVERS.map(c => `<button class="cover" role="radio" data-act="cover" data-v="${c.id}" aria-checked="${S.cake.cover === c.id}"><b>${c.name}</b><small>${c.hint}</small></button>`).join('')}</div>${pics ? `<div class="seg full" role="group" aria-label="الألوان">${[[1, 'الألوان زي الصورة'], ['', 'ألوان تانية']].map(([v, t]) => `<button data-act="like" data-v="${v}" aria-pressed="${!!S.cake.like === !!v}">${t}</button>`).join('')}</div>` : ''}${own ? `<div class="seg full ${pics ? 'under' : ''}">${[['color', 'اللون الأساسي'], ['accent', 'اللون التاني']].map(([k, n]) => `<button data-act="which" data-v="${k}" aria-pressed="${S.paint === k}">${n}</button>`).join('')}</div><div class="sw" role="radiogroup" aria-label="${S.paint === 'color' ? 'اللون الأساسي' : 'اللون التاني'}">${COLORS.map(c => `<button role="radio" data-act="paint" data-v="${c.id}" style="--c:${c.hex}" aria-checked="${S.cake[S.paint] === c.id}" aria-label="${c.name}" title="${c.name}"></button>`).join('')}</div>` : '<p class="hint note-line">المجسم اللي فوق للحجم بس، والتورتة نفسها هتبقى زي صورتك.</p>'}`;
  },
  text: () => `<div class="top"><h1>نكتب عليها إيه؟</h1></div><label class="f"><span class="sr">الكتابة على التورتة</span><input id="cake-text" data-in="text" maxlength="34" value="${esc(S.cake.text)}" placeholder="كل سنة وانت طيب" autocomplete="off"></label><div class="quick">${WISHES.map(w => `<button data-act="wish" data-v="${w}">${w}</button>`).join('')}</div><label class="f"><span>طلب خاص</span><textarea id="cake-note" data-in="note" maxlength="300" rows="3" placeholder="${S.cake.pics > 1 && !S.cake.ask ? 'مثلًا: لون صورة ١ والورد اللي في صورة ٢' : 'اسم، سن، تفصيلة في الشكل، أو حساسية من حاجة'}">${esc(S.cake.note)}</textarea></label>`,
};
const FILLS = new Set(['caramel', 'lemon', 'krokan', 'lotus', 'blueberry', 'pineapple', 'sohila', 'strawberry', 'mango']);

const sumBar = () => { const t = totals(m(), items()), n = items().length; return n ? `<div class="sum"><b>${t.known ? egp(t.known) : `${num(n)} في الأوردر`}</b>${t.open ? `<small>${t.known ? 'غير اللي سعره نأكده معاك' : 'السعر نأكده معاك'}</small>` : ''}</div><button class="btn" data-act="cart">كمل الأوردر</button>` : ''; };

function eidHtml() {
  const s = m().settings;
  if (!s.eidOpen) return `<div class="body"><div class="top"><h1>نواعم العيد</h1></div><p>الحجز لسه ما اتفتحش. هنعلن عنه قبل العيد، وتقدر تطلب تورتة أو حلويات من دلوقتي.</p></div>${items().length ? `<div class="go">${sumBar()}</div>` : ''}`;
  const names = b => b.has.map(h => (byId(m().eid, h) ?? BISCUIT).name).join('، ');
  const list = S.eid === 'box'
    ? `<div class="rows">${m().boxes.filter(b => b.on).map(b => { const q = qty('box', b.id); return `<div class="row ${S.box === b.id ? 'sel' : ''}" data-key="${esc(b.id)}" data-act="peek" data-v="${esc(b.id)}">${pic(art(b.id))}<h3>${esc(b.name.replace(/^علبة /, ''))} ${kilo(b.kg)}</h3><span class="num">${b.price == null ? '' : egp(b.price)}</span><p>${esc(names(b))}</p>${stepper('box', b.id, `${b.name} ${kilo(b.kg)}`, q)}</div>`; }).join('')}</div>`
    : `<div class="grid2">${m().eid.filter(e => e.on).map(e => { const q = qty('eid', e.id); return `<div class="item ${q ? 'sel' : ''}" data-key="${esc(e.id)}">${pic(art(e.id))}<h3>${esc(e.name)}</h3><p>${e.price == null ? 'السعر نأكده معاك' : `${egp(e.price)} للكيلو`}</p>${stepper('eid', e.id, e.name, q)}</div>`; }).join('')}</div>`;
  return `<div class="body" data-key="eid-${S.eid}"><div class="top"><h1>نواعم العيد</h1><div class="seg">${[['box', 'علب جاهزة'], ['kilo', 'بالكيلو']].map(([k, n]) => `<button data-act="eid" data-v="${k}" aria-pressed="${S.eid === k}">${n}</button>`).join('')}</div></div>${list}</div>${items().length ? `<div class="go">${sumBar()}</div>` : ''}`;
}
const sweetHtml = () => { const l = m().settings.lead.sweet; return `<div class="body" data-key="sweet"><div class="top"><h1>حلويات على السريع</h1><p class="hint">${l <= 1 ? 'احجزها من قبلها بيوم' : `قبلها بـ${num(l)} أيام`}</p></div><div class="grid2">${m().sweets.filter(s => s.on).map(s => { const q = qty('sweet', s.id); return `<div class="item ${q ? 'sel' : ''}" data-key="${esc(s.id)}">${pic(art(s.id))}<h3>${esc(s.name)}</h3><p>${s.price == null ? 'السعر نأكده معاك' : `${egp(s.price)} لل${esc(s.unit)}`}</p>${stepper('sweet', s.id, s.name, q)}</div>`; }).join('')}</div></div>${items().length ? `<div class="go">${sumBar()}</div>` : ''}`; };

export function render() {
  count();
  for (const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-pressed', b.dataset.v === S.world);
  const n = items().reduce((s, i) => s + (i.k === 'eid' || i.k === 'cake' ? 1 : i.n), 0), badge = $('#bag-n'); badge.hidden = !n; badge.textContent = num(n);
  const st = STEPS[S.step];
  morph($('#sheet'), S.world === 'eid' ? eidHtml() : S.world === 'sweet' ? sweetHtml()
    : `<nav class="steps" aria-label="خطوات التورتة">${STEPS.map((s, i) => `<button data-act="step" data-v="${i}" class="${i < S.step ? 'done' : ''}" ${i === S.step ? 'aria-current="step"' : ''}>${s[1]}</button>`).join('')}</nav><div class="body" data-key="cake-${st[0]}">${cakeStep[st[0]]()}</div><div class="go">${S.step ? `<button class="btn ghost sq" data-act="back" aria-label="الخطوة اللي فاتت">${icon.back}</button>` : ''}<button class="btn wide" data-act="next">${S.step === STEPS.length - 1 && S.edit >= 0 ? 'احفظ التعديل' : st[0] === 'shape' && !S.cake.pics ? 'كمل من غير صورة' : st[2]}</button></div>`);
  paint(); if (cart.open) drawCart(); keep();
}

/* ---------- الميعاد ---------- */
export function dayState(d) {
  const s = m().settings, L = store.days[d] ?? {}, over = (have, add, cap) => add > 0 && have > 0 && have + add > cap;
  if (diff(today(), d) < leadOf(m(), items())) return 'early';
  if (L.closed) return 'closed';
  return over(L.cakes ?? 0, cakesOf(items()), s.cap.cakes) || over(L.kg ?? 0, kgOf(m(), items()), s.cap.kg) ? 'full' : 'ok';
}
const LAST = 130; // آخر يوم متاح للحجز قدام
function firstFree() { for (let d = today(), i = 0; i <= LAST; i++, d = plus(d, 1)) if (dayState(d) === 'ok') return d; return ''; }
function calHtml() {
  const first = firstFree(), mon = S.month || (S.date || first || today()).slice(0, 7), d1 = day(mon + '-01'), pad = (d1.getDay() + 1) % 7, len = new Date(d1.getFullYear(), d1.getMonth() + 1, 0).getDate(), last = plus(today(), LAST);
  const skip = mon === today().slice(0, 7) ? Math.max(0, day(today()).getDate() - 1 - (day(today()).getDay() + 1) % 7) : 0;
  const shift = k => iso(new Date(d1.getFullYear(), d1.getMonth() + k, 1)).slice(0, 7);
  return `<div class="cal"><header><button data-act="month" data-v="${shift(-1)}" aria-label="الشهر اللي فات" ${mon <= today().slice(0, 7) ? 'disabled' : ''}>${icon.back}</button><b>${dMonth(mon)}</b><button data-act="month" data-v="${shift(1)}" aria-label="الشهر الجاي" ${shift(1) + '-01' > last ? 'disabled' : ''}>${icon.next}</button></header><div class="days">${['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map(x => `<span>${x}</span>`).join('')}${skip ? '' : '<i></i>'.repeat(pad)}${Array.from({ length: len - skip }, (_, x) => { const i = x + skip, d = `${mon}-${String(i + 1).padStart(2, '0')}`, s = d > last ? 'early' : dayState(d); return `<button data-act="day" data-v="${d}" class="${s === 'full' || s === 'closed' ? 'full' : ''}" aria-pressed="${S.date === d}" aria-label="${dLong(d)}${s === 'full' || s === 'closed' ? '، محجوز' : ''}" ${s === 'ok' ? '' : 'disabled'}>${num(i + 1)}</button>`; }).join('')}</div></div><p class="hint cal-hint">${S.date ? `الميعاد: ${dLong(S.date)}` : first ? `أقرب يوم فاضي ${dLong(first)}` : 'مفيش يوم فاضي للكمية دي دلوقتي. كلمنا على واتساب ونرتبها سوا.'}</p>${eidLink(mon, last)}`;
}

// اللي طالب نواعم غالبًا عايزها قبل العيد، فالزرار بيوديه على شهر العيد على طول
function eidLink(mon, last) {
  const e = m().settings.eidDate, t = e.slice(0, 7); if (!items().some(i => i.k === 'eid' || i.k === 'box') || e < today() || e > last || mon === t) return '';
  return `<button class="link" data-act="month" data-v="${t}">العيد المتوقع ${dLong(e)}، شوف أيام قبله</button>`;
}

/* ---------- الأوردر ---------- */
const lineHtml = (i, x) => { const l = lineOf(m(), i); return `<div class="line ${i.k === 'cake' ? 'cake' : ''}" data-key="${i.k}-${esc(i.id ?? x)}">${i.k === 'cake' ? `<img src="${shotsOf(i)[0] ?? (i.shot || 'img/hero-cake.webp')}" alt="">` : pic(art(i.id))}<div><b>${esc(l.name)}</b>${i.k === 'cake' ? `<p>${esc([fillName(m(), i), byId(COVERS, i.cover).name, i.pics && (quote(i) ? `سعر ${picsOf(i.pics)}` : i.pics > 1 ? picsOf(i.pics) : 'زي الصورة'), i.text].filter(Boolean).join('، '))}</p>` : ''}<div class="acts">${i.k === 'cake' ? `<button class="link" data-act="edit" data-v="${x}">تعديل</button>` : ''}<button class="link" data-act="drop" data-v="${x}">شيلها</button></div></div><div class="end">${l.price == null ? '<span class="hint">نأكده معاك</span>' : `<span class="num">${egp(l.price)}</span>`}${i.k === 'cake' ? '' : stepper(i.k, i.id, l.name, i[field(i.k)])}</div></div>`; };
const head = t => `<header><h2>${t}</h2><button class="close" data-act="close" aria-label="اقفل">${icon.x}</button></header>`;
const inp = (k, label, more = '') => `<label class="f ${errors[k] ? 'bad' : ''}"><span>${label}</span><input id="f-${k}" data-in="${k}" value="${esc(S[k])}" ${more}>${errors[k] ? `<span class="err">${errors[k]}</span>` : ''}</label>`;

function drawCart() {
  if (S.order) return openPanel(cart, ticket());
  count();
  const last = local.get('last');
  if (!items().length) return openPanel(cart, `${head('الأوردر بتاعك')}<div class="scroll"><div class="empty">${pic('box1')}<h2>لسه فاضي</h2><p>صمم تورتة، أو املا علبة لنواعم العيد.</p><button class="btn" data-act="close">ابدأ من هنا</button>${last ? `<p><button class="link" data-act="reopen">افتح آخر أوردر رقم ${ar(esc(last.code))}</button></p>` : ''}</div></div>`);
  const s = m().settings, t = totals(m(), items());
  if (S.date && dayState(S.date) !== 'ok') { S.date = ''; }
  const cake = cakes().length, choose = !cake && s.delivery && s.pickup; // التورت استلام بس
  if (cake || !s.delivery) S.how = 'pickup'; else if (!s.pickup) S.how = 'delivery'; else S.how ||= 'pickup';
  openPanel(cart, `${head('الأوردر بتاعك')}<div class="scroll" data-key="cart"><div>${items().map(lineHtml).join('')}</div>
    <section class="block" id="b-date"><h3>عايزه يوم إيه؟</h3>${calHtml()}${errors.date ? `<p class="err">${errors.date}</p>` : ''}<div class="slots">${s.slots.map(x => `<button data-act="slot" data-v="${esc(x)}" aria-pressed="${S.slot === x}">${ar(esc(x))}</button>`).join('')}</div>${errors.slot ? `<p class="err">${errors.slot}</p>` : ''}</section>
    <section class="block"><h3>بياناتك</h3>${inp('name', 'الاسم', 'autocomplete="name" maxlength="60"')}${inp('phone', 'الموبايل', 'type="tel" inputmode="tel" autocomplete="tel" maxlength="20" dir="ltr" class="rt" placeholder="01xxxxxxxxx"')}${cake ? `<p class="note f">${items().length > cake && s.delivery ? 'التورت استلام من عندنا بس، فالأوردر كله هتستلمه مع بعض.' : 'التورت استلام من عندنا بس.'}</p>` : ''}${choose ? `<div class="seg full f">${[['pickup', 'هستلم بنفسي'], ['delivery', 'توصيل']].map(([k, n]) => `<button data-act="how" data-v="${k}" aria-pressed="${S.how === k}">${n}</button>`).join('')}</div>` : ''}${S.how === 'delivery' ? inp('addr', 'العنوان بالتفصيل', 'autocomplete="street-address" maxlength="200"') : ''}<label class="f"><span>ملاحظات</span><textarea id="f-note" data-in="onote" rows="2" maxlength="300">${esc(S.note)}</textarea></label></section>
    <section class="totals block">${t.known ? `<div class="big"><span>المبلغ</span><span>${egp(t.known)}</span></div>` : ''}${t.open ? `<p class="hint">سعر ${items().filter(i => lineOf(m(), i).price == null).map(i => quote(i) ? `كل صورة من ${picsOf(i.pics)}` : esc(lineOf(m(), i).name)).join(' و')} بنبعته على واتساب.</p>` : ''}${s.depositPct ? `<p class="hint">الحجز بيتأكد بعربون ${num(s.depositPct)}٪${S.how === 'delivery' ? '، ومصاريف التوصيل حسب المكان' : ''}.</p>` : ''}</section></div>
    <footer><button class="btn wide" data-act="submit">جهز الأوردر</button></footer>`);
}

const pics = list => list.length ? `<ul class="pics">${list.map(([u, no]) => `<li><img src="${u}" alt="صورة ${no}">${list.length > 1 ? `<b>${no}</b>` : ''}</li>`).join('')}</ul>` : '';
const mine = o => o.items.flatMap(i => i.k === 'cake' && i.pics ? shotsOf(i).slice(0, i.pics).map((u, x) => [u, picNo(i, x)]) : []);
function ticket() {
  const o = S.order, s = m().settings, cake = o.items.find(i => i.k === 'cake'), t = totals(m(), o.items), n = picCount(o.items), list = mine(o), next = n && S.told;
  const top = list.length ? pics(list) : cake?.pics ? '' : `<img class="shot" src="${cake ? cake.shot || 'img/hero-cake.webp' : `img/${o.items.some(i => i.k !== 'sweet') ? 'hero-eid' : 'hero-sweet'}.webp`}" alt="">`;
  const body = `<div class="ticket">${top}<h2>أوردر رقم ${ar(esc(o.code))}</h2><p class="code">${dLong(o.date)}${o.slot ? `، ${ar(esc(o.slot))}` : ''}</p><ul>${o.items.map(i => { const l = lineOf(m(), i); return `<li><b>${esc(l.name)}</b> ${l.qty}${i.k === 'cake' ? `<p>${cakeLines(m(), i).map(([k, v]) => `${k}: ${esc(v)}`).join('<br>')}</p>` : ''}</li>`; }).join('')}${t.known ? `<li><b>${egp(t.known)}</b>${t.open ? ' غير اللي سعره نأكده معاك' : ''}</li>` : ''}</ul></div>`;
  // لينك أوردر اتفتح على جهاز مش بتاع المطبخ
  if (S.view) return `${head(`أوردر ${esc(o.name)}`)}<div class="scroll" data-key="view">${body}<p>ده الأوردر زي ما اتبعت للمطبخ. السعر والتأكيد بيوصلوا على واتساب.</p>${store.mode === 'local' ? `<p class="note block">انتي صاحبة المطبخ؟ افتحيه في اللوحة. أول مرة بس على الموبايل ده، وبعدها أي لينك أوردر هيفتح فيها على طول.</p>` : ''}</div>${store.mode === 'local' ? `<footer><button class="btn wide" data-act="toDesk">افتحي الأوردر في اللوحة</button></footer>` : ''}`;
  const how = n > 1 ? `الصور (${num(n)})` : 'الصورة', wa = (cls, label, text) => `<a class="btn wa ${cls}" href="${esc(waLink(s.whatsapp, text))}" target="_blank" rel="noopener" data-act="told">${label}</a>`;
  return `${head(next ? `فاضل ${n > 1 ? 'الصور' : 'الصورة'}` : n ? 'خطوتين وخلاص' : 'خطوة واحدة وخلاص')}<div class="scroll" data-key="ticket">${body}
    ${next ? `<p>${files ? 'دوس على الزرار، واختار نفس المحادثة اللي بعتلها الرسالة.' : `افتح نفس المحادثة وابعت ${n > 1 ? 'الصور بنفس الترتيب اللي فوق' : 'الصورة'}.`}</p>` : `<p>${n ? '<b>١.</b> ' : ''}ابعت الرسالة على واتساب عشان الأوردر يوصلنا، وهنرد عليك ${n > 1 && o.items.some(quote) ? 'بسعر كل صورة' : 'بالسعر النهائي'} وطريقة دفع العربون.${s.whatsapp ? '' : " لما واتساب يفتح اختار رقم Sohila's Kitchen من عندك."}</p>${n ? `<p class="block"><b>٢.</b> ارجع هنا وابعت ${how} في نفس المحادثة.</p>` : ''}`}
    ${store.admin ? `<p class="note block">${S.sent ? 'الأوردر اتسجل في لوحة الإدارة كمان.' : 'الأوردر ما اتسجلش في اللوحة، سجليه من الرسالة.'}${s.whatsapp ? '' : ' رقم واتساب البراند لسه مش مكتوب، ضيفيه من المنيو في لوحة الإدارة.'}</p>` : ''}</div>
    <footer>${!next ? `${wa('wide', `${icon.wa}ابعت على واتساب`, toText(o, m()))}<button class="btn ghost" data-act="copy">انسخ</button>` : `${files ? `<button class="btn wide" data-act="share">${icon.share}ابعت ${how}</button>` : wa('wide', `${icon.wa}افتح المحادثة`, '')}<button class="btn ghost" data-act="again">الرسالة تاني</button>`}</footer>`;
}
// الصور بتتجهز بأرقامها أول ما الأوردر يخلص، عشان زرار المشاركة يفتح فورًا
async function wrapPics() {
  files = null; const o = S.order, list = o ? mine(o) : []; if (!list.length || !navigator.canShare) return;
  try { const f = await Promise.all(list.map(([u, no], x) => stamp(u, list.length > 1 && no, `sohila-${o.code}-${x + 1}.jpg`))); if (S.order === o && navigator.canShare({ files: f })) { files = f; drawCart(); } } catch { /* من غير مشاركة: الزبون بيبعتها من المعرض */ }
}
export function showLink(o, toDesk) { S.order = o; S.view = toDesk; drawCart(); }

async function submit() {
  errors = {};
  if (!S.date) errors.date = 'اختار يوم من التقويم';
  if (!S.slot && m().settings.slots.length) errors.slot = 'اختار الوقت المناسب';
  if (S.name.trim().length < 2) errors.name = 'اكتب اسمك';
  if (!phoneOk(S.phone)) errors.phone = 'اكتب رقم موبايل صحيح';
  if (S.how === 'delivery' && S.addr.trim().length < 5) errors.addr = 'اكتب العنوان';
  if (Object.keys(errors).length) { drawCart(); const f = errors.date || errors.slot ? $('#b-date') : $('.f.bad input', cart); f?.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (f?.focus && f.nodeName === 'INPUT') f.focus({ preventScroll: true }); return; }
  const o = { id: newId(), code: String(1000 + Math.floor(Math.random() * 9000)), at: new Date().toISOString(), name: S.name.trim(), phone: en(S.phone).replace(/[^\d+]/g, ''), how: S.how, addr: S.how === 'delivery' ? S.addr.trim() : '', date: S.date, slot: S.slot, note: S.note.trim(), status: 'new', src: 'web', paid: [], items: items().map(i => ({ ...i, price: lineOf(m(), i).price })) };
  S.order = o; S.sent = S.told = false; S.view = null; drawCart(); $('.scroll', cart).scrollTop = 0;
  photos = Object.fromEntries(cakes().filter(c => c.pics).map(c => [c.pid, shotsOf(c)])); savePics(photos); wrapPics();
  const body = { ...o, items: o.items.map(({ shot, ...i }) => i) };
  if (store.admin && store.mode === 'db') for (const i of body.items) if (i.pics) i.files = (await Promise.all(shotsOf(i).map(u => uploadPhoto(blobOf(u)).catch(() => null)))).filter(Boolean);
  S.sent = await submitOrder(body);
  local.set('last', body); Object.assign(S, { items: [], date: '', month: '', slot: '', note: '', edit: -1, cake: structuredClone(NEW_CAKE), step: 0 }); cells = [];
  render();
}

/* ---------- الأحداث ---------- */
const go = w => { location.hash = { cake: 'cake', eid: 'eid', sweet: 'sweets' }[w]; if (S.world !== w) { S.world = w; render(); } };
export function route(name) { const w = { cake: 'cake', eid: 'eid', sweets: 'sweet' }[name]; if (w) S.world = w; render(); }
const pick = a => a[Math.floor(Math.random() * a.length)];
const cake = patch => { Object.assign(S.cake, patch); render(); };

const acts = {
  world: go,
  step: v => { S.step = +v; render(); }, back: () => { S.step--; render(); },
  next: () => { if (S.step < STEPS.length - 1) { S.step++; render(); $('.body').scrollTop = 0; } else addCake(); },
  size: v => cake({ size: v }), cover: v => cake({ cover: v }), which: v => { S.paint = v; render(); }, paint: v => cake({ [S.paint]: v }),
  filling: v => { const f = byId(m().fillings, v); cake({ filling: v, opt: f.opts ? f.opts[0] : '' }); }, opt: v => cake({ opt: v }),
  ask: v => cake({ ask: !!v }), like: v => cake({ like: !!v }), unpic: v => { photos[S.cake.pid] = shotsOf(S.cake).filter((_, x) => x !== +v); savePics(photos); render(); },
  wish: v => cake({ text: v }),
  lucky: () => { const a = pick(COLORS), b = pick(COLORS.filter(c => c !== a)); cake({ color: a.id, accent: b.id, cover: pick(COVERS).id }); stage?.cake.jiggle(); stage?.burst(12); },
  eid: v => { S.eid = v; cells = []; render(); }, peek: v => { S.box = v; render(); },
  more: (v, b) => { const k = b.dataset.k; if (k === 'box') S.box = v; setQty(k, v, k === 'eid' ? nextKg(qty(k, v)) : qty(k, v) + 1); render(); if (k === 'eid') stage?.eid.hop(v); hop(); stage?.wake(); },
  less: (v, b) => { const k = b.dataset.k; setQty(k, v, k === 'eid' ? prevKg(qty(k, v)) : qty(k, v) - 1); render(); },
  cart: () => { errors = {}; drawCart(); }, close: () => { cart.close(); }, month: v => { S.month = v; drawCart(); },
  day: v => { S.date = v; delete errors.date; drawCart(); keep(); }, slot: v => { S.slot = v; delete errors.slot; drawCart(); keep(); }, how: v => { S.how = v; drawCart(); keep(); },
  drop: v => { const [i] = items().splice(+v, 1); S.edit = +v === S.edit ? -1 : S.edit - (+v < S.edit); if (photos[i.pid]) { delete photos[i.pid]; savePics(photos); } render(); },
  edit: v => { S.edit = +v; const { shot, ...c } = items()[S.edit]; S.cake = structuredClone(c); S.step = 0; cart.close(); go('cake'); render(); },
  submit, copy: () => copy(toText(S.order, m())),
  reopen: () => { S.order = local.get('last'); S.sent = true; S.told = false; drawCart(); wrapPics(); },
  told: () => { setTimeout(() => { if (S.order && !S.view) { S.told = true; drawCart(); } }, 900); }, again: () => { S.told = false; drawCart(); }, // بعد ما واتساب يفتح
  share: async () => { try { await navigator.share({ files }); cart.close(); toast('شكرًا، هنرد عليك على واتساب'); } catch (e) { if (e.name !== 'AbortError') { files = null; drawCart(); } } },
  toDesk: () => { const f = S.view; S.order = S.view = null; cart.close(); f?.(); },
};
function hop() { const b = $('#bag'); b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); }
function addCake() {
  if (!S.cake.filling) { S.step = 1; render(); return toast('اختار الحشوة الأول'); }
  const c = { ...structuredClone(S.cake), text: S.cake.text.trim(), note: S.cake.note.trim(), shot: stage?.snapshot(300) ?? '' };
  if (S.edit >= 0 && items()[S.edit]?.k === 'cake') items()[S.edit] = c; else items().push(c);
  S.edit = -1; S.step = 0; S.cake = { ...S.cake, pid: undefined, like: true, ask: true, text: '', note: '' }; stage?.burst(16); hop(); drawCart(); render();
}
cart.addEventListener('close', () => { if (S.view) location.hash = 'cake'; else if (S.order) local.set('last', { ...local.get('last'), seen: 1 }); S.order = S.view = files = null; S.told = false; errors = {}; });

// الموبايل ممكن يكون قفل الصفحة والزبون في واتساب: الصور ترجع، ولو كان لسه بيبعت الأوردر يرجعله مكانه
export async function wake() {
  const kept = await loadPics(); photos = { ...kept, ...photos }; render();
  const o = local.get('last'); if (cart.open || !o || o.seen || Date.now() - Date.parse(o.at) > 36e5 || !mine(o).length || !/^#?(cake|eid|sweets)?$/.test(location.hash)) return;
  S.order = o; S.sent = S.told = true; drawCart(); wrapPics();
}

export function listen() {
  clicks($('#shop'), acts); clicks(cart, acts);
  for (const r of [$('#shop'), cart]) r.addEventListener('input', e => {
    const k = e.target.dataset.in, v = e.target.value; if (!k) return;
    if (r === cart) { S[k === 'onote' ? 'note' : k] = v; if (errors[k]) { delete errors[k]; drawCart(); } } else { S.cake[k] = v; if (k === 'text') paint(); }
    keep();
  });
  $('#shop').addEventListener('change', e => { const t = e.target; if (!t.matches('[data-file]') || !t.files.length) return; const list = [...t.files]; t.value = ''; addPics(list); });
}
