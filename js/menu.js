// المنيو والإعدادات الأساسية. كل حاجة هنا بتتغير من لوحة الإدارة من غير تعديل كود.
export const MENU = {
  sizes: [
    { id: 's1', n: 'ميني', label: 'ميني كيك', sub: 'فرد واحد', from: null },
    { id: 's2', n: '2', label: 'فردين', sub: 'فردين', from: null },
    { id: 's4', n: '4', label: '4 أفراد', sub: 'أفراد', from: null },
    { id: 's6', n: '6-8', label: '6-8 أفراد', sub: 'أفراد', from: null },
    { id: 's8', n: '8-10', label: '8-10 أفراد', sub: 'أفراد', from: null },
    { id: 's12', n: '12-15', label: '12-15 فرد', sub: 'فرد', from: null },
    { id: 's15', n: '15-18', label: '15-18 فرد', sub: 'فرد', from: null },
    { id: 's25', n: '25', label: '25 فرد', sub: 'فرد', from: null },
    { id: 's30', n: '30', label: '30 فرد', sub: 'فرد', from: null },
  ],
  fillings: [
    { id: 'caramel', name: 'كراميل', on: true },
    { id: 'lemon', name: 'ليمون', on: true },
    { id: 'krokan', name: 'كروكان', on: true, opts: ['بندق', 'لوز'] },
    { id: 'lotus', name: 'لوتس', on: true },
    { id: 'blueberry', name: 'بلوبيري', on: true },
    { id: 'pineapple', name: 'أناناس', on: true },
    { id: 'sohila', name: "Sohila's kitchen", on: true },
    { id: 'strawberry', name: 'فراولة', on: true, season: true },
    { id: 'mango', name: 'مانجا', on: false, season: true },
  ],
  eid: [
    { id: 'kahk', name: 'كحك سادة', price: 420, on: true },
    { id: 'kahkMalban', name: 'كحك ملبن', price: 400, on: true },
    { id: 'kahkFostoq', name: 'كحك فستق', price: 910, on: true },
    { id: 'gawGamal', name: 'جواهر عين جمل', price: 700, on: true },
    { id: 'gawFostoq', name: 'جواهر فستق', price: 1200, on: true },
    { id: 'petitfour', name: 'بتيفور', price: 500, on: true },
    { id: 'milka', name: 'بسكويت ميلكا', price: 480, on: true },
    { id: 'sableJam', name: 'سابليه مربى', price: 500, on: true },
    { id: 'sableNutella', name: 'سابليه نوتيلا', price: 550, on: true },
    { id: 'neshader', name: 'بسكويت نشادر', price: 350, on: true },
    { id: 'ghorayeba', name: 'غريبة', price: 450, on: true },
    { id: 'ghorayebaNuts', name: 'غريبة مكسرات', price: 550, on: true },
    { id: 'coffee', name: 'بسكويت قهوة', price: 480, on: true },
  ],
  boxes: [
    { id: 'box1', name: 'علبة مشكلة', kg: 1, price: 470, on: true, has: ['kahk', 'biscuit', 'petitfour', 'ghorayebaNuts', 'sableJam'] },
    { id: 'box15', name: 'علبة مشكلة', kg: 1.5, price: 700, on: true, has: ['kahk', 'biscuit', 'petitfour', 'ghorayebaNuts', 'sableJam', 'kahkMalban'] },
    { id: 'special', name: 'علبة مشكلة سبيشيال', kg: 1.5, price: 850, on: true, has: ['kahk', 'kahkMalban', 'gawFostoq', 'gawGamal', 'neshader', 'coffee', 'milka', 'ghorayebaNuts', 'petitfour', 'sableJam', 'sableNutella'] },
  ],
  sweets: [
    { id: 'cinnamon', name: 'سينابون', price: null, unit: 'قطعة', on: true },
    { id: 'tiramisu', name: 'تيراميسو', price: null, unit: 'كب', on: true },
  ],
  settings: {
    lead: { cake: 7, eid: 2, sweet: 1 },
    cap: { cakes: 4, kg: 25 },
    depositPct: 50,
    whatsapp: '01030711294', // رقم مؤقت للتجربة
    instapay: '', wallet: '',
    delivery: true, pickup: true,
    eidOpen: true, eidDate: '2027-03-09',
    slots: ['١٢ لـ ٣ العصر', '٣ لـ ٦ المغرب', '٦ لـ ٩ بالليل'],
  },
};

export const BISCUIT = { id: 'biscuit', name: 'بسكويت' }; // بيتحط في العلب المشكلة بس

