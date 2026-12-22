// رسايل الواتساب. رسالة الأوردر بتتكتب هنا وبتتقري هنا تاني لما تتلصق في لوحة الإدارة.
import { byId, ar, en, num, egp, kilo, toNum, dLong, dWd, sizeOf, cakeLines, lineOf, totals, COLORS, COVERS, DECOS } from './menu.js';

const line = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const same = s => en(line(s)).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const dmy = d => { const [y, m, n] = d.split('-').map(Number); return ar(`${n}/${m}/${y}`); };

export function phoneOf(s) { // 010… و ‎+2010… و 002010… كلهم لنفس الشكل
  let d = en(s).replace(/\D/g, '').replace(/^00/, ''); if (/^01\d{9}$/.test(d)) d = '2' + d; return d;
}
export const phoneOk = s => /^201[0125]\d{8}$/.test(phoneOf(s)) || /^(?!20)[1-9]\d{8,14}$/.test(phoneOf(s));
export const waLink = (phone, text) => `https://wa.me/${phoneOf(phone)}?text=${encodeURIComponent(text)}`;

export function toText(o, m) {
  const L = ["*أوردر جديد: Sohila's Kitchen*", `رقم الأوردر: ${ar(o.code)}`];
  for (const i of o.items.filter(i => i.k === 'cake')) L.push('', `*${lineOf(m, i).name}*`, ...cakeLines(m, i).map(([k, v]) => `${k}: ${line(v)}`));
  const rest = o.items.filter(i => i.k !== 'cake');
  if (rest.length) L.push('', '*الأصناف*', ...rest.map(i => { const l = lineOf(m, i); return `- ${line(l.name)}: ${i.k === 'eid' ? l.qty : `${num(i.n ?? 1)}${i.k === 'sweet' ? ' ' + (byId(m.sweets, i.id)?.unit ?? '') : ''}`}`; }));
  L.push('', `اليوم: ${dWd(o.date)} ${dmy(o.date)}`);
  if (o.slot) L.push(`الوقت: ${ar(o.slot)}`);
  L.push(`الاستلام: ${o.how === 'delivery' ? 'توصيل' : 'من عندكم'}`);
  if (o.how === 'delivery') L.push(`العنوان: ${line(o.addr)}`);
  L.push(`الاسم: ${line(o.name)}`, `الموبايل: ${en(o.phone)}`);
  if (o.note) L.push(`ملاحظات الأوردر: ${line(o.note)}`);
  const t = totals(m, o.items);
  if (t.known) L.push(`المبلغ: ${egp(t.known)}${t.open ? ' غير اللي سعره هيتأكد' : ''}`);
  if (o.hasPhoto) L.push('معايا صورة للشكل المطلوب وهبعتها هنا.');
  return L.join('\n');
}

const PART = { 'نص': .5, 'ربع': .25, 'تمن': .125 };
const kiloIn = s => { // ١٢٥ جرام، ربع كيلو، كيلو ونص، ٢ كيلو و٧٥٠ جرام، كيلو إلا ربع
  const t = en(s).replace(/\u064f/g, '').replace(/نصف/g, 'نص').replace(/ثمن/g, 'تمن').replace(/(\d+)\/(\d+)/g, (_, a, b) => a / b), g = /([\d.]+)\s*(?:جرام|غرام|جم)/.exec(t), head = g ? t.slice(0, g.index) : t;
  const part = /(نص|ربع|تمن)/.exec(head)?.[1], less = /[إا]لا/.test(head), n = parseFloat(head), whole = Number.isFinite(n) ? (n >= 100 ? n / 1000 : n) : /كيلو/.test(head.replace(/(نص|ربع|تمن)\s*كيلو/, '')) ? 1 : 0;
  return whole + (part ? PART[part] * (less ? -1 : 1) : 0) + (g ? g[1] / 1000 : 0);
};

