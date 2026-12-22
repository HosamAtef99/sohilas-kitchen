// لوحة الإدارة: الأوردرات، الحسابات، موسم الكحك، والمنيو.
import { byId, COVERS, COLORS, DECOS, NEW_CAKE, ar, en, num, egp, kilo, kgs, toNum, esc, today, plus, diff, dLong, dMonth, dDay, dRel, iso, day, sizeOf, fillName, cakeLines, lineOf } from './menu.js';
import { store, put, del, saveMenu, setDay, setDemo, loadOf, newId } from './store.js';
import { $, morph, toast, clicks, copy, openPanel, ask } from './ui.js';
import { icon } from './art.js';
import { art } from './shop.js';
import { fromText, priceText, confirmText, readyText, waLink } from './message.js';
import * as books from './books.js';

const TABS = { orders: 'الأوردرات', money: 'الحسابات', season: 'الكحك', menu: 'المنيو' };
const ST = { new: 'جديد', priced: 'مستني عربون', confirmed: 'متأكد', ready: 'جاهز', done: 'اتسلم', cancelled: 'ملغي' };
const CATS = ['خامات', 'تغليف', 'توصيل', 'أدوات وصيانة', 'إعلانات', 'حاجات تانية'], WAYS = ['كاش', 'إنستاباي', 'محفظة'];
const V = { tab: 'orders', filter: 'live', q: '', month: today().slice(0, 7), only: false, desk: null };
let D = null, F = null, pending = null, stage = null, leave = () => {}; // D: مسودة الأوردر المفتوح، F: الفورم الصغير
const root = $('#admin'), desk = $('#desk'), modal = $('#modal');
const m = () => store.menu, d = () => store.data, orderOf = id => d().orders[id] && { ...d().orders[id], id };
const bill = o => books.bill(m(), o);

async function save(c, id, v, msg = 'اتحفظ') { try { await put(c, id, v); if (msg) toast(msg); return true; } catch { toast('ما اتحفظش، اتأكدي من النت وجربي تاني'); return false; } }
async function menuSet(change) { const x = structuredClone(m()); change(x); try { await saveMenu(x); } catch { toast('ما اتحفظش، اتأكدي من النت وجربي تاني'); } }

/* ---------- صور التورت: بترسم مرة واحدة وتتحفظ في الذاكرة ---------- */
const shots = new Map(), queue = new Map(); let drawing = false;
const spec = c => ({ ...NEW_CAKE, size: c.size, filling: c.filling || 'lotus', cover: c.cover, color: c.color, accent: c.accent, deco: c.deco, text: c.text });
function shot(c) { const k = JSON.stringify(spec(c)); if (!shots.has(k)) { queue.set(k, spec(c)); drawShots(); } return shots.get(k) ?? 'img/hero-cake.webp'; }
async function drawShots() {
  if (drawing || !stage) return; drawing = true;
  while (queue.size && !root.hidden) { const [k, s] = queue.entries().next().value; queue.delete(k); await new Promise(r => setTimeout(r, 30)); try { stage.setCake(s); shots.set(k, stage.snapshot(260)); } catch { break; } if (!queue.size || shots.size % 4 === 0) render(); }
  drawing = false;
}
const face = o => { const c = o.items.find(i => i.k === 'cake'); if (c) return shot(c); const i = o.items.find(i => i.id); return `img/${i ? art(i.id) : 'cupcake'}.webp`; };

/* ---------- الأوردرات ---------- */
const isShut = x => store.demo ? !!store.demo.shut?.[x] : !!store.days[x]?.closed;
const brief = o => o.items.map(i => { const l = lineOf(m(), i); return i.k === 'cake' ? `${l.name}، ${fillName(m(), i) || 'من غير حشوة محددة'}` : `${l.name} ${l.qty}`; }).join(' + ');
const place = o => [o.slot && ar(o.slot), o.how === 'delivery' ? 'توصيل' : 'استلام منك'].filter(Boolean).join('، ');
const to = o => store.demo ? '' : o.phone; // العينة التجريبية ما تبعتش لحد
const noFee = o => o.how === 'delivery' && !o.fee; // توصيل ومصاريفه لسه ما اتكتبتش
const reply = o => { if (!o.phone) return ''; const b = bill(o), t = { new: b.open || noFee(o) ? '' : priceText(o, m(), b), priced: priceText(o, m(), b), confirmed: confirmText(o, m(), b), ready: readyText(o, m(), b) }[o.status] ?? ''; return waLink(to(o), t); };
const wa = (o, cls = 'sq', label = '') => { const h = reply(o); return h ? `<a class="btn wa ${cls}" href="${esc(h)}" target="_blank" rel="noopener" aria-label="واتساب ${esc(o.name)}">${icon.wa}${label}</a>` : ''; };
function nextBtn(o) {
  const b = bill(o), [act, label] = { new: ['price', b.open ? 'حددي السعر' : 'راجعي السعر'], priced: ['pay', 'العربون وصل'], confirmed: ['ready', 'بقى جاهز'], ready: ['hand', 'اتسلم'] }[o.status] ?? [];
  return act ? `<button class="btn wide" data-act="${act}" data-v="${o.id}">${label}</button>` : '';
}
function card(o) {
  const b = bill(o);
  return `<article class="o" data-key="${esc(o.id)}"><button class="hd" data-act="order" data-v="${esc(o.id)}"><img src="${face(o)}" alt=""><span><b>${esc(o.name)}</b><small>${esc(brief(o))}</small><small>${esc(place(o))}</small></span><span class="st ${o.status}">${ST[o.status]}</span></button><div class="money"><span>${b.open ? 'السعر لسه ما اتحددش' : b.left ? `باقي <b>${egp(b.left)}</b> من ${egp(b.total)}` : `<b>${egp(b.total)}</b> مدفوع بالكامل`}</span><span>${ar(esc(o.code ?? ''))}</span></div>${nextBtn(o) || wa(o) ? `<div class="do">${nextBtn(o)}${wa(o)}</div>` : ''}</article>`;
}
function ordersHtml() {
  const all = store.list('orders'), q = en(V.q).trim(), hit = o => !q || `${o.name} ${en(o.phone)} ${o.code}`.includes(q), n = s => all.filter(o => o.status === s).length;
  const top = `<div class="filters" role="group" aria-label="حالة الأوردر">${[['live', 'الجاي', all.filter(books.active).length], ...['new', 'priced', 'confirmed', 'ready', 'done', 'cancelled'].map(s => [s, ST[s], n(s)])].map(([k, t, c]) => `<button data-act="filter" data-v="${k}" aria-pressed="${V.filter === k}">${t}${c ? `<i>${num(c)}</i>` : ''}</button>`).join('')}</div>`;
  if (!all.length) return `<div class="empty"><img src="img/hero-cake.webp" alt="" width="608" height="560"><h2>لسه مفيش أوردرات</h2><p>أوردرات الزباين بتوصلك على واتساب: الصقي الرسالة هنا والأوردر يتسجل بتفاصيله، أو اكتبي أوردراتك الحالية بإيدك.</p><div class="btns mid"><button class="btn" data-act="add">أوردر جديد</button><button class="btn ghost" data-act="demo">شوفيها ببيانات تجريبية</button></div></div>`;
  const list = all.filter(o => hit(o) && (q || (V.filter === 'live' ? books.active(o) : o.status === V.filter)));
  const back = !q && (V.filter === 'done' || V.filter === 'cancelled'), days = [...new Set(list.map(o => o.date))].sort((a, b) => back ? (a < b ? 1 : -1) : a < b ? -1 : 1), cap = m().settings.cap;
  const groups = days.map(x => {
    const l = loadOf(all, x), shut = isShut(x), late = diff(today(), x) < 0 && !back;
    return `<section data-key="${x}"><div class="dayhead"><div><h2>${esc(dRel(x))}${late ? ' <span class="danger">فات ميعادها</span>' : ''}</h2><p>${dLong(x) !== dRel(x) ? dLong(x) + '، ' : ''}${[l.cakes && `${num(l.cakes)} تورت من ${num(cap.cakes)}`, l.kg && `${num(l.kg)} كيلو من ${num(cap.kg)}`].filter(Boolean).join('، ') || `${num(l.n)} أوردر`}</p></div>${late || back ? '' : `<button class="link" data-act="shut" data-v="${x}">${shut ? 'افتحي اليوم' : 'اقفلي اليوم'}</button>`}</div><div class="cards">${list.filter(o => o.date === x).sort((a, b) => (a.slot > b.slot ? 1 : -1)).map(card).join('')}</div></section>`;
  });
  return `<div class="find"><label><span class="sr">ابحثي</span><input id="q" data-in="q" type="search" value="${esc(V.q)}" placeholder="اسم أو موبايل أو رقم"></label><button class="btn" data-act="add">${icon.plus}أوردر جديد</button></div>${top}<div id="orders">${groups.join('') || `<div class="empty"><h2>مفيش حاجة هنا</h2><p>${q ? 'جربي اسم أو رقم تاني.' : 'كل أوردراتك في الأقسام التانية.'}</p></div>`}</div>`;
}