export const COVERS = [
  { id: 'cream', name: 'كريمة', hint: 'طرية وخفيفة' },
  { id: 'fondant', name: 'عجينة سكر', hint: 'ناعمة وبتشيل تفاصيل' },
];

export const COLORS = [
  { id: 'white', name: 'أبيض', hex: '#fffaf4' },
  { id: 'pink', name: 'وردي', hex: '#f9b4c4' },
  { id: 'hot', name: 'فوشيا', hex: '#f3588a' },
  { id: 'aqua', name: 'تركواز', hex: '#86d9d2' },
  { id: 'baby', name: 'لبني', hex: '#a9d3f2' },
  { id: 'lilac', name: 'لافندر', hex: '#c9b3ea' },
  { id: 'butter', name: 'أصفر', hex: '#ffd968' },
  { id: 'coral', name: 'مرجاني', hex: '#f28b7d' },
  { id: 'red', name: 'أحمر', hex: '#c02535' },
  { id: 'choco', name: 'شوكولاتة', hex: '#5a3527' },
];

// الزينة ما بقتش اختيار، الزبون بيبعت صورة الشكل. LOOK شكل المجسم في العرض بس، والأسماء دي للأوردرات القديمة
export const LOOK = ['drip', 'kisses', 'heart', 'pearls'];
export const DECOS = [
  { id: 'drip', name: 'صوص سايح' },
  { id: 'kisses', name: 'وردات كريمة' },
  { id: 'heart', name: 'قلب كبير' },
  { id: 'pearls', name: 'لولي' },
  { id: 'flowers', name: 'ورد' },
  { id: 'fruits', name: 'فواكه' },
  { id: 'candles', name: 'شمع' },
  { id: 'bow', name: 'فيونكة' },
];

export const NEW_CAKE = { k: 'cake', size: 's6', filling: 'lotus', opt: '', cover: 'cream', color: 'pink', accent: 'aqua', like: true, ask: true, text: '', note: '', price: null };

export const byId = (list, id) => list.find(x => x.id === id);

/* ---------- أرقام وتواريخ ---------- */
const nf = new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 3 });
const nf0 = new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 0 });
export const num = n => nf.format(n);
export const egp = n => nf0.format(Math.round(n)) + '\u00a0ج';
export const cash = n => Math.abs(n) < 100 ? nf.format(Math.round(n * 100) / 100) + '\u00a0ج' : egp(n); // تكلفة الكب ١٦٫٥ مش ١٧
export const ar = s => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]); // أرقام عربي جوه نص
export const en = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g, '.').replace(/٬/g, '');
export const toNum = s => { const n = parseFloat(en(s).replace(/[^\d.\-]/g, '')); return Number.isFinite(n) ? n : null; };
export const kilo = k => { // ١٢٥ جرام، ربع كيلو، نص كيلو، كيلو، كيلو وربع، ٢ كيلو ونص، ٢ كيلو و١٢٥ جرام
  const g = Math.round(k * 1000), w = Math.floor(g / 1000), r = g % 1000, part = { 250: 'ربع', 500: 'نص' }[r];
  if (!w) return part ? part + ' كيلو' : r ? num(r) + ' جرام' : num(0) + ' كيلو';
  return (w === 1 ? 'كيلو' : num(w) + ' كيلو') + (part ? ' و' + part : r ? ` و${num(r)} جرام` : '');
};
export const kgs = v => v < 1 ? num(Math.round(v * 1000)) + ' جرام' : num(Math.round(v * 100) / 100) + ' كيلو'; // لمجاميع اللوحة
// درجات النواعم: ١٢٥ جرام، ربع، نص، كيلو، وبعدها كل مرة نص كيلو
const RUNGS = [0, .125, .25, .5, 1];
export const nextKg = q => RUNGS.find(r => r > q) ?? Math.floor(q * 2) / 2 + .5;
export const prevKg = q => q > 1 ? Math.max(1, Math.ceil(q * 2) / 2 - .5) : [...RUNGS].reverse().find(r => r < q) ?? 0;