// بيرجع أوردر من نص الرسالة، أو null لو مفيش فيها أوردر
export function fromText(text, m) {
  const o = { items: [], how: 'pickup' }; let cake = null, list = false, seen = 0;
  const boxes = m.boxes.map(b => [same(`${b.name} ${kilo(b.kg)}`), b]);
  for (const raw of String(text).split(/\r?\n/)) {
    const l = line(raw.replace(/^[\s>*•\-\u200e\u200f]+|[\s*]+$/g, '')); if (!l) continue;
    const c = /^تورت[ةه] (.+)$/.exec(l);
    if (c && !l.includes(':')) { const z = m.sizes.find(s => same(s.label) === same(c[1])); cake = { k: 'cake', size: z?.id ?? 's6', filling: '', opt: '', cover: 'cream', color: 'white', accent: 'pink', deco: [], text: '', note: '', price: null }; o.items.push(cake); list = false; seen++; continue; }
    if (/^الأصناف$/.test(l)) { cake = null; list = true; continue; }
    const at = l.indexOf(':'); if (at < 0) continue;
    const k = line(l.slice(0, at)), v = line(l.slice(at + 1)); if (!v) continue;
    if (cake && k === 'الحشوة') { const f = [...m.fillings].sort((a, b) => b.name.length - a.name.length).find(f => same(v).startsWith(same(f.name))); if (f) { cake.filling = f.id; cake.opt = line(v.slice(f.name.length)); } else cake.note = line(`حشوة ${v}. ${cake.note}`); }
    else if (cake && k === 'التغطية') cake.cover = COVERS.find(x => same(x.name) === same(v))?.id ?? 'cream';
    else if (cake && k === 'الألوان') { const [a, b] = v.split(' مع ').map(n => COLORS.find(x => same(x.name) === same(n))?.id); cake.color = a ?? cake.color; cake.accent = b ?? cake.accent; }
    else if (cake && k === 'التزيين') cake.deco = v.split(/[،,]/).map(n => DECOS.find(x => same(x.name) === same(n))?.id).filter(Boolean);
    else if (cake && k === 'الكتابة') cake.text = v;
    else if (cake && k === 'ملاحظات') cake.note = line(`${cake.note} ${v}`);
    else if (k === 'رقم الأوردر') { o.code = en(v).replace(/\D/g, ''); seen++; }
    else if (k === 'اليوم') { const d = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(en(v)); if (d) o.date = `${d[3]}-${d[2].padStart(2, '0')}-${d[1].padStart(2, '0')}`; cake = null; list = false; }
    else if (k === 'الوقت') o.slot = m.settings.slots.find(x => same(x) === same(v)) ?? v;
    else if (k === 'الاستلام') o.how = /توصيل/.test(v) ? 'delivery' : 'pickup';
    else if (k === 'العنوان') o.addr = v;
    else if (k === 'الاسم') { o.name = v; seen++; }
    else if (k === 'الموبايل') o.phone = en(v);
    else if (k === 'ملاحظات الأوردر') o.note = v;
    else if (list) {
      const n = same(k), box = boxes.find(b => b[0] === n)?.[1], e = m.eid.find(x => same(x.name) === n), s = m.sweets.find(x => same(x.name) === n);
      if (box) o.items.push({ k: 'box', id: box.id, n: toNum(v) ?? 1 });
      else if (e) o.items.push({ k: 'eid', id: e.id, kg: kiloIn(v) || .5 });
      else if (s) o.items.push({ k: 'sweet', id: s.id, n: toNum(v) ?? 1 });
      else o.items.push({ k: 'other', name: `${k} ${v}`, n: 1, price: null });
      seen++;
    }
  }
  return seen && o.items.length ? o : null;
}

/* ---------- ردود جاهزة للزبون ---------- */
const hi = o => `أهلًا ${line(o.name).split(' ')[0] || 'بيك'}،`;
const when = o => `${dLong(o.date)}${o.slot ? `، ${ar(o.slot)}` : ''}`;
export function priceText(o, m, b) {
  const s = m.settings, pay = [s.instapay && `إنستاباي: ${s.instapay}`, s.wallet && `محفظة: ${ar(s.wallet)}`].filter(Boolean);
  return [hi(o), `ده تفصيل أوردر رقم ${ar(o.code)}:`, ...o.items.map(i => { const l = lineOf(m, i); return `- ${line(l.name)}${l.qty ? ` ${l.qty}` : ''}: ${l.price == null ? 'لسه' : egp(l.price)}`; }), ...(o.fee ? [`- توصيل: ${egp(o.fee)}`] : []), ...(o.off ? [`- خصم: ${egp(o.off)}`] : []), `الإجمالي: ${egp(b.total)}`, '', `الميعاد: ${when(o)}`, ...(b.dep ? [`لتأكيد الحجز العربون ${egp(b.dep)}.`, ...pay] : [])].join('\n');
}
export const confirmText = (o, m, b) => [hi(o), `الحجز اتأكد. أوردر رقم ${ar(o.code)} ميعاده ${when(o)}.`, `وصلنا ${egp(b.paid)}${b.left > 0 ? `، والباقي ${egp(b.left)} عند الاستلام` : ''}. شكرًا على ثقتك.`].join('\n');
export const readyText = (o, m, b) => [hi(o), o.how === 'delivery' ? `أوردر رقم ${ar(o.code)} جاهز وهيوصلك ${ar(o.slot || 'النهارده')}.` : `أوردر رقم ${ar(o.code)} جاهز ومستنيك ${ar(o.slot || 'النهارده')}.`, b.left > 0 ? `الباقي ${egp(b.left)}.` : 'الحساب خالص.'].join('\n');
