// نقطة البداية: صفحة الزباين تظهر على طول، والمجسمات ولوحة الإدارة بيتحملوا بعدها.
import { store, connect, openDesk } from './store.js';
import { $, toast } from './ui.js';
import * as shop from './shop.js';

const ADMIN = ['orders', 'money', 'season', 'menu'];
let stage = null, admin = null, kept = {};

async function loadStage() {
  try {
    await Promise.race([document.fonts.load('700 40px Marhey', 'كل'), new Promise(r => setTimeout(r, 2500))]);
    const { Stage } = await import('./stage.js');
    stage = new Stage($('#scene')); stage.pause($('#shop').hidden); shop.setStage(stage); admin?.setStage(stage);
  } catch (e) { console.warn('stage', e); $('#scene').hidden = true; } // من غير WebGL الصورة الثابتة بتكفي
}

async function route() {
  const name = location.hash.slice(1), on = ADMIN.includes(name); if (on) openDesk();
  if (on && !admin) {
    try { admin = await import('./admin.js'); } catch { return toast('اللوحة ما فتحتش، اتأكدي من النت وجربي تاني'); }
    admin.listen({ leave: () => { location.hash = 'cake'; } }); admin.restore(kept.admin); admin.setStage(stage);
  }
  $('#shop').hidden = on; $('#admin').hidden = !on; stage?.pause(on);
  if (on) { document.body.dataset.world = 'cake'; admin.open(name); } else shop.route(name);
}

function start(data) {
  if (!window.claude?.use) $('claude-share').remove(); // زرار المشاركة بتاع Claude ملوش لازمة على موقع عادي
  kept = data ?? {}; if (kept.shop) Object.assign(shop.S, kept.shop, { order: null });
  shop.listen(); shop.render(); route(); connect(); loadStage();
  addEventListener('hashchange', route);
  store.on(() => { $('#own').hidden = !store.admin; if ($('#admin').hidden) shop.render(); else admin?.render(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-act=admin]')) location.hash = 'orders'; });
  addEventListener('claude:export', e => admin?.exportRows(e.detail));
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ shop: { ...shop.S, order: null }, admin: admin?.keep() }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
