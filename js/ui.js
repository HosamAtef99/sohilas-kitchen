// أدوات صغيرة مشتركة بين صفحة الزباين ولوحة الإدارة.
export const $ = (s, r = document) => r.querySelector(s);

// يحدّث الصفحة في مكانها، فالتركيز والسكرول والحركة بيفضلوا زي ما هم
export function morph(root, html) { const t = document.createElement('template'); t.innerHTML = html; kids(root, t.content); }
function kids(a, b) {
  const old = [...a.childNodes], fresh = [...b.childNodes];
  fresh.forEach((n, i) => {
    const o = old[i];
    if (!o) a.append(n);
    else if (o.nodeName !== n.nodeName || (o.dataset?.key ?? '') !== (n.dataset?.key ?? '')) o.replaceWith(n);
    else if (n.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; }
    else { const v = n.value; attrs(o, n); if (o.nodeName !== 'TEXTAREA') kids(o, n); fields(o, n, v); }
  });
  old.slice(fresh.length).forEach(n => n.remove());
}
function attrs(o, n) {
  for (const { name } of [...o.attributes]) if (!n.hasAttribute(name) && !(name === 'open' && o.nodeName === 'DETAILS')) o.removeAttribute(name);
  for (const { name, value } of n.attributes) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
}
function fields(o, n, v) {
  if (o === document.activeElement && o.type !== 'checkbox' || o.type === 'file') return;
  if (o.type === 'checkbox') o.checked = n.checked;
  else if (/^(INPUT|TEXTAREA|SELECT)$/.test(o.nodeName) && o.value !== v) o.value = v;
}

let timer;
export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), 2600); }

// data-act على أي زرار بينادي الدالة اللي بنفس الاسم
export function clicks(root, acts) {
  root.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled && acts[b.dataset.act]) acts[b.dataset.act](b.dataset.v, b, e); });
  root.addEventListener('keydown', e => { // الأسهم بتتنقل بين الاختيارات
    const r = e.target.closest?.('[role=radio]'), step = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key];
    if (!r || !step) return;
    const all = [...r.parentElement.querySelectorAll('[role=radio]:not(:disabled)')], next = all[(all.indexOf(r) + step + all.length) % all.length];
    e.preventDefault(); next.focus(); next.click();
  });
}

export async function copy(text) { try { await navigator.clipboard.writeText(text); toast('اتنسخت الرسالة'); } catch { toast('النسخ مش متاح هنا، حدد النص وانسخه'); } }

export function openPanel(d, html) { morph(d, html); if (!d.open) d.showModal(); }
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d && d.classList.contains('small')) d.close(); });

// سؤال تأكيد جوه الصفحة
export function ask(title, text, yes, no = 'رجوع') {
  const d = $('#modal');
  return new Promise(done => {
    openPanel(d, `<header><h2>${title}</h2></header><div class="scroll"><p>${text}</p></div><footer><button class="btn wide" data-yes>${yes}</button><button class="btn ghost" data-no>${no}</button></footer>`);
    let ok = false;
    $('[data-yes]', d).onclick = () => { ok = true; d.close(); }; $('[data-no]', d).onclick = () => d.close();
    d.addEventListener('close', () => { $('[data-yes]', d).onclick = $('[data-no]', d).onclick = null; done(ok); }, { once: true });
  });
}

/* ---------- صور الشكل ---------- */
// تصغير الصورة قبل ما تتحفظ أو تتبعت
export async function shrink(file, max = 1280) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .82);
  } finally { URL.revokeObjectURL(url); }
}
export const blobOf = url => new Blob([Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0))], { type: 'image/jpeg' });

// رقم على كل صورة، عشان «صورة ٣» عند الزبون تبقى هي هي «صورة ٣» عند المطبخ
export async function stamp(url, no, name) {
  const im = new Image(); im.src = url; await im.decode();
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = im.width; c.height = im.height; x.drawImage(im, 0, 0);
  if (no) {
    const s = Math.max(30, Math.min(c.width, c.height) * .085), pad = s * .5, t = 'صورة ' + no; x.direction = 'rtl'; x.font = `700 ${s}px Marhey, "Segoe UI", Tahoma, sans-serif`;
    const w = x.measureText(t).width + pad * 2, h = s * 1.75, r = c.width - pad; x.fillStyle = '#d62e68'; x.beginPath(); x.roundRect(r - w, pad, w, h, h / 2); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, r - w / 2, pad + h * .54);
  }
  return new File([await new Promise(r => c.toBlob(r, 'image/jpeg', .86))], name, { type: 'image/jpeg' });
}

// الصور بتستنى على جهاز الزبون، عشان الموبايل ساعات بيقفل الصفحة وهو بيختار من المعرض أو بيبعت على واتساب
const vault = (mode, f) => new Promise((ok, no) => {
  const q = indexedDB.open('sohila', 1); q.onupgradeneeded = () => q.result.createObjectStore('pics'); q.onerror = () => no(q.error);
  q.onsuccess = () => { const t = q.result.transaction('pics', mode), r = f(t.objectStore('pics')); t.oncomplete = () => { q.result.close(); ok(r.result); }; t.onerror = t.onabort = () => { q.result.close(); no(t.error); }; };
});
export const savePics = async x => { try { await vault('readwrite', s => s.put(x, 'now')); } catch { /* من غيرها الصور بتفضل في الذاكرة لحد ما الصفحة تتقفل */ } };
export const loadPics = async () => { try { return await vault('readonly', s => s.get('now')) ?? {}; } catch { return {}; } };
