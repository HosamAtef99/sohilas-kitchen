// خلفيات المسرح، مرسومة بنفس روح المنيو: قلوب وردي للتورت، وزينة وفانوس للعيد، ومفرش للحلويات.
const heart = (x, y, s, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 34C-14 22-40 8-39-14-38-34-10-38 0-17 10-38 38-34 39-14 40 8 14 22 0 34Z" fill="#ff749d"/><path d="M4 33C18 21 41 8 42-13 42-24 35-31 26-32" fill="none" stroke="#4b2c2d" stroke-width="3.4" stroke-linecap="round"/><path d="M-29-10c0-7 4-12 10-13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`;

const tassel = (x, y, r, c) => { const [a, b] = { p: ['#f06aa8', '#ffd9ea'], a: ['#6cc9dc', '#d3f4f8'], g: ['#9fdcae', '#f4ffd9'] }[c]; return `<g transform="translate(${x} ${y}) rotate(${r})"><circle r="4.4" fill="none" stroke="${a}" stroke-width="3"/><path d="M-5 5h10l9 38c-3 2-6-1-9 1s-6-1-10 0-6 1-9-1L-5 5Z" fill="${a}"/><path d="M-1.500 8-6 43M3 8l3 35" stroke="${b}" stroke-width="3.200" stroke-linecap="round"/></g>`; };
const star = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-30 8-10 29-9 13 5 18 26 0 14-18 26-13 5-29-9-8-10Z" fill="#fff" stroke="#1c7f80" stroke-width="3" stroke-linejoin="round"/><path d="M0-14 4-4 14-3 6 3 9 13 0 7-9 13-6 3-14-3-4-4Z" fill="#bfeeea"/></g>`;
const lantern = `<path d="M0-60V-8" stroke="#1c7f80" stroke-width="2"/><g stroke="#1c7f80" stroke-width="2.600" stroke-linejoin="round"><path d="M-9-2C-9-12 9-12 9-2L14 8h-28Z" fill="#fff"/><path d="M-16 8h32l5 12-6 34h-30l-6-34Z" fill="#fff"/><path d="M-11 50c-4-14-2-24 5-31 6 7 8 17 6 31ZM5 50c-3-14-1-24 6-31 6 8 6 17 3 31Z" fill="#a9e6e1" stroke-width="2"/><path d="M-17 54h34l-5 9h-24Z" fill="#bfeeea"/></g><path d="M0 63v7M-4 70l-3 18M0 70v20M4 70l4 18" stroke="#1c7f80" stroke-width="2.400" stroke-linecap="round" fill="none"/>`;
const mosque = `<path d="M0 360V288h16v-52l7-14 7 14v52h20c0-34 26-46 42-64 16 18 42 30 42 64h22v-74l8-15 8 15v74h30c0-24 18-34 30-46 12 12 30 22 30 46h26v-60l7-14 7 14v60h22c0-34 26-46 40-62 14 16 36 28 36 60V360Z" fill="#bdebe8"/>`;
const cloud = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 20c-2-10 10-16 18-11C22-3 42-4 47 8c10-5 20 3 18 12Z" fill="#fff"/>`;

const wrap = s => `<svg viewBox="0 0 400 360" preserveAspectRatio="xMidYMid slice" focusable="false">${s}</svg>`;
export const BACK = {
  cake: wrap(`<path d="M400 0H252c4 30 34 26 50 44s30 54 98 50Z" fill="#fff" opacity=".8"/><path d="M0 250c60-30 96 14 160 2s86-46 150-40 64 30 90 20V360H0Z" fill="#fff" opacity=".78"/>${heart(72, 142, .5, -12)}${heart(338, 128, .6, 10)}${heart(104, 92, .3, 8)}${heart(304, 86, .3, -8)}${heart(22, 206, .42, 12)}${heart(382, 216, .4, -10)}`),
  eid: wrap(`${mosque}${cloud(60, 92, 1)}${cloud(286, 118, .8)}<path d="M-10 6C50 66 128 74 206 22M194 22C268 74 350 60 412 4" fill="none" stroke="#c9668f" stroke-width="2"/>${tassel(24, 36, 14, 'p')}${tassel(64, 57, 8, 'g')}${tassel(108, 62, 0, 'a')}${tassel(152, 50, -10, 'p')}${tassel(250, 51, 10, 'a')}${tassel(294, 60, 0, 'p')}${tassel(338, 50, -8, 'g')}${tassel(378, 28, -16, 'a')}<g transform="translate(14 128) scale(.84)">${lantern}</g><path d="M384 34v72M384 122v30" stroke="#1c7f80" stroke-width="1.600"/>${star(384, 116, .62)}${star(384, 160, .42)}`),
  sweet: wrap(`<defs><pattern id="gh" width="34" height="34" patternUnits="userSpaceOnUse"><rect width="34" height="34" fill="#fffaf0"/><rect width="17" height="34" fill="#ffcf5c" opacity=".42"/><rect width="34" height="17" fill="#ffcf5c" opacity=".42"/></pattern></defs><circle cx="200" cy="150" r="132" fill="#ffe08d" opacity=".62"/><circle cx="200" cy="150" r="98" fill="#ffeab0" opacity=".9"/><path d="M0 214h400v146H0Z" fill="url(#gh)"/><path d="M0 214h400v7H0Z" fill="#fff" opacity=".8"/>`),
};

export const icon = {
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.700 13.600L3 21l4.500-1.200A9 9 0 1 0 12 3Z"/><path d="M8.800 8.200c.6 3.400 3 5.900 6.600 6.800l1.300-1.800-2.300-1.300-1 .9a6 6 0 0 1-2.300-2.300l.9-1-1.200-2.300Z"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  photo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.600"/><path d="m5 17 5-4.500 3.500 3 2.500-2 3.500 3.500"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14.500V3.500M7.500 7.500 12 3.500l4.500 4"/><path d="M5 12v6.500A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500V12"/></svg>',
  find: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/></svg>',
  call: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 3.500h3l1.500 4.500-2 1.500a11 11 0 0 0 5.500 5.500l1.500-2 4.500 1.500v3a2 2 0 0 1-2.200 2A16.500 16.500 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200Z"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>',
};