/* ---------- شاشة الأوردر ---------- */
const close = '<button class="close" data-act="close" aria-label="اقفلي">' + icon.x + '</button>';
const moneyRows = (o, b) => `<div class="totals">${o.items.map(i => { const l = lineOf(m(), i); return `<div><span>${esc(l.name)} ${l.qty}</span><span>${l.price == null ? '<span class="danger">لسه</span>' : egp(l.price)}</span></div>`; }).join('')}${o.fee ? `<div><span>توصيل</span><span>${egp(o.fee)}</span></div>` : ''}${o.off ? `<div><span>خصم</span><span>−${egp(o.off)}</span></div>` : ''}<div class="big"><span>الإجمالي</span><span>${egp(b.total)}</span></div>${(o.paid ?? []).map((p, x) => `<div class="hint"><span>${esc(p.how)}، ${dDay(p.at)}</span><span>${egp(p.amt)} <button class="link" data-act="unpay" data-v="${x}">امسحي</button></span></div>`).join('')}${b.total ? `<div><b>الباقي</b><b>${egp(b.left)}</b></div>` : ''}</div>`;
function profit(o, b) { // مكسب تقريبي لو الوصفات متسجلة
  const c = o.items.map(i => books.itemCost(m(), d(), i)); if (!c.length || c.some(x => x == null) || b.open) return '';
  const cost = books.sum(c); return `<p class="hint">تكلفتها من الوصفات ${egp(cost)}، يعني مكسبها قبل المصاريف الثابتة ${egp(b.total - (o.fee || 0) - cost)}.</p>`;
}
function orderHtml(o) {
  const b = bill(o), cakes = o.items.filter(i => i.k === 'cake'), rest = o.items.filter(i => i.k !== 'cake'), msg = (t, f) => `<a class="btn ghost small" target="_blank" rel="noopener" href="${esc(waLink(to(o), f(o, m(), b)))}">${t}</a>`;
  return `<header><h2>${esc(o.name)}</h2>${close}</header><div class="scroll" data-key="view-${esc(o.id)}">
    <p><span class="st ${o.status}">${ST[o.status]}</span> أوردر رقم ${ar(esc(o.code ?? ''))}، ${esc(dRel(o.date))}${o.slot ? `، ${ar(esc(o.slot))}` : ''}</p>
    ${cakes.map(i => `<section class="block"><img class="shot-lg" src="${shot(i)}" alt="شكل التورتة" width="260" height="260"><h3>${esc(lineOf(m(), i).name)}</h3><dl class="kv">${cakeLines(m(), i).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl></section>`).join('')}
    ${rest.length ? `<section class="block"><h3>الأصناف</h3><ul class="list">${rest.map(i => { const l = lineOf(m(), i); return `<li>${i.id ? `<img src="img/${art(i.id)}.webp" alt="">` : ''}<span>${esc(l.name)}</span><b>${l.qty}</b></li>`; }).join('')}</ul></section>` : ''}
    ${o.photo ? `<section class="block"><h3>صورة الشكل المطلوب</h3><img class="shot-lg" src="/_blob/${esc(o.photo)}" alt="الصورة اللي بعتها الزبون"></section>` : o.hasPhoto ? '<p class="note block">الزبون عنده صورة للشكل، هيبعتها على واتساب.</p>' : ''}
    <section class="block"><h3>الحساب</h3>${moneyRows(o, b)}${profit(o, b)}${o.status !== 'cancelled' && b.left ? `<div class="btns"><button class="btn ghost small" data-act="pay" data-v="${esc(o.id)}">سجلي دفعة</button></div>` : ''}</section>
    <section class="block"><h3>الزبون</h3><dl class="kv">${o.phone ? `<dt>الموبايل</dt><dd>${store.demo ? `<span dir="ltr">${esc(en(o.phone))}</span>` : `<a class="link" href="tel:${esc(en(o.phone))}" dir="ltr">${esc(en(o.phone))}</a>`}</dd>` : ''}<dt>الاستلام</dt><dd>${o.how === 'delivery' ? 'توصيل' : 'من عندك'}</dd>${o.addr ? `<dt>العنوان</dt><dd>${esc(o.addr)}</dd>` : ''}${o.note ? `<dt>ملاحظات</dt><dd>${esc(o.note)}</dd>` : ''}</dl></section>
    ${o.phone ? `<section class="block"><h3>رسايل جاهزة</h3><div class="btns">${b.open ? '' : msg('السعر والعربون', priceText)}${b.paid ? msg('الحجز اتأكد', confirmText) : ''}${msg('الأوردر جاهز', readyText)}</div></section>` : ''}
    <div class="btns block"><button class="btn ghost small" data-act="edit" data-v="${esc(o.id)}">عدلي الأوردر</button>${books.active(o) ? `<button class="btn ghost small danger" data-act="cancel" data-v="${esc(o.id)}">الغي الأوردر</button>` : `<button class="btn ghost small" data-act="revive" data-v="${esc(o.id)}">رجعيه للمتأكد</button>`}<button class="btn ghost small danger" data-act="kill" data-v="${esc(o.id)}">امسحيه خالص</button></div></div>
    ${nextBtn(o) ? `<footer>${nextBtn(o)}${wa(o)}</footer>` : ''}`;
}

/* كتابة أوردر أو تعديله */
const sel = (path, list, cur, label) => `<select data-d="${path}" aria-label="${label}">${list.map(([v, t]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
const cell = (path, v, label, more = 'inputmode="decimal"') => `<label class="f"><span>${label}</span><input data-d="${path}" value="${esc(v ?? '')}" ${more}></label>`;
function editHtml() {
  const o = D, b = bill(o), prods = [['', 'ضيفي صنف'], ...m().sizes.map(s => ['cake:' + s.id, 'تورتة ' + ar(s.label)]), ...m().boxes.map(x => ['box:' + x.id, `${x.name} ${kilo(x.kg)}`]), ...m().eid.map(x => ['eid:' + x.id, x.name]), ...m().sweets.map(x => ['sweet:' + x.id, x.name]), ['other:', 'حاجة تانية']];
  const row = (i, x) => {
    const p = `items.${x}.`, l = lineOf(m(), i), cake = i.k === 'cake';
    return `<div class="box it" data-key="${esc(i.k + (i.id ?? '') + x)}"><div class="top"><h3>${i.k === 'other' ? 'صنف تاني' : esc(cake ? 'تورتة' : i.k === 'eid' ? `${l.name}، ${l.qty}` : l.name)}</h3><button class="link danger" data-act="itemDrop" data-v="${x}">شيليه</button></div>${i.k === 'other' ? cell(p + 'name', i.name, 'الاسم', 'maxlength="80"') : ''}<div class="two">${cake ? `<label class="f"><span>الحجم</span>${sel(p + 'size', m().sizes.map(s => [s.id, ar(s.label)]), i.size, 'الحجم')}</label>` : cell(p + (i.k === 'eid' ? 'kg' : 'n'), i.k === 'eid' ? i.kg : i.n, i.k === 'eid' ? 'الكمية بالكيلو' : 'العدد')}${cell(p + 'price', i.price, 'السعر كله بالجنيه')}</div>${cake ? `<div class="two"><label class="f"><span>الحشوة</span>${sel(p + 'filling', [['', 'لسه'], ...m().fillings.map(f => [f.id, f.name])], i.filling, 'الحشوة')}</label><label class="f"><span>التغطية</span>${sel(p + 'cover', COVERS.map(c => [c.id, c.name]), i.cover, 'التغطية')}</label><label class="f"><span>لون التورتة</span>${sel(p + 'color', COLORS.map(c => [c.id, c.name]), i.color, 'لون التورتة')}</label><label class="f"><span>لون الزينة</span>${sel(p + 'accent', COLORS.map(c => [c.id, c.name]), i.accent, 'لون الزينة')}</label></div><div class="slots f">${DECOS.map(k => `<button data-act="itemDeco" data-k="${x}" data-v="${k.id}" aria-pressed="${i.deco.includes(k.id)}">${k.name}</button>`).join('')}</div>${cell(p + 'text', i.text, 'الكتابة عليها', 'maxlength="34"')}${cell(p + 'note', i.note, 'تفاصيل الشكل', 'maxlength="300"')}` : ''}</div>`;
  };
  return `<header><h2>${o.id && orderOf(o.id) ? 'تعديل الأوردر' : 'أوردر جديد'}</h2>${close}</header><div class="scroll" data-key="edit"><div class="two">${cell('name', o.name, 'اسم الزبون', 'maxlength="60"')}${cell('phone', o.phone, 'الموبايل', 'type="tel" inputmode="tel" dir="ltr" class="rt"')}${cell('date', o.date, 'اليوم', 'type="date"')}<label class="f"><span>الوقت</span>${sel('slot', [['', 'مش محدد'], ...[...new Set([...m().settings.slots, o.slot].filter(Boolean))].map(s => [s, ar(s)])], o.slot, 'الوقت')}</label></div><div class="seg full f">${[['pickup', 'استلام منك'], ['delivery', 'توصيل']].map(([k, n]) => `<button data-act="how" data-v="${k}" aria-pressed="${o.how === k}">${n}</button>`).join('')}</div>${o.how === 'delivery' ? cell('addr', o.addr, 'العنوان', 'maxlength="200"') : ''}
    <h3 class="block">الأصناف</h3>${o.items.map(row).join('')}<div class="f block">${sel('add', prods, '', 'ضيفي صنف')}</div>
    <div class="two">${o.how === 'delivery' ? cell('fee', o.fee || '', 'مصاريف التوصيل') : ''}${cell('off', o.off || '', 'خصم')}</div>${cell('note', o.note, 'ملاحظات', 'maxlength="300"')}
    ${o.err ? `<p class="err">${o.err}</p>` : ''}</div><footer><div class="sum"><b>${egp(b.total)}</b>${b.open ? `<small>ناقص سعر ${num(b.open)}</small>` : ''}</div><button class="btn" data-act="saveOrder">احفظي</button></footer>`;
}
function priceHtml() {
  const o = D, b = bill(o), cost = i => { const c = books.itemCost(m(), d(), i); return c == null ? '' : `<span class="hint">تكلفتها من الوصفات ${egp(c)}</span>`; };
  return `<header><h2>سعر أوردر ${esc(o.name)}</h2>${close}</header><div class="scroll" data-key="price">${o.items.map((i, x) => { const l = lineOf(m(), i); return `<div class="line ${i.k === 'cake' ? 'cake' : ''}" data-key="${x}"><img src="${i.k === 'cake' ? shot(i) : `img/${art(i.id)}.webp`}" alt=""><div><b>${esc(l.name)}</b> ${l.qty}${i.k === 'cake' ? `<p>${esc(cakeLines(m(), i).map(([, v]) => v).join('، '))}</p>` : ''}${cost(i)}</div><label class="px"><span class="sr">سعر ${esc(l.name)}</span><input data-d="items.${x}.price" inputmode="decimal" value="${esc(i.price ?? '')}" placeholder="السعر"></label></div>`; }).join('')}<div class="two block">${o.how === 'delivery' ? cell('fee', o.fee || '', 'مصاريف التوصيل') : ''}${cell('off', o.off || '', 'خصم')}</div><div class="totals"><div class="big"><span>الإجمالي</span><span>${egp(b.total)}</span></div><div><span>العربون ${num(m().settings.depositPct)}٪</span><span>${egp(b.dep)}</span></div></div>${b.open ? '<p class="hint block">اكتبي كل الأسعار عشان تقدري تبعتيها.</p>' : noFee(o) ? '<p class="note block">الأوردر ده توصيل، ومصاريف التوصيل لسه مش مكتوبة.</p>' : ''}</div><footer>${o.phone && !b.open ? `<a class="btn wa wide" target="_blank" rel="noopener" href="${esc(waLink(to(o), priceText(o, m(), b)))}" data-act="savePrice">${icon.wa}احفظي وابعتي السعر</a>` : ''}<button class="btn ${o.phone && !b.open ? 'ghost' : 'wide'}" data-act="savePrice" ${b.open ? 'disabled' : ''}>احفظي بس</button></footer>`;
}
const pasteHtml = () => `<header><h2>رسالة من واتساب</h2>${close}</header><div class="scroll" data-key="paste"><p>انسخي رسالة الأوردر اللي الزبون بعتها والصقيها هنا، والأوردر هيتسجل بكل تفاصيله.</p><label class="f block"><span class="sr">نص الرسالة</span><textarea class="paste" id="paste" data-in="paste">${esc(V.paste ?? '')}</textarea></label>${V.pasteErr ? `<p class="err">${V.pasteErr}</p>` : ''}</div><footer><button class="btn wide" data-act="readPaste">سجلي الأوردر</button></footer>`;
const addHtml = () => `<header><h2>أوردر جديد</h2>${close}</header><div class="scroll" data-key="add"><div class="rows"><button class="row big" data-act="paste"><b>الصقي رسالة واتساب</b><small>الرسالة اللي بتطلع من صفحة الزباين</small></button><button class="row big" data-act="write"><b>اكتبيه بإيدك</b><small>أوردر جالك في مكالمة أو رسالة عادية</small></button><button class="row big" data-act="leave"><b>صممي التورتة مع الزبون</b><small>من صفحة الزباين، وهيتسجل هنا لوحده</small></button></div></div>`;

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
  const ing = store.list('ingredients').sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  return `<div class="mon"><button data-act="mon" data-v="${shift(-1)}" aria-label="الشهر اللي فات">${icon.back}</button><h1>${dMonth(V.month)}</h1><button data-act="mon" data-v="${shift(1)}" aria-label="الشهر الجاي" ${V.month >= today().slice(0, 7) ? 'disabled' : ''}>${icon.next}</button></div>
  <div class="kpis"><div class="kpi main"><span>صافي ${x.net < 0 ? 'الخسارة' : 'المكسب'}</span><b>${egp(Math.abs(x.net))}</b><small>مبيعات ${egp(x.sales)}، ناقص مصاريف ${egp(x.spent)} وثابت ${egp(x.fixed)}</small></div>${kpi('مبيعات اتسلمت', egp(x.sales), `${num(x.count)} أوردر`)}${kpi('متأكد ولسه جاي', egp(x.coming), `${num(x.comingCount)} أوردر الشهر ده`)}${kpi('ليكي عند الزباين', egp(o.owed), o.late ? `منهم ${num(o.late)} اتسلموا وما دفعوش كله` : 'باقي حساب الأوردرات')}${kpi('عربون مقبوض', egp(o.held), 'لأوردرات لسه ما اتسلمتش')}</div>
  <section class="box"><h2>${!x.fixed ? 'هتبدأي تكسبي من إمتى؟' : ok ? 'غطيتي مصاريف الشهر الثابتة' : `فاضل ${egp(x.fixed - x.cover)} وتغطي الثابت`}</h2>${x.fixed ? `<div class="meter ${ok ? 'ok' : ''}" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct * 100)}" aria-label="تغطية المصاريف الثابتة"><i style="width:${(pct * 100).toFixed(1)}%"></i></div><p>${ok ? 'كل مبيعات جاية بعد تكلفتها مكسب صافي.' : `المبيعات بعد المصاريف ${egp(x.cover)} من ${egp(x.fixed)}.`}</p>` : '<p>اكتبي الإيجار والكهربا والمرتبات، والبرنامج هيقولك وصلتي لتغطيتهم ولا لسه.</p>'}
    <ul class="list">${fixed.map(f => `<li><span>${esc(f.name)}<small>كل شهر</small></span><b>${egp(f.amt)}</b><button class="link" data-act="fixed" data-v="${esc(f.id)}">عدلي</button></li>`).join('')}</ul><div class="btns"><button class="btn ghost small" data-act="fixed">مصروف ثابت</button></div></section>
  <div class="cols"><section class="box"><h2>المبيعات جاية منين</h2>${x.kinds.length ? bars(x.kinds) : '<p>أول ما تسلمي أوردر الشهر ده هيظهر هنا.</p>'}</section>
  <section class="box"><h2>المصاريف راحت فين</h2>${x.cats.length ? bars(x.cats) : '<p>سجلي مشترياتك أول بأول عشان المكسب يطلع مظبوط.</p>'}<div class="btns"><button class="btn small" data-act="expense">سجلي مصروف</button></div>${exp.length ? `<details><summary>كل مصاريف الشهر (${num(exp.length)})</summary><ul class="list">${exp.map(e => `<li><span>${esc(e.name || e.cat)}<small>${esc(e.cat)}، ${dDay(e.date)}</small></span><b>${egp(e.amt)}</b><button class="link" data-act="expense" data-v="${esc(e.id)}">عدلي</button></li>`).join('')}</ul></details>` : ''}</section>
  ${past.length > 1 ? `<section class="box"><h2>المبيعات شهر بشهر</h2>${bars(past)}</section>` : ''}
  <section class="box"><h2>كل صنف بيكسبك كام</h2>${recipes.length ? `<div class="x"><table><thead><tr><th>الصنف</th><th>التكلفة</th><th>المكسب</th></tr></thead><tbody>${recipes.map(r => `<tr><td><button class="link" data-act="recipe" data-v="${esc(r.id)}">${esc(r.name)}</button>${r.missing ? `<small class="danger"> ناقص سعر ${num(r.missing)}</small>` : ''}</td><td>${egp(r.cost)}</td><td>${r.gain == null ? 'حسب السعر' : `${egp(r.gain)} <small class="${r.gain / r.price < .3 ? 'danger' : ''}">${num(Math.round(r.gain / r.price * 100))}٪</small>`}</td></tr>`).join('')}</tbody></table></div>` : '<p>اكتبي أسعار الخامات ووصفة كل صنف مرة واحدة، والبرنامج هيحسب تكلفته ومكسبه، ويطلعلك قايمة مشتريات العيد.</p>'}<div class="btns"><button class="btn ghost small" data-act="recipe">وصفة جديدة</button></div></section>
  <section class="box"><h2>أسعار الخامات</h2><ul class="list">${ing.map(g => `<li data-key="${esc(g.id)}"><span>${esc(g.name)}<small>سعر ال${esc(g.unit)}</small></span><input data-ing="${esc(g.id)}" inputmode="decimal" value="${esc(g.price ?? '')}" aria-label="سعر ${esc(g.name)}"><button class="link" data-act="ing" data-v="${esc(g.id)}">عدلي</button></li>`).join('')}</ul><div class="btns"><button class="btn ghost small" data-act="ing">خامة جديدة</button></div></section></div>`;
}
function recipeHtml() {
  const r = D, ing = store.list('ingredients'), c = books.recipeCost({ ...r, makes: toNum(r.makes) || 1, extra: toNum(r.extra) || 0, lines: r.lines.map(l => ({ ...l, q: toNum(l.q) })) }, d().ingredients), forList = [['', 'اختاري الصنف'], ...m().eid.map(x => ['eid:' + x.id, x.name]), ['eid:biscuit', 'بسكويت العلب المشكلة'], ...m().sweets.map(x => ['sweet:' + x.id, x.name]), ...m().sizes.map(x => ['cake:' + x.id, 'تورتة ' + ar(x.label)])];
  const unit = r.for.startsWith('eid') ? 'كيلو' : r.for.startsWith('cake') ? 'تورتة' : byId(m().sweets, r.for.split(':')[1])?.unit ?? 'قطعة', p = books.priceOf(m(), r.for);
  return `<header><h2>وصفة ${esc(r.name || 'جديدة')}</h2>${close}</header><div class="scroll" data-key="recipe"><label class="f"><span>الصنف</span>${sel('for', forList, r.for, 'الصنف')}</label>${cell('makes', r.makes, `الوصفة دي بتطلع كام ${unit}؟`)}<h3 class="block">المقادير</h3>${ing.length ? r.lines.map((l, x) => `<div class="r-line" data-key="${x}">${sel(`lines.${x}.ing`, [['', 'خامة'], ...ing.map(g => [g.id, `${g.name} (${books.small(g.unit)})`])], l.ing, 'الخامة')}<input data-d="lines.${x}.q" inputmode="decimal" value="${esc(l.q ?? '')}" placeholder="الكمية" aria-label="الكمية"><button data-act="lineDrop" data-v="${x}" aria-label="شيليها">×</button></div>`).join('') + '<button class="btn ghost small" data-act="lineAdd">مقدار كمان</button>' : '<p class="hint">ضيفي الخامات وأسعارها الأول.</p><button class="btn ghost small" data-act="ing">خامة جديدة</button>'}<div class="block">${cell('extra', r.extra, `علبة وتغليف لكل ${unit}`)}</div>
    <div class="totals"><div class="big"><span>تكلفة ال${unit}</span><span>${egp(c.cost)}</span></div>${p != null ? `<div><span>سعر البيع</span><span>${egp(p)}</span></div><div><span>المكسب</span><span>${egp(p - c.cost)}</span></div>` : ''}</div>${r.err ? `<p class="err">${r.err}</p>` : ''}${r.id ? '<div class="btns"><button class="btn ghost small danger" data-act="killRecipe">امسحي الوصفة</button></div>' : ''}</div><footer><button class="btn wide" data-act="saveRecipe">احفظي الوصفة</button></footer>`;
}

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
  return `${store.mode === 'db' ? '<p class="hint trial">الصفحة لسه تجربة: اللي يفتحها من غير حساب Claude بيشوف المنيو والرقم الأصليين، مش تعديلاتك هنا.</p>' : ''}<div class="cols" style="margin-top:0"><section class="box"><h2>التواصل والدفع</h2>${set('whatsapp', s.whatsapp, 'رقم واتساب اللي الأوردرات تيجي عليه', 'type="tel" inputmode="tel" dir="ltr" class="rt" placeholder="01xxxxxxxxx"')}<div class="two">${set('instapay', s.instapay, 'إنستاباي', 'dir="ltr" class="rt"')}${set('wallet', s.wallet, 'رقم المحفظة', 'type="tel" inputmode="tel" dir="ltr" class="rt"')}</div>${set('depositPct', s.depositPct, 'العربون، نسبة من ١٠٠')}<ul class="list"><li><span>استلام من عندك</span>${tog('settings.pickup', s.pickup, 'استلام')}</li><li><span>توصيل</span>${tog('settings.delivery', s.delivery, 'توصيل')}</li></ul></section>
  <section class="box"><h2>المواعيد والطاقة</h2><p>لما اليوم يوصل للحد ده بيتقفل لوحده في تقويم الزباين.</p><div class="two">${set('cap.cakes', s.cap.cakes, 'تورت في اليوم')}${set('cap.kg', s.cap.kg, 'كيلو نواعم في اليوم')}</div><p class="hint">الحجز قبلها بكام يوم على الأقل</p><div class="two three">${set('lead.cake', s.lead.cake, 'التورت')}${set('lead.eid', s.lead.eid, 'النواعم')}${set('lead.sweet', s.lead.sweet, 'الحلويات')}</div><label class="f"><span>أوقات التسليم، كل وقت في سطر</span><textarea data-m="settings.slots" rows="3">${esc(s.slots.join('\n'))}</textarea></label><div class="f"><span class="hint">أيام أجازة</span><div class="days-in"><input type="date" id="off-day" min="${today()}" aria-label="يوم أجازة"><button class="btn ghost" data-act="offDay">اقفليه</button></div></div>${shut.length ? `<ul class="list">${shut.map(([k]) => `<li><span>${dLong(k)}</span><button class="link" data-act="shut" data-v="${k}">افتحيه</button></li>`).join('')}</ul>` : ''}</section>
  <section class="box"><h2>نواعم العيد، سعر الكيلو</h2><ul class="list"><li><span>الحجز مفتوح للزباين</span>${tog('settings.eidOpen', s.eidOpen, 'حجز العيد')}</li></ul>${set('eidDate', s.eidDate, 'أول يوم العيد، عدليه بعد الرؤية', 'type="date"')}${rows('eid', x.eid)}</section>
  <section class="box"><h2>العلب المشكلة</h2>${rows('boxes', x.boxes, b => `${b.name} ${kilo(b.kg)}`)}<h2 class="block">الحلويات</h2>${rows('sweets', x.sweets, i => `${i.name}، ال${i.unit}`)}<div class="btns"><button class="btn ghost small" data-act="sweet">صنف جديد</button></div></section>
  <section class="box"><h2>حشوات التورت</h2><p>اقفلي الحشوة لما موسمها يخلص.</p><ul class="list">${x.fillings.map(f => `<li class="${f.on ? '' : 'off'}" data-key="${esc(f.id)}"><img src="img/f-${esc(f.id)}.webp" alt=""><span>${esc(f.name)}${f.season ? '<small>موسمية</small>' : ''}</span>${tog(`fillings.${f.id}.on`, f.on, f.name)}</li>`).join('')}</ul></section>
  <section class="box"><h2>أحجام التورت</h2><p>لو كتبتي سعر بداية هيظهر للزبون «من كذا». سيبيه فاضي لو مش عايزة تظهريه.</p><ul class="list">${x.sizes.map(z => `<li data-key="${esc(z.id)}"><span>${ar(esc(z.label))}</span>${price(`sizes.${z.id}.from`, z.from, z.label)}</li>`).join('')}</ul></section></div>`;
}

/* ---------- فورم صغير ---------- */
// fields: [المفتاح، الاسم، النوع، القيمة، اختيارات]
function form(from, title, fields, done, kill) { F = { from, title, fields, done, kill, err: '', v: Object.fromEntries(fields.map(f => [f[0], f[3] ?? ''])) }; drawForm(); }
function drawForm() {
  openPanel(modal, `<header><h2>${F.title}</h2>${close}</header><div class="scroll" data-key="${F.title}">${F.fields.map(([k, label, type, , opts]) => type === 'seg' ? `<div class="f"><span class="hint">${label}</span><div class="slots">${opts.map(o => `<button data-act="pickF" data-k="${k}" data-v="${esc(o)}" aria-pressed="${F.v[k] === o}">${esc(o)}</button>`).join('')}</div></div>` : `<label class="f"><span>${label}</span><input data-f="${k}" value="${esc(F.v[k])}" ${type === 'num' ? 'inputmode="decimal"' : type === 'date' ? 'type="date"' : 'maxlength="80"'}></label>`).join('')}${F.err ? `<p class="err">${F.err}</p>` : ''}${F.kill ? '<button class="link danger" data-act="killF">امسحيه</button>' : ''}</div><footer><button class="btn wide" data-act="doneF">احفظي</button></footer>`);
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

/* ---------- العرض ---------- */
const note = () => store.demo ? `<div class="note" data-key="demo"><span>${V.tab === 'menu' ? 'المنيو دي بتاعتك فعلًا، وأي تعديل فيها بيتحفظ. التجريبي في الأقسام التانية بس.' : 'دي بيانات تجريبية للعرض بس، ومش بتتسجل.'}</span><button class="btn small" data-act="real">ارجعي لبياناتك</button></div>`
  : store.error ? `<div class="note bad" data-key="err">${esc(store.error)}</div>` : store.mode === 'local' ? `<div class="note" data-key="local">${V.tab === 'menu' ? 'نسخة تجربة: تعديلاتك هنا بتظهر على الجهاز ده بس، مش عند الزباين.' : 'نسخة تجربة: البيانات متسجلة على الجهاز ده بس.'}</div>` : '';
export function render() {
  if (root.hidden) return;
  const top = `<header class="a-top"><img src="img/logo.svg" alt="" width="36" height="46"><b>${store.admin ? TABS[V.tab] : 'لوحة الإدارة'}</b><button data-act="leave">صفحة الزباين</button></header>`;
  let body = '';
  if (store.mode === 'boot' || (store.admin && !store.loaded)) body = store.error ? note() : '<p class="hint f">بنفتح بياناتك</p><div class="wait"></div><div class="wait"></div><div class="wait"></div>';
  else if (!store.admin) return morph(root, `${top}<div class="a-body"><div class="empty"><img src="img/hero-cake.webp" alt="" width="608" height="560"><h2>اللوحة دي لصاحبة المطبخ</h2><p>لو انتي صاحبتها، ادخلي بالحساب اللي معاه صلاحية التعديل.</p><button class="btn" data-act="leave">افتح صفحة الطلبات</button></div></div>`);
  else body = note() + { orders: ordersHtml, money: moneyHtml, season: seasonHtml, menu: menuHtml }[V.tab]();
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
const newRecipe = () => ({ id: '', name: '', for: '', makes: 1, extra: '', lines: [{ ing: '', q: '' }] });

const acts = {
  tab: v => { location.hash = v; root.querySelector('.a-body').scrollTop = 0; }, leave: () => { desk.close(); leave(); }, filter: v => { V.filter = v; render(); },
  close: () => { if (modal.open) modal.close(); else desk.close(); },
  shut: async v => {
    if (store.demo && V.tab === 'orders') { store.demo.shut = { ...store.demo.shut, [v]: !isShut(v) }; toast(isShut(v) ? 'اليوم اتقفل في العرض التجريبي' : 'اليوم اتفتح'); return render(); }
    const c = !store.days[v]?.closed; try { await setDay(v, { closed: c }); toast(c ? 'اليوم اتقفل في صفحة الزباين' : 'اليوم اتفتح'); } catch { toast('ما اتحفظش، جربي تاني'); } },
  offDay: () => { const v = $('#off-day').value; if (!v) return toast('اختاري اليوم الأول'); if (!store.days[v]?.closed) acts.shut(v); },
  demo: async () => { const x = await import('./demo.js'); setDemo(x.demo(m())); }, real: () => setDemo(null),
  order: v => show('order', v), add: () => show('add'), paste: () => { V.paste = ''; V.pasteErr = ''; show('paste'); }, write: () => { D = blankOrder(); show('edit'); },
  edit: v => { D = structuredClone(orderOf(v)); show('edit', v); }, price: v => { D = structuredClone(orderOf(v)); show('price', v); },
  pay: v => payForm(v), hand: v => { if (bill(orderOf(v)).left > 0) payForm(v, true); else status(v, 'done', 'اتسلم، بالهنا والشفا'); },
  ready: v => status(v, 'ready', 'بقى جاهز، ابعتيله رسالة'), revive: v => status(v, 'confirmed', 'رجع متأكد'),
  cancel: async v => { if (await ask('تلغي الأوردر؟', 'هيخرج من شغل اليوم وتفضل بياناته في الملغي.', 'الغيه')) status(v, 'cancelled', 'اتلغى'); },
  kill: async v => { if (await ask('تمسحي الأوردر؟', 'هيتمسح من الحسابات ومش هيرجع تاني.', 'امسحيه')) { V.desk = null; desk.close(); try { await del('orders', v); toast('اتمسح'); } catch { toast('ما اتمسحش، جربي تاني'); } } },
  unpay: async v => { const o = orderOf(V.desk.id); if (await ask('تمسحي الدفعة؟', `${egp(o.paid[v].amt)} هتتشال من حساب الأوردر.`, 'امسحيها')) save('orders', o.id, { ...o, paid: o.paid.filter((_, i) => i !== +v) }, 'اتمسحت'); },
  how: v => { D.how = v; drawDesk(); }, itemDrop: v => { D.items.splice(+v, 1); drawDesk(); }, itemDeco: (v, b) => { const i = D.items[b.dataset.k]; i.deco = i.deco.includes(v) ? i.deco.filter(x => x !== v) : [...i.deco, v]; drawDesk(); },
  saveOrder: async () => {
    D.err = !D.name.trim() ? 'اكتبي اسم الزبون' : !/^\d{4}-\d\d-\d\d$/.test(D.date) ? 'اختاري اليوم' : !D.items.length ? 'ضيفي صنف واحد على الأقل' : ''; if (D.err) return drawDesk();
    const { err, ...o } = D, id = o.id || newId(), l = loadOf(store.list('orders'), o.date, id), cap = m().settings.cap, mine = loadOf([{ ...o, id: '_' }], o.date);
    if (l.cakes + mine.cakes > cap.cakes && mine.cakes || l.kg + mine.kg > cap.kg && mine.kg) { if (!await ask('اليوم ده زحمة', `عليكي فيه ${num(l.cakes)} تورت و${kgs(l.kg)} من قبل الأوردر ده.`, 'سجليه برضه')) return; }
    if (await save('orders', id, o)) show('order', id);
  },
  savePrice: async () => { const o = { ...D }; if (o.status === 'new') o.status = 'priced'; await save('orders', o.id, o, 'السعر اتحفظ'); show('order', o.id); },
  readPaste: async () => {
    const o = fromText($('#paste').value, m()); if (!o) { V.paste = $('#paste').value; V.pasteErr = 'الرسالة دي مش بشكل أوردر من الصفحة. انسخيها كلها من أول سطر، أو اكتبيه بإيدك.'; return drawDesk(); }
    const twin = store.list('orders').find(x => x.code === o.code && x.name === o.name); if (twin) { toast('الأوردر ده متسجل قبل كده'); return show('order', twin.id); }
    const f = { ...blankOrder(), ...o, src: 'wa', items: o.items.map(i => ({ ...i, price: i.price ?? lineOf(m(), i).price })) };
    if (!f.name || !o.date) { D = f; D.err = 'كملي البيانات الناقصة'; return show('edit'); }
    const id = newId(); if (await save('orders', id, f, 'الأوردر اتسجل')) show('order', id);
  },
  mon: v => { V.month = v; render(); }, only: v => { V.only = !!v; render(); },
  expense: v => { const e = v ? d().expenses[v] : {}; form(['expense', v], v ? 'تعديل مصروف' : 'مصروف جديد', [['amt', 'المبلغ', 'num', e.amt], ['cat', 'النوع', 'seg', e.cat ?? CATS[0], CATS], ['name', 'إيه هو؟ مش لازم', 'text', e.name], ['date', 'اليوم', 'date', e.date ?? today()]], async x => { const amt = toNum(x.amt); if (!need(amt > 0, 'اكتبي المبلغ بالأرقام')) return; modal.close(); await save('expenses', v || newId(), { ...x, amt, date: x.date || today() }); }, v && (() => del('expenses', v))); },
  fixed: v => { const e = v ? d().fixed[v] : {}; form(['fixed', v], v ? 'تعديل مصروف ثابت' : 'مصروف ثابت', [['name', 'اسمه، زي إيجار الشقة', 'text', e.name], ['amt', 'كام في الشهر', 'num', e.amt]], async x => { const amt = toNum(x.amt); if (!need(x.name.trim() && amt > 0, 'اكتبي الاسم والمبلغ')) return; modal.close(); await save('fixed', v || newId(), { name: x.name.trim(), amt }); }, v && (() => del('fixed', v))); },
  ing: v => { const e = v ? d().ingredients[v] : {}; form(['ing', v], v ? 'تعديل خامة' : 'خامة جديدة', [['name', 'الاسم', 'text', e.name], ['unit', 'بتتشتري بـ', 'seg', e.unit ?? 'كيلو', ['كيلو', 'لتر', 'قطعة']], ['price', 'سعرها', 'num', e.price]], async x => { const p = toNum(x.price); if (!need(x.name.trim() && p != null, 'اكتبي الاسم والسعر')) return; modal.close(); await save('ingredients', v || newId(), { name: x.name.trim(), unit: x.unit, price: p }); if (V.desk?.t === 'recipe') drawDesk(); }, v && (() => del('ingredients', v))); },
  sweet: () => form(['sweet'], 'صنف جديد', [['name', 'الاسم', 'text', ''], ['price', 'السعر، أو سيبيه فاضي', 'num', ''], ['unit', 'بيتباع بـ', 'seg', 'قطعة', ['قطعة', 'علبة', 'صينية', 'طبق']]], async x => { if (!need(x.name.trim(), 'اكتبي الاسم')) return; modal.close(); await menuSet(y => y.sweets.push({ id: newId(), name: x.name.trim(), price: toNum(x.price), unit: x.unit, on: true })); }),
  recipe: v => { D = v ? structuredClone({ ...newRecipe(), ...d().recipes[v], id: v }) : newRecipe(); show('recipe', v); }, lineAdd: () => { D.lines.push({ ing: '', q: '' }); drawDesk(); }, lineDrop: v => { D.lines.splice(+v, 1); drawDesk(); },
  saveRecipe: async () => { D.err = !D.for ? 'اختاري الصنف' : !D.lines.some(l => l.ing && toNum(l.q)) ? 'اكتبي مقدار واحد على الأقل' : ''; if (D.err) return drawDesk(); const id = D.id || Object.entries(d().recipes).find(([, r]) => r.for === D.for)?.[0] || newId(); const ok = await save('recipes', id, { name: D.name, for: D.for, makes: toNum(D.makes) || 1, extra: toNum(D.extra) || 0, lines: D.lines.filter(l => l.ing && toNum(l.q)).map(l => ({ ing: l.ing, q: toNum(l.q) })) }); if (ok) desk.close(); },
  killRecipe: async () => { if (await ask('تمسحي الوصفة؟', 'تكلفة الصنف ده مش هتتحسب بعدها.', 'امسحيها')) { const id = D.id; desk.close(); await del('recipes', id); toast('اتمسحت'); } },
  copyShop: () => { const x = books.season(m(), d(), V.only), s = books.shopping(d(), x.kinds); copy(`مشتريات الكحك (${kgs(x.kg)}):\n` + s.rows.filter(r => !r.done).map(r => `- ${r.name}: ${amount(r.left, r.unit)}`).join('\n')); },
  pickF: (v, b) => { F.v[b.dataset.k] = v; drawForm(); }, doneF: () => { F.err = ''; F.done(F.v); }, killF: async () => { const k = F.kill; modal.close(); try { await k(); toast('اتمسح'); } catch { toast('ما اتمسحش، جربي تاني'); } },
};

const reopen = { pay: v => payForm(v), hand: v => payForm(v, true), expense: acts.expense, fixed: acts.fixed, ing: acts.ing, sweet: acts.sweet };

const NUMS = /(price|kg|\.n|fee|off)$/;
const read = (k, s) => { const n = toNum(s); return n == null ? (/price/.test(k) ? null : 0) : /\.kg$/.test(k) && n >= 100 ? n / 1000 : n; }; // ١٢٥ في خانة الكيلو يعني ١٢٥ جرام
export function listen(o) {
  leave = o.leave; clicks(root, acts); clicks(desk, acts); clicks(modal, acts);
  desk.addEventListener('close', () => { V.desk = null; }); modal.addEventListener('close', () => { F = null; });
  document.addEventListener('input', e => {
    const t = e.target, s = t.dataset;
    if (s.f && F) F.v[s.f] = t.value;
    if (s.in === 'q') { V.q = t.value; render(); }
    if (s.in === 'paste') V.paste = t.value;
    if (s.d && D && t.nodeName !== 'SELECT') { setPath(D, s.d, NUMS.test(s.d) ? read(s.d, t.value) : t.value); if (NUMS.test(s.d) || V.desk?.t === 'recipe') drawDesk(); }
  });
  document.addEventListener('change', async e => {
    const t = e.target, s = t.dataset, v = t.type === 'checkbox' ? t.checked : t.value;
    if (s.d === 'add' && v) { const [k, id] = v.split(':'); D.items.push(k === 'cake' ? { ...structuredClone(NEW_CAKE), size: id, filling: '', deco: [] } : k === 'eid' ? { k, id, kg: 1, price: byId(m().eid, id)?.price ?? null } : k === 'other' ? { k, name: '', n: 1, price: null } : { k, id, n: 1, price: byId(k === 'box' ? m().boxes : m().sweets, id)?.price ?? null }); t.value = ''; drawDesk(); }
    else if (s.d && D && t.nodeName === 'SELECT') { setPath(D, s.d, v); if (s.d === 'for') D.name = t.selectedOptions[0].textContent; drawDesk(); }
    else if (s.d && D && /items\.\d+\.(kg|n)$/.test(s.d)) { const i = D.items[s.d.split('.')[1]]; i.price = lineOf(m(), { ...i, price: null }).price ?? i.price; drawDesk(); } // تغيير الكمية بيرجع لسعر المنيو
    else if (s.m) await menuSet(x => setPath(x, s.m, t.type === 'checkbox' ? v : s.m === 'settings.slots' ? v.split('\n').map(l => l.trim()).filter(Boolean) : /price|from|cap|lead|depositPct/.test(s.m) ? (toNum(v) ?? (/price|from/.test(s.m) ? null : 0)) : en(v).trim())) , toast('اتحفظ');
    else if (s.ing) save('ingredients', s.ing, { ...d().ingredients[s.ing], price: toNum(v) });
    else if (s.got) save('bought', s.got, { q: v ? +s.q : 0 }, '');
  });
}

// تصدير الصفحة ياخد كل الأوردرات مش اللي ظاهر بس
export function exportRows(x) { if (V.tab === 'orders' && store.admin) x.setRows('#orders', store.list('orders').sort((a, b) => a.date < b.date ? -1 : 1).map(o => { const b = bill(o); return { 'رقم': o.code, 'الاسم': o.name, 'الموبايل': o.phone, 'اليوم': o.date, 'الوقت': o.slot, 'الطلب': brief(o), 'الحالة': ST[o.status], 'الإجمالي': b.total, 'المدفوع': b.paid, 'الباقي': b.left }; })); }
