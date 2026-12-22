// التخزين: قاعدة بيانات الصفحة لو متاحة، وإلا جهاز المستخدم نفسه.
// صفحة الزباين بتقرا المنيو والأيام المقفولة بس؛ الأوردرات والحسابات للإدارة.
import { MENU, kgOf, cakesOf } from './menu.js';

const KEY = 'sohila:v1:', mem = {};
export const local = {
  get(k, d = null) { try { const v = localStorage.getItem(KEY + k); return v == null ? (mem[k] ?? d) : JSON.parse(v); } catch { return mem[k] ?? d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; } }, // false: التخزين مقفول أو مليان، والذاكرة بتكفي للجلسة بس
};

const PRIVATE = ['orders', 'expenses', 'waste', 'fixed', 'ingredients', 'recipes', 'bought'];
const blank = () => Object.fromEntries(PRIVATE.map(c => [c, {}]));
const subs = new Set();
let db = null, frame = 0, live = blank(), days = {}, menuDoc = null;

export const store = {
  mode: 'boot',      // boot | db | local
  admin: false,      // يقدر يشوف لوحة الإدارة
  error: '', loaded: false,
  demo: null,        // بيانات تجريبية في الذاكرة بس، عمرها ما بتتحفظ
  menu: structuredClone(MENU),
  get data() { return this.demo ?? live; },
  get days() { return days; },
  list(c) { return Object.entries(this.data[c] ?? {}).map(([id, v]) => ({ ...v, id })); },
  on(f) { subs.add(f); return () => subs.delete(f); },
};
const tell = what => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => subs.forEach(f => f(what))); };
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const code = e => e?.code ?? 'unavailable';

// المنيو المحفوظة بتتركب فوق الأساسية، عشان أي صنف جديد في الكود يفضل ظاهر
// وبيتحفظ اللي اتغير بس: أي سعر أو رقم ما اتعدلش من اللوحة بيفضل ماشي مع الأساسي لو اتغير بعدين
const LISTS = ['sizes', 'fillings', 'eid', 'boxes', 'sweets'], NEST = ['lead', 'cap'];
const differ = (x, base) => Object.fromEntries(Object.entries(x).filter(([k, v]) => JSON.stringify(v ?? null) !== JSON.stringify(base[k] ?? null)));
const some = o => Object.keys(o).length > 0;
function changes(m) {
  const out = { v: 2 }, base = MENU.settings, s = differ(m.settings, base);
  for (const k of LISTS) {
    const list = m[k].map(x => { const b = MENU[k].find(y => y.id === x.id); if (!b) return x; const c = differ(x, b); return some(c) && { id: x.id, ...c }; }).filter(Boolean);
    if (list.length) out[k] = list;
  }
  for (const k of NEST) if (s[k]) s[k] = differ(m.settings[k], base[k]);
  if (some(s)) out.settings = s;
  return out;
}
function applyMenu(saved) {
  const m = structuredClone(MENU);
  if (saved) {
    for (const k of LISTS) if (Array.isArray(saved[k])) {
      const extra = saved[k].filter(x => !m[k].some(y => y.id === x.id));
      m[k] = m[k].map(x => ({ ...x, ...(saved[k].find(y => y.id === x.id) ?? {}) })).concat(extra).filter(x => !x.gone);
    }
    m.settings = { ...m.settings, ...saved.settings, lead: { ...m.settings.lead, ...saved.settings?.lead }, cap: { ...m.settings.cap, ...saved.settings?.cap } };
  }
  store.menu = m;
}

// كل لينك من واتساب بيفتح تاب جديد: بنقرا اللي متسجل على الجهاز قبل أي كتابة، عشان تاب قديم ما يمسحش أوردر جديد
const reread = () => { live = { ...blank(), ...local.get('data', {}) }; days = local.get('days', {}); };
function goLocal() { store.mode = 'local'; store.loaded = true; reread(); menuDoc = local.get('menu'); applyMenu(menuDoc); tell('all'); }
const again = () => { if (store.mode === 'local' && !window.claude?.use) { store.admin = !!local.get('desk'); goLocal(); } };
if (globalThis.addEventListener) { addEventListener('storage', e => { if (e.key?.startsWith(KEY) && !e.key.endsWith(':shop')) again(); }); addEventListener('pageshow', e => { if (e.persisted) again(); }); }
const onDevice = (k, v) => { if (!local.set(k, v)) throw new Error('storage'); };

