// ---------- Universitet fakultetlari ----------
// Aniq fanlar: savollar formula bo'yicha yaratiladi, javob hisoblab chiqariladi (doim to'g'ri).
// Har bir mavzuda 40+ ta noyob savol. Barqaror "seed" tufayli savol ID lari o'zgarmaydi
// (takrorlanmaslik hisobi shu ID larga tayanadi).
(() => {
  if (!window.ApexLibrary) return;
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  const pickOf = (R, arr) => arr[Math.floor(R() * arr.length)];
  const fmt = n => Number(n).toLocaleString('uz-UZ').replace(/,/g, ' ');
  const N = 48; // har mavzudagi savollar soni (kamida 40)

  // fn(R) → { text, ans, wrong[] }; takroriy matnlar va yetarli variantsiz savollar tashlab yuboriladi
  function gen(prefix, seed, fn, n = N) {
    const R = rng(seed), out = [], seen = new Set();
    for (let i = 0; i < n * 40 && out.length < n; i++) {
      const q = fn(R);
      if (!q || seen.has(q.text)) continue;
      const ans = String(q.ans);
      const pool = [...new Set(q.wrong.map(String))].filter(x => x !== ans);
      if (pool.length < 3) continue;
      seen.add(q.text);
      out.push({ id: `${prefix}:${out.length}`, text: q.text, answer: ans, pool });
    }
    return out;
  }
  const near = (v, ds = [1, -1, 2, -2, 10, 5]) => ds.map(d => v + d);
  const u = (v, unit) => `${fmt(v)} ${unit}`;
  const withUnit = (vals, unit) => vals.filter(x => x > 0).map(x => u(x, unit));
  const C = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
  const P = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r *= n - i; return r; };
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const pw = (c, e) => (e === 0 ? `${c}` : e === 1 ? `${c}x` : `${c}x^${e}`);
  const sg = v => (v < 0 ? `− ${-v}` : `+ ${v}`);

  // ===================== MATEMATIKA =====================
  const MATH = [
    ['Hosila (darajali funksiya)', '📈', R => { const a = ri(R, 2, 9), n = ri(R, 2, 7); return { text: `f(x) = ${pw(a, n)} funksiyaning hosilasi f′(x) nimaga teng?`, ans: pw(a * n, n - 1), wrong: [pw(a, n - 1), pw(a * n, n), pw(a * (n - 1), n - 1), pw(a + n, n - 1), pw(a * n, n - 2 < 0 ? 0 : n - 2)] }; }],
    ['Aniq integral', '∫', R => { const n = ri(R, 1, 3), k = ri(R, 1, 5), b = ri(R, 1, 4), a = k * (n + 1), v = k * b ** (n + 1); return { text: `∫ ${pw(a, n)} dx integralini 0 dan ${b} gacha hisoblang`, ans: v, wrong: [...near(v), a * b ** n, v * 2] }; }],
    ['Kvadrat tenglama ildizlari', '✖️', R => { let p = ri(R, -7, 8), q = ri(R, -7, 9); if (p >= q || p === 0 || q === 0 || p === -q) return null; const b = -(p + q), c = p * q; return { text: `x² ${b === 0 ? '' : sg(b) + 'x '}${sg(c)} = 0 tenglamaning ildizlari?`, ans: `${p} va ${q}`, wrong: [`${-q} va ${-p}`, `${p} va ${q + 1}`, `${p - 1} va ${q}`, `${p + 1} va ${q + 1}`, `${p - 1} va ${q - 1}`] }; }],
    ['Determinant (2×2)', '🔲', R => { const a = ri(R, -5, 9), b = ri(R, -5, 9), c = ri(R, -5, 9), d = ri(R, -5, 9), v = a * d - b * c; return { text: `Matritsa determinantini hisoblang: | ${a}  ${b} |  | ${c}  ${d} |`, ans: v, wrong: [a * d + b * c, a * b - c * d, ...near(v)] }; }],
    ['Arifmetik progressiya', '➕', R => { const a = ri(R, 1, 12), d = ri(R, 2, 8), n = ri(R, 5, 20), v = a + (n - 1) * d; return { text: `Arifmetik progressiyada a₁ = ${a}, d = ${d}. ${n}-hadni toping.`, ans: v, wrong: [a + n * d, a + (n - 2) * d, v + 1, v - 1, a * n + d] }; }],
    ['Geometrik progressiya', '✴️', R => { const b = ri(R, 1, 5), q = ri(R, 2, 4), n = ri(R, 3, 6), v = b * q ** (n - 1); return { text: `Geometrik progressiyada b₁ = ${b}, q = ${q}. ${n}-hadni toping.`, ans: v, wrong: [b * q ** n, b * q ** (n - 2), b * q * (n - 1), v + q, v - b] }; }],
    ['Kombinatsiyalar C(n, k)', '🎲', R => { const n = ri(R, 4, 16), k = ri(R, 2, 5); if (k >= n) return null; const v = C(n, k); return { text: `${n} ta elementdan ${k} tadan nechta kombinatsiya tuzish mumkin? C(${n}, ${k}) = ?`, ans: v, wrong: [P(n, k), n * k, v + n, v - 1, v + k] }; }],
    ["O'rinlashtirishlar A(n, k)", '🔀', R => { const n = ri(R, 4, 18), k = ri(R, 2, 4); if (k >= n) return null; const v = P(n, k); return { text: `${n} ta elementdan ${k} tadan nechta o'rinlashtirish tuzish mumkin? A(${n}, ${k}) = ?`, ans: v, wrong: [C(n, k), n ** k, v + n, v - k, n * k] }; }],
    ['Logarifmlar', '㏒', R => { const a = pickOf(R, [2, 3, 4, 5, 6, 7, 8, 9, 10]), k = ri(R, 2, a === 2 ? 14 : a > 5 ? 5 : 7); return { text: `log asosi ${a} bo'yicha ${fmt(a ** k)} ning logarifmi nechaga teng?`, ans: k, wrong: [k + 1, k - 1, a, a * k, k + 2] }; }],
    ['Darajalar', '⬆️', R => { const a = ri(R, 2, 20), b = ri(R, 2, a > 6 ? 3 : 7), v = a ** b; return { text: `${a}^${b} = ?`, ans: v, wrong: [a * b, a ** (b - 1), a ** (b + 1), v + a, v - a] }; }],
    ['Foizlar', '％', R => { const p = pickOf(R, [5, 10, 15, 20, 25, 30, 40, 50, 60, 75]), x = ri(R, 1, 100) * 20, v = x * p / 100; return { text: `${fmt(x)} sonining ${p}% i nechaga teng?`, ans: v, wrong: [x - v, v * 2, v + 10, v / 2, x * p / 10].filter(Number.isInteger) }; }],
    ['Limitlar (x → ∞)', '♾️', R => { const c = ri(R, 1, 6), k = ri(R, 2, 7), a = c * k, b = ri(R, 1, 20), d = ri(R, 1, 20); return { text: `lim (x→∞) (${a}x + ${b}) / (${c}x + ${d}) = ?`, ans: k, wrong: ['0', '∞', k + 1, a, k - 1] }; }],
    ['Chiziqli tenglamalar', '🟰', R => { const x = ri(R, -9, 15), a = ri(R, 2, 9), b = ri(R, -12, 12); if (b === 0) return null; return { text: `${a}x ${sg(b)} = ${a * x + b} tenglamani yeching. x = ?`, ans: x, wrong: [x + 1, x - 1, -x === x ? x + 3 : -x, x + 2, x - 2] }; }],
    ['Vektorlarning skalyar ko\'paytmasi', '↗️', R => { const a = ri(R, -6, 8), b = ri(R, -6, 8), c = ri(R, -6, 8), d = ri(R, -6, 8), v = a * c + b * d; return { text: `a = (${a}; ${b}) va b = (${c}; ${d}) vektorlarning skalyar ko'paytmasini toping.`, ans: v, wrong: [a * d + b * c, a * c - b * d, ...near(v)] }; }],
    ['EKUB', '🔗', R => { const g = ri(R, 2, 15), m = ri(R, 2, 9), n = ri(R, 2, 9); if (m === n || gcd(m, n) !== 1) return null; return { text: `EKUB(${g * m}, ${g * n}) = ?`, ans: g, wrong: [1, g * 2, g + 1, g * m, g - 1].filter(x => x > 0) }; }],
    ['EKUK', '⛓️', R => { const g = ri(R, 1, 8), m = ri(R, 2, 7), n = ri(R, 2, 7); if (m === n || gcd(m, n) !== 1) return null; const v = g * m * n; return { text: `EKUK(${g * m}, ${g * n}) = ?`, ans: v, wrong: [g * m * g * n === v ? v * 2 : g * m * g * n, g, v + g, v * 2, v - g].filter(x => x > 0) }; }],
    ["Qoldiqli bo'lish", '➗', R => { const m = ri(R, 3, 12), a = ri(R, 20, 300), v = a % m; return { text: `${a} ni ${m} ga bo'lgandagi qoldiq nechaga teng?`, ans: v, wrong: Array.from({ length: m }, (_, i) => i) }; }],
    ['Sonlar tizimi: ikkilikdan o\'nlikka', '💻', R => { const n = ri(R, 5, 127); return { text: `Ikkilik sanoq tizimidagi ${n.toString(2)} soni o'nlik tizimda nechaga teng?`, ans: n, wrong: near(n, [1, -1, 2, -2, 4, 8]) }; }],
    ['Kompleks son moduli', '🌀', R => { const [a, b, c] = pickOf(R, [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [7, 24, 25], [9, 12, 15], [12, 16, 20], [20, 21, 29], [9, 40, 41], [15, 20, 25], [10, 24, 26], [12, 35, 37]]); const s1 = R() < 0.5 ? -1 : 1, s2 = R() < 0.5 ? -1 : 1, sw = R() < 0.5; const re = (sw ? b : a) * s1, im = (sw ? a : b) * s2; return { text: `z = ${re} ${sg(im)}i kompleks sonning moduli |z| nechaga teng?`, ans: c, wrong: [a + b, c + 1, c - 1, c + 2, Math.abs(a - b) === c ? c + 3 : Math.abs(a - b)].filter(x => x > 0) }; }],
    ["Natural sonlar yig'indisi", 'Σ', R => { const n = ri(R, 8, 80), v = n * (n + 1) / 2; return { text: `1 dan ${n} gacha bo'lgan natural sonlar yig'indisi nechaga teng?`, ans: v, wrong: [n * n, n * (n - 1) / 2, v + n, v - 1, v + 1] }; }],
  ];

  // ===================== AMALIY MATEMATIKA VA IT =====================
  const fib = n => { let a = 1, b = 1; for (let i = 3; i <= n; i++) [a, b] = [b, a + b]; return b; };
  const fact = n => (n <= 1 ? 1 : n * fact(n - 1));
  const APPLIED = [
    ["O'nlikdan ikkilikka", '💻', R => { const n = ri(R, 5, 127); return { text: `${n} sonining ikkilik sanoq tizimidagi ko'rinishi qaysi?`, ans: n.toString(2), wrong: [n + 1, n - 1, n + 2, n ^ 2, n ^ 5].filter(x => x > 0).map(x => x.toString(2)) }; }],
    ["O'n oltilikdan o'nlikka", '🔣', R => { const n = ri(R, 16, 255); return { text: `O'n oltilik tizimdagi ${n.toString(16).toUpperCase()} soni o'nlik tizimda nechaga teng?`, ans: n, wrong: near(n, [1, -1, 16, -16, 6, 10]) }; }],
    ['Bitli amal: AND', '🅰️', R => { const a = ri(R, 5, 63), b = ri(R, 5, 63), v = a & b; return { text: `${a} AND ${b} (bitli «va») amalining natijasi?`, ans: v, wrong: [a | b, a ^ b, v + 1, a + b, Math.abs(a - b)] }; }],
    ['Bitli amal: OR', '🅾️', R => { const a = ri(R, 5, 63), b = ri(R, 5, 63), v = a | b; return { text: `${a} OR ${b} (bitli «yoki») amalining natijasi?`, ans: v, wrong: [a & b, a ^ b, v + 1, a + b, v - 1] }; }],
    ['Bitli amal: XOR', '❎', R => { const a = ri(R, 5, 63), b = ri(R, 5, 63), v = a ^ b; return { text: `${a} XOR ${b} (bitli «istisno yoki») amalining natijasi?`, ans: v, wrong: [a & b, a | b, v + 1, a + b, v + 2] }; }],
    ["Axborot o'lchov birliklari", '💾', R => { const k = ri(R, 1, 64), t = ri(R, 0, 2); const rows = [[`${k} bayt necha bit?`, k * 8, 'bit', [k * 10, k * 4, k * 16, k * 8 + 8]], [`${k} kilobayt (KB) necha bayt? (1 KB = 1024 bayt)`, k * 1024, 'bayt', [k * 1000, k * 512, k * 2048, k * 1024 + 24]], [`${k * 1024} megabayt (MB) necha gigabayt (GB)?`, k, 'GB', [k * 2, k + 1, k * 10, k * 1024]]][t]; return { text: rows[0], ans: u(rows[1], rows[2]), wrong: withUnit(rows[3], rows[2]) }; }],
    ['Fibonachchi sonlari', '🌻', R => { const n = ri(R, 3, 46), v = fib(n); return { text: `Fibonachchi ketma-ketligining (1, 1, 2, 3, 5, …) ${n}-hadi nechaga teng?`, ans: v, wrong: [fib(n - 1), fib(n + 1), v + 1, v + 2, v + n] }; }, 42],
    ['Sikllar', '🔁', R => { const a = ri(R, 0, 5), b = ri(R, 10, 60), s = ri(R, 1, 5), v = Math.floor((b - a) / s) + 1; return { text: `Sikl: i = ${a} dan ${b} gacha (shu jumladan), qadam ${s}. Sikl tanasi necha marta bajariladi?`, ans: v, wrong: [v - 1, v + 1, b - a, Math.floor(b / s), v + 2] }; }],
    ['Massiv indekslari', '📦', R => { const n = ri(R, 5, 60), t = R() < 0.5; return t ? { text: `${n} ta elementli massivda indekslash 0 dan boshlansa, oxirgi element indeksi nechchi?`, ans: n - 1, wrong: [n, n + 1, n - 2, 0] } : { text: `Massivning oxirgi elementi indeksi ${n} (indekslash 0 dan). Massivda nechta element bor?`, ans: n + 1, wrong: [n, n - 1, n + 2, n * 2] }; }],
    ["Ikkilik qidiruv qadamlari", '🔎', R => { const n = ri(R, 8, 100000), k = Math.floor(Math.log2(n)); return { text: `Saralangan ${fmt(n)} ta elementli massivda ikkilik qidiruv eng ko'pi bilan nechta taqqoslashda tugaydi? (⌊log₂ n⌋ + 1)`, ans: k + 1, wrong: [k, k + 2, k + 3, k * 2 + 5, k - 1] }; }],
  ];

  // ===================== FIZIKA (g = 10 m/s²) =====================
  const PHYS = [
    ['Tezlik: v = s / t', '🏃', R => { const v = ri(R, 2, 40), t = ri(R, 2, 30); return { text: `Jism ${v * t} m yo'lni ${t} s da bosib o'tdi. Tezligi qancha?`, ans: u(v, 'm/s'), wrong: withUnit([v + 1, v - 1, v * 2, v * t, v + 5], 'm/s') }; }],
    ["Yo'l: s = v · t", '🛣️', R => { const v = ri(R, 2, 40), t = ri(R, 2, 60), s = v * t; return { text: `Jism ${v} m/s tezlik bilan ${t} s harakatlandi. Bosib o'tgan yo'li qancha?`, ans: u(s, 'm'), wrong: withUnit([s + v, s - v, v + t, s * 2, s + 10], 'm') }; }],
    ['Tezlanish: a = Δv / t', '🚀', R => { const a = ri(R, 1, 12), t = ri(R, 2, 20), v0 = ri(R, 0, 20); return { text: `Jism tezligi ${t} s ichida ${v0} m/s dan ${v0 + a * t} m/s gacha oshdi. Tezlanishi qancha?`, ans: u(a, 'm/s²'), wrong: withUnit([a + 1, a - 1, a * 2, a * t, a + 3], 'm/s²') }; }],
    ['Nyutonning 2-qonuni: F = m · a', '🍎', R => { const m = ri(R, 1, 50), a = ri(R, 1, 15), f = m * a; return { text: `Massasi ${m} kg jismga ${a} m/s² tezlanish berish uchun qancha kuch kerak?`, ans: u(f, 'N'), wrong: withUnit([m + a, f + m, f - a, f * 2, f + 10], 'N') }; }],
    ["Og'irlik kuchi: P = m · g", '⚖️', R => { const m = ri(R, 1, 200), p = m * 10; return { text: `Massasi ${m} kg jismning og'irlik kuchi qancha? (g = 10 m/s²)`, ans: u(p, 'N'), wrong: withUnit([m, p + 10, p * 10, m * 5, p - 10], 'N') }; }],
    ['Mexanik ish: A = F · s', '🛠️', R => { const f = ri(R, 2, 100), s = ri(R, 2, 50), a = f * s; return { text: `${f} N kuch ta'sirida jism ${s} m ga siljidi. Bajarilgan ish qancha?`, ans: u(a, 'J'), wrong: withUnit([f + s, a + f, a - s, a * 2, a + 100], 'J') }; }],
    ['Quvvat: N = A / t', '⚡', R => { const n = ri(R, 5, 200), t = ri(R, 2, 60); return { text: `${fmt(n * t)} J ish ${t} s da bajarildi. Quvvat qancha?`, ans: u(n, 'W'), wrong: withUnit([n + 5, n * 2, n * t, n - 1, n + 10], 'W') }; }],
    ['Kinetik energiya: E = mv² / 2', '💨', R => { const m = ri(R, 1, 20) * 2, v = ri(R, 2, 20), e = m * v * v / 2; return { text: `Massasi ${m} kg, tezligi ${v} m/s bo'lgan jismning kinetik energiyasi qancha?`, ans: u(e, 'J'), wrong: withUnit([m * v * v, m * v / 2, e + m, e / 2, m * v], 'J').filter(x => !x.includes(',')) }; }],
    ['Potensial energiya: E = mgh', '⛰️', R => { const m = ri(R, 1, 60), h = ri(R, 1, 50), e = m * 10 * h; return { text: `Massasi ${m} kg jism ${h} m balandlikda turibdi. Potensial energiyasi qancha? (g = 10 m/s²)`, ans: u(e, 'J'), wrong: withUnit([m * h, e + 100, e * 2, e / 2, m * 10 + h], 'J').filter(x => !x.includes(',')) }; }],
    ['Om qonuni: I = U / R', '🔌', R => { const i = ri(R, 1, 20), r = ri(R, 2, 60); return { text: `Qarshiligi ${r} Ω bo'lgan o'tkazgichga ${i * r} V kuchlanish berildi. Tok kuchi qancha?`, ans: u(i, 'A'), wrong: withUnit([i + 1, i * 2, i * r, i + 2, i - 1], 'A') }; }],
    ['Kuchlanish: U = I · R', '🔋', R => { const i = ri(R, 1, 20), r = ri(R, 2, 60), v = i * r; return { text: `Qarshiligi ${r} Ω o'tkazgichdan ${i} A tok o'tmoqda. Kuchlanish qancha?`, ans: u(v, 'V'), wrong: withUnit([i + r, v + r, v - i, v * 2, v + 10], 'V') }; }],
    ["Ketma-ket ulash: R = R₁ + R₂", '➰', R => { const a = ri(R, 1, 80), b = ri(R, 1, 80), v = a + b; return { text: `${a} Ω va ${b} Ω qarshiliklar ketma-ket ulangan. Umumiy qarshilik qancha?`, ans: u(v, 'Ω'), wrong: withUnit([Math.abs(a - b) || v + 3, a * b === v ? v + 7 : a * b, v + 1, v - 1, v * 2], 'Ω') }; }],
    ['Parallel ulash', '⏸️', R => { const [a, b, r] = pickOf(R, [[3, 6, 2], [4, 12, 3], [10, 15, 6], [2, 2, 1], [20, 5, 4], [30, 6, 5], [6, 12, 4], [10, 40, 8]]); const k = ri(R, 1, 9); return { text: `${a * k} Ω va ${b * k} Ω qarshiliklar parallel ulangan. Umumiy qarshilik qancha?`, ans: u(r * k, 'Ω'), wrong: withUnit([(a + b) * k, a * k, r * k + 1, r * k * 2, Math.abs(a - b) * k || r * k + 2], 'Ω') }; }],
    ['Zichlik: ρ = m / V', '🧊', R => { const p = ri(R, 2, 90) * 100, v = ri(R, 1, 20); return { text: `Hajmi ${v} m³ bo'lgan jismning massasi ${fmt(p * v)} kg. Zichligi qancha?`, ans: u(p, 'kg/m³'), wrong: withUnit([p + 100, p * 2, p * v, p - 100, p / 2], 'kg/m³').filter(x => !x.includes(',')) }; }],
    ['Suyuqlik bosimi: p = ρgh', '🌊', R => { const h = ri(R, 1, 99); return { text: `Suvning ${h} m chuqurlikdagi bosimi qancha? (ρ = 1000 kg/m³, g = 10 m/s²)`, ans: u(h * 10, 'kPa'), wrong: withUnit([h, h * 100, h * 10 + 10, h * 5, h * 20], 'kPa') }; }],
    ['Chastota: ν = N / t', '〰️', R => { const f = ri(R, 2, 50), t = ri(R, 2, 30); return { text: `Mayatnik ${t} s da ${f * t} marta tebrandi. Tebranish chastotasi qancha?`, ans: u(f, 'Hz'), wrong: withUnit([f + 1, f * 2, f * t, f - 1, f + 5], 'Hz') }; }],
    ["To'lqin uzunligi: λ = v / ν", '📡', R => { const l = ri(R, 1, 40), f = ri(R, 2, 50); return { text: `To'lqin tezligi ${l * f} m/s, chastotasi ${f} Hz. To'lqin uzunligi qancha?`, ans: u(l, 'm'), wrong: withUnit([l + 1, l * 2, l * f, l + 2, l - 1], 'm') }; }],
    ['Impuls: p = m · v', '🎱', R => { const m = ri(R, 1, 60), v = ri(R, 1, 40), p = m * v; return { text: `Massasi ${m} kg jism ${v} m/s tezlik bilan harakatlanmoqda. Impulsi qancha?`, ans: u(p, 'kg·m/s'), wrong: withUnit([m + v, p + m, p * 2, p - v, p + 10], 'kg·m/s') }; }],
    ['Elektr quvvati: P = U · I', '💡', R => { const v = pickOf(R, [12, 24, 36, 110, 127, 220, 380]), i = ri(R, 1, 25), p = v * i; return { text: `${v} V kuchlanishda asbobdan ${i} A tok o'tadi. Asbob quvvati qancha?`, ans: u(p, 'W'), wrong: withUnit([v + i, p + v, p * 2, p - v, p + 100], 'W') }; }],
    ["Birliklar: km/soat → m/s", '🚗', R => { const k = ri(R, 1, 60); return { text: `${k * 18} km/soat tezlik necha m/s ga teng?`, ans: u(k * 5, 'm/s'), wrong: withUnit([k * 18, k * 10, k * 5 + 5, k * 3, k * 6], 'm/s') }; }],
  ];

  // ===================== KIMYO =====================
  const CMP = [['suv', 'H₂O', 18], ['karbonat angidrid', 'CO₂', 44], ['kislorod', 'O₂', 32], ['azot', 'N₂', 28], ['vodorod', 'H₂', 2], ['ammiak', 'NH₃', 17], ['metan', 'CH₄', 16], ['sulfat kislota', 'H₂SO₄', 98], ['nitrat kislota', 'HNO₃', 63], ["natriy gidroksid", 'NaOH', 40], ['kaliy gidroksid', 'KOH', 56], ['kalsiy karbonat', 'CaCO₃', 100], ['kalsiy oksid', 'CaO', 56], ['magniy oksid', 'MgO', 40], ['oltingugurt(IV) oksid', 'SO₂', 64], ['oltingugurt(VI) oksid', 'SO₃', 80], ['azot(IV) oksid', 'NO₂', 46], ['is gazi', 'CO', 28], ['etanol', 'C₂H₅OH', 46], ['glyukoza', 'C₆H₁₂O₆', 180], ['alyuminiy oksid', 'Al₂O₃', 102], ['temir(III) oksid', 'Fe₂O₃', 160], ['mis(II) oksid', 'CuO', 80], ['mis(II) sulfat', 'CuSO₄', 160], ['natriy karbonat', 'Na₂CO₃', 106], ['fosfat kislota', 'H₃PO₄', 98], ['kalsiy gidroksid', 'Ca(OH)₂', 74], ['atsetilen', 'C₂H₂', 26], ['etilen', 'C₂H₄', 28], ['etan', 'C₂H₆', 30], ['propan', 'C₃H₈', 44], ['vodorod sulfid', 'H₂S', 34], ['vodorod ftorid', 'HF', 20], ['kaliy nitrat', 'KNO₃', 101], ['natriy nitrat', 'NaNO₃', 85], ['kumush nitrat', 'AgNO₃', 170], ['rux oksid', 'ZnO', 81], ['temir(II) sulfid', 'FeS', 88], ['magniy xlorid', 'MgCl₂', 95], ['kalsiy xlorid', 'CaCl₂', 111], ['fosfor(V) oksid', 'P₂O₅', 142], ['kremniy(IV) oksid', 'SiO₂', 60], ['vodorod peroksid', 'H₂O₂', 34], ['ozon', 'O₃', 48], ['xlor', 'Cl₂', 71], ['natriy gidrokarbonat', 'NaHCO₃', 84], ['butan', 'C₄H₁₀', 58], ['benzol', 'C₆H₆', 78], ['sirka kislota', 'CH₃COOH', 60], ['metanol', 'CH₃OH', 32]];
  const masses = [...new Set(CMP.map(c => c[2]))];
  const EL = (window.BANK_DATA && window.BANK_DATA.elements) || [];
  const MASSNUM = { 1: 1, 2: 4, 3: 7, 4: 9, 5: 11, 6: 12, 7: 14, 8: 16, 9: 19, 10: 20, 11: 23, 12: 24, 13: 27, 14: 28, 15: 31, 16: 32, 17: 35, 18: 40, 19: 39, 20: 40, 26: 56, 29: 64, 30: 65, 47: 108, 79: 197, 82: 207, 35: 80, 53: 127, 56: 137, 25: 55, 24: 52, 22: 48, 28: 59, 50: 119, 80: 201, 92: 238, 74: 184, 78: 195, 27: 59, 33: 75, 34: 79, 36: 84, 37: 85, 38: 88, 55: 133 };
  const atoms = EL.filter(e => MASSNUM[e.n]).map(e => ({ ...e, A: MASSNUM[e.n] }));
  const CHEM = [
    ['Molyar massa', '⚖️', () => CMP.map(([n, f, m], i) => ({ id: `uk1:${i}`, text: `${f} (${n}) ning molyar massasi qancha?`, answer: `${m} g/mol`, pool: masses.filter(x => x !== m).map(x => `${x} g/mol`) }))],
    ['Modda miqdori: n = m / M', '🧪', R => { const [n, f, m] = pickOf(R, CMP), k = pickOf(R, [2, 3, 4, 5, 10]); return { text: `${fmt(m * k)} g ${f} (${n}, M = ${m} g/mol) necha mol?`, ans: u(k, 'mol'), wrong: withUnit([k + 1, k * 2, k - 1, k * m, k + 5], 'mol') }; }, 60],
    ['Massa: m = n · M', '🧫', R => { const [n, f, m] = pickOf(R, CMP), k = pickOf(R, [2, 3, 4, 5, 10]), v = m * k; return { text: `${k} mol ${f} (${n}, M = ${m} g/mol) ning massasi qancha?`, ans: u(v, 'g'), wrong: withUnit([m, v + m, v - m, m + k, v * 2], 'g') }; }, 60],
    ['Vodorod ko\'rsatkichi (pH)', '🌡️', () => { const r = []; for (let k = 1; k <= 13; k++) r.push({ id: `uk4:h${k}`, text: `Eritmada [H⁺] = 10⁻${String(k).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('')} mol/l. Eritmaning pH qiymati?`, answer: String(k), pool: Array.from({ length: 14 }, (_, i) => String(i + 1)) }); for (let k = 1; k <= 13; k++) r.push({ id: `uk4:o${k}`, text: `Eritmada [OH⁻] = 10⁻${String(k).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('')} mol/l (25 °C). Eritmaning pH qiymati?`, answer: String(14 - k), pool: Array.from({ length: 14 }, (_, i) => String(i + 1)) }); for (let k = 0; k <= 14; k++) r.push({ id: `uk4:m${k}`, text: `pH = ${k} bo'lgan eritmaning muhiti qanday? (25 °C)`, answer: k < 7 ? 'Kislotali' : k === 7 ? 'Neytral' : 'Ishqoriy', pool: ['Kislotali', 'Neytral', 'Ishqoriy', 'Aniqlab bo\'lmaydi'] }); return r; }],
    ['Atom tuzilishi: neytronlar', '⚛️', () => atoms.map(e => ({ id: `uk5:${e.n}`, text: `${e.name} (${e.sym}) atomida ${e.n} ta proton bor, massa soni ${e.A}. Neytronlar soni nechta?`, answer: String(e.A - e.n), pool: [e.A, e.n, e.A - e.n + 1, e.A - e.n - 1, e.A + e.n, e.A - e.n + 2, e.A + 1, e.A + 2, e.A + 3].filter(x => x >= 0).map(String) }))],
    ['Ionlardagi elektronlar', '🔋', R => { const e = pickOf(R, EL.filter(x => x.n >= 3 && x.n <= 56)), q = pickOf(R, [1, 2, 3, -1, -2]); if (!e) return null; const v = e.n - q; return { text: `${e.name} (${e.sym}, tartib raqami ${e.n}) ning ${Math.abs(q)}${q > 0 ? '+' : '−'} zaryadli ionida nechta elektron bor?`, ans: v, wrong: [e.n, e.n + q, v + 1, v - 1, e.n * 2] }; }, 60],
  ];

  // ===================== IQTISODIYOT =====================
  const ECON = [
    ['Oddiy foiz', '🏦', R => { const p = ri(R, 1, 50) * 1000000, r = pickOf(R, [10, 12, 15, 18, 20, 24]), t = ri(R, 1, 5), v = p * r * t / 100; return { text: `${fmt(p)} so'm yillik ${r}% oddiy foiz bilan ${t} yilga qo'yildi. Foiz daromadi qancha?`, ans: u(v, "so'm"), wrong: withUnit([p * r / 100 * (t + 1), v / 2, v + p, p * r * t / 10, v * 2], "so'm").filter(x => !x.includes(',')) }; }],
    ['Murakkab foiz (2 yil)', '📈', R => { const p = ri(R, 1, 90) * 1000000, r = pickOf(R, [10, 20, 30, 50]), v = p * (100 + r) * (100 + r) / 10000; return { text: `${fmt(p)} so'm yillik ${r}% murakkab foiz bilan 2 yilga qo'yildi. Yakuniy summa qancha?`, ans: u(v, "so'm"), wrong: withUnit([p + p * r * 2 / 100, p * (100 + r) / 100, v + p / 10, v - p / 10, p * 2], "so'm") }; }],
    ["QQS hisoblash (12%)", '🧾', R => { const p = ri(R, 1, 400) * 50000, v = p * 12 / 100; return { text: `QQSsiz narx ${fmt(p)} so'm. Stavka 12% bo'lsa, QQS summasi qancha?`, ans: u(v, "so'm"), wrong: withUnit([p * 15 / 100, p * 10 / 100, p * 20 / 100, v * 2, p + v], "so'm") }; }],
    ['Real foiz stavkasi', '📉', R => { const n = ri(R, 8, 30), i = ri(R, 2, n - 1); return { text: `Nominal foiz stavkasi ${n}%, inflyatsiya ${i}%. Taxminiy real foiz stavkasi qancha?`, ans: `${n - i}%`, wrong: [`${n + i}%`, `${n}%`, `${i}%`, `${n - i + 1}%`, `${n - i - 1}%`] }; }],
    ['Aholi jon boshiga YaIM', '🌐', R => { const g = ri(R, 1, 60) * 100, pop = pickOf(R, [2, 4, 5, 10, 20, 25, 50]), v = g * 1000 / pop; return { text: `Mamlakat YaIM ${fmt(g)} mlrd dollar, aholisi ${pop} mln kishi. Aholi jon boshiga YaIM qancha?`, ans: u(v, '$'), wrong: withUnit([v * 10, v / 10, v * 2, g * pop, v + 1000], '$').filter(x => !x.includes(',')) }; }],
    ['Talabning narx elastikligi', '↔️', R => { const dp = pickOf(R, [2, 4, 6, 8, 10, 20]), e = pickOf(R, [0.5, 1, 1.5, 2, 2.5, 3, 4]), dq = dp * e; return { text: `Narx ${dp}% oshganda talab miqdori ${dq}% kamaydi. Elastiklik koeffitsiyenti (modul bo'yicha) nechaga teng?`, ans: String(e).replace('.', ','), wrong: [e + 0.5, e * 2, e + 5, e + 1.5, e + 1].map(x => String(x).replace('.', ',')) }; }, 42],
    ['Sotuv rentabelligi', '💹', R => { const rev = ri(R, 2, 80) * 10000000, m = pickOf(R, [5, 10, 15, 20, 25, 30, 40]), pr = rev * m / 100; return { text: `Daromad ${fmt(rev)} so'm, sof foyda ${fmt(pr)} so'm. Sotuv rentabelligi necha foiz?`, ans: `${m}%`, wrong: [`${m + 5}%`, `${m * 2}%`, `${100 - m}%`, `${m + 10}%`, `${Math.max(1, m - 3)}%`] }; }],
    ['Valyuta ayirboshlash', '💱', R => { const rate = pickOf(R, [12000, 12500, 12800, 13000]), d = ri(R, 1, 99) * 10, v = d * rate; return { text: `1 dollar = ${fmt(rate)} so'm deb olinsa, ${d} dollar necha so'm bo'ladi?`, ans: u(v, "so'm"), wrong: withUnit([v + rate, v - rate, v * 10, d * 10000, v + 100000], "so'm") }; }],
    ['Chegirma narxi', '🏷️', R => { const p = ri(R, 1, 200) * 20000, c = pickOf(R, [5, 10, 15, 20, 25, 30, 50]), v = p * (100 - c) / 100; return { text: `Mahsulot narxi ${fmt(p)} so'm. ${c}% chegirmadan keyingi narx qancha?`, ans: u(v, "so'm"), wrong: withUnit([p * c / 100, p - c * 1000, v + p / 10, v - p / 20, p], "so'm").filter(x => !x.includes(',')) }; }],
    ['Mehnat unumdorligi', '👷', R => { const w = ri(R, 2, 60), pr = ri(R, 5, 120); return { text: `${w} nafar ishchi bir kunda ${fmt(w * pr)} dona mahsulot ishlab chiqardi. Bir ishchining kunlik unumdorligi qancha?`, ans: u(pr, 'dona'), wrong: withUnit([pr + 5, pr * 2, w, pr - 1, pr + w], 'dona') }; }],
  ];

  // [nom, ikonka, generator yoki tayyor ro'yxat qaytaruvchi funksiya, (ixtiyoriy) savollar soni]
  const group = (id, icon, title, list) => ({
    id, icon, title,
    topics: list.map(([t, ic, fn, n], i) => ({
      id: `${id}-${i + 1}`, icon: ic, title: t,
      build: () => (fn.length === 0 ? fn() : gen(`${id}${i + 1}`, 1000 + id.charCodeAt(1) * 31 + i * 17, fn, n || N)),
    })),
  });

  window.ApexLibrary.addCategory({
    id: 'uni', icon: '🎓', title: 'Universitet', desc: 'Fakultetlar · hisoblab chiqariladigan savollar', timer: 45,
    groups: [
      group('um', '📐', 'Matematika', MATH),
      group('ua', '💻', 'Amaliy matematika va IT', APPLIED),
      group('uf', '⚛️', 'Fizika', PHYS),
      group('uk', '⚗️', 'Kimyo', CHEM),
      group('ue', '💹', 'Iqtisodiyot', ECON),
    ],
  });
})();
