// لوحة الإدارة: الأوردرات، الحسابات، موسم الكحك، والمنيو.
import { byId, COVERS, COLORS, LOOK, NEW_CAKE, MAX_PICS, quote, waits, numberPics, picNo, picsOf, ar, en, num, egp, cash, kilo, kgs, toNum, esc, today, plus, diff, dLong, dMonth, dDay, dRel, iso, day, fillName, cakesOf, cakeLines, lineOf } from './menu.js';
import { store, put, del, saveMenu, setDay, setDemo, loadOf, newId } from './store.js';
import { $, morph, toast, clicks, copy, openPanel, ask } from './ui.js';
import { icon } from './art.js';
import { art } from './shop.js';
import { fromText, priceText, confirmText, readyText, waLink } from './message.js';
import * as books from './books.js';

const TABS = { orders: 'الأوردرات', money: 'الحسابات', season: 'الكحك', menu: 'المنيو' };
const WHY = ['باظ', 'اترمى', 'ما اتباعش'], INN = ['لأ، اخصميه', 'أيوه، متسجلة'];
const CATS = ['خامات', 'تغليف', 'توصيل', 'أدوات وصيانة', 'إعلانات', 'حاجات تانية'], WAYS = ['كاش', 'إنستاباي', 'محفظة'];
const V = { tab: 'orders', filter: 'live', q: '', find: false, month: today().slice(0, 7), only: false, desk: null };
let D = null, F = null, pending = null, stage = null, leave = () => {}; // D: مسودة الأوردر المفتوح، F: الفورم الصغير
const root = $('#admin'), desk = $('#desk'), modal = $('#modal');
const m = () => store.menu, d = () => store.data, orderOf = id => d().orders[id] && { ...d().orders[id], id };
const bill = o => books.bill(m(), o), lack = o => books.lack(m(), o);

async function save(c, id, v, msg = 'اتحفظ') { try { await put(c, id, v); if (msg) toast(msg); return true; } catch { toast('ما اتحفظش، اتأكدي من النت وجربي تاني'); return false; } }
async function menuSet(change) { const x = structuredClone(m()); change(x); try { await saveMenu(x); } catch { toast('ما اتحفظش، اتأكدي من النت وجربي تاني'); } }

/* ---------- صور التورت: بترسم مرة واحدة وتتحفظ في الذاكرة ---------- */
const shots = new Map(), queue = new Map(); let drawing = false;
const spec = c => ({ ...NEW_CAKE, size: c.size, filling: c.filling || 'lotus', cover: c.cover, color: c.color, accent: c.accent, deco: c.deco ?? LOOK, text: c.text });
function shot(c) { const k = JSON.stringify(spec(c)); if (!shots.has(k)) { queue.set(k, spec(c)); drawShots(); } return shots.get(k) ?? 'img/hero-cake.webp'; }
async function drawShots() {
  if (drawing || !stage) return; drawing = true;
  while (queue.size && !root.hidden) { const [k, s] = queue.entries().next().value; queue.delete(k); await new Promise(r => setTimeout(r, 30)); try { stage.setCake(s); shots.set(k, stage.snapshot(260)); } catch { break; } if (!queue.size || shots.size % 4 === 0) render(); }
  drawing = false;
}

/* ---------- الأوردرات ---------- */
// كلمة واحدة لكل أوردر، وتحت «لسه» اللي ناقصه
const early = o => o.status === 'new' || o.status === 'priced';
const state = o => early(o) ? ['لسه', lack(o) ? 'محتاج سعر' : o.status === 'new' ? 'السعر ما اتبعتش' : o.items.some(waits) ? 'مستني يختار صورة' : 'مستني العربون', 'wait']
  : [{ confirmed: 'متأكد', ready: 'جاهز', done: 'اتسلم' }[o.status] ?? 'ملغي', o.status === 'cancelled' ? '' : lack(o) ? 'فيه صنف محتاج سعر' : o.status === 'done' && bill(o).left ? `باقي ${egp(bill(o).left)}` : '', o.status];
const LISTS = [['live', 'الجاي', books.active], ['wait', 'لسه', early], ['sure', 'متأكد', o => o.status === 'confirmed' || o.status === 'ready'], ['past', 'خلص', o => !books.active(o)]];
const late = o => books.active(o) && diff(today(), o.date) < 0;
const badge = o => { const [word, why, cls] = state(o); return `<span class="st ${cls}"><strong>${word}</strong>${why ? `<small>${why}</small>` : ''}</span>`; };
const row = o => `<button class="o" data-key="${esc(o.id)}" data-act="order" data-v="${esc(o.id)}"><span><b>${esc(o.name)}</b><span class="when ${late(o) ? 'danger' : ''}">${esc(dRel(o.date))}${late(o) ? '، فات ميعاده' : ''}</span></span>${badge(o)}</button>`;
function ordersHtml() {
  const all = store.list('orders'), q = en(V.q).trim(), on = LISTS.find(l => l[0] === V.filter) ?? LISTS[0], back = on[0] === 'past' && !q;
  if (!all.length) return `<div class="empty"><img src="img/hero-cake.webp" alt="" width="608" height="560"><h2>لسه مفيش أوردرات</h2><p>كل رسالة أوردر بتجيلك على واتساب فيها لينك: دوسي عليه والأوردر يتسجل هنا ويفتح على السعر. وأوردراتك الحالية اكتبيها بإيدك.</p><div class="btns mid"><button class="btn" data-act="add">أوردر جديد</button><button class="btn ghost" data-act="demo">شوفيها ببيانات تجريبية</button></div></div>`;
  const list = all.filter(o => q ? `${o.name} ${en(o.phone)} ${o.code}`.includes(q) : on[2](o)).sort((a, b) => (a.date === b.date ? (a.slot > b.slot ? 1 : -1) : a.date < b.date ? -1 : 1) * (back ? -1 : 1));
  const top = V.find ? `<div class="find" data-key="find"><label><span class="sr">دوري على أوردر</span><input id="q" data-in="q" type="search" value="${esc(V.q)}" placeholder="اسم أو موبايل أو رقم"></label><button class="btn ghost sq" data-act="find" aria-label="اقفلي البحث">${icon.x}</button></div>`
    : `<div class="find" data-key="add"><button class="btn wide" data-act="add">${icon.plus}أوردر جديد</button><button class="btn ghost sq" data-act="find" aria-label="دوري على أوردر">${icon.find}</button></div>`;
  return `<div class="narrow">${top}${q ? '' : `<div class="seg full lists" role="group" aria-label="الأوردرات">${LISTS.map(([k, t, f]) => { const n = k === 'past' ? 0 : all.filter(f).length; return `<button data-act="filter" data-v="${k}" aria-pressed="${on[0] === k}">${t}${n ? ` <i>${num(n)}</i>` : ''}</button>`; }).join('')}</div>`}<div id="orders">${list.map(row).join('') || `<div class="empty"><h2>مفيش حاجة هنا</h2><p>${q ? 'جربي اسم أو رقم تاني.' : 'كل أوردراتك في الأقسام التانية.'}</p></div>`}</div></div>`;
}