// لو الصفحة مرفوعة على موقع عادي: اللوحة بتشتغل ببيانات الجهاز نفسه، وزرارها يظهر بس على الجهاز اللي فتح لينك اللوحة
export function openDesk() { if (window.claude?.use || store.admin) return; local.set('desk', 1); store.admin = true; navigator.storage?.persist?.().catch(() => {}); tell('all'); } // persist: المتصفح ما يمسحش البيانات لو المساحة قلت

export async function connect() {
  const use = window.claude?.use;
  if (!use) { store.admin = !!local.get('desk'); return goLocal(); }
  let user;
  try { [db, user] = await Promise.all([use('db'), use('user')]); } catch { db = null; }
  if (!db) return goLocal();
  store.mode = 'db';
  try { store.admin = !!(await user?.canEdit?.()) || !!(await user?.isOwner?.()); } catch { store.admin = false; }
  // اللوحة ما تفتحش للتعديل غير لما المنيو والأوردرات المحفوظين يوصلوا من السيرفر فعلاً، عشان نسخة قديمة ما تمسحش الجديدة
  const wait = new Set(store.admin ? ['menu', 'orders', 'days'] : []); store.loaded = !wait.size;
  const slow = setTimeout(() => { if (!store.loaded) { store.error = 'البيانات بتاخد وقت أطول من العادي. اتأكدي من النت.'; tell('all'); } }, 10000);
  const got = (k, s) => { if (s.metadata?.fromCache) return; wait.delete(k); if (!wait.size && !store.loaded) { clearTimeout(slow); store.loaded = true; store.error = ''; if (late) { late = false; syncDays(); } } };
  const fail = e => { clearTimeout(slow); store.error = code(e) === 'revoked' ? 'الاتصال بالبيانات اتقفل. افتحي الصفحة من تاني.' : 'مش قادرين نوصل للبيانات دلوقتي.'; tell('all'); };
  db.doc('config/menu').onSnapshot(s => { if (!busy['config/menu']) { menuDoc = s.exists ? s.data() : null; applyMenu(menuDoc); } got('menu', s); tell('menu'); }, fail);
  db.collection('days').onSnapshot(s => { days = merge('days', days, s.docs); got('days', s); tell('days'); }, fail);
  if (store.admin) for (const c of PRIVATE) db.collection(c).onSnapshot(s => { live[c] = merge(c, live[c], s.docs); got(c, s); tell(c); }, fail);
  else clearTimeout(slow);
  tell('all');
}

// كتابة واحدة في المرة لكل مستند، واللي لسه بيتكتب ما ترجعوش نسخة قديمة جاية من السيرفر
const queue = {}, busy = {}; let late = false;
function write(path, f) { busy[path] = (busy[path] ?? 0) + 1; return queue[path] = (queue[path] ?? Promise.resolve()).catch(() => {}).then(f).finally(() => { if (!--busy[path]) delete busy[path]; }); }
function merge(c, cur, docs) { const x = Object.fromEntries(docs.map(d => [d.id, d.data()])); for (const id of new Set([...Object.keys(cur), ...Object.keys(x)])) if (busy[`${c}/${id}`]) { if (id in cur) x[id] = cur[id]; else delete x[id]; } return x; }
const clean = v => JSON.parse(JSON.stringify(v)); // يشيل undefined
const without = (o, id) => { const { [id]: _, ...rest } = o; return rest; };

