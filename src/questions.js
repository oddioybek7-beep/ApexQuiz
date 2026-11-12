// Viktorina savollari: [savol, [4 ta variant], to'g'ri javob indeksi (0-3)]
// Tartib renderer.js dagi LEVELS[daraja].quizzes tartibiga mos.
const QUIZ_QUESTIONS = {
  middle: [
    [ // Umumiy bilim
      ['Bir haftada necha kun bor?', ['5', '6', '7', '8'], 2],
      ['Quyosh qaysi tomondan chiqadi?', ["G'arb", 'Sharq', 'Shimol', 'Janub'], 1],
      ['Eng katta okean qaysi?', ['Atlantika', 'Hind', 'Shimoliy Muz', 'Tinch'], 3],
      ['Kamalakda nechta rang bor?', ['5', '6', '7', '9'], 2],
    ],
    [ // Matematika asoslari
      ['7 × 8 = ?', ['54', '56', '64', '48'], 1],
      ['100 ning yarmi nechaga teng?', ['25', '40', '50', '60'], 2],
      ['Uchburchakning nechta burchagi bor?', ['2', '3', '4', '5'], 1],
      ['15 + 27 = ?', ['42', '32', '43', '41'], 0],
    ],
    [ // O'zbekiston tarixi
      ["O'zbekiston mustaqilligi qaysi yili e'lon qilingan?", ['1990', '1991', '1992', '1993'], 1],
      ["Amir Temur qaysi shahar yaqinida tug'ilgan?", ['Samarqand', 'Buxoro', 'Shahrisabz', 'Xiva'], 2],
      ["O'zbekistonning poytaxti qaysi shahar?", ['Samarqand', 'Toshkent', 'Buxoro', 'Namangan'], 1],
      ['Registon maydoni qaysi shaharda joylashgan?', ['Toshkent', 'Buxoro', 'Xiva', 'Samarqand'], 3],
    ],
  ],
  normal: [
    [ // Geografiya
      ['Dunyodagi eng uzun daryo qaysi?', ['Amazonka', 'Nil', 'Yangtszi', 'Missisipi'], 1],
      ["Dunyodagi eng baland tog' cho'qqisi?", ['K2', 'Everest', 'Elbrus', 'Monblan'], 1],
      ['Avstraliyaning poytaxti qaysi shahar?', ['Sidney', 'Melburn', 'Kanberra', 'Pert'], 2],
      ['Orol dengizi qaysi davlatlar hududida?', ["O'zbekiston va Qozog'iston", 'Turkmaniston va Eron', "Rossiya va Qozog'iston", "Tojikiston va Qirg'iziston"], 0],
    ],
    [ // Fizika
      ["Yorug'likning vakuumdagi tezligi taxminan qancha?", ['300 000 km/s', '150 000 km/s', '30 000 km/s', '1 000 000 km/s'], 0],
      ['Kuchning SI birligi qaysi?', ['Joul', 'Vatt', 'Nyuton', 'Paskal'], 2],
      ['Dengiz sathida suv necha °C da qaynaydi?', ['90', '100', '110', '120'], 1],
      ['Erkin tushish tezlanishi taxminan qancha?', ['9,8 m/s²', '8,9 m/s²', '10,8 m/s²', '6,7 m/s²'], 0],
    ],
    [ // Ingliz tili
      ['"Apple" so\'zining tarjimasi?', ['Nok', 'Olma', 'Uzum', 'Shaftoli'], 1],
      ['"I ___ a student" — bo\'sh joyga nima qo\'yiladi?', ['is', 'are', 'am', 'be'], 2],
      ['"Go" fe\'lining o\'tgan zamon shakli?', ['goed', 'went', 'gone', 'going'], 1],
      ['"Beautiful" so\'zining ma\'nosi?', ['Chiroyli', 'Katta', 'Tez', 'Aqlli'], 0],
    ],
  ],
  professional: [
    [ // Dasturlash
      ['HTML nimaning qisqartmasi?', ['HyperText Markup Language', 'High Tech Modern Language', 'Home Tool Markup Language', 'Hyper Transfer Machine Language'], 0],
      ['JavaScript\'da typeof null natijasi?', ['"null"', '"undefined"', '"object"', '"number"'], 2],
      ['Binar qidiruvning vaqt murakkabligi?', ['O(n)', 'O(log n)', 'O(n²)', 'O(1)'], 1],
      ["Git'da yangi branch yaratish buyrug'i?", ['git branch nom', 'git new nom', 'git create nom', 'git make nom'], 0],
    ],
    [ // Oliy matematika
      ['sin(x) funksiyaning hosilasi?', ['cos(x)', '−cos(x)', '−sin(x)', 'tan(x)'], 0],
      ['∫ 2x dx = ?', ['x² + C', '2x² + C', 'x + C', '2 + C'], 0],
      ['lim (x→0) sin(x)/x = ?', ['0', '1', '∞', 'Mavjud emas'], 1],
      ['e soni taxminan nechaga teng?', ['2,718', '3,141', '1,618', '2,236'], 0],
    ],
    [ // Jahon tarixi
      ['Ikkinchi jahon urushi qaysi yili tugagan?', ['1943', '1944', '1945', '1946'], 2],
      ['Kolumb Amerikaga qaysi yili yetib kelgan?', ['1492', '1500', '1488', '1512'], 0],
      ["Buyuk Ipak yo'li qaysi qit'alarni bog'lagan?", ['Osiyo va Yevropa', 'Afrika va Amerika', 'Avstraliya va Osiyo', 'Yevropa va Amerika'], 0],
      ['Fransuz inqilobi qaysi yili boshlangan?', ['1776', '1789', '1812', '1848'], 1],
    ],
  ],
};