/* ---------- شاشة الأوردر ---------- */
const close = '<button class="close" data-act="close" aria-label="اقفلي">' + icon.x + '</button>';
const to = o => store.demo ? '' : o.phone; // العينة التجريبية ما تبعتش لحد
const noFee = o => o.how === 'delivery' && !o.fee; // توصيل ومصاريفه لسه ما اتكتبتش
const reply = o => { const f = { priced: priceText, confirmed: confirmText, ready: readyText }[o.status]; return o.phone && f && !lack(o) ? waLink(to(o), f(o, m(), bill(o))) : ''; }; // الجديد بيتبعت من شاشة السعر، عشان حالته تتغير مع الإرسال
const wa = (o, cls = 'sq', label = '') => { const h = reply(o); return h ? `<a class="btn wa ${cls}" href="${esc(h)}" target="_blank" rel="noopener" aria-label="${label || 'واتساب'} ${esc(o.name)}">${icon.wa}${label}</a>` : ''; };
const when = o => `<p class="day ${late(o) ? 'danger' : ''}">${[...new Set([dRel(o.date), dLong(o.date)])].join('، ')}${o.slot ? `، ${ar(esc(o.slot))}` : ''}${late(o) ? '، فات ميعاده' : ''}</p><p class="hint">${o.how === 'delivery' ? 'توصيل' : 'استلام من عندك'}${o.code ? `، أوردر رقم ${ar(esc(o.code))}` : ''}</p>`;
function foot(o) {
  if (o.status === 'priced' && !lack(o) && o.items.some(waits)) return o.phone ? `<footer>${wa(o, 'wide', 'ابعتي الأسعار تاني')}</footer>` : '';
  const [act, label] = lack(o) && books.active(o) ? ['price', 'حددي السعر'] : { new: ['price', 'راجعي السعر وابعتيه'], priced: ['pay', 'العربون وصل'], confirmed: ['ready', 'بقى جاهز'], ready: ['hand', 'اتسلم'] }[o.status] ?? [];
  return act ? `<footer><button class="btn wide" data-act="${act}" data-v="${esc(o.id)}">${label}</button>${wa(o)}</footer>` : '';
}
// الزبون بيختار يومه من غير ما يعرف زحمة المطبخ، فالتنبيه هنا قبل ما السعر يتبعت
function crowd(o) {
  if (!books.active(o) || o.status === 'confirmed' || o.status === 'ready') return ''; const l = loadOf(store.list('orders'), o.date, o.id), me = loadOf([{ ...o, id: '_' }], o.date), cap = m().settings.cap;
  const t = !store.demo && store.days[o.date]?.closed ? 'اليوم ده مقفول عندك.' : me.cakes && l.cakes && l.cakes + me.cakes > cap.cakes ? `اليوم ده عليكي فيه ${num(l.cakes)} تورت من قبل الأوردر ده، وطاقتك ${num(cap.cakes)}.` : me.kg && l.kg && l.kg + me.kg > cap.kg ? `اليوم ده عليكي فيه ${kgs(l.kg)} نواعم من قبل الأوردر ده، وطاقتك ${num(cap.kg)} كيلو.` : '';
  return t ? `<p class="note bad block">${t}</p>` : '';
}
// صنف بكل تفاصيله. more: خانات السعر أو اختيار الصورة
function thing(i, x, more = '', price = '') {
  const l = lineOf(m(), i), cake = i.k === 'cake', art3d = cake && !i.pics;
  return `<section class="thing" data-key="t${x}"><div class="hd"><h3>${esc(l.name)}${cake ? '' : ` <small>${l.qty}</small>`}</h3>${price}</div>${cake ? `<div class="spec"><dl class="kv">${cakeLines(m(), i).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${art3d ? `<img src="${shot(i)}" alt="الحجم والألوان" width="260" height="260">` : ''}</div>` : ''}${i.files?.length ? `<ul class="pics">${i.files.map((f, n) => `<li><img src="/_blob/${esc(f)}" alt="صورة ${picNo(i, n)}"><b>${picNo(i, n)}</b></li>`).join('')}</ul>` : ''}${more}</section>`;
}
const profit = (o, b) => { // مكسب تقريبي لو الوصفات متسجلة
  const c = o.items.map(i => books.itemCost(m(), d(), i)); if (!c.length || c.some(x => x == null) || b.open) return '';
  const cost = books.sum(c); return `<p class="hint">تكلفتها من الوصفات ${egp(cost)}، يعني مكسبها قبل المصاريف الثابتة ${egp(b.total - (o.fee || 0) - cost)}.</p>`;
};
function orderHtml(o) {
  const b = bill(o), [word, why, cls] = state(o), msg = (t, f) => `<a class="btn ghost small" target="_blank" rel="noopener" href="${esc(waLink(to(o), f(o, m(), b)))}">${t}</a>`, id = esc(o.id);
  const choose = (i, x) => i.k !== 'cake' || !quote(i) || o.status === 'new' ? '' : waits(i) ? `<h4>اختار أنهي صورة؟</h4><div class="choose">${(i.prices ?? []).map((p, n) => p == null ? '' : `<button data-act="pick" data-k="${x}" data-v="${n}"><b>صورة ${picNo(i, n)}</b>${egp(p)}</button>`).join('')}</div>` : o.status === 'priced' ? `<button class="link" data-act="unpick" data-k="${x}">غيري الصورة اللي اختارها</button>` : '';
  const sums = [o.fee && ['توصيل', egp(o.fee)], o.off && ['خصم', '−' + egp(o.off)], !b.open && ['الإجمالي', egp(b.total), 'big']].filter(Boolean);
  return `<header><h2>${esc(o.name)}</h2>${close}</header><div class="scroll" data-key="view-${id}">
    <div class="state ${cls}"><strong>${word}</strong>${why ? `<span>${why}</span>` : ''}</div>${when(o)}${crowd(o)}
    ${o.items.map((i, x) => { const p = lineOf(m(), i).price; return thing(i, x, choose(i, x), waits(i) ? '' : `<span class="num ${p == null ? 'danger' : ''}">${p == null ? 'محتاج سعر' : egp(p)}</span>`); }).join('')}
    ${o.photo ? `<img class="shot-lg block" src="/_blob/${esc(o.photo)}" alt="الصورة اللي بعتها الزبون">` : o.hasPhoto ? '<p class="note block">الزبون عنده صورة للشكل، هيبعتها على واتساب.</p>' : ''}
    ${o.addr || o.note ? `<dl class="kv block">${o.addr ? `<dt>العنوان</dt><dd>${esc(o.addr)}</dd>` : ''}${o.note ? `<dt>ملاحظات</dt><dd>${esc(o.note)}</dd>` : ''}</dl>` : ''}
    <div class="totals block">${sums.map(([k, v, c]) => `<div class="${c ?? ''}"><span>${k}</span><span>${v}</span></div>`).join('')}${(o.paid ?? []).map((p, x) => `<div class="hint"><span>${esc(p.how)}، ${dDay(p.at)}</span><span>${egp(p.amt)} <button class="link" data-act="unpay" data-v="${x}">امسحي</button></span></div>`).join('')}${b.paid && !b.open ? `<div><b>الباقي</b><b>${egp(b.left)}</b></div>` : ''}</div>${profit(o, b)}
    <div class="btns">${o.phone ? `${store.demo ? '' : `<a class="btn ghost small" href="tel:${esc(en(o.phone))}">${icon.call}اتصلي</a>`}<a class="btn ghost small" href="${esc(waLink(to(o), ''))}" target="_blank" rel="noopener">${icon.wa}المحادثة</a>` : ''}${o.status !== 'cancelled' && b.left && (b.paid || o.status === 'done') ? `<button class="btn ghost small" data-act="pay" data-v="${id}">سجلي دفعة</button>` : ''}</div>
    ${o.phone && o.status !== 'cancelled' ? `<details class="block"><summary>رسايل جاهزة تبعتيها</summary><div class="btns">${lack(o) ? '' : msg('السعر والعربون', priceText)}${b.paid ? msg('الحجز اتأكد', confirmText) : ''}${b.open ? '' : msg('الأوردر جاهز', readyText)}</div></details>` : ''}
    <details><summary>تعديل أو إلغاء</summary><div class="btns"><button class="btn ghost small" data-act="edit" data-v="${id}">عدلي الأوردر</button>${books.active(o) && o.status !== 'new' ? `<button class="btn ghost small" data-act="price" data-v="${id}">عدلي السعر</button>` : ''}${books.active(o) ? `<button class="btn ghost small danger" data-act="cancel" data-v="${id}">الغي الأوردر</button>` : `<button class="btn ghost small" data-act="revive" data-v="${id}">رجعيه للمتأكد</button>`}<button class="btn ghost small danger" data-act="kill" data-v="${id}">امسحيه خالص</button></div></details></div>${foot(o)}`;
}

/* كتابة أوردر أو تعديله */
const sel = (path, list, cur, label) => `<select data-d="${path}" aria-label="${label}">${list.map(([v, t]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
const cell = (path, v, label, more = 'inputmode="decimal"') => `<label class="f"><span>${label}</span><input data-d="${path}" value="${esc(v ?? '')}" ${more}></label>`;
const flip = (act, x, on, list) => `<div class="seg full f">${list.map(([v, t]) => `<button data-act="${act}" data-k="${x}" data-v="${v}" aria-pressed="${!!on === !!v}">${t}</button>`).join('')}</div>`;
function editHtml() {
  const o = D, b = bill(o), prods = [['', 'ضيفي صنف'], ...m().sizes.map(s => ['cake:' + s.id, 'تورتة ' + ar(s.label)]), ...m().boxes.map(x => ['box:' + x.id, `${x.name} ${kilo(x.kg)}`]), ...m().eid.map(x => ['eid:' + x.id, x.name]), ...m().sweets.map(x => ['sweet:' + x.id, x.name]), ['other:', 'حاجة تانية']];
  const cakeCells = (i, x, p) => {
    const f = byId(m().fillings, i.filling), own = !i.pics || !i.like;
    return `<div class="two"><label class="f"><span>الحشوة</span>${sel(p + 'filling', [['', 'لسه'], ...m().fillings.map(f => [f.id, f.name])], i.filling, 'الحشوة')}</label>${f?.opts ? `<label class="f"><span>نوعها</span>${sel(p + 'opt', [['', 'لسه'], ...f.opts.map(o => [o, o])], i.opt ?? '', 'نوع الحشوة')}</label>` : ''}<label class="f"><span>التغطية</span>${sel(p + 'cover', COVERS.map(c => [c.id, c.name]), i.cover, 'التغطية')}</label>${cell(p + 'pics', i.pics || '', 'كام صورة للشكل؟', 'inputmode="numeric" placeholder="من غير صور"')}</div>
      ${i.pics > 1 ? flip('itemAsk', x, i.ask, [[1, 'سعر لكل صورة'], ['', 'كلهم لتورتة واحدة']]) : ''}${i.pics ? flip('itemLike', x, i.like, [[1, 'الألوان زي الصورة'], ['', 'ألوان تانية']]) : ''}
      ${own ? `<div class="two"><label class="f"><span>اللون الأساسي</span>${sel(p + 'color', COLORS.map(c => [c.id, c.name]), i.color, 'اللون الأساسي')}</label><label class="f"><span>اللون التاني</span>${sel(p + 'accent', COLORS.map(c => [c.id, c.name]), i.accent, 'اللون التاني')}</label></div>` : ''}${cell(p + 'text', i.text, 'الكتابة عليها', 'maxlength="34"')}${cell(p + 'note', i.note, 'تفاصيل الشكل', 'maxlength="300"')}`;
  };
  const row = (i, x) => {
    const p = `items.${x}.`, l = lineOf(m(), i), cake = i.k === 'cake';
    return `<div class="box it" data-key="${esc(i.k + (i.id ?? '') + x)}"><div class="top"><h3>${i.k === 'other' ? 'صنف تاني' : esc(cake ? 'تورتة' : i.k === 'eid' ? `${l.name}، ${l.qty}` : l.name)}</h3><button class="link danger" data-act="itemDrop" data-v="${x}">شيليه</button></div>${i.k === 'other' ? cell(p + 'name', i.name, 'الاسم', 'maxlength="80"') : ''}<div class="two">${cake ? `<label class="f"><span>الحجم</span>${sel(p + 'size', m().sizes.map(s => [s.id, ar(s.label)]), i.size, 'الحجم')}</label>` : cell(p + (i.k === 'eid' ? 'kg' : 'n'), i.k === 'eid' ? i.kg : i.n, i.k === 'eid' ? 'الكمية بالكيلو' : 'العدد')}${waits(i) ? '<p class="hint mid">سعر كل صورة بيتكتب بعد الحفظ</p>' : cell(p + 'price', i.price, 'السعر كله بالجنيه')}</div>${cake ? cakeCells(i, x, p) : ''}</div>`;
  };
  return `<header><h2>${o.id && orderOf(o.id) ? 'تعديل الأوردر' : 'أوردر جديد'}</h2>${close}</header><div class="scroll" data-key="edit"><div class="two">${cell('name', o.name, 'اسم الزبون', 'maxlength="60"')}${cell('phone', o.phone, 'الموبايل', 'type="tel" inputmode="tel" dir="ltr" class="rt"')}${cell('date', o.date, 'اليوم', 'type="date"')}<label class="f"><span>الوقت</span>${sel('slot', [['', 'مش محدد'], ...[...new Set([...m().settings.slots, o.slot].filter(Boolean))].map(s => [s, ar(s)])], o.slot, 'الوقت')}</label></div>
    <h3 class="block">الأصناف</h3>${o.items.map(row).join('')}<div class="f block">${sel('add', prods, '', 'ضيفي صنف')}</div>
    ${home(o) ? '<p class="note f">التورت استلام من عندك بس.</p>' : `<div class="seg full f">${[['pickup', 'استلام منك'], ['delivery', 'توصيل']].map(([k, n]) => `<button data-act="how" data-v="${k}" aria-pressed="${o.how === k}">${n}</button>`).join('')}</div>${o.how === 'delivery' ? cell('addr', o.addr, 'العنوان', 'maxlength="200"') : ''}`}
    <div class="two">${!home(o) && o.how === 'delivery' ? cell('fee', o.fee || '', 'مصاريف التوصيل') : ''}${cell('off', o.off || '', 'خصم')}</div>${cell('note', o.note, 'ملاحظات', 'maxlength="300"')}
    ${o.err ? `<p class="err">${o.err}</p>` : ''}</div><footer><div class="sum"><b>${egp(b.total)}</b>${b.open ? `<small>ناقص سعر ${num(b.open)}</small>` : ''}</div><button class="btn" data-act="saveOrder">احفظي</button></footer>`;
}
const home = o => { const was = orderOf(o.id); return cakesOf(o.items) > 0 && !(was?.how === 'delivery' && cakesOf(was.items)); }; // فيه تورتة: استلام بس. وأي أوردر قديم متفق فيه على توصيل يفضل زي ما هو
function neat(o) { // تظبيط الأوردر قبل ما يتحفظ
  if (home(o) && books.active(o)) Object.assign(o, { how: 'pickup', addr: '', fee: 0 });
  for (const i of o.items) if (i.k === 'cake') {
    i.pics = Math.min(MAX_PICS, Math.max(0, Math.round(i.pics || 0))); if (!quote(i)) { delete i.prices; delete i.pick; continue; }
    if (i.prices) i.prices = Array.from({ length: i.pics }, (_, n) => i.prices[n] ?? null); if (i.pick >= i.pics) i.pick = null; if (i.pick == null) i.price = null;
  }
  numberPics(o.items); return o;
}
function priceHtml() {
  const o = D, b = bill(o), short = lack(o), open = o.items.some(waits), cost = i => { const c = books.itemCost(m(), d(), i); return c == null ? '' : `<p class="hint">تكلفتها من الوصفات ${egp(c)}</p>`; };
  const px = (path, v, label, seen) => `<label class="px"><span>${label}</span><input data-d="${path}" inputmode="decimal" value="${esc(v ?? '')}" placeholder="السعر" aria-label="سعر ${esc(seen ?? label)}"></label>`;
  const cells = (i, x) => {
    if (!waits(i)) return px(`items.${x}.price`, i.price, 'السعر', lineOf(m(), i).name) + cost(i);
    const first = i.prices.find(p => p != null), empty = i.prices.filter(p => p == null).length;
    return `<h4>سعر كل صورة</h4><div class="px-grid">${i.prices.map((p, n) => px(`items.${x}.prices.${n}`, p, `صورة ${picNo(i, n)}`)).join('')}</div>${first != null && empty ? `<button class="link" data-act="fill" data-k="${x}" data-v="${first}">حطي ${egp(first)} للصور الفاضية</button>` : ''}${cost(i)}`;
  };
  const go = short || noFee(o);
  return `<header><h2>${esc(o.name)}</h2>${close}</header><div class="scroll" data-key="price-${esc(o.id)}">${when(o)}${crowd(o)}${o.items.map((i, x) => thing(i, x, cells(i, x))).join('')}${o.note ? `<dl class="kv block"><dt>ملاحظات</dt><dd>${esc(o.note)}</dd></dl>` : ''}<div class="two block">${o.how === 'delivery' ? cell('fee', o.fee || '', 'مصاريف التوصيل') : ''}${cell('off', o.off || '', 'خصم')}</div>${open ? '<p class="hint">الإجمالي والعربون بيتحسبوا لما الزبون يختار صورة. أي صورة تسيبيها من غير سعر مش هتتكتب في الرسالة.</p>' : `<div class="totals"><div class="big"><span>الإجمالي</span><span>${egp(b.total)}</span></div>${b.dep ? `<div><span>العربون ${num(m().settings.depositPct)}٪</span><span>${egp(b.dep)}</span></div>` : ''}</div>`}${noFee(o) && !short ? '<p class="note block">الأوردر ده توصيل، ومصاريف التوصيل لسه مش مكتوبة.</p>' : ''}</div><footer>${o.phone && !short ? `<a class="btn wa wide" target="_blank" rel="noopener" href="${esc(waLink(to(o), priceText(o, m(), b)))}" data-act="savePrice">${icon.wa}${open ? 'ابعتي الأسعار' : 'ابعتي السعر'}</a>` : ''}<button class="btn ${o.phone && !short ? 'ghost' : 'wide'}" data-act="savePrice" ${short ? 'disabled' : ''}>${short ? 'اكتبي السعر الأول' : 'احفظي بس'}</button></footer>`;
}
const pasteHtml = () => `<header><h2>رسالة من واتساب</h2>${close}</header><div class="scroll" data-key="paste"><p>انسخي رسالة الأوردر اللي الزبون بعتها والصقيها هنا، والأوردر هيتسجل بكل تفاصيله.</p><label class="f block"><span class="sr">نص الرسالة</span><textarea class="paste" id="paste" data-in="paste">${esc(V.paste ?? '')}</textarea></label>${V.pasteErr ? `<p class="err">${V.pasteErr}</p>` : ''}</div><footer><button class="btn wide" data-act="readPaste">سجلي الأوردر</button></footer>`;
const addHtml = () => `<header><h2>أوردر جديد</h2>${close}</header><div class="scroll" data-key="add"><p class="note">أوردر جاي من الصفحة؟ دوسي على اللينك اللي في رسالة الزبون، وهيتسجل هنا لوحده.</p><div class="rows"><button class="row big" data-act="write"><b>اكتبيه بإيدك</b><small>أوردر جالك في مكالمة أو رسالة عادية</small></button><button class="row big" data-act="paste"><b>الصقي رسالة واتساب</b><small>لو اللينك اللي في الرسالة ما فتحش</small></button><button class="row big" data-act="leave"><b>صممي التورتة مع الزبون</b><small>من صفحة الزباين، وهيتسجل هنا لوحده</small></button></div></div>`;

function drawDesk() {
  const x = V.desk; if (!x) return desk.open && desk.close();
  if (x.t === 'order') { const o = orderOf(x.id); if (!o) { V.desk = null; return desk.open && desk.close(); } return openPanel(desk, orderHtml(o)); }
  openPanel(desk, { edit: editHtml, price: priceHtml, paste: pasteHtml, add: addHtml, recipe: recipeHtml }[x.t]());
}
const show = (t, id) => { V.desk = { t, id }; drawDesk(); const s = $('.scroll', desk); if (s) s.scrollTop = 0; };

/* ---------- الحسابات ---------- */
const bars = (rows, f = egp) => { const max = Math.max(1, ...rows.map(r => r[1])); return `<ul class="bars">${rows.map(([n, v, note]) => `<li title="${esc(n)}: ${f(v)}"><span>${esc(n)}${note ? ` <small>${note}</small>` : ''}</span><b>${f(v)}</b><span class="track"><i style="width:${Math.max(0, v / max * 100).toFixed(1)}%"></i></span></li>`).join('')}</ul>`; };
const kpi = (t, v, s = '') => `<div class="kpi"><span>${t}</span><b>${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
function moneyHtml() {
  const x = books.month(m(), d(), V.month), o = books.open(m(), d()), first = day(V.month + '-01'), shift = k => iso(new Date(first.getFullYear(), first.getMonth() + k, 1)).slice(0, 7);
  const pct = x.fixed ? Math.max(0, Math.min(1, x.cover / x.fixed)) : 0, ok = x.cover >= x.fixed;
  const exp = store.list('expenses').filter(e => e.date?.startsWith(V.month)).sort((a, b) => a.date < b.date ? 1 : -1), fixed = store.list('fixed');
  const past = Array.from({ length: 6 }, (_, i) => shift(-i)).map(k => [dMonth(k), books.month(m(), d(), k)]).filter(([, r]) => r.count).map(([n, r]) => [n, r.sales, `${num(r.count)} أوردر`]);
  const recipes = store.list('recipes').map(r => { const c = books.recipeCost(r, d().ingredients), p = books.priceOf(m(), r.for); return { ...r, ...c, price: p, gain: p == null ? null : p - c.cost }; }).sort((a, b) => (a.gain == null) - (b.gain == null) || a.gain / a.price - b.gain / b.price);
  const lost = store.list('waste').filter(w => w.date?.startsWith(V.month)).sort((a, b) => a.date < b.date ? 1 : -1);
  const ing = store.list('ingredients').sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  return `<div class="mon"><button data-act="mon" data-v="${shift(-1)}" aria-label="الشهر اللي فات">${icon.back}</button><h1>${dMonth(V.month)}</h1><button data-act="mon" data-v="${shift(1)}" aria-label="الشهر الجاي" ${V.month >= today().slice(0, 7) ? 'disabled' : ''}>${icon.next}</button></div>
  <div class="kpis"><div class="kpi main"><span>صافي ${x.net < 0 ? 'الخسارة' : 'المكسب'}</span><b>${egp(Math.abs(x.net))}</b><small>مبيعات ${egp(x.sales)}، ناقص مصاريف ${egp(x.spent)}${x.cut ? ` وهدر ${egp(x.cut)}` : ''} وثابت ${egp(x.fixed)}</small></div>${kpi('مبيعات اتسلمت', egp(x.sales), `${num(x.count)} أوردر`)}${kpi('متأكد ولسه جاي', egp(x.coming), `${num(x.comingCount)} أوردر الشهر ده`)}${kpi('ليكي عند الزباين', egp(o.owed), o.late ? `منهم ${num(o.late)} اتسلموا وما دفعوش كله` : 'باقي حساب الأوردرات')}${kpi('عربون مقبوض', egp(o.held), 'لأوردرات لسه ما اتسلمتش')}</div>
  <section class="box"><h2>${!x.fixed ? 'هتبدأي تكسبي من إمتى؟' : ok ? 'غطيتي مصاريف الشهر الثابتة' : `فاضل ${egp(x.fixed - x.cover)} وتغطي الثابت`}</h2>${x.fixed ? `<div class="meter ${ok ? 'ok' : ''}" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct * 100)}" aria-label="تغطية المصاريف الثابتة"><i style="width:${(pct * 100).toFixed(1)}%"></i></div><p>${ok ? 'كل مبيعات جاية بعد تكلفتها مكسب صافي.' : `المبيعات بعد المصاريف${x.cut ? ' والهدر' : ''} ${egp(x.cover)} من ${egp(x.fixed)}.`}</p>` : '<p>اكتبي الإيجار والكهربا والمرتبات، والبرنامج هيقولك وصلتي لتغطيتهم ولا لسه.</p>'}
    <ul class="list">${fixed.map(f => `<li><span>${esc(f.name)}<small>كل شهر</small></span><b>${egp(f.amt)}</b><button class="link" data-act="fixed" data-v="${esc(f.id)}">عدلي</button></li>`).join('')}</ul><div class="btns"><button class="btn ghost small" data-act="fixed">مصروف ثابت</button></div></section>
  <div class="cols"><section class="box"><h2>المبيعات جاية منين</h2>${x.kinds.length ? bars(x.kinds) : '<p>أول ما تسلمي أوردر الشهر ده هيظهر هنا.</p>'}</section>
  <section class="box"><h2>المصاريف راحت فين</h2>${x.cats.length ? bars(x.cats) : '<p>سجلي مشترياتك أول بأول عشان المكسب يطلع مظبوط.</p>'}<div class="btns"><button class="btn small" data-act="expense">سجلي مصروف</button></div>${exp.length ? `<details><summary>كل مصاريف الشهر (${num(exp.length)})</summary><ul class="list">${exp.map(e => `<li><span>${esc(e.name || e.cat)}<small>${esc(e.cat)}، ${dDay(e.date)}</small></span><b>${egp(e.amt)}</b><button class="link" data-act="expense" data-v="${esc(e.id)}">عدلي</button></li>`).join('')}</ul></details>` : ''}</section>
  <section class="box"><h2>الهدر</h2>${lost.length ? `<p>راح ${egp(x.waste)} الشهر ده. ${x.cut === x.waste ? 'اتخصموا من المكسب.' : x.cut ? `اتخصم منهم ${egp(x.cut)}، والباقي محسوب في المصاريف.` : 'محسوبين في المصاريف من قبل كده.'}</p>${bars(x.gone)}` : '<p>صاج باظ، أو حاجة اترمت أو ما اتباعتش؟ سجليها هنا. بتتخصم من المكسب ومش بتتحسب مبيعات.</p>'}<div class="btns"><button class="btn small" data-act="waste">سجلي هدر</button></div>${lost.length ? `<details><summary>كل هدر الشهر (${num(lost.length)})</summary><ul class="list">${lost.map(w => `<li><span>${esc(w.name)}${w.q ? `، ${esc(wasted(w))}` : ''}<small>${esc(w.why)}، ${dDay(w.date)}${w.inn ? '، خاماته في المصاريف' : ''}</small></span><b>${egp(w.amt)}</b><button class="link" data-act="waste" data-v="${esc(w.id)}">عدلي</button></li>`).join('')}</ul></details>` : ''}</section>
  ${past.length > 1 ? `<section class="box"><h2>المبيعات شهر بشهر</h2>${bars(past)}</section>` : ''}
  <section class="box"><h2>كل صنف بيكسبك كام</h2>${recipes.length ? `<div class="x"><table><thead><tr><th>الصنف</th><th>التكلفة</th><th>المكسب</th></tr></thead><tbody>${recipes.map(r => `<tr><td><button class="link" data-act="recipe" data-v="${esc(r.id)}">${esc(r.name)}</button>${r.missing ? `<small class="danger"> ناقص سعر ${num(r.missing)}</small>` : ''}</td><td>${cash(r.cost)}</td><td>${r.gain == null ? 'حسب السعر' : `${cash(r.gain)} <small class="${r.gain / r.price < .3 ? 'danger' : ''}">${num(Math.round(r.gain / r.price * 100))}٪</small>`}</td></tr>`).join('')}</tbody></table></div>` : '<p>اكتبي أسعار الخامات ووصفة كل صنف مرة واحدة، والبرنامج هيحسب تكلفته ومكسبه، ويطلعلك قايمة مشتريات العيد.</p>'}<div class="btns"><button class="btn ghost small" data-act="recipe">وصفة جديدة</button></div></section>
  <section class="box"><h2>أسعار الخامات</h2><ul class="list">${ing.map(g => `<li data-key="${esc(g.id)}"><span>${esc(g.name)}<small>سعر ال${esc(g.unit)}</small></span><input data-ing="${esc(g.id)}" inputmode="decimal" value="${esc(g.price ?? '')}" aria-label="سعر ${esc(g.name)}"><button class="link" data-act="ing" data-v="${esc(g.id)}">عدلي</button></li>`).join('')}</ul><div class="btns"><button class="btn ghost small" data-act="ing">خامة جديدة</button></div></section></div>`;
}
const wasted = w => { const [k, id] = String(w.for).split(':'); return k === 'eid' ? kilo(w.q) : k === 'cake' ? `${num(w.q)} تورتة` : `${num(w.q)} ${byId(m().sweets, id)?.unit ?? ''}`; };
const unitOf = key => { const [k, id] = String(key).split(':'); return k === 'eid' ? 'كيلو' : k === 'cake' ? 'تورتة' : byId(m().sweets, id)?.unit ?? 'قطعة'; };
const goods = () => [...m().sweets.map(x => ['sweet:' + x.id, x.name]), ...m().sizes.map(x => ['cake:' + x.id, 'تورتة ' + ar(x.label)]), ...m().eid.map(x => ['eid:' + x.id, x.name])];
function recipeHtml() {
  const r = D, ing = store.list('ingredients'), c = books.recipeCost(tidyRecipe(r), d().ingredients), forList = [['', 'اختاري الصنف'], ...goods(), ['eid:biscuit', 'بسكويت العلب المشكلة']];
  const unit = unitOf(r.for), p = books.priceOf(m(), r.for);
  return `<header><h2>وصفة ${esc(r.name || 'جديدة')}</h2>${close}</header><div class="scroll" data-key="recipe"><label class="f"><span>الصنف</span>${sel('for', forList, r.for, 'الصنف')}</label>${cell('makes', r.makes, `الوصفة دي بتطلع كام ${unit}؟`)}<h3 class="block">المقادير</h3>${ing.length ? r.lines.map((l, x) => `<div class="r-line" data-key="${x}">${sel(`lines.${x}.ing`, [['', 'خامة'], ...ing.map(g => [g.id, `${g.name} (${books.small(g.unit)})`])], l.ing, 'الخامة')}<input data-d="lines.${x}.q" inputmode="decimal" value="${esc(l.q ?? '')}" placeholder="الكمية" aria-label="الكمية"><button data-act="lineDrop" data-v="${x}" aria-label="شيليها">×</button></div>`).join('') + '<button class="btn ghost small" data-act="lineAdd">مقدار كمان</button>' : '<p class="hint">ضيفي الخامات وأسعارها الأول.</p><button class="btn ghost small" data-act="ing">خامة جديدة</button>'}<h3 class="block">التغليف</h3>${r.packs.length ? `<div class="p-line hint"><span>اسمه</span><span>تمنه</span><span>يكفي كام ${unit}؟</span></div>${r.packs.map((k, x) => `<div class="p-line" data-key="${x}"><input data-d="packs.${x}.name" value="${esc(k.name)}" placeholder="كب، علبة، ستيكر" maxlength="40" aria-label="اسم التغليف"><input data-d="packs.${x}.price" inputmode="decimal" value="${esc(k.price ?? '')}" placeholder="بالجنيه" aria-label="تمن التغليف"><input data-d="packs.${x}.per" inputmode="decimal" value="${esc(k.per ?? 1)}" aria-label="يكفي كام ${unit}"><button data-act="packDrop" data-v="${x}" aria-label="شيليه">×</button></div>`).join('')}` : ''}<button class="btn ghost small" data-act="packAdd">تغليف كمان</button>
    <div class="totals block"><div><span>المكونات</span><span>${cash(c.food)}</span></div><div><span>التغليف</span><span>${cash(c.pack)}</span></div><div class="big"><span>تكلفة ال${unit}</span><span>${cash(c.cost)}</span></div>${p != null ? `<div><span>سعر البيع</span><span>${egp(p)}</span></div><div><span>المكسب</span><span>${cash(p - c.cost)}</span></div>` : ''}</div>${c.missing ? `<p class="hint">فيه ${num(c.missing)} من المقادير ناقص سعره أو كميته.</p>` : ''}${r.err ? `<p class="err">${r.err}</p>` : ''}${r.id ? '<div class="btns"><button class="btn ghost small danger" data-act="killRecipe">امسحي الوصفة</button></div>' : ''}</div><footer><button class="btn wide" data-act="saveRecipe">احفظي الوصفة</button></footer>`;
}

const tidyRecipe = r => ({ ...r, makes: toNum(r.makes) || 1, lines: r.lines.filter(l => l.ing || l.q).map(l => ({ ing: l.ing, q: toNum(l.q) })), packs: r.packs.filter(k => k.price != null).map(k => ({ name: k.name.trim() || 'تغليف', price: k.price, per: toNum(k.per) || 1 })) });

/* ---------- موسم الكحك ---------- */
function seasonHtml() {
  const s = m().settings, left = diff(today(), s.eidDate), x = books.season(m(), d(), V.only), shop = books.shopping(d(), x.kinds);
  return `<div class="count"><div><p>${left >= 0 ? 'فاضل على العيد' : 'العيد عدى'}</p><b>${left >= 0 ? `${num(left)} يوم` : 'كل سنة وانتي طيبة'}</b></div><p>${dLong(s.eidDate)}<br><button class="link" data-act="tab" data-v="menu">عدلي الميعاد</button></p></div>
  <div class="btns f"><div class="seg">${[['', 'كل الحجوزات'], ['1', 'المتأكد بس']].map(([k, n]) => `<button data-act="only" data-v="${k}" aria-pressed="${V.only === !!k}">${n}</button>`).join('')}</div></div>
  ${!x.count ? `<div class="empty"><img src="img/hero-eid.webp" alt="" width="608" height="560"><h2>لسه مفيش حجوزات كحك</h2><p>أول ما الحجز يبدأ هتلاقي هنا كام كيلو من كل صنف، وشغل كل يوم، وقايمة المشتريات.</p>${store.demo ? '' : '<button class="btn ghost" data-act="demo">شوفيها ببيانات تجريبية</button>'}</div>` : `<div class="kpis wide1">${kpi('المطلوب', kgs(x.kg), `${num(x.count)} أوردر`)}${kpi('قيمته', egp(x.value))}${kpi('خاماته', shop.rows.length ? egp(shop.cost) : 'ناقص الوصفات')}</div>
  <div class="cols"><section class="box"><h2>كام كيلو من كل صنف</h2><p>العلب المشكلة متقسمة على أصنافها بالتساوي.</p>${bars(x.kinds.map(k => [k.name, k.kg]), kgs)}</section>
  <section class="box"><h2>التسليم يوم بيوم</h2><p>طاقتك المكتوبة ${num(s.cap.kg)} كيلو في اليوم.</p>${bars(x.days.map(([k, v]) => [dRel(k), v.kg, `${num(v.n)} أوردر${v.kg > s.cap.kg ? '، <span class="danger">فوق الطاقة</span>' : ''}`]), kgs)}${Object.keys(x.boxes).length ? `<ul class="list block">${Object.entries(x.boxes).map(([id, n]) => { const b = byId(m().boxes, id); return `<li><span>${esc(b.name)} ${kilo(b.kg)}</span><b>${num(n)} علبة</b></li>`; }).join('')}</ul>` : ''}</section>
  <section class="box"><h2>قايمة المشتريات</h2>${shop.rows.length ? `<p>علمي على اللي اشترتيه. لو جه أوردر جديد هيظهرلك الناقص بس.</p><ul class="list">${shop.rows.map(r => `<li class="${r.done ? 'got' : ''}" data-key="${esc(r.id)}"><label class="tick"><input type="checkbox" data-got="${esc(r.id)}" data-q="${r.q}" ${r.done ? 'checked' : ''} aria-label="${esc(r.name)}"><i></i></label><span>${esc(r.name)}${r.cost ? `<small>${egp(r.cost)}</small>` : ''}</span><b>${amount(r.done ? r.q : r.left, r.unit)}</b></li>`).join('')}</ul><div class="btns"><button class="btn ghost small" data-act="copyShop">انسخي القايمة</button></div>` : '<p>اكتبي وصفة كل صنف في الحسابات، والقايمة هتطلع لوحدها.</p><div class="btns"><button class="btn ghost small" data-act="recipe">وصفة جديدة</button></div>'}${shop.noRecipe.length && shop.rows.length ? `<p class="note block">ناقص وصفة: ${shop.noRecipe.map(esc).join('، ')}</p>` : ''}</section></div>`}`;
}
const amount = (q, u) => u === 'كيلو' && q < 1 ? `${num(Math.ceil(q * 1000 / 10) * 10)} جرام` : `${num(u === 'كيلو' || u === 'لتر' ? Math.ceil(q * 10) / 10 : Math.ceil(q))} ${u}`;

/* ---------- المنيو والإعدادات ---------- */
const tog = (path, on, label) => `<label class="tog"><input type="checkbox" data-m="${path}" ${on ? 'checked' : ''} aria-label="${esc(label)}"><i></i></label>`;
const price = (path, v, label) => `<input data-m="${path}" inputmode="decimal" value="${esc(v ?? '')}" placeholder="السعر" aria-label="سعر ${esc(label)}">`;
function menuHtml() {
  const x = m(), s = x.settings, shut = Object.entries(store.days).filter(([k, v]) => v.closed && k >= today()).sort();
  const rows = (k, list, name = i => i.name, pic = i => art(i.id)) => `<ul class="list">${list.map(i => `<li class="${i.on ? '' : 'off'}" data-key="${esc(i.id)}"><img src="img/${pic(i)}.webp" alt=""><span>${esc(name(i))}</span>${price(`${k}.${i.id}.price`, i.price, i.name)}${tog(`${k}.${i.id}.on`, i.on, i.name)}</li>`).join('')}</ul>`;
  const set = (path, v, label, more) => `<label class="f"><span>${label}</span><input data-m="settings.${path}" value="${esc(v ?? '')}" ${more ?? 'inputmode="decimal"'}></label>`;
  return `${store.mode === 'db' ? '<p class="hint trial">الصفحة لسه تجربة: اللي يفتحها من غير حساب Claude بيشوف المنيو والرقم الأصليين، مش تعديلاتك هنا.</p>' : ''}<div class="cols" style="margin-top:0"><section class="box"><h2>التواصل والدفع</h2>${set('whatsapp', s.whatsapp, 'رقم واتساب اللي الأوردرات تيجي عليه', 'type="tel" inputmode="tel" dir="ltr" class="rt" placeholder="01xxxxxxxxx"')}<div class="two">${set('instapay', s.instapay, 'إنستاباي', 'dir="ltr" class="rt"')}${set('wallet', s.wallet, 'رقم المحفظة', 'type="tel" inputmode="tel" dir="ltr" class="rt"')}</div>${set('depositPct', s.depositPct, 'العربون، نسبة من ١٠٠')}<ul class="list"><li><span>استلام من عندك</span>${tog('settings.pickup', s.pickup, 'استلام')}</li><li><span>توصيل<small>للنواعم والحلويات. التورت استلام بس</small></span>${tog('settings.delivery', s.delivery, 'توصيل')}</li></ul></section>
  <section class="box"><h2>المواعيد والطاقة</h2><p>لما اليوم يوصل للحد ده بيتقفل لوحده في تقويم الزباين.</p><div class="two">${set('cap.cakes', s.cap.cakes, 'تورت في اليوم')}${set('cap.kg', s.cap.kg, 'كيلو نواعم في اليوم')}</div><p class="hint">الحجز قبلها بكام يوم على الأقل</p><div class="two three">${set('lead.cake', s.lead.cake, 'التورت')}${set('lead.eid', s.lead.eid, 'النواعم')}${set('lead.sweet', s.lead.sweet, 'الحلويات')}</div><label class="f"><span>أوقات التسليم، كل وقت في سطر</span><textarea data-m="settings.slots" rows="3">${esc(s.slots.join('\n'))}</textarea></label><div class="f"><span class="hint">أيام أجازة</span><div class="days-in"><input type="date" id="off-day" min="${today()}" aria-label="يوم أجازة"><button class="btn ghost" data-act="offDay">اقفليه</button></div></div>${shut.length ? `<ul class="list">${shut.map(([k]) => `<li><span>${dLong(k)}</span><button class="link" data-act="shut" data-v="${k}">افتحيه</button></li>`).join('')}</ul>` : ''}</section>
  <section class="box"><h2>نواعم العيد، سعر الكيلو</h2><ul class="list"><li><span>الحجز مفتوح للزباين</span>${tog('settings.eidOpen', s.eidOpen, 'حجز العيد')}</li></ul>${set('eidDate', s.eidDate, 'أول يوم العيد، عدليه بعد الرؤية', 'type="date"')}${rows('eid', x.eid)}</section>
  <section class="box"><h2>العلب المشكلة</h2>${rows('boxes', x.boxes, b => `${b.name} ${kilo(b.kg)}`)}<h2 class="block">الحلويات</h2>${rows('sweets', x.sweets, i => `${i.name}، ال${i.unit}`)}<div class="btns"><button class="btn ghost small" data-act="sweet">صنف جديد</button></div></section>
  <section class="box"><h2>حشوات التورت</h2><p>اقفلي الحشوة لما موسمها يخلص.</p><ul class="list">${x.fillings.map(f => `<li class="${f.on ? '' : 'off'}" data-key="${esc(f.id)}"><img src="img/f-${esc(f.id)}.webp" alt=""><span>${esc(f.name)}${f.season ? '<small>موسمية</small>' : ''}</span>${tog(`fillings.${f.id}.on`, f.on, f.name)}</li>`).join('')}</ul></section>
  <section class="box"><h2>أحجام التورت</h2><p>لو كتبتي سعر بداية هيظهر للزبون «من كذا». سيبيه فاضي لو مش عايزة تظهريه.</p><ul class="list">${x.sizes.map(z => `<li data-key="${esc(z.id)}"><span>${ar(esc(z.label))}</span>${price(`sizes.${z.id}.from`, z.from, z.label)}</li>`).join('')}</ul></section></div>`;
}

/* ---------- فورم صغير ---------- */
// fields: [المفتاح، الاسم، النوع، القيمة، اختيارات، يظهر إمتى]. sync: حسبة بتتعمل مع كل تغيير
function form(from, title, fields, done, kill, sync) { F = { from, title, fields, done, kill, sync, err: '', v: Object.fromEntries(fields.map(f => [f[0], f[3] ?? ''])) }; drawForm(); }
function drawForm() {
  const say = x => typeof x === 'function' ? x(F.v) : x;
  openPanel(modal, `<header><h2>${F.title}</h2>${close}</header><div class="scroll" data-key="${F.title}">${F.fields.filter(f => !f[5] || f[5](F.v)).map(([k, label, type, , opts]) => type === 'seg' ? `<div class="f" data-key="${k}"><span class="hint">${say(label)}</span><div class="slots">${opts.map(o => `<button data-act="pickF" data-k="${k}" data-v="${esc(o)}" aria-pressed="${F.v[k] === o}">${esc(o)}</button>`).join('')}</div></div>` : `<label class="f" data-key="${k}"><span>${say(label)}</span>${type === 'sel' ? `<select data-f="${k}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${F.v[k] === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>` : `<input data-f="${k}" value="${esc(F.v[k])}" ${type === 'num' ? 'inputmode="decimal"' : type === 'date' ? 'type="date"' : 'maxlength="80"'}>`}</label>`).join('')}${F.err ? `<p class="err">${F.err}</p>` : ''}${F.kill ? '<button class="link danger" data-act="killF">امسحيه</button>' : ''}</div><footer><button class="btn wide" data-act="doneF">احفظي</button></footer>`);
}
const need = (cond, msg) => { if (!cond) { F.err = msg; drawForm(); } return cond; };
function payForm(id, hand) {
  const o = orderOf(id), b = bill(o), first = !b.paid && !hand;
  form([hand ? 'hand' : 'pay', id], hand ? 'التسليم' : first ? 'العربون' : 'دفعة جديدة', [['amt', hand ? `المبلغ اللي اتدفع دلوقتي، الباقي ${egp(b.left)}` : first ? `المبلغ، العربون المتفق عليه ${egp(b.dep)}` : `المبلغ، الباقي ${egp(b.left)}`, 'num', hand ? b.left : first ? b.dep : b.left], ['how', 'الدفع', 'seg', WAYS[hand ? 0 : 1], WAYS], ['at', 'يوم الدفع', 'date', today()]], async v => {
    const amt = toNum(v.amt); if (!need(amt != null && amt >= 0 && (hand || amt > 0), 'اكتبي المبلغ بالأرقام')) return;
    const now = orderOf(id), n = { ...now, paid: amt ? [...(now.paid ?? []), { amt, how: v.how, at: v.at || today() }] : now.paid ?? [] };
    if (hand) n.status = 'done'; else if (n.status === 'new' || n.status === 'priced') n.status = 'confirmed';
    modal.close(); await save('orders', id, n, hand ? 'اتسلم، بالهنا والشفا' : 'الدفعة اتسجلت'); if (V.desk) show('order', id);
  });
}

// حاجة باظت أو ما اتباعتش: خسارة بتكلفتها، وعمرها ما بتتحسب مبيعات
function wasteForm(id) {
  const w = id ? d().waste[id] : {}, last = store.list('waste').sort((a, b) => a.at < b.at ? 1 : -1)[0], known = v => v.what && v.what !== 'other';
  const auto = v => { if (!known(v)) return null; const [k, x] = v.what.split(':'), q = toNum(v.q), c = q ? books.itemCost(m(), d(), k === 'eid' ? { k, id: x, kg: q } : k === 'cake' ? { k, size: x } : { k, id: x, n: q }) : null; return c == null ? null : Math.round(k === 'cake' ? c * q : c); };
  let sum = auto({ what: w.for, q: w.q });
  form(['waste', id], id ? 'تعديل الهدر' : 'حاجة باظت أو ما اتباعتش', [
    ['what', 'إيه هي؟', 'sel', w.for || (w.name ? 'other' : ''), [['', 'اختاري'], ['other', 'صاج، خامات، أو حاجة تانية'], ...goods()]],
    ['name', 'اكتبي هي إيه', 'text', w.for ? '' : w.name, null, v => v.what === 'other'],
    ['q', v => { const u = unitOf(v.what); return `كام ${u}؟`; }, 'num', w.q, null, known],
    ['amt', v => auto(v) != null ? 'خسرتي فيها كام؟ محسوبة من الوصفة' : 'خسرتي فيها كام؟ تكلفتها عليكي، مش سعر البيع', 'num', w.amt],
    ['why', 'السبب', 'seg', w.why ?? WHY[0], WHY],
    ['inn', 'خاماتها متسجلة في المصاريف قبل كده؟', 'seg', id ? INN[w.inn ? 1 : 0] : last ? INN[last.inn ? 1 : 0] : '', INN],
    ['date', 'اليوم', 'date', w.date ?? today()]], async v => {
    const amt = toNum(v.amt), own = v.what === 'other';
    if (!need(v.what && (!own || v.name.trim()), 'اختاري أو اكتبي هي إيه') || !need(amt > 0, 'اكتبي خسرتي كام') || !need(v.inn, 'جاوبي على سؤال الخامات عشان المكسب يطلع مظبوط')) return;
    modal.close(); await save('waste', id || newId(), { at: w.at ?? new Date().toISOString(), name: own ? v.name.trim() : goods().find(g => g[0] === v.what)?.[1] ?? w.name, for: own ? '' : v.what, q: own ? null : toNum(v.q), amt, why: v.why, inn: v.inn === INN[1], date: v.date || today() });
  }, id && (() => del('waste', id)), k => { if (k !== 'what' && k !== 'q') return; const now = auto(F.v); if (now != null && (F.v.amt === '' || toNum(F.v.amt) === sum)) F.v.amt = String(now); else if (now == null && toNum(F.v.amt) === sum) F.v.amt = ''; sum = now; });
}

/* ---------- العرض ---------- */
const note = () => store.demo ? `<div class="note" data-key="demo"><span>${V.tab === 'menu' ? 'المنيو دي بتاعتك فعلًا، وأي تعديل فيها بيتحفظ. التجريبي في الأقسام التانية بس.' : 'دي بيانات تجريبية للعرض بس، ومش بتتسجل.'}</span><button class="btn small" data-act="real">ارجعي لبياناتك</button></div>`
  : store.error ? `<div class="note bad" data-key="err">${esc(store.error)}</div>` : store.mode === 'local' && V.tab === 'menu' ? '<div class="note" data-key="local">نسخة تجربة: تعديلاتك هنا بتظهر على الجهاز ده بس، مش عند الزباين.</div>' : '';
const tail = () => !store.demo && store.mode === 'local' && V.tab !== 'menu' ? '<p class="hint tail">نسخة تجربة: البيانات متسجلة على الجهاز ده بس.</p>' : '';
export function render() {
  if (root.hidden) return;
  const top = `<header class="a-top"><img src="img/logo.svg" alt="" width="36" height="46"><b>${store.admin ? TABS[V.tab] : 'لوحة الإدارة'}</b><button data-act="leave">صفحة الزباين</button></header>`;
  let body = '';
  if (store.mode === 'boot' || (store.admin && !store.loaded)) body = store.error ? note() : '<p class="hint f">بنفتح بياناتك</p><div class="hold"></div><div class="hold"></div><div class="hold"></div>';
  else if (!store.admin) return morph(root, `${top}<div class="a-body"><div class="empty"><img src="img/hero-cake.webp" alt="" width="608" height="560"><h2>اللوحة دي لصاحبة المطبخ</h2><p>لو انتي صاحبتها، ادخلي بالحساب اللي معاه صلاحية التعديل.</p><button class="btn" data-act="leave">افتح صفحة الطلبات</button></div></div>`);
  else body = note() + { orders: ordersHtml, money: moneyHtml, season: seasonHtml, menu: menuHtml }[V.tab]() + tail();
  morph(root, `${top}<div class="a-body" data-key="${V.tab}"><div class="in">${body}</div></div><nav class="a-nav" aria-label="أقسام اللوحة">${Object.entries(TABS).map(([k, t]) => `<button data-act="tab" data-v="${k}" ${V.tab === k ? 'aria-current="page"' : ''}>${t}</button>`).join('')}</nav>`);
  if (pending && store.loaded) { const x = pending; pending = null; if (x.desk) { V.desk = x.desk; drawDesk(); } if (x.form && reopen[x.form.from[0]]) { reopen[x.form.from[0]](x.form.from[1]); F.v = x.form.v; drawForm(); } } else if (desk.open && V.desk?.t === 'order') drawDesk();
}
// اللي كان مفتوح أو مكتوب يرجع لو الصفحة اتحدثت وهي شغالة
export const keep = () => ({ ...(store.demo ? {} : { desk: V.desk, D, form: F && { from: F.from, v: F.v } }), paste: V.paste, month: V.month, filter: V.filter });
export function restore(x) { if (!x || store.demo) return; D = x.D; if (x.desk || x.form) pending = { desk: x.desk, form: x.form }; Object.assign(V, { paste: x.paste, month: x.month ?? V.month, filter: x.filter ?? V.filter }); }
export function open(tab) { V.tab = tab; render(); if (queue.size) drawShots(); }
export function setStage(s) { stage = s; if (s && queue.size) drawShots(); }

/* ---------- الأحداث ---------- */
const setPath = (o, path, v) => { const k = path.split('.'), last = k.pop(); let x = o; for (const p of k) x = Array.isArray(x) && !/^\d+$/.test(p) ? x.find(y => y.id === p) : x[p]; x[last] = v; };
const status = async (id, s, msg) => { await save('orders', id, { ...orderOf(id), status: s }, msg); };
const blankOrder = () => ({ id: '', code: String(1000 + Math.floor(Math.random() * 9000)), at: new Date().toISOString(), name: '', phone: '', how: 'pickup', addr: '', date: plus(today(), 1), slot: '', note: '', fee: 0, off: 0, items: [], paid: [], status: 'new', src: 'manual' });
const newRecipe = () => ({ id: '', name: '', for: '', makes: 1, lines: [{ ing: '', q: '' }], packs: [{ name: '', price: null, per: 1 }] });

const acts = {
  tab: v => { location.hash = v; root.querySelector('.a-body').scrollTop = 0; }, leave: () => { desk.close(); leave(); }, filter: v => { V.filter = v; render(); }, find: () => { V.find = !V.find; V.q = ''; render(); $('#q')?.focus(); },
  close: () => { if (modal.open) modal.close(); else desk.close(); },
  shut: async v => {
    const c = !store.days[v]?.closed; try { await setDay(v, { closed: c }); toast(c ? 'اليوم اتقفل في صفحة الزباين' : 'اليوم اتفتح'); } catch { toast('ما اتحفظش، جربي تاني'); } },
  offDay: () => { const v = $('#off-day').value; if (!v) return toast('اختاري اليوم الأول'); if (!store.days[v]?.closed) acts.shut(v); },
  demo: async () => { const x = await import('./demo.js'); setDemo(x.demo(m())); }, real: () => setDemo(null),
  order: v => show('order', v), add: () => show('add'), paste: () => { V.paste = ''; V.pasteErr = ''; show('paste'); }, write: () => { D = blankOrder(); show('edit'); },
  edit: v => { D = structuredClone(orderOf(v)); show('edit', v); }, price: v => { D = structuredClone(orderOf(v)); for (const i of D.items) if (waits(i)) i.prices = Array.from({ length: i.pics }, (_, n) => i.prices?.[n] ?? null); show('price', v); },
  fill: (v, b) => { const i = D.items[b.dataset.k]; i.prices = i.prices.map(p => p ?? +v); drawDesk(); },
  pick: async (v, b) => { const o = structuredClone(orderOf(V.desk.id)), i = o.items[b.dataset.k]; i.pick = +v; i.price = i.prices[v]; await save('orders', o.id, o, `اتسجل: صورة ${picNo(i, i.pick)}`); },
  unpick: async (v, b) => { const o = structuredClone(orderOf(V.desk.id)), i = o.items[b.dataset.k]; i.pick = i.price = null; await save('orders', o.id, o, ''); },
  pay: v => payForm(v), hand: v => { if (bill(orderOf(v)).left > 0) payForm(v, true); else status(v, 'done', 'اتسلم، بالهنا والشفا'); },
  ready: v => status(v, 'ready', 'بقى جاهز، ابعتيله رسالة'), revive: v => status(v, 'confirmed', 'رجع متأكد'),
  cancel: async v => { if (await ask('تلغي الأوردر؟', 'هيخرج من شغل اليوم وتفضل بياناته في الملغي.', 'الغيه')) status(v, 'cancelled', 'اتلغى'); },
  kill: async v => { if (await ask('تمسحي الأوردر؟', 'هيتمسح من الحسابات ومش هيرجع تاني.', 'امسحيه')) { V.desk = null; desk.close(); try { await del('orders', v); toast('اتمسح'); } catch { toast('ما اتمسحش، جربي تاني'); } } },
  unpay: async v => { const o = orderOf(V.desk.id); if (await ask('تمسحي الدفعة؟', `${egp(o.paid[v].amt)} هتتشال من حساب الأوردر.`, 'امسحيها')) save('orders', o.id, { ...o, paid: o.paid.filter((_, i) => i !== +v) }, 'اتمسحت'); },
  how: v => { D.how = v; drawDesk(); }, itemDrop: v => { D.items.splice(+v, 1); drawDesk(); }, itemAsk: (v, b) => { D.items[b.dataset.k].ask = !!v; drawDesk(); }, itemLike: (v, b) => { D.items[b.dataset.k].like = !!v; drawDesk(); },
  saveOrder: async () => {
    D.err = !D.name.trim() ? 'اكتبي اسم الزبون' : !/^\d{4}-\d\d-\d\d$/.test(D.date) ? 'اختاري اليوم' : !D.items.length ? 'ضيفي صنف واحد على الأقل' : ''; if (D.err) return drawDesk();
    const { err, ...o } = neat(D), id = o.id || newId(), l = loadOf(store.list('orders'), o.date, id), cap = m().settings.cap, mine = loadOf([{ ...o, id: '_' }], o.date);
    if (l.cakes + mine.cakes > cap.cakes && mine.cakes || l.kg + mine.kg > cap.kg && mine.kg) { if (!await ask('اليوم ده زحمة', `عليكي فيه ${num(l.cakes)} تورت و${kgs(l.kg)} من قبل الأوردر ده.`, 'سجليه برضه')) return; }
    if (await save('orders', id, o)) if (lack(o)) acts.price(id); else show('order', id);
  },
  savePrice: async () => { const o = neat(structuredClone(D)); if (o.status === 'new') o.status = 'priced'; await save('orders', o.id, o, 'السعر اتحفظ'); show('order', o.id); },
  readPaste: () => {
    const o = fromText($('#paste').value, m()); if (!o) { V.paste = $('#paste').value; V.pasteErr = 'الرسالة دي مش بشكل أوردر من الصفحة. انسخيها كلها من أول سطر، أو اكتبيه بإيدك.'; return drawDesk(); }
    return enter(o, 'wa');
  },
  mon: v => { V.month = v; render(); }, only: v => { V.only = !!v; render(); },
  expense: v => { const e = v ? d().expenses[v] : {}; form(['expense', v], v ? 'تعديل مصروف' : 'مصروف جديد', [['amt', 'المبلغ', 'num', e.amt], ['cat', 'النوع', 'seg', e.cat ?? CATS[0], CATS], ['name', 'إيه هو؟ مش لازم', 'text', e.name], ['date', 'اليوم', 'date', e.date ?? today()]], async x => { const amt = toNum(x.amt); if (!need(amt > 0, 'اكتبي المبلغ بالأرقام')) return; modal.close(); await save('expenses', v || newId(), { ...x, amt, date: x.date || today() }); }, v && (() => del('expenses', v))); },
  fixed: v => { const e = v ? d().fixed[v] : {}; form(['fixed', v], v ? 'تعديل مصروف ثابت' : 'مصروف ثابت', [['name', 'اسمه، زي إيجار الشقة', 'text', e.name], ['amt', 'كام في الشهر', 'num', e.amt]], async x => { const amt = toNum(x.amt); if (!need(x.name.trim() && amt > 0, 'اكتبي الاسم والمبلغ')) return; modal.close(); await save('fixed', v || newId(), { name: x.name.trim(), amt }); }, v && (() => del('fixed', v))); },
  ing: v => { const e = v ? d().ingredients[v] : {}; form(['ing', v], v ? 'تعديل خامة' : 'خامة جديدة', [['name', 'الاسم', 'text', e.name], ['unit', 'بتتشتري بـ', 'seg', e.unit ?? 'كيلو', ['كيلو', 'لتر', 'قطعة']], ['price', 'سعرها', 'num', e.price]], async x => { const p = toNum(x.price); if (!need(x.name.trim() && p != null, 'اكتبي الاسم والسعر')) return; modal.close(); await save('ingredients', v || newId(), { name: x.name.trim(), unit: x.unit, price: p }); if (V.desk?.t === 'recipe') drawDesk(); }, v && (() => del('ingredients', v))); },
  waste: v => wasteForm(v), sweet: () => form(['sweet'], 'صنف جديد', [['name', 'الاسم', 'text', ''], ['price', 'السعر، أو سيبيه فاضي', 'num', ''], ['unit', 'بيتباع بـ', 'seg', 'قطعة', ['قطعة', 'كب', 'علبة', 'صينية', 'طبق']]], async x => { if (!need(x.name.trim(), 'اكتبي الاسم')) return; modal.close(); await menuSet(y => y.sweets.push({ id: newId(), name: x.name.trim(), price: toNum(x.price), unit: x.unit, on: true })); }),
  recipe: v => { D = newRecipe(); if (v) { const { extra, ...r } = structuredClone(d().recipes[v]); D = { ...D, ...r, id: v, packs: r.packs?.length ? r.packs : extra ? [{ name: 'علبة وتغليف', price: extra, per: 1 }] : D.packs }; } show('recipe', v); },
  packAdd: () => { D.packs.push({ name: '', price: null, per: 1 }); drawDesk(); }, packDrop: v => { D.packs.splice(+v, 1); drawDesk(); }, lineAdd: () => { D.lines.push({ ing: '', q: '' }); drawDesk(); }, lineDrop: v => { D.lines.splice(+v, 1); drawDesk(); },
  saveRecipe: async () => { D.err = !D.for ? 'اختاري الصنف' : !D.lines.some(l => l.ing && toNum(l.q)) ? 'اكتبي مقدار واحد على الأقل' : ''; if (D.err) return drawDesk(); const id = D.id || Object.entries(d().recipes).find(([, r]) => r.for === D.for)?.[0] || newId(); const r = tidyRecipe(D), ok = await save('recipes', id, { name: r.name, for: r.for, makes: r.makes, lines: r.lines.filter(l => l.ing && l.q), packs: r.packs }); if (ok) desk.close(); },
  killRecipe: async () => { if (await ask('تمسحي الوصفة؟', 'تكلفة الصنف ده مش هتتحسب بعدها.', 'امسحيها')) { const id = D.id; desk.close(); await del('recipes', id); toast('اتمسحت'); } },
  copyShop: () => { const x = books.season(m(), d(), V.only), s = books.shopping(d(), x.kinds); copy(`مشتريات الكحك (${kgs(x.kg)}):\n` + s.rows.filter(r => !r.done).map(r => `- ${r.name}: ${amount(r.left, r.unit)}`).join('\n')); },
  pickF: (v, b) => { F.v[b.dataset.k] = v; F.err = ''; drawForm(); }, doneF: () => { F.err = ''; F.done(F.v); }, killF: async () => { const k = F.kill; modal.close(); try { await k(); toast('اتمسح'); } catch { toast('ما اتمسحش، جربي تاني'); } },
};

// أوردر جاي من لينك أو رسالة: لو متسجل قبل كده بيفتح هو، ولو جديد بيتسجل ويفتح على السعر على طول
async function enter(o, src) {
  const twin = o.code && store.list('orders').find(x => x.code === o.code && (x.name === o.name || x.phone && x.phone === o.phone));
  if (twin) { if (src === 'wa') toast('الأوردر ده متسجل قبل كده'); return twin.status === 'new' ? acts.price(twin.id) : show('order', twin.id); }
  const f = neat({ ...blankOrder(), ...o, src, items: o.items.map(i => ({ ...i, price: i.price ?? lineOf(m(), i).price })) });
  if (!f.name || !o.date) { D = f; D.err = 'كملي البيانات الناقصة'; return show('edit'); }
  const id = newId(); if (await save('orders', id, f, 'الأوردر اتسجل')) acts.price(id);
}
export function receive(o) { if (store.demo) setDemo(null); if (modal.open) modal.close(); return enter(o, 'link'); }

const reopen = { waste: v => wasteForm(v), pay: v => payForm(v), hand: v => payForm(v, true), expense: acts.expense, fixed: acts.fixed, ing: acts.ing, sweet: acts.sweet };

const NUMS = /(price|prices\.\d+|kg|\.n|pics|fee|off)$/;
const read = (k, s) => { const n = toNum(s); return n == null ? (/price/.test(k) ? null : 0) : /\.kg$/.test(k) && n >= 100 ? n / 1000 : n; }; // ١٢٥ في خانة الكيلو يعني ١٢٥ جرام
export function listen(o) {
  leave = o.leave; clicks(root, acts); clicks(desk, acts); clicks(modal, acts);
  desk.addEventListener('close', () => { V.desk = null; }); modal.addEventListener('close', () => { F = null; });
  document.addEventListener('input', e => {
    const t = e.target, s = t.dataset;
    if (s.f && F) { F.v[s.f] = t.value; if (F.sync) { F.sync(s.f); drawForm(); } }
    if (s.in === 'q') { V.q = t.value; render(); }
    if (s.in === 'paste') V.paste = t.value;
    if (s.d && D && t.nodeName !== 'SELECT') { setPath(D, s.d, NUMS.test(s.d) ? read(s.d, t.value) : t.value); if (NUMS.test(s.d) || V.desk?.t === 'recipe') drawDesk(); }
  });
  document.addEventListener('change', async e => {
    const t = e.target, s = t.dataset, v = t.type === 'checkbox' ? t.checked : t.value;
    if (s.d === 'add' && v) { const [k, id] = v.split(':'); D.items.push(k === 'cake' ? { ...structuredClone(NEW_CAKE), size: id, filling: '', pics: 0 } : k === 'eid' ? { k, id, kg: 1, price: byId(m().eid, id)?.price ?? null } : k === 'other' ? { k, name: '', n: 1, price: null } : { k, id, n: 1, price: byId(k === 'box' ? m().boxes : m().sweets, id)?.price ?? null }); t.value = ''; drawDesk(); }
    else if (s.d && D && t.nodeName === 'SELECT') { setPath(D, s.d, v); if (s.d === 'for') D.name = t.selectedOptions[0].textContent; if (s.d.endsWith('.filling')) D.items[s.d.split('.')[1]].opt = ''; drawDesk(); }
    else if (s.d && D && /items\.\d+\.(kg|n)$/.test(s.d)) { const i = D.items[s.d.split('.')[1]]; i.price = lineOf(m(), { ...i, price: null }).price ?? i.price; drawDesk(); } // تغيير الكمية بيرجع لسعر المنيو
    else if (s.m) await menuSet(x => setPath(x, s.m, t.type === 'checkbox' ? v : s.m === 'settings.slots' ? v.split('\n').map(l => l.trim()).filter(Boolean) : /price|from|cap|lead|depositPct/.test(s.m) ? (toNum(v) ?? (/price|from/.test(s.m) ? null : 0)) : en(v).trim())) , toast('اتحفظ');
    else if (s.ing) save('ingredients', s.ing, { ...d().ingredients[s.ing], price: toNum(v) });
    else if (s.got) save('bought', s.got, { q: v ? +s.q : 0 }, '');
  });
}

// تصدير الصفحة ياخد كل الأوردرات بتفاصيلها مش اللي ظاهر بس
const brief = o => o.items.map(i => { const l = lineOf(m(), i); return i.k === 'cake' ? [l.name, l.qty, fillName(m(), i) || 'من غير حشوة محددة'].filter(Boolean).join('، ') : `${l.name} ${l.qty}`; }).join(' + ');
export function exportRows(x) { if (V.tab === 'orders' && store.admin) x.setRows('#orders', store.list('orders').sort((a, b) => a.date < b.date ? -1 : 1).map(o => { const b = bill(o); return { 'رقم': o.code, 'الاسم': o.name, 'الموبايل': o.phone, 'اليوم': o.date, 'الوقت': o.slot, 'الطلب': brief(o), 'الحالة': state(o).slice(0, 2).filter(Boolean).join('، '), 'الإجمالي': b.total, 'المدفوع': b.paid, 'الباقي': b.left }; })); }