// الشاشة بتتحدث على طول، ولو الحفظ فشل بترجع زي ما كانت عشان ما يبانش متسجل وهو لأ
export async function put(c, id, v, real = false) { // real: يتسجل فعلاً حتى لو البيانات التجريبية مفتوحة
  const body = clean(without(v, 'id'));
  if (store.demo && !real) { store.demo[c] = { ...store.demo[c], [id]: body }; tell(c); return; }
  if (store.mode !== 'db') { reread(); const next = { ...live, [c]: { ...live[c], [id]: body } }; onDevice('data', next); live = next; tell(c); return c === 'orders' ? syncDays() : undefined; }
  const was = live[c][id]; live[c] = { ...live[c], [id]: body }; tell(c);
  try { await write(`${c}/${id}`, () => db.doc(`${c}/${id}`).set(body)); } catch (e) { if (live[c][id] === body) { live[c] = was ? { ...live[c], [id]: was } : without(live[c], id); tell(c); } throw e; }
  if (c === 'orders') await syncDays();
}
export async function del(c, id) {
  if (store.demo) { store.demo[c] = without(store.demo[c], id); tell(c); return; }
  if (store.mode !== 'db') { reread(); const next = { ...live, [c]: without(live[c], id) }; onDevice('data', next); live = next; tell(c); return c === 'orders' ? syncDays() : undefined; }
  const was = live[c][id]; live[c] = without(live[c], id); tell(c);
  try { await write(`${c}/${id}`, () => db.doc(`${c}/${id}`).delete()); } catch (e) { if (was && !live[c][id]) { live[c] = { ...live[c], [id]: was }; tell(c); } throw e; }
  if (c === 'orders') await syncDays();
}
export async function saveMenu(m) {
  const was = menuDoc, mine = menuDoc = clean(changes(m)); applyMenu(mine); tell('menu');
  if (store.mode !== 'db') return onDevice('menu', mine);
  try { await write('config/menu', () => db.doc('config/menu').set(mine)); } catch (e) { if (menuDoc === mine) { menuDoc = was; applyMenu(was); tell('menu'); } throw e; }
}

// الزحمة لكل يوم بأرقام بس (من غير أسماء) عشان صفحة الزباين تعرف الأيام اللي قفلت
export function loadOf(orders, date, except) {
  let cakes = 0, kg = 0, n = 0;
  for (const o of orders) if (o.date === date && o.status !== 'cancelled' && o.id !== except) { n++; cakes += cakesOf(o.items); kg += kgOf(store.menu, o.items); }
  return { cakes, kg: +kg.toFixed(3), n };
}
async function syncDays() {
  if (!store.admin && store.mode === 'db') return;
  if (!store.loaded) { late = true; return; } // الحساب يستنى لحد ما كل الأوردرات توصل
  const orders = Object.entries(live.orders).map(([id, v]) => ({ ...v, id }));
  for (const d of new Set([...orders.map(o => o.date), ...Object.keys(days)])) {
    if (!d) continue; const { cakes, kg } = loadOf(orders, d), o = days[d];
    if ((o?.cakes ?? 0) !== cakes || (o?.kg ?? 0) !== kg) try { await setDay(d, { cakes, kg }); } catch { return; } // الأوردر نفسه اتحفظ، والزحمة بتتظبط مع أول أوردر بعده
  }
}
export async function setDay(d, v) {
  if (store.mode !== 'db') days = local.get('days', {});
  const was = days[d], body = clean({ cakes: 0, kg: 0, closed: false, ...was, ...v }); days = { ...days, [d]: body }; tell('days');
  if (store.mode !== 'db') return onDevice('days', days);
  try { await write('days/' + d, () => db.doc('days/' + d).set(body)); } catch (e) { if (days[d] === body) { days = was ? { ...days, [d]: was } : without(days, d); tell('days'); } throw e; }
}

export function setDemo(v) { store.demo = v; tell('all'); }

let assets;
export async function uploadPhoto(blob) { // للإدارة بس؛ الزبون بيبعت صورته على الواتساب
  if (store.mode !== 'db' || !store.admin) return null;
  assets ??= await window.claude.use('assets').catch(() => null);
  return assets ? (await assets.upload(blob)).id : null;
}

// بيرجع true لو الأوردر اتسجل في اللوحة، وfalse لو لازم يوصل بالواتساب
export async function submitOrder(o) {
  if (!store.admin || store.mode === 'boot') return false;
  try { await put('orders', o.id, o, true); return true; } catch { return false; }
}