export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => iso(new Date());
export const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
export const diff = (a, b) => Math.round((day(b) - day(a)) / 864e5);
const fmt = o => new Intl.DateTimeFormat('ar-EG', o);
const fLong = fmt({ weekday: 'long', day: 'numeric', month: 'long' }), fMonth = fmt({ month: 'long', year: 'numeric' }), fWd = fmt({ weekday: 'long' }), fDay = fmt({ day: 'numeric', month: 'long' });
export const dLong = s => fLong.format(day(s)), dMonth = s => fMonth.format(day(s + (s.length === 7 ? '-01' : ''))), dWd = s => fWd.format(day(s)), dDay = s => fDay.format(day(s));
export const dRel = s => ({ '-1': 'امبارح', 0: 'النهارده', 1: 'بكرة', 2: 'بعد بكرة' }[diff(today(), s)] ?? dLong(s));

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- صور الشكل ---------- */
export const MAX_PICS = 8;
export const quote = i => i.k === 'cake' && !!i.ask && i.pics > 1; // نفس التورتة بكذا شكل، وكل صورة بسعر
export const waits = i => quote(i) && i.pick == null;             // لسه ما اختارش صورة
export const numberPics = items => { let n = 0; for (const i of items) if (i.k === 'cake') { if (i.pics) { i.at = n; n += i.pics; } else delete i.at; } return items; }; // ترقيم واحد للأوردر كله
export const picNo = (i, x) => num((i.at || 0) + x + 1);
export const picsOf = n => n === 1 ? 'صورة واحدة' : n === 2 ? 'صورتين' : `${num(n)} ${n > 10 ? 'صورة' : 'صور'}`;
const span = i => !i.at ? '' : i.pics === 1 ? ` رقم ${picNo(i, 0)}` : i.pics === 2 ? ` ${picNo(i, 0)} و${picNo(i, 1)}` : ` من ${picNo(i, 0)} لـ ${picNo(i, i.pics - 1)}`;
export const picCount = items => items.reduce((s, i) => s + (i.k === 'cake' && i.pics || 0), 0);

/* ---------- حسابات الأوردر ---------- */
export const sizeOf = (m, id) => byId(m.sizes, id) ?? m.sizes[3];
export const kgOf = (m, items) => items.reduce((s, i) => s + (i.k === 'eid' ? i.kg : i.k === 'box' ? (byId(m.boxes, i.id)?.kg ?? 0) * i.n : 0), 0);
export const cakesOf = items => items.filter(i => i.k === 'cake').length; // التورت استلام بس، من غير توصيل
export function lineOf(m, i) { // {name, qty, price}
  if (i.k === 'cake') return { name: 'تورتة ' + ar(sizeOf(m, i.size).label), qty: quote(i) && i.pick != null ? 'زي صورة ' + picNo(i, i.pick) : '', price: i.price ?? null };
  if (i.k === 'eid') { const p = byId(m.eid, i.id); return { name: p?.name ?? i.name ?? i.id, qty: kilo(i.kg), price: i.price ?? (p?.price != null ? Math.round(p.price * i.kg) : null) }; } // لأقرب جنيه
  if (i.k === 'box') { const p = byId(m.boxes, i.id); return { name: `${p?.name ?? 'علبة'} ${kilo(p?.kg ?? 1)}`, qty: '× ' + num(i.n), price: i.price ?? (p?.price != null ? p.price * i.n : null) }; }
  if (i.k === 'sweet') { const p = byId(m.sweets, i.id); return { name: p?.name ?? i.name ?? i.id, qty: `${num(i.n)} ${p?.unit ?? ''}`, price: i.price ?? (p?.price != null ? p.price * i.n : null) }; }
  return { name: i.name ?? '', qty: i.n > 1 ? '× ' + num(i.n) : '', price: i.price ?? null };
}
export function totals(m, items) {
  let known = 0, open = 0;
  for (const i of items) { const p = lineOf(m, i).price; p == null ? open++ : known += p; }
  return { known, open };
}
export const fillName = (m, i) => (byId(m.fillings, i.filling)?.name ?? '') + (i.opt ? ' ' + i.opt : '');
export const colorName = id => byId(COLORS, id)?.name ?? id;
export function cakeLines(m, i) {
  return [
    ['الحشوة', fillName(m, i) || 'لسه'],
    ['التغطية', byId(COVERS, i.cover)?.name],
    ['الألوان', i.like && i.pics ? 'زي الصورة' : `${colorName(i.color)} مع ${colorName(i.accent)}`],
    i.pics ? ['الصور', picsOf(i.pics) + span(i) + (!quote(i) ? i.pics > 1 ? ' لنفس التورتة' : '' : i.pick == null ? '، ومطلوب سعر كل صورة' : `، والاختيار صورة ${picNo(i, i.pick)}`)] : null,
    i.deco?.length ? ['التزيين', i.deco.map(d => byId(DECOS, d)?.name).filter(Boolean).join('، ')] : null,
    i.text ? ['الكتابة', i.text] : null,
    i.note ? ['ملاحظات', i.note] : null,
  ].filter(Boolean);
}
export const leadOf = (m, items) => Math.max(0, ...items.map(i => i.k === 'cake' ? m.settings.lead.cake : i.k === 'eid' || i.k === 'box' ? m.settings.lead.eid : m.settings.lead.sweet));
