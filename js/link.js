// الأوردر كله جوه اللينك: الزبون بيبعته في رسالة الواتساب، والمطبخ يدوس عليه يفتح في اللوحة على طول من غير سيرفر.
// حروف وأرقام إنجليزي بس، عشان واتساب ما يقطعش اللينك ولا يغير شكله.
import { byId, en, iso, day, COVERS, COLORS, MAX_PICS, numberPics } from './menu.js';

const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', F = '\x1f', R = '\x1e';

function bytes(s) { // الحرف العربي بـ byte واحد، فاللينك بيفضل قصير
  const out = [];
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (c === 10 || c === 30 || c === 31 || (c > 31 && c < 127)) out.push(c);
    else if (c >= 0x600 && c < 0x680) out.push(c - 0x600 + 128);
    else if (c > 127) out.push(1, c >> 16, c >> 8 & 255, c & 255);
  }
  return out;
}
function text(b) {
  let s = '';
  for (let i = 0; i < b.length; i++) {
    if (b[i] !== 1) { s += String.fromCharCode(b[i] > 127 ? b[i] - 128 + 0x600 : b[i]); continue; }
    const c = (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3]; i += 3; if (c > 0 && c <= 0x10ffff) s += String.fromCodePoint(c);
  }
  return s;
}
const check = b => b.reduce((h, x) => (h * 31 + x) % 65521, 7); // لو اللينك اتقطع منه حتة بيبان
const pack = b => { let n = 1n, s = ''; for (const x of b) n = n * 256n + BigInt(x); while (n) { s = ABC[Number(n % 62n)] + s; n /= 62n; } return s; };
function unpack(s) {
  let n = 0n; for (const c of s) { const i = ABC.indexOf(c); if (i < 0) return null; n = n * 62n + BigInt(i); }
  const b = []; while (n > 1n) { b.push(Number(n % 256n)); n /= 256n; } return n === 1n ? b.reverse() : null;
}
const tidy = s => String(s ?? '').replace(/[\x00-\x09\x0b-\x1f]/g, ' ').trim();

export function orderCode(o) {
  const head = ['1', o.code, tidy(o.name), en(o.phone).replace(/[^\d+]/g, ''), o.how === 'delivery' ? 'd' : '', tidy(o.addr), o.date.replace(/-/g, '').slice(2), tidy(o.slot), tidy(o.note)];
  const row = i => i.k === 'cake' ? ['c', i.size, i.filling, tidy(i.opt), i.cover, i.color, i.accent, (i.like ? 'l' : '') + (i.ask ? 'a' : ''), i.pics || '', tidy(i.text), tidy(i.note)]
    : i.k === 'eid' ? ['e', i.id, Math.round(i.kg * 1000)] : i.k === 'other' ? ['x', tidy(i.name), i.n ?? 1] : [i.k === 'box' ? 'b' : 's', i.id, i.n];
  const b = bytes([head, ...o.items.map(row)].map(r => r.join(F).replace(/\x1f+$/, '')).join(R)), h = check(b);
  return 'o-' + pack([...b, h >> 8, h & 255]);
}

// بيرجع أوردر، أو null لو اللينك ناقص أو متغير. كل قيمة بتتراجع على المنيو قبل ما تدخل اللوحة
export function readOrder(s, m) {
  const b = unpack(String(s).replace(/^#?o-/, '')); if (!b || b.length < 14) return null;
  const h = b.splice(-2); if (check(b) !== h[0] * 256 + h[1]) return null;
  const [head, ...rows] = text(b).split(R).map(r => r.split(F)), [v, code = '', name = '', phone = '', how = '', addr = '', d = '', slot = '', note = ''] = head;
  const date = /^\d{6}$/.test(d) ? `20${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4)}` : ''; if (v !== '1' || !date || iso(day(date)) !== date) return null;
  const items = [], whole = (x, max) => { const n = Math.round(+x); return n >= 1 && n <= max ? n : 0; };
  for (const [k, id = '', ...x] of rows) {
    if (k === 'c') { const pics = whole(x[6], MAX_PICS); items.push({ k: 'cake', size: byId(m.sizes, id) ? id : 's6', filling: byId(m.fillings, x[0]) ? x[0] : '', opt: (x[1] ?? '').slice(0, 30), cover: byId(COVERS, x[2]) ? x[2] : 'cream', color: byId(COLORS, x[3]) ? x[3] : 'white', accent: byId(COLORS, x[4]) ? x[4] : 'pink', like: /l/.test(x[5]), ask: /a/.test(x[5]), pics, text: (x[7] ?? '').slice(0, 40), note: (x[8] ?? '').slice(0, 400), price: null }); }
    else if (k === 'e' && byId(m.eid, id)) { const g = whole(x[0], 5e5); if (g) items.push({ k: 'eid', id, kg: g / 1000 }); }
    else if ((k === 'b' && byId(m.boxes, id)) || (k === 's' && byId(m.sweets, id))) { const n = whole(x[0], 999); if (n) items.push({ k: k === 'b' ? 'box' : 'sweet', id, n }); }
    else if (id) items.push({ k: 'other', name: id.slice(0, 80), n: whole(x[0], 999) || 1, price: null });
  }
  if (!items.length) return null;
  const cake = items.some(i => i.k === 'cake'), go = how === 'd' && !cake;
  return { code: code.replace(/\D/g, '').slice(0, 8), name: name.slice(0, 60), phone: phone.replace(/[^\d+]/g, '').slice(0, 20), how: go ? 'delivery' : 'pickup', addr: go ? addr.slice(0, 200) : '', date, slot: slot.slice(0, 40), note: note.slice(0, 400), items: numberPics(items) };
}
