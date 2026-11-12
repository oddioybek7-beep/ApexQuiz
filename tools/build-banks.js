// Wikidata xom ma'lumotidan ilova uchun toza baza yasaydi.
// Ishlatish: node tools/build-banks.js <wikidata_xom_papka>
// Natija: src/bank-data.js  va  src/flags/<iso>.svg (flag-icons, MIT)
'use strict';
const fs = require('fs');
const path = require('path');

const RAW = process.argv[2];
const ROOT = path.join(__dirname, '..');
const FLAGS_SRC = path.join(ROOT, 'node_modules', 'flag-icons', 'flags', '4x3');
const FLAGS_OUT = path.join(ROOT, 'src', 'flags');

const cyr = s => /[Ѐ-ӿ]/.test(s || '');
const cap1 = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
// Wikidata'dagi turli apostroflarni bitta o'zbekcha belgiga keltiramiz
const fix = s => (s || '').replace(/[ʻ`’‘]/g, 'ʻ').replace(/ʼ/g, 'ʼ').trim();

// ---------- Davlatlar ----------
const rows = JSON.parse(fs.readFileSync(path.join(RAW, 'countries.json'), 'utf8'));
const by = new Map();
for (const r of rows) {
  if (!by.has(r.c)) by.set(r.c, { iso: r.iso.toLowerCase(), name: fix(r.name_uz), caps: new Set(), conts: new Set(), curs: new Set() });
  const o = by.get(r.c);
  if (r.cap_uz && !cyr(r.cap_uz)) o.caps.add(fix(r.cap_uz));
  if (r.cont_uz && !cyr(r.cont_uz)) o.conts.add(fix(r.cont_uz));
  if (r.cur_uz && !cyr(r.cur_uz)) o.curs.add(cap1(fix(r.cur_uz)));
}
const countries = [...by.values()]
  .filter(c => c.name && !cyr(c.name) && /^[a-z]{2}$/.test(c.iso))
  .map(c => ({
    iso: c.iso,
    name: c.name,
    // Bir ma'noli bo'lmagan qiymatlar (bir nechta poytaxt/qit'a/valyuta) savolga kiritilmaydi
    capital: c.caps.size === 1 ? [...c.caps][0] : null,
    continent: c.conts.size === 1 ? [...c.conts][0] : null,
    currency: c.curs.size === 1 ? [...c.curs][0] : null,
    flag: fs.existsSync(path.join(FLAGS_SRC, c.iso + '.svg')),
  }))
  .sort((a, b) => a.name.localeCompare(b.name, 'uz'));

// ---------- Kimyoviy elementlar ----------
const els = JSON.parse(fs.readFileSync(path.join(RAW, 'elements.json'), 'utf8'));
const E = new Map();
for (const e of els) {
  const n = Number(e.num);
  if (n >= 1 && n <= 118 && !E.has(n) && e.name_uz && !cyr(e.name_uz) && /^[A-Z][a-z]{0,2}$/.test(e.sym)) {
    E.set(n, { n, sym: e.sym, name: cap1(fix(e.name_uz)) });
  }
}
const elements = [...E.values()].sort((a, b) => a.n - b.n);

// ---------- Bayroqlar ----------
fs.mkdirSync(FLAGS_OUT, { recursive: true });
let copied = 0;
for (const c of countries) {
  if (!c.flag) continue;
  const svg = fs.readFileSync(path.join(FLAGS_SRC, c.iso + '.svg'), 'utf8');
  if (/<script|javascript:|on\w+=|<foreignObject/i.test(svg)) throw new Error('Xavfli SVG: ' + c.iso);
  fs.writeFileSync(path.join(FLAGS_OUT, c.iso + '.svg'), svg);
  copied++;
}

// ---------- Yozish ----------
const header = `// AVTOMATIK YARATILGAN FAYL — qo'lda o'zgartirmang.
// Manba: Wikidata (CC0) — https://www.wikidata.org  ·  Bayroqlar: flag-icons (MIT)
// Yaratilgan: ${new Date().toISOString().slice(0, 10)} · tools/build-banks.js
`;
fs.writeFileSync(path.join(ROOT, 'src', 'bank-data.js'),
  header + 'var BANK_DATA = ' + JSON.stringify({ countries, elements }) + ';\n');

const n = k => countries.filter(c => c[k]).length;
console.log(`davlatlar: ${countries.length} (poytaxt: ${n('capital')}, qit'a: ${n('continent')}, valyuta: ${n('currency')}, bayroq: ${n('flag')})`);
console.log(`elementlar: ${elements.length}`);
console.log(`bayroq fayllari nusxalandi: ${copied}`);
