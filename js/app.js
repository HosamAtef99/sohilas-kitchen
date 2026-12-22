// نقطة البداية: صفحة الزباين تظهر على طول، والمجسمات ولوحة الإدارة بيتحملوا بعدها.
import { store, connect, openDesk } from './store.js';
import { $, toast } from './ui.js';
import { readOrder } from './link.js';
import * as shop from './shop.js';

const ADMIN = ['orders', 'money', 'season', 'menu'];
let stage = null, admin = null, kept = {}, late = false; // late: لينك أوردر مستني البيانات تفتح

async function loadStage() {
  try {
    await Promise.race([document.fonts.load('700 40px Marhey', 'كل'), new Promise(r => setTimeout(r, 2500))]);
    const { Stage } = await import('./stage.js');
    stage = new Stage($('#scene')); stage.pause($('#shop').hidden); shop.setStage(stage); admin?.setStage(stage);
  } catch (e) { console.warn('stage', e); $('#scene').hidden = true; } // من غير WebGL الصورة الثابتة بتكفي
}

async function desk(tab) {
  if (!admin) {
    try { const x = await import('./admin.js'); if (!x.receive) throw Error('old admin'); admin = x; } catch { if (!window.mend?.()) toast('اللوحة ما فتحتش، اتأكدي من النت وجربي تاني'); return false; }
    admin.listen({ leave: () => { location.hash = 'cake'; } }); admin.restore(kept.admin); admin.setStage(stage);
  }
  $('#shop').hidden = true; $('#admin').hidden = false; stage?.pause(true); document.body.dataset.world = 'cake'; admin.open(tab); return true;
}
function front(name) { $('#shop').hidden = false; $('#admin').hidden = true; stage?.pause(false); shop.route(name); }

// لينك من رسالة واتساب: على جهاز المطبخ الأوردر بيتسجل ويفتح على سعره، وعند أي حد تاني بيعرض تفاصيله بس
async function parcel(code) {
  late = store.mode === 'boot' || (store.admin && !store.loaded); if (late) return;
  const o = readOrder(code, store.menu);
  if (!o) { location.replace(store.admin ? '#orders' : '#cake'); return toast(store.admin ? 'اللينك ناقص. انسخي الرسالة كلها والصقيها في «أوردر جديد»' : 'اللينك ده ناقص، افتحه من الرسالة نفسها'); }
  if (!store.admin) { front('cake'); return shop.showLink(o, () => { openDesk(); parcel(code); }); }
  if (await desk('orders')) { location.replace('#orders'); admin.receive(o); }
}

async function route() {
  const name = location.hash.slice(1);
  if (name.startsWith('o-')) return parcel(name);
  if (!ADMIN.includes(name)) return front(name);
  openDesk(); await desk(name);
}

function start(data) {
  window.started = true;
  if (!window.claude?.use) $('claude-share').remove(); // زرار المشاركة بتاع Claude ملوش لازمة على موقع عادي
  kept = data ?? {}; if (kept.shop) shop.adopt(kept.shop);
  store.on(() => { if (late) route(); $('#own').hidden = !store.admin; if ($('#admin').hidden) shop.render(); else admin?.render(); });
  shop.listen(); shop.render(); connect(); route(); shop.wake();
  setTimeout(loadStage, /^#(o-|orders|money|season|menu)/.test(location.hash) ? 1500 : 0); // اللوحة والسعر الأول، والمجسم بعدهم
  addEventListener('hashchange', route);
  document.addEventListener('click', e => { if (e.target.closest('[data-act=admin]')) location.hash = 'orders'; });
  addEventListener('claude:export', e => admin?.exportRows(e.detail));
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ shop: { ...shop.S, order: null, view: null }, admin: admin?.keep() }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
