// بيانات تجريبية لتجربة اللوحة بس: أسماء وأسعار خامات من الخيال، وأرقام بكود مش موجود (014)، وعمرها ما بتتحفظ.
import { today, plus, lineOf, iso, day } from './menu.js';

export function demo(m) {
  const t = today(), orders = {}, id = i => 'demo' + i; let n = 0;
  const cake = (size, filling, cover, color, accent, deco, text = '', price = null, opt = '') => ({ k: 'cake', size, filling, opt, cover, color, accent, deco, text, note: '', price });
  const eid = (id, kg) => ({ k: 'eid', id, kg }), box = (id, n) => ({ k: 'box', id, n }), sw = (id, n, price) => ({ k: 'sweet', id, n, price });
  const add = (name, date, status, items, paid = 0, more = {}) => {
    const i = ++n; items = items.map(x => ({ ...x, price: x.price ?? lineOf(m, x).price }));
    orders[id(i)] = { code: String(1200 + i * 7), at: t + 'T09:00:00Z', name, phone: '014000000' + String(i).padStart(2, '0'), how: i % 3 ? 'pickup' : 'delivery', addr: i % 3 ? '' : 'عنوان تجريبي', fee: i % 3 ? 0 : 40, off: 0, date, slot: m.settings.slots[i % m.settings.slots.length] ?? '', note: '', items, status, src: 'web', paid: paid ? [{ amt: paid + (status === 'done' && !(i % 3) ? 40 : 0), how: 'إنستاباي', at: plus(date, -6) }] : [], ...more };
  };
  const mon = t.slice(0, 7), back = k => { const d = plus(t, -k); return d.startsWith(mon) ? d : mon + '-01'; }, prev = (k, dd) => { const d = day(mon + '-01'); return iso(new Date(d.getFullYear(), d.getMonth() - k, dd)); };
  add('منى', t, 'ready', [cake('s6', 'lotus', 'cream', 'pink', 'aqua', ['drip', 'kisses', 'heart', 'pearls'], 'كل سنة وانتي طيبة', 750)], 375);
  add('كريم', t, 'confirmed', [sw('cinnamon', 12, 420)], 210);
  add('سارة', plus(t, 1), 'confirmed', [cake('s12', 'krokan', 'fondant', 'lilac', 'butter', ['flowers', 'bow', 'pearls'], 'مبروك الخطوبة', 1600, 'بندق')], 800);
  add('هبة', plus(t, 3), 'confirmed', [cake('s8', 'blueberry', 'cream', 'baby', 'white', ['drip', 'kisses', 'candles'], 'عقبال ١٠٠ سنة', 980), sw('tiramisu', 2, 360)], 700);
  add('ندى', plus(t, 7), 'priced', [cake('s25', 'caramel', 'fondant', 'white', 'hot', ['flowers', 'pearls', 'bow'], '', 2900)]);
  add('أحمد', plus(t, 8), 'new', [cake('s4', 'strawberry', 'cream', 'butter', 'choco', ['drip', 'fruits'], 'بحبك')]);
  add('مريم', plus(t, 9), 'new', [cake('s15', 'sohila', 'cream', 'white', 'coral', ['drip', 'fruits', 'kisses'], 'مبروك التخرج'), sw('cinnamon', 6)], 0, { hasPhoto: true });
  add('دينا', back(3), 'done', [cake('s8', 'lotus', 'cream', 'aqua', 'pink', ['kisses'], '', 950)], 950);
  add('يوسف', back(6), 'done', [cake('s6', 'lemon', 'fondant', 'baby', 'butter', ['bow'], '', 820), sw('tiramisu', 1, 180)], 1000);
  add('ليلى', back(9), 'done', [sw('cinnamon', 24, 840)], 840);
  add('عمر', back(12), 'done', [cake('s30', 'caramel', 'fondant', 'white', 'choco', ['flowers', 'pearls'], '', 3400)], 3000);
  add('فاطمة', back(15), 'done', [cake('s12', 'pineapple', 'cream', 'butter', 'white', ['kisses', 'fruits'], '', 1500)], 1500);
  add('رنا', back(7), 'done', [cake('s25', 'krokan', 'fondant', 'pink', 'white', ['flowers', 'bow'], '', 2800, 'لوز')], 2800);
  add('حسن', back(4), 'done', [cake('s12', 'strawberry', 'cream', 'white', 'red', ['fruits', 'kisses'], '', 1550)], 1550);
  add('أميرة', back(2), 'done', [cake('s4', 'caramel', 'cream', 'choco', 'butter', ['drip'], '', 620), sw('tiramisu', 3, 540)], 1160);
  for (const [k, a] of [[1, [2100, 1400, 900, 1750]], [2, [1800, 950, 1300]], [3, [1200, 1600]]]) a.forEach((p, i) => add(['سلمى', 'طارق', 'إيمان', 'نور'][i], prev(k, 5 + i * 6), 'done', [cake('s8', 'lotus', 'cream', 'pink', 'white', ['kisses'], '', p)], p));
  const e = m.settings.eidDate; // حجوزات العيد قبل أول يوم بكام يوم
  [['أم خالد', 5, 'confirmed', [box('special', 2), eid('kahk', 2)]], ['شيماء', 5, 'confirmed', [box('box1', 3)]], ['منال', 4, 'confirmed', [eid('kahk', 3), eid('petitfour', 2), eid('ghorayeba', 1.5)]], ['رانيا', 4, 'priced', [box('box15', 2), eid('gawFostoq', .5)]], ['هالة', 3, 'confirmed', [eid('kahkMalban', 2), eid('neshader', 1), eid('sableJam', 1)]], ['علا', 3, 'confirmed', [box('special', 4)]], ['نجلاء', 3, 'new', [box('box1', 6), eid('kahkFostoq', 1)]], ['وفاء', 2, 'confirmed', [box('box15', 3), eid('milka', 1), eid('coffee', 1)]]]
    .forEach(([name, k, s, items]) => { const v = items.reduce((x, i) => x + (lineOf(m, i).price || 0), 0); add(name, plus(e, -k), s, items, s === 'confirmed' ? Math.round(v / 2) : 0); });

  const expenses = {}; [['خامات', 'دقيق وسمنة وسكر', 2350, 14], ['خامات', 'كريمة وشوكولاتة', 1480, 8], ['تغليف', 'علب تورت', 640, 11], ['توصيل', 'مندوب', 280, 5], ['إعلانات', 'إعلان إنستجرام', 400, 7]].forEach(([cat, name, amt, k], i) => { expenses[id(i)] = { cat, name, amt, date: back(k) }; });
  const fixed = { rent: { name: 'إيجار الشقة', amt: 3500 }, power: { name: 'كهربا وغاز', amt: 900 } };
  const ingredients = Object.fromEntries([['flour', 'دقيق', 'كيلو', 28], ['ghee', 'سمنة', 'كيلو', 260], ['butter', 'زبدة', 'كيلو', 300], ['sugar', 'سكر بودرة', 'كيلو', 45], ['egg', 'بيض', 'قطعة', 6], ['milk', 'لبن', 'لتر', 45], ['malban', 'ملبن', 'كيلو', 110], ['pist', 'فستق', 'كيلو', 1500], ['nuts', 'عين جمل', 'كيلو', 520], ['jam', 'مربى', 'كيلو', 90], ['choc', 'شوكولاتة', 'كيلو', 340], ['cream', 'كريمة خفق', 'لتر', 190], ['lotus', 'زبدة لوتس', 'كيلو', 380], ['coffee', 'قهوة سريعة', 'كيلو', 900]].map(([k, name, unit, price]) => [k, { name, unit, price }]));
  const R = (name, key, makes, extra, lines) => ({ name, for: key, makes, extra, lines: Object.entries(lines).map(([ing, q]) => ({ ing, q })) });
  const recipes = Object.fromEntries([
    R('كحك سادة', 'eid:kahk', 2, 12, { flour: 1000, ghee: 600, sugar: 250 }), R('كحك ملبن', 'eid:kahkMalban', 2, 12, { flour: 900, ghee: 550, sugar: 200, malban: 300 }), R('كحك فستق', 'eid:kahkFostoq', 2, 12, { flour: 900, ghee: 550, sugar: 200, pist: 350 }),
    R('جواهر عين جمل', 'eid:gawGamal', 1, 12, { flour: 400, butter: 300, sugar: 120, nuts: 250, egg: 2 }), R('جواهر فستق', 'eid:gawFostoq', 1, 12, { flour: 380, butter: 300, sugar: 120, pist: 260, egg: 2 }), R('بتيفور', 'eid:petitfour', 1, 12, { flour: 500, butter: 300, sugar: 160, egg: 2, choc: 90, jam: 60 }),
    R('بسكويت ميلكا', 'eid:milka', 1, 12, { flour: 500, butter: 280, sugar: 150, egg: 2, choc: 130 }), R('سابليه مربى', 'eid:sableJam', 1, 12, { flour: 520, butter: 300, sugar: 150, egg: 1, jam: 160 }), R('سابليه نوتيلا', 'eid:sableNutella', 1, 12, { flour: 520, butter: 300, sugar: 150, egg: 1, choc: 170 }),
    R('بسكويت نشادر', 'eid:neshader', 1.5, 12, { flour: 1000, ghee: 250, sugar: 300, egg: 3, milk: 200 }), R('غريبة', 'eid:ghorayeba', 1, 12, { flour: 550, ghee: 350, sugar: 150 }), R('غريبة مكسرات', 'eid:ghorayebaNuts', 1, 12, { flour: 520, ghee: 340, sugar: 150, nuts: 70, pist: 30 }), R('بسكويت قهوة', 'eid:coffee', 1, 12, { flour: 520, butter: 280, sugar: 160, egg: 1, coffee: 30 }), R('بسكويت العلب المشكلة', 'eid:biscuit', 1.5, 12, { flour: 900, ghee: 250, sugar: 300, egg: 3, milk: 150 }),
    R('تورتة ٦-٨ أفراد', 'cake:s6', 1, 45, { flour: 250, sugar: 300, egg: 5, cream: 700, lotus: 200, butter: 80 }),
  ].map((r, i) => [id(i), r]));
  return { orders, expenses, fixed, ingredients, recipes, bought: {} };
}
