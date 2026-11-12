// ---------- Kutubxona: kategoriyalar → mavzular → savollar ----------
// Savol manbalari:
//  • Wikidata (Vikipediya ma'lumotlar bazasi) — bank-data.js (davlatlar, poytaxtlar, bayroqlar, elementlar)
//  • Matematik generatorlar — javob hisoblab chiqariladi, shuning uchun doim to'g'ri
//  • Qo'lda tekshirib yozilgan to'plamlar (tadbirkorlik, bog'cha)
// Har o'yinda savollar tasodifiy tanlanadi, mavzudagi barcha savollar ishlatilmaguncha takrorlanmaydi,
// javob variantlari ham har safar aralashtiriladi.
(() => {
  const D = window.BANK_DATA || { countries: [], elements: [] };

  // ---------- Yordamchilar ----------
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const uniq = a => [...new Set(a)];
  // Barqaror (seed) tasodifiy sonlar — generator savollarining ID lari har safar bir xil bo'lsin
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const fmt = n => n.toLocaleString('uz-UZ').replace(/,/g, ' ');

  // Raqamli javob uchun yaqin noto'g'ri variantlar
  function nearNumbers(ans, spread = 3, min = 0) {
    const set = new Set();
    for (let d = 1; set.size < 8 && d < 40; d++) {
      if (ans + d >= min) set.add(ans + d);
      if (ans - d >= min) set.add(ans - d);
      if (d === spread) set.add(ans + 10);
    }
    set.delete(ans);
    return [...set].map(String);
  }

  // item: { id, text, answer, pool[], visual?, flag? } → o'yin savoli
  function materialize(it) {
    const wrong = shuffle(uniq(it.pool.filter(x => x && x !== it.answer))).slice(0, 3);
    if (wrong.length < 3) return null;
    const options = shuffle([it.answer, ...wrong]);
    const q = { text: it.text, options, correct: options.indexOf(it.answer) };
    if (it.visual) q.visual = it.visual;
    if (it.flag) q.flag = it.flag;
    return q;
  }
  // Qo'lda yozilgan savol: [savol, to'g'ri, xato1, xato2, xato3]
  const fixed = (prefix, rows) => rows.map(([text, ans, ...wrong], i) => ({ id: `${prefix}:${i}`, text, answer: ans, pool: wrong }));

  // ================= BOG'CHA =================
  // Rang savollarida haqiqiy rang ko'rsatiladi (visual = #rrggbb → rangli doira)
  const COLORS = [['#ef4444', 'Qizil'], ['#f97316', "To'q sariq"], ['#facc15', 'Sariq'], ['#22c55e', 'Yashil'], ['#2563eb', "Ko'k"], ['#8b5cf6', 'Binafsha'], ['#92400e', 'Jigarrang'], ['#111111', 'Qora'], ['#ffffff', 'Oq'], ['#ec4899', 'Pushti'], ['#9ca3af', 'Kulrang'], ['#38bdf8', 'Havorang']];
  const ANIMALS = [['🐄', 'Sigir'], ['🐑', "Qo'y"], ['🐎', 'Ot'], ['🐔', 'Tovuq'], ['🐫', 'Tuya'], ['🐘', 'Fil'], ['🦁', 'Sher'], ['🐯', "Yo'lbars"], ['🐻', 'Ayiq'], ['🐰', 'Quyon'], ['🐸', 'Qurbaqa'], ['🐟', 'Baliq'], ['🦋', 'Kapalak'], ['🐝', 'Asalari'], ['🐢', 'Toshbaqa'], ['🐍', 'Ilon'], ['🦒', 'Jirafa'], ['🐒', 'Maymun'], ['🐧', 'Pingvin'], ['🦉', "Boyo'g'li"], ['🐺', "Bo'ri"], ['🦊', 'Tulki'], ['🐐', 'Echki'], ['🐕', 'It'], ['🐈', 'Mushuk'], ['🦆', "O'rdak"], ['🐓', "Xo'roz"], ['🐊', 'Timsoh'], ['🦓', 'Zebra'], ['🐿️', 'Olmaxon'], ['🦔', 'Tipratikan'], ['🐜', 'Chumoli']];
  const FRUITS = [['🍎', 'Olma'], ['🍐', 'Nok'], ['🍇', 'Uzum'], ['🍌', 'Banan'], ['🍉', 'Tarvuz'], ['🍒', 'Gilos'], ['🍑', 'Shaftoli'], ['🍋', 'Limon'], ['🍊', 'Apelsin'], ['🍓', 'Qulupnay'], ['🥕', 'Sabzi'], ['🥒', 'Bodring'], ['🍅', 'Pomidor'], ['🧅', 'Piyoz'], ['🥔', 'Kartoshka'], ['🍆', 'Baqlajon'], ['🌽', "Makkajo'xori"], ['🍈', 'Qovun'], ['🥝', 'Kivi'], ['🍍', 'Ananas']];
  const SHAPES = [['▲', 'Uchburchak'], ['■', 'Kvadrat'], ['●', 'Doira'], ['★', 'Yulduz'], ['◆', 'Romb'], ['♥', 'Yurak'], ['▬', "To'rtburchak"]];
  // So'z va uning birinchi harfi (o'zbek lotin alifbosi: O', G', Sh, Ch alohida harf)
  const WORDS = [['🍎', 'Olma', 'O'], ['🐟', 'Baliq', 'B'], ['🌸', 'Gul', 'G'], ['🐘', 'Fil', 'F'], ['🐐', 'Echki', 'E'], ['🌳', 'Daraxt', 'D'], ['🍉', 'Tarvuz', 'T'], ['🐱', 'Mushuk', 'M'], ['🐻', 'Ayiq', 'A'], ['🐰', 'Quyon', 'Q'], ['🍇', 'Uzum', 'U'], ['🦁', 'Sher', 'Sh'], ['🫖', 'Choynak', 'Ch'], ['🐓', "Xo'roz", 'X'], ['🍋', 'Limon', 'L'], ['🍐', 'Nok', 'N'], ['🐍', 'Ilon', 'I'], ['🦊', 'Tulki', 'T'], ['🐴', 'Ot', 'O'], ['🌙', 'Oy', 'O'], ['☀️', 'Quyosh', 'Q'], ['🍞', 'Non', 'N'], ['🥛', 'Sut', 'S'], ['🦋', 'Kapalak', 'K'], ['🐝', 'Asalari', 'A'], ['🌧️', "Yomg'ir", 'Y'], ['🍅', 'Pomidor', 'P'], ['🥕', 'Sabzi', 'S'], ['🐯', "Yo'lbars", 'Y'], ['🍑', 'Shaftoli', 'Sh'], ['🐒', 'Maymun', 'M'], ['🚗', 'Mashina', 'M'], ['✈️', 'Samolyot', 'S'], ['🏠', 'Uy', 'U'], ['📚', 'Kitob', 'K'], ['⚽', "To'p", 'T'], ['🦆', "O'rdak", "O'"], ['🌹', 'Atirgul', 'A'], ['🍯', 'Asal', 'A'], ['🥚', 'Tuxum', 'T'], ['🐄', 'Sigir', 'S'], ['🦒', 'Jirafa', 'J'], ['🐧', 'Pingvin', 'P'], ['💧', 'Suv', 'S'], ['⭐', 'Yulduz', 'Y'], ['🌈', 'Kamalak', 'K'], ['🐜', 'Chumoli', 'Ch'], ['🦅', 'Burgut', 'B'], ['🐊', 'Timsoh', 'T'], ['🍒', 'Gilos', 'G'], ['🔑', 'Kalit', 'K'], ['🎈', 'Shar', 'Sh'], ['🐢', 'Toshbaqa', 'T'], ['🧸', "O'yinchoq", "O'"], ['🦌', "Bug'u", 'B'], ['🍬', 'Konfet', 'K'], ['🎁', "Sovg'a", 'S'], ['🚂', 'Poyezd', 'P'], ['🐼', 'Panda', 'P'], ['🦓', 'Zebra', 'Z'], ['🌻', 'Kungaboqar', 'K'], ['🍦', 'Muzqaymoq', 'M'], ['🎹', 'Pianino', 'P'], ['🐞', 'Xonqizi', 'X'], ['🍄', "Qo'ziqorin", 'Q'], ['🛏️', "Karavot", 'K'], ['🚲', 'Velosiped', 'V'], ['📱', 'Telefon', 'T'], ['🪁', "Varrak", 'V'], ['🥟', 'Chuchvara', 'Ch'], ['🍚', 'Guruch', 'G'], ['🧵', 'Ip', 'I'], ['🥇', 'Medal', 'M'], ['🌊', "To'lqin", 'T'], ['⛄', 'Qorodam', 'Q'], ['🦜', "To'tiqush", 'T'], ['🏀', 'Basketbol', 'B'], ['🌵', 'Kaktus', 'K'], ['🦈', 'Akula', 'A'], ['🧲', 'Magnit', 'M'], ['🎻', 'Skripka', 'S'], ['🦚', "Tovus", 'T'], ['🍪', 'Pechenye', 'P']];
  const LETTERS = ['A', 'B', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'X', 'Y', 'Z', "O'", "G'", 'Sh', 'Ch'];
  const COUNT_ITEMS = [['🍎', 'olma'], ['⭐', 'yulduz'], ['🎈', 'shar'], ['🐟', 'baliq'], ['🌸', 'gul'], ['🍬', 'konfet'], ['🐥', "jo'ja"], ['🚗', 'mashina'], ['🦋', 'kapalak'], ['⚽', "to'p"]];
  const EASY_COUNTRIES = ['uz', 'kz', 'kg', 'tj', 'tm', 'af', 'ru', 'tr', 'cn', 'jp', 'kr', 'in', 'us', 'ca', 'br', 'gb', 'fr', 'de', 'it', 'es', 'eg', 'sa', 'ae', 'au', 'mx', 'ar', 'ua', 'ir', 'pk', 'gr'];

  const kids = {
    colors: () => COLORS.map(([e, n]) => ({ id: `kc:${n}`, text: 'Bu qaysi rang?', visual: e, answer: n, pool: COLORS.map(c => c[1]) })),
    animals: () => ANIMALS.map(([e, n]) => ({ id: `ka:${n}`, text: 'Bu qaysi hayvon?', visual: e, answer: n, pool: ANIMALS.map(a => a[1]) })),
    fruits: () => FRUITS.map(([e, n]) => ({ id: `kf:${n}`, text: 'Bu nima?', visual: e, answer: n, pool: FRUITS.map(a => a[1]) })),
    shapes: () => SHAPES.map(([e, n]) => ({ id: `ks:${n}`, text: 'Bu qaysi shakl?', visual: e, answer: n, pool: SHAPES.map(a => a[1]) })),
    count: () => COUNT_ITEMS.flatMap(([e, n]) => Array.from({ length: 10 }, (_, k) => ({
      id: `kn:${n}:${k + 1}`, text: `Nechta ${n} bor?`, visual: e.repeat(k + 1), answer: String(k + 1),
      pool: Array.from({ length: 10 }, (_, j) => String(j + 1)),
    }))),
    letters: () => WORDS.map(([e, w, l]) => ({ id: `kl:${w}`, text: `«${w}» so'zi qaysi harf bilan boshlanadi?`, visual: e, answer: l, pool: LETTERS })),
    flags: () => D.countries.filter(c => c.flag && EASY_COUNTRIES.includes(c.iso)).map(c => ({
      id: `kfl:${c.iso}`, text: 'Bu qaysi davlatning bayrog\'i?', flag: c.iso, answer: c.name,
      pool: D.countries.filter(x => EASY_COUNTRIES.includes(x.iso)).map(x => x.name),
    })),
    capitals: () => D.countries.filter(c => c.capital && EASY_COUNTRIES.includes(c.iso)).map(c => ({
      id: `kcp:${c.iso}`, text: `${c.name}ning poytaxti qaysi shahar?`, flag: c.flag ? c.iso : null, answer: c.capital,
      pool: D.countries.filter(x => x.capital && EASY_COUNTRIES.includes(x.iso)).map(x => x.capital),
    })),
  };

  // ================= BOSHLANG'ICH MATEMATIKA =================
  const math = {
    add20: () => { const r = []; for (let a = 1; a <= 19; a++) for (let b = 1; a + b <= 20; b++) r.push({ id: `ma:${a}+${b}`, text: `${a} + ${b} = ?`, answer: String(a + b), pool: nearNumbers(a + b) }); return r; },
    sub20: () => { const r = []; for (let a = 2; a <= 20; a++) for (let b = 1; b < a; b++) r.push({ id: `ms:${a}-${b}`, text: `${a} − ${b} = ?`, answer: String(a - b), pool: nearNumbers(a - b) }); return r; },
    addsub100: () => { const R = rng(100); const r = []; for (let i = 0; i < 300; i++) { const a = 10 + Math.floor(R() * 80), b = 1 + Math.floor(R() * 40); const plus = R() < 0.5 || b > a; const ans = plus ? a + b : a - b; r.push({ id: `m100:${i}`, text: `${a} ${plus ? '+' : '−'} ${b} = ?`, answer: String(ans), pool: nearNumbers(ans, 3) }); } return r; },
    mul: () => { const r = []; for (let a = 2; a <= 10; a++) for (let b = 1; b <= 10; b++) r.push({ id: `mm:${a}x${b}`, text: `${a} × ${b} = ?`, answer: String(a * b), pool: uniq([a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, a * b + 1, a * b - 2, a * b + 10]).filter(x => x > 0 && x !== a * b).map(String) }); return r; },
    div: () => { const r = []; for (let a = 2; a <= 10; a++) for (let b = 1; b <= 10; b++) r.push({ id: `md:${a * b}/${a}`, text: `${a * b} : ${a} = ?`, answer: String(b), pool: nearNumbers(b, 2, 1) }); return r; },
    compare: () => { const R = rng(7); const r = []; for (let i = 0; i < 200; i++) { const nums = uniq(Array.from({ length: 6 }, () => 1 + Math.floor(R() * 999))).slice(0, 4); if (nums.length < 4) continue; const max = Math.max(...nums); r.push({ id: `mc:${nums.join(',')}`, text: 'Eng katta sonni toping', answer: String(max), pool: nums.filter(n => n !== max).map(String) }); } return r; },
  };

  // ================= GEOGRAFIYA (Wikidata) =================
  const CONTINENTS = uniq(D.countries.map(c => c.continent).filter(Boolean));
  const inCont = cont => D.countries.filter(c => !cont || c.continent === cont);
  const geo = {
    capitals: cont => inCont(cont).filter(c => c.capital).map(c => ({
      id: `gc:${c.iso}`, text: `${c.name}ning poytaxti qaysi shahar?`, flag: c.flag ? c.iso : null, answer: c.capital,
      pool: inCont(cont).filter(x => x.capital).map(x => x.capital),
    })),
    capitalsRev: () => D.countries.filter(c => c.capital).map(c => ({
      id: `gcr:${c.iso}`, text: `${c.capital} qaysi davlatning poytaxti?`, answer: c.name,
      pool: D.countries.filter(x => x.continent === c.continent && x.iso !== c.iso).map(x => x.name),
    })),
    flags: cont => inCont(cont).filter(c => c.flag).map(c => ({
      id: `gf:${c.iso}`, text: "Bu qaysi davlatning bayrog'i?", flag: c.iso, answer: c.name,
      pool: inCont(cont).filter(x => x.iso !== c.iso).map(x => x.name),
    })),
    continents: () => D.countries.filter(c => c.continent).map(c => ({
      id: `gk:${c.iso}`, text: `${c.name} qaysi qit'ada joylashgan?`, flag: c.flag ? c.iso : null, answer: c.continent, pool: CONTINENTS,
    })),
    currency: () => D.countries.filter(c => c.currency).map(c => ({
      id: `gv:${c.iso}`, text: `${c.name}ning milliy valyutasi qaysi?`, flag: c.flag ? c.iso : null, answer: c.currency,
      pool: D.countries.map(x => x.currency).filter(Boolean),
    })),
  };

  // ================= KIMYO (Wikidata) =================
  const EL = D.elements;
  const chem = {
    symbol: max => EL.filter(e => e.n <= (max || 118)).map(e => ({ id: `cs:${e.n}`, text: `${e.name} elementining kimyoviy belgisi qaysi?`, answer: e.sym, pool: EL.filter(x => Math.abs(x.n - e.n) <= 12).map(x => x.sym) })),
    name: max => EL.filter(e => e.n <= (max || 118)).map(e => ({ id: `cn:${e.n}`, text: `«${e.sym}» qaysi elementning belgisi?`, visual: e.sym, answer: e.name, pool: EL.filter(x => Math.abs(x.n - e.n) <= 12).map(x => x.name) })),
    number: () => EL.map(e => ({ id: `cz:${e.n}`, text: `Tartib raqami ${e.n} bo'lgan element qaysi?`, answer: e.name, pool: EL.filter(x => Math.abs(x.n - e.n) <= 5).map(x => x.name) })),
  };

  // ================= TADBIRKORLIK =================
  const BIZ = {
    basics: [
      ['Tadbirkor kim?', "Foyda olish maqsadida tavakkal qilib biznes yurituvchi shaxs", 'Faqat davlat idorasida ishlaydigan xodim', 'Faqat tovar sotib oluvchi xaridor', 'Bankka omonat qo\'yuvchi shaxs'],
      ['Tadbirkorlik faoliyatining asosiy maqsadi nima?', 'Foyda olish', 'Soliq to\'lamaslik', 'Faqat xayriya qilish', 'Raqobatchilarni yo\'q qilish'],
      ['Biznesda tavakkalchilik (risk) nima?', 'Kutilgan natijaga erishmaslik ehtimoli', 'Kafolatlangan foyda', 'Davlat subsidiyasi', 'Bank krediti'],
      ['Startap nima?', "Tez o'sishga mo'ljallangan yangi kompaniya", 'Eski yirik korporatsiya', 'Davlat korxonasi', 'Notijorat jamg\'arma'],
      ['YaTT nimaning qisqartmasi?', 'Yakka tartibdagi tadbirkor', 'Yagona tijorat tashkiloti', 'Yirik tadbirkorlik tarmog\'i', 'Yuridik tadbirkorlik tizimi'],
      ['MChJ nimaning qisqartmasi?', "Mas'uliyati cheklangan jamiyat", 'Milliy chakana jamg\'arma', 'Mahalliy chorvachilik jamoasi', 'Mulkiy chegaralangan jamiyat'],
      ['G\'oyani sinash uchun yaratilgan eng sodda mahsulot versiyasi qanday ataladi?', 'MVP (minimal hayotiy mahsulot)', 'IPO', 'ROI', 'KPI'],
      ['Faqat shaxsiy mablag\' hisobiga biznesni rivojlantirish nima deyiladi?', 'Butstrapping', 'Lizing', 'Franchayzing', 'Faktoring'],
    ],
    plan: [
      ['Biznes-reja nima uchun kerak?', 'Maqsad, strategiya va moliyaviy rejani aniqlash uchun', 'Faqat soliq idorasiga topshirish uchun', 'Xodimlarga maosh hisoblash uchun', 'Faqat reklama qilish uchun'],
      ["Biznes-rejaning «Rezyume» bo'limida nima yoziladi?", 'Butun rejaning qisqacha mazmuni', 'Faqat rahbarning tarjimai holi', 'Xodimlar ro\'yxati', 'Ofis manzili'],
      ["Bozor tahlili bo'limida nima o'rganiladi?", 'Mijozlar, raqobatchilar va bozor hajmi', 'Faqat ofis jihozlari', 'Faqat xodimlar maoshi', 'Faqat logotip dizayni'],
      ["SWOT tahlilidagi «S» nimani bildiradi?", 'Kuchli tomonlar (Strengths)', 'Sotuvlar', 'Strategiya', 'Soliqlar'],
      ["SWOT tahlilidagi «W» nimani bildiradi?", 'Zaif tomonlar (Weaknesses)', 'Ish haqi', 'Ombor', 'Veb-sayt'],
      ["SWOT tahlilidagi «O» nimani bildiradi?", 'Imkoniyatlar (Opportunities)', 'Buyurtmalar', 'Ofis', 'Operatsiyalar'],
      ["SWOT tahlilidagi «T» nimani bildiradi?", 'Tahdidlar (Threats)', 'Texnologiya', 'Tovar', 'Talab'],
      ['Zararsizlik nuqtasi nima?', 'Daromad xarajatlarga teng bo\'ladigan nuqta', 'Eng yuqori foyda nuqtasi', 'Kompaniya yopiladigan sana', 'Eng arzon narx'],
    ],
    marketing: [
      ["Marketingdagi «4P» modeliga nimalar kiradi?", "Mahsulot, narx, joy, rag'batlantirish", 'Pul, personal, plan, paket', 'Narx, foyda, soliq, kredit', 'Ofis, ombor, transport, reklama'],
      ['Maqsadli auditoriya nima?', 'Mahsulot mo\'ljallangan asosiy mijozlar guruhi', 'Kompaniya xodimlari', 'Barcha aholi', 'Raqobatchilar'],
      ['Brend nima?', 'Kompaniya yoki mahsulotni ajratib turadigan nom, belgi va obraz', 'Faqat mahsulot narxi', 'Ombordagi tovar', 'Bank hisob raqami'],
      ['Bozorni segmentlash nima?', "Bozorni o'xshash ehtiyojli mijozlar guruhlariga bo'lish", 'Narxni pasaytirish', 'Do\'konni yopish', 'Xodimlarni bo\'limlarga ajratish'],
      ['Konversiya nima?', 'Saytga kirganlardan xarid qilganlar ulushi', 'Valyuta ayirboshlash kursi', 'Soliq stavkasi', 'Ombor hajmi'],
      ['USP nima?', 'Mahsulotning noyob savdo taklifi', 'Universal soliq to\'lovi', 'Ulgurji sotuv narxi', 'Umumiy sug\'urta polisi'],
      ['Qaysi biri raqamli marketingga misol bo\'ladi?', 'Ijtimoiy tarmoqlarda reklama', 'Ko\'cha devoriga e\'lon yopishtirish', 'Bozorda baqirib sotish', 'Varaqa tarqatish'],
      ['Mijozni jalb qilish xarajati qisqacha qanday ataladi?', 'CAC', 'ROE', 'QQS', 'GDP'],
    ],
    finance: [
      ['Daromad va xarajat orasidagi farq nima deyiladi?', 'Foyda (yoki zarar)', 'Aylanma', 'Kapital', 'Kredit'],
      ['Aylanma mablag\' nima?', 'Kundalik faoliyat uchun ishlatiladigan mablag\'lar', 'Faqat bino va yer', 'Kompaniya logotipi', 'Xodimlar soni'],
      ['Kredit nima?', 'Qaytarish sharti bilan olingan qarz mablag\'', 'Davlat sovg\'asi', 'Kompaniya foydasi', 'Soliq imtiyozi'],
      ['Foiz stavkasi nima?', 'Qarzdan foydalanganlik uchun to\'lov ulushi', 'Mahsulot chegirmasi', 'Xodim maoshi', 'Ijara muddati'],
      ['ROI ko\'rsatkichi nimani bildiradi?', 'Investitsiya qaytimi (rentabelligi)', 'Xodimlar soni', 'Ombor qoldig\'i', 'Soliq summasi'],
      ['Pul oqimi (cash flow) nima?', 'Biznesga kirib-chiqayotgan pul harakati', 'Faqat bank krediti', 'Mahsulot narxi', 'Ofis ijarasi'],
      ['Qaysi biri doimiy xarajatga misol?', 'Oylik ijara to\'lovi', 'Har bir mahsulot uchun xomashyo', 'Har buyurtma uchun yetkazib berish', 'Har bir mahsulot qadog\'i'],
      ['Rentabellik nimani ko\'rsatadi?', 'Biznesning foydalilik darajasini', 'Xodimlar yoshini', 'Ofis maydonini', 'Mahsulot rangini'],
    ],
    customers: [
      ['Mijozning qaytib kelishini nima eng ko\'p oshiradi?', 'Sifatli xizmat va ishonch', 'Narxni har kuni o\'zgartirish', 'Telefonga javob bermaslik', 'Reklamani ko\'paytirib sifatni pasaytirish'],
      ['Mijozdan fikr-mulohaza (feedback) olish nima uchun kerak?', 'Mahsulot va xizmatni yaxshilash uchun', 'Mijozni chalg\'itish uchun', 'Soliqni kamaytirish uchun', 'Narxni yashirish uchun'],
      ['CRM tizimi nima uchun ishlatiladi?', 'Mijozlar bilan munosabatlarni boshqarish uchun', 'Faqat maosh hisoblash uchun', 'Ombordagi haroratni o\'lchash uchun', 'Faqat logotip chizish uchun'],
      ['Shikoyat qilgan mijozga to\'g\'ri munosabat qaysi?', 'Tinglash, uzr so\'rash va muammoni hal qilish', 'E\'tiborsiz qoldirish', 'Mijozni ayblash', 'Telefonni o\'chirib qo\'yish'],
      ['Sodiq mijoz kim?', 'Doimiy ravishda shu kompaniyadan xarid qiluvchi mijoz', 'Bir marta kirib ketgan mijoz', 'Raqobatchi kompaniya xodimi', 'Faqat chegirma so\'raydigan odam'],
      ['NPS ko\'rsatkichi nimani o\'lchaydi?', 'Mijozlarning kompaniyani tavsiya qilishga tayyorligini', 'Kompaniya soliq qarzini', 'Ombordagi tovar sonini', 'Xodimlarning ish vaqtini'],
    ],
    market: [
      ['Raqobat nima?', 'Bir bozorda mijoz uchun korxonalar o\'rtasidagi bellashuv', 'Davlatning narx belgilashi', 'Kompaniyaning yopilishi', 'Xodimlar o\'rtasidagi bayram'],
      ['Monopoliya nima?', 'Bozorda bitta sotuvchining hukmronligi', 'Ko\'plab kichik sotuvchilar', 'Bepul savdo', 'Davlat banki'],
      ['Talab oshib, taklif o\'zgarmasa, narx odatda qanday o\'zgaradi?', 'Oshadi', 'Pasayadi', 'O\'zgarmaydi', 'Nolga tushadi'],
      ['Taklif oshib, talab o\'zgarmasa, narx odatda qanday o\'zgaradi?', 'Pasayadi', 'Oshadi', 'O\'zgarmaydi', 'Ikki baravar oshadi'],
      ['Raqobat ustunligi nima?', 'Kompaniyani raqobatchilardan yaxshiroq qiladigan xususiyat', 'Eng ko\'p xodimga ega bo\'lish', 'Eng qimmat ofis', 'Eng uzun nom'],
      ['Bozor ulushi nima?', 'Kompaniya sotuvlarining butun bozordagi ulushi', 'Aksiyaning bir dona narxi', 'Ombordagi tovar foizi', 'Xodimlar ulushi'],
    ],
    invest: [
      ['Investor kim?', 'Foyda olish uchun biznesga mablag\' kirituvchi shaxs', 'Kompaniyaning mijozi', 'Soliq inspektori', 'Ombor qorovuli'],
      ['Venchur kapital nima?', 'Yuqori riskli startaplarga kiritiladigan investitsiya', 'Davlat pensiyasi', 'Bank omonati', 'Oylik maosh'],
      ['Biznes farishtasi (angel investor) kim?', 'Erta bosqichdagi startapga shaxsiy pulini tikadigan investor', 'Kompaniya yuristi', 'Soliq maslahatchisi', 'Bank kassiri'],
      ['Kraudfanding nima?', 'Ko\'plab odamlardan kichik summalarda mablag\' yig\'ish', 'Bitta bankdan katta kredit olish', 'Davlatdan grant olish', 'Mulkni garovga qo\'yish'],
      ['Aksiya nima?', 'Kompaniya mulkidagi egalik ulushini tasdiqlovchi qimmatli qog\'oz', 'Chegirma kuponi', 'Ish shartnomasi', 'Soliq deklaratsiyasi'],
      ['Diversifikatsiya nima?', 'Riskni kamaytirish uchun mablag\'ni turli yo\'nalishlarga taqsimlash', 'Barcha pulni bitta loyihaga tikish', 'Kompaniyani yopish', 'Narxni oshirish'],
      ['Franchayzing nima?', 'Tanilgan brend va uning tizimidan haq evaziga foydalanish huquqi', 'Bepul reklama', 'Davlat buyurtmasi', 'Bank omonati'],
      ['Lizing nima?', 'Uskunani uzoq muddatli ijaraga olib, keyin sotib olish imkoniyati', 'Bir martalik sovg\'a', 'Soliq jarimasi', 'Xodimni ishdan bo\'shatish'],
    ],
    management: [
      ['Delegatsiya nima?', 'Vazifa va vakolatlarni xodimlarga topshirish', 'Barcha ishni faqat rahbar qilishi', 'Xodimlarni ishdan bo\'shatish', 'Ofisni ko\'chirish'],
      ['KPI nima?', 'Asosiy samaradorlik ko\'rsatkichlari', 'Kompaniya pochta indeksi', 'Kredit foiz stavkasi', 'Kassa apparati'],
      ['Missiya bayonoti nima?', 'Kompaniya nima uchun mavjudligini tushuntiruvchi qisqa bayon', 'Xodimlar ro\'yxati', 'Narxlar jadvali', 'Ofis qoidalari'],
      ["SMART maqsaddagi «M» harfi nimani bildiradi?", "O'lchanadigan (Measurable)", 'Marketing', 'Moliya', 'Menejment'],
      ["SMART maqsaddagi «T» harfi nimani bildiradi?", 'Muddati belgilangan (Time-bound)', 'Texnologik', 'Tovar', 'Talab'],
      ["SMART maqsaddagi «S» harfi nimani bildiradi?", 'Aniq (Specific)', 'Sotuv', 'Soliq', 'Sifat'],
      ['Yaxshi rahbarning asosiy xususiyati qaysi?', 'Jamoani umumiy maqsad sari ilhomlantira olish', 'Hech kimni tinglamaslik', 'Barcha qarorni sir tutish', 'Xodimlarni doim tanqid qilish'],
    ],
    digital: [
      ['E-tijorat nima?', 'Internet orqali tovar va xizmat sotish', 'Faqat bozorda savdo qilish', 'Pochta orqali xat yozish', 'Telefon ta\'mirlash'],
      ['Marketpleys nima?', 'Ko\'plab sotuvchilar mahsulot joylaydigan onlayn savdo maydoni', 'Bitta do\'konning ombori', 'Bank filiali', 'Soliq idorasi'],
      ['SEO nima uchun kerak?', 'Saytni qidiruv tizimlarida yuqori o\'rinlarga chiqarish uchun', 'Saytni o\'chirish uchun', 'Soliq hisoblash uchun', 'Xodim yollash uchun'],
      ['Dropshipping nima?', 'Tovarni omborda saqlamay, yetkazib beruvchi orqali mijozga jo\'natish', 'Tovarni dengizga tashlash', 'Faqat ulgurji sotuv', 'Do\'konni yopish'],
      ['Landing page nima?', 'Bitta taklifga bag\'ishlangan sotuvchi veb-sahifa', 'Samolyot qo\'nish maydoni', 'Kompaniya ombori', 'Bank kartasi'],
      ['Onlayn to\'lovlar xavfsizligi uchun nima muhim?', 'Ishonchli to\'lov tizimi va shifrlangan aloqa (HTTPS)', 'Parolni hammaga aytish', 'Karta ma\'lumotini chatda yuborish', 'Oddiy HTTP sayt'],
    ],
    accounting: [
      ['Buxgalteriya balansi nimani ko\'rsatadi?', 'Aktivlar, majburiyatlar va kapitalni', 'Faqat xodimlar sonini', 'Faqat reklama xarajatini', 'Ofis manzilini'],
      ['Aktiv nima?', 'Korxonaga tegishli va qiymatga ega resurs', 'Korxonaning qarzi', 'Soliq jarimasi', 'Xodimning ta\'tili'],
      ['Majburiyat nima?', 'Korxonaning boshqalarga bo\'lgan qarzi', 'Korxona foydasi', 'Ombordagi tovar', 'Kompaniya brendi'],
      ['Amortizatsiya nima?', 'Asosiy vositalar qiymatining vaqt o\'tishi bilan kamayishini hisobga olish', 'Narxni oshirish', 'Xodimga mukofot', 'Yangi filial ochish'],
      ['QQS nimaning qisqartmasi?', 'Qo\'shilgan qiymat solig\'i', 'Qishloq qurilish sohasi', 'Qimmatli qog\'ozlar savdosi', 'Qo\'shimcha qarz summasi'],
      ['Byudjet nima?', 'Ma\'lum davr uchun rejalashtirilgan daromad va xarajatlar', 'Kompaniya logotipi', 'Mijozlar ro\'yxati', 'Ombor kaliti'],
      ['Tannarx nima?', 'Mahsulotni ishlab chiqarish va sotishga ketgan xarajatlar', 'Mahsulotning sotuv narxi', 'Raqobatchi narxi', 'Soliq summasi'],
      ['Ustama (natsenka) nima?', 'Tannarx ustiga qo\'shiladigan foyda qismi', 'Soliq jarimasi', 'Bank foizi', 'Chegirma'],
    ],
  };
  const bizMath = {
    profit: () => { const R = rng(31); const r = []; for (let i = 0; i < 150; i++) { const rev = (20 + Math.floor(R() * 180)) * 100000, cost = Math.floor(rev * (0.3 + R() * 0.6) / 100000) * 100000, p = rev - cost; r.push({ id: `bp:${i}`, text: `Oylik daromad ${fmt(rev)} so'm, xarajat ${fmt(cost)} so'm. Foyda qancha?`, answer: `${fmt(p)} so'm`, pool: [p + 100000, p - 100000, p + 1000000, p * 2, rev + cost].filter(x => x > 0 && x !== p).map(x => `${fmt(x)} so'm`) }); } return r; },
    markup: () => { const R = rng(57); const pcts = [10, 15, 20, 25, 30, 40, 50]; const r = []; for (let i = 0; i < 150; i++) { const cost = (1 + Math.floor(R() * 40)) * 5000, pct = pcts[Math.floor(R() * pcts.length)], price = cost + cost * pct / 100; r.push({ id: `bm:${i}`, text: `Tannarx ${fmt(cost)} so'm. ${pct}% ustama qo'yilsa, sotuv narxi qancha bo'ladi?`, answer: `${fmt(price)} so'm`, pool: [cost * pct / 100, cost + cost * (pct + 10) / 100, cost + cost * Math.max(5, pct - 5) / 100, cost * 2, price + 5000].filter(x => x > 0 && x !== price).map(x => `${fmt(Math.round(x))} so'm`) }); } return r; },
    breakeven: () => { const R = rng(91); const r = []; for (let i = 0; i < 150; i++) { const unitMargin = (1 + Math.floor(R() * 10)) * 1000, q = (5 + Math.floor(R() * 50)) * 10, fixedC = unitMargin * q, varC = (1 + Math.floor(R() * 20)) * 1000, price = varC + unitMargin; r.push({ id: `bb:${i}`, text: `Doimiy xarajat ${fmt(fixedC)} so'm, bitta mahsulot narxi ${fmt(price)} so'm, o'zgaruvchan xarajat ${fmt(varC)} so'm. Zararsizlik uchun nechta mahsulot sotish kerak?`, answer: `${fmt(q)} ta`, pool: [q + 10, q - 10, q * 2, Math.round(fixedC / price), q + 50].filter(x => x > 0 && x !== q).map(x => `${fmt(x)} ta`) }); } return r; },
  };

  // ================= KATALOG =================
  const CATALOG = [
    { id: 'kids', icon: '🧸', title: "Bog'cha", desc: 'Quvnoq va oson savollar', timer: 30, topics: [
      { id: 'k-colors', icon: '🎨', title: 'Ranglar', build: kids.colors },
      { id: 'k-animals', icon: '🐘', title: 'Hayvonlar', build: kids.animals },
      { id: 'k-fruits', icon: '🍎', title: 'Mevalar va sabzavotlar', build: kids.fruits },
      { id: 'k-count', icon: '🔢', title: 'Sanashni o\'rganamiz', build: kids.count },
      { id: 'k-letters', icon: '🔤', title: 'Harflar', build: kids.letters },
      { id: 'k-shapes', icon: '🔷', title: 'Shakllar', build: kids.shapes },
      { id: 'k-flags', icon: '🚩', title: 'Bayroqlarni tanish', build: kids.flags },
      { id: 'k-capitals', icon: '🏙️', title: 'Mashhur poytaxtlar', build: kids.capitals },
    ] },
    { id: 'primary', icon: '✏️', title: "Boshlang'ich sinflar", desc: 'Matematika (1–4-sinf)', timer: 30, topics: [
      { id: 'm-add20', icon: '➕', title: "Qo'shish (20 gacha)", build: math.add20 },
      { id: 'm-sub20', icon: '➖', title: 'Ayirish (20 gacha)', build: math.sub20 },
      { id: 'm-100', icon: '💯', title: "Qo'shish va ayirish (100 gacha)", build: math.addsub100 },
      { id: 'm-mul', icon: '✖️', title: "Ko'paytirish jadvali", build: math.mul },
      { id: 'm-div', icon: '➗', title: "Bo'lish", build: math.div },
      { id: 'm-compare', icon: '⚖️', title: 'Sonlarni taqqoslash', build: math.compare },
    ] },
    { id: 'geo', icon: '🌍', title: 'Geografiya', desc: 'Dunyo davlatlari · Wikidata', timer: 20, topics: [
      { id: 'g-cap', icon: '🏛️', title: 'Davlatlar poytaxtlari', build: () => geo.capitals() },
      { id: 'g-cap-rev', icon: '📍', title: 'Poytaxt qaysi davlatniki?', build: geo.capitalsRev },
      { id: 'g-flags', icon: '🚩', title: 'Dunyo bayroqlari', build: () => geo.flags() },
      { id: 'g-cont', icon: '🗺️', title: "Davlat qaysi qit'ada?", build: geo.continents },
      { id: 'g-cur', icon: '💱', title: 'Milliy valyutalar', build: geo.currency },
      ...CONTINENTS.flatMap(c => [
        { id: `g-cap-${c}`, icon: '🏙️', title: `${c} poytaxtlari`, build: () => geo.capitals(c) },
        { id: `g-flag-${c}`, icon: '🏳️', title: `${c} bayroqlari`, build: () => geo.flags(c) },
      ]),
    ] },
    { id: 'chem', icon: '⚗️', title: 'Kimyo', desc: 'Kimyoviy elementlar · Wikidata', timer: 20, topics: [
      { id: 'c-first20', icon: '🧪', title: 'Birinchi 20 ta element belgisi', build: () => chem.symbol(20) },
      { id: 'c-sym', icon: '🔬', title: 'Element belgilari (barchasi)', build: () => chem.symbol() },
      { id: 'c-name', icon: '🏷️', title: 'Belgi qaysi elementniki?', build: () => chem.name() },
      { id: 'c-num', icon: '#️⃣', title: 'Tartib raqami bo\'yicha', build: chem.number },
    ] },
    { id: 'biz', icon: '💼', title: 'Tadbirkorlik', desc: 'Biznes asoslari va hisob-kitob', timer: 25, topics: [
      { id: 'b-basics', icon: '🚀', title: 'Tadbirkorlik asoslari', build: () => fixed('b1', BIZ.basics) },
      { id: 'b-plan', icon: '📋', title: 'Biznes-reja va SWOT', build: () => fixed('b2', BIZ.plan) },
      { id: 'b-marketing', icon: '📣', title: 'Marketing', build: () => fixed('b3', BIZ.marketing) },
      { id: 'b-finance', icon: '💰', title: 'Moliya asoslari', build: () => fixed('b4', BIZ.finance) },
      { id: 'b-customers', icon: '🤝', title: 'Mijozlar bilan ishlash', build: () => fixed('b5', BIZ.customers) },
      { id: 'b-market', icon: '📊', title: 'Bozor va raqobat', build: () => fixed('b6', BIZ.market) },
      { id: 'b-invest', icon: '📈', title: 'Investitsiya va moliyalashtirish', build: () => fixed('b7', BIZ.invest) },
      { id: 'b-management', icon: '🧭', title: 'Boshqaruv va jamoa', build: () => fixed('b8', BIZ.management) },
      { id: 'b-digital', icon: '🛒', title: 'Raqamli biznes va e-tijorat', build: () => fixed('b9', BIZ.digital) },
      { id: 'b-accounting', icon: '🧾', title: 'Buxgalteriya asoslari', build: () => fixed('b10', BIZ.accounting) },
      { id: 'b-profit', icon: '🧮', title: 'Masala: foyda hisoblash', build: bizMath.profit },
      { id: 'b-markup', icon: '🏷️', title: 'Masala: ustama va narx', build: bizMath.markup },
      { id: 'b-breakeven', icon: '⚖️', title: 'Masala: zararsizlik nuqtasi', build: bizMath.breakeven },
    ] },
  ];

  // Mavzu savollari bir marta quriladi va keshlanadi
  const cache = new Map();
  function items(topic) {
    if (!cache.has(topic.id)) cache.set(topic.id, topic.build().filter(it => it && it.answer && it.pool));
    return cache.get(topic.id);
  }
  // Kategoriya mavzulari to'g'ridan-to'g'ri (topics) yoki guruhlar ichida (groups — masalan fakultetlar) bo'lishi mumkin
  const topicsOf = c => (c.groups ? c.groups.flatMap(g => g.topics) : c.topics);
  const findTopic = id => { for (const c of CATALOG) for (const t of topicsOf(c)) if (t.id === id) return { cat: c, topic: t }; return null; };

  // ---------- Takrorlanmaydigan tasodifiy tanlash ----------
  const USED_KEY = 'apex-used-';
  function getUsed(id) { try { return new Set(JSON.parse(localStorage.getItem(USED_KEY + id)) || []); } catch { return new Set(); } }
  function setUsed(id, set) { try { localStorage.setItem(USED_KEY + id, JSON.stringify([...set])); } catch {} }

  function pick(topicId, n) {
    const f = findTopic(topicId);
    if (!f) return [];
    const all = items(f.topic);
    let used = getUsed(topicId);
    let fresh = all.filter(it => !used.has(it.id));
    // Yangi savollar yetmasa — sikl qaytadan boshlanadi (shu o'yin ichida baribir takrorlanmaydi)
    if (fresh.length < n) { used = new Set(); fresh = all; }
    const chosen = [];
    for (const it of shuffle(fresh)) {
      if (chosen.length >= n) break;
      const q = materialize(it);
      if (q) { chosen.push(q); used.add(it.id); }
    }
    setUsed(topicId, used);
    return chosen;
  }

  // ================= SAHIFA =================
  let catId = 'kids';
  let groupId = null;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function render() {
    const tabs = document.getElementById('lib-tabs');
    const grid = document.getElementById('lib-grid');
    if (!tabs || !grid) return;
    tabs.innerHTML = CATALOG.map(c => `<button class="lib-tab ${c.id === catId ? 'on' : ''}" data-cat="${c.id}"><span>${c.icon}</span>${esc(c.title)}</button>`).join('');
    const cat = CATALOG.find(c => c.id === catId);
    const all = topicsOf(cat);
    document.getElementById('lib-cat-desc').textContent = `${cat.desc} · ${all.length} ta mavzu · ${all.reduce((s, t) => s + items(t).length, 0).toLocaleString('uz-UZ')} ta savol`;
    const groupsEl = document.getElementById('lib-groups');
    let list = all;
    if (cat.groups) {
      if (!cat.groups.some(g => g.id === groupId)) groupId = cat.groups[0].id;
      groupsEl.hidden = false;
      groupsEl.innerHTML = cat.groups.map(g => `<button class="lib-tab sub ${g.id === groupId ? 'on' : ''}" data-group="${g.id}"><span>${g.icon}</span>${esc(g.title)} <small>${g.topics.length}</small></button>`).join('');
      list = cat.groups.find(g => g.id === groupId).topics;
    } else if (groupsEl) { groupsEl.hidden = true; groupsEl.innerHTML = ''; }
    grid.innerHTML = list.map(t => {
      const total = items(t).length, left = total - getUsed(t.id).size;
      return `<div class="lib-card cat-${cat.id}" data-topic="${t.id}">
        <div class="lib-icon">${t.icon}</div>
        <h3>${esc(t.title)}</h3>
        <div class="lib-meta"><b>${total}</b> ta savol${left < total ? ` · <span title="Takrorlanmaslik uchun hali berilmagan savollar">${left} ta yangi</span>` : ''}</div>
        <button class="btn btn-primary lib-play" data-play-topic="${t.id}" ${total < 4 ? 'disabled' : ''}>▶ O'ynash</button>
      </div>`;
    }).join('');
  }

  document.addEventListener('click', e => {
    const tab = e.target.closest('[data-cat]');
    if (tab) { catId = tab.dataset.cat; return render(); }
    const grp = e.target.closest('[data-group]');
    if (grp) { groupId = grp.dataset.group; return render(); }
    const play = e.target.closest('[data-play-topic]');
    if (play) return startTopic(play.dataset.playTopic);
    const nav = e.target.closest('[data-page="library"], [data-goto="library"]');
    if (nav) setTimeout(render, 0);
  });

  function startTopic(id) {
    const f = findTopic(id);
    if (!f || !window.ApexGame) return;
    const n = Number(document.getElementById('lib-count').value) || 10;
    const timerSel = document.getElementById('lib-timer').value;
    const timer = timerSel === 'auto' ? f.cat.timer : Number(timerSel);
    const questions = pick(id, Math.min(n, items(f.topic).length));
    if (!questions.length) return;
    window.ApexGame.startCustom({ name: `${f.topic.title} · ${f.cat.title}`, questions, timer });
    setTimeout(render, 500);
  }

  // Boshqa modullar uchun (qidiruv)
  window.ApexLibrary = {
    addCategory(cat) { CATALOG.push(cat); render(); },
    addGroup(catIdArg, g) { const c = CATALOG.find(x => x.id === catIdArg); if (c && c.groups) { c.groups.push(g); render(); } },
    topics: () => CATALOG.flatMap(c => topicsOf(c).map(t => ({ id: t.id, title: t.title, icon: t.icon, cat: c.title, catId: c.id, count: items(t).length }))),
    play: startTopic,
    open(catIdArg) { catId = catIdArg; showPage('library'); render(); },
    // sinov uchun
    _items: id => { const f = findTopic(id); return f ? items(f.topic) : []; },
    _pick: pick,
    _materialize: materialize,
  };
  render();
})();
