// ---------- Universitet: gumanitar va tabiiy fakultetlar ----------
// Qo'lda yozilgan savollar: [savol, to'g'ri javob, xato 1, xato 2, xato 3]
// Faqat aniq, umume'tirof etilgan faktlar kiritilgan.
(() => {
  if (!window.ApexLibrary || !window.ApexLibrary.addGroup) return;
  const fixed = (prefix, rows) => rows.map(([text, ans, ...wrong], i) => ({ id: `${prefix}:${i}`, text, answer: ans, pool: wrong }));
  // Asar → muallif juftliklaridan savol (xato variantlar boshqa mualliflardan olinadi)
  const pairs = (prefix, tpl, rows) => { const all = [...new Set(rows.map(r => r[1]))]; return rows.map(([a, b], i) => ({ id: `${prefix}:${i}`, text: tpl(a), answer: b, pool: all })); };
  const G = (id, icon, title, topics) => window.ApexLibrary.addGroup('uni', { id, icon, title, topics: topics.map(([t, ic, build], i) => ({ id: `${id}-${i + 1}`, icon: ic, title: t, build })) });

  // ===================== TARIX =====================
  G('ut', '🏺', 'Tarix', [
    ["O'zbekiston tarixi", '🇺🇿', () => fixed('ut1', [
      ["O'zbekiston davlat mustaqilligi qachon e'lon qilingan?", '1991-yil 31-avgust', '1990-yil 20-iyun', '1992-yil 8-dekabr', '1989-yil 21-oktabr'],
      ["O'zbekiston Respublikasi Konstitutsiyasi qachon qabul qilingan?", '1992-yil 8-dekabr', '1991-yil 31-avgust', '1993-yil 1-yanvar', '1990-yil 24-mart'],
      ['Amir Temur qaysi yili tug\'ilgan?', '1336-yil', '1405-yil', '1220-yil', '1441-yil'],
      ['Amir Temur davlatining poytaxti qaysi shahar edi?', 'Samarqand', 'Buxoro', 'Xiva', 'Hirot'],
      ['Mirzo Ulug\'bek fanning qaysi sohasida mashhur bo\'lgan?', 'Astronomiya', 'Tibbiyot', 'Kimyo', 'Geologiya'],
      ['Alisher Navoiy qaysi shaharda tug\'ilgan?', 'Hirot', 'Samarqand', 'Buxoro', 'Toshkent'],
      ['Boburiylar sulolasi qaysi hududda hukmronlik qilgan?', 'Hindiston', 'Misr', 'Xitoy', 'Yunoniston'],
      ["Milliy valyuta — so'm qaysi yili muomalaga kiritilgan?", '1994-yil', '1991-yil', '1996-yil', '2000-yil'],
      ['Al-Xorazmiy qaysi fanning asoschilaridan hisoblanadi?', 'Algebra', 'Genetika', 'Sotsiologiya', 'Geologiya'],
      ["«Tib qonunlari» asarining muallifi kim?", 'Abu Ali ibn Sino', 'Abu Rayhon Beruniy', 'Al-Farg\'oniy', 'Mirzo Ulug\'bek'],
      ['Amir Temur qaysi yili vafot etgan?', '1405-yil', '1336-yil', '1449-yil', '1501-yil'],
      ["«O'zbek tiliga davlat tili maqomi» berilgan qonun qachon qabul qilingan?", '1989-yil 21-oktabr', '1991-yil 31-avgust', '1992-yil 8-dekabr', '1995-yil 21-dekabr'],
    ])],
    ['Jahon tarixi', '🌐', () => fixed('ut2', [
      ['Birinchi jahon urushi qaysi yillarda bo\'lgan?', '1914–1918', '1939–1945', '1904–1905', '1812–1814'],
      ['Ikkinchi jahon urushi qaysi yillarda bo\'lgan?', '1939–1945', '1914–1918', '1941–1944', '1936–1939'],
      ['Buyuk fransuz inqilobi qaysi yili boshlangan?', '1789-yil', '1776-yil', '1848-yil', '1917-yil'],
      ['Xristofor Kolumb Amerikaga qaysi yili yetib borgan?', '1492-yil', '1453-yil', '1519-yil', '1607-yil'],
      ['AQSh Mustaqillik deklaratsiyasi qaysi yili qabul qilingan?', '1776-yil', '1789-yil', '1812-yil', '1865-yil'],
      ['Berlin devori qaysi yili qulagan?', '1989-yil', '1961-yil', '1991-yil', '1975-yil'],
      ['SSSR qaysi yili parchalangan?', '1991-yil', '1985-yil', '1989-yil', '1993-yil'],
      ['Birlashgan Millatlar Tashkiloti qaysi yili tuzilgan?', '1945-yil', '1919-yil', '1939-yil', '1955-yil'],
      ['Kosmosga uchgan birinchi inson kim?', 'Yuriy Gagarin', 'Nil Armstrong', 'German Titov', 'Aleksey Leonov'],
      ['Oyga birinchi bo\'lib qadam qo\'ygan inson kim?', 'Nil Armstrong', 'Yuriy Gagarin', 'Bazz Oldrin', 'Jon Glenn'],
      ['G\'arbiy Rim imperiyasi qaysi yili qulagan?', '476-yil', '1453-yil', '395-yil', '800-yil'],
      ['Konstantinopol usmoniylar tomonidan qaysi yili fath etilgan?', '1453-yil', '1492-yil', '1204-yil', '1517-yil'],
    ])],
  ]);

  // ===================== BIOLOGIYA =====================
  G('ub', '🧬', 'Biologiya', [
    ['Hujayra va genetika', '🔬', () => fixed('ub1', [
      ['Hujayraning «energiya stansiyasi» deb qaysi organoid ataladi?', 'Mitoxondriya', 'Ribosoma', 'Lizosoma', 'Golji apparati'],
      ['Fotosintez qaysi organoidda sodir bo\'ladi?', 'Xloroplast', 'Mitoxondriya', 'Yadro', 'Ribosoma'],
      ['Irsiy axborot qaysi molekulada saqlanadi?', 'DNK', 'ATF', 'Glyukoza', 'Gemoglobin'],
      ['Oqsil sintezi qaysi organoidda amalga oshadi?', 'Ribosoma', 'Lizosoma', 'Vakuola', 'Xloroplast'],
      ['O\'simlik hujayrasi devori asosan nimadan tashkil topgan?', 'Sellyuloza', 'Xitin', 'Keratin', 'Kraxmal'],
      ['Odamning tana (somatik) hujayrasida nechta xromosoma bor?', '46', '23', '48', '44'],
      ['Tana hujayralarining bo\'linish usuli qanday ataladi?', 'Mitoz', 'Meyoz', 'Kurtaklanish', 'Konyugatsiya'],
      ['Jinsiy hujayralar qaysi bo\'linish natijasida hosil bo\'ladi?', 'Meyoz', 'Mitoz', 'Amitoz', 'Fragmentatsiya'],
      ['Fotosintez jarayonida qaysi gaz ajralib chiqadi?', 'Kislorod', 'Azot', 'Karbonat angidrid', 'Vodorod'],
      ['Hujayra nazariyasining asoschilari kimlar?', 'Shleyden va Shvann', 'Uotson va Krik', 'Darvin va Uolles', 'Paster va Kox'],
      ['DNK qo\'sh spirali modelini kimlar taklif qilgan?', 'Uotson va Krik', 'Shleyden va Shvann', 'Mendel va Morgan', 'Paster va Kox'],
      ['Irsiyat qonunlarini kim kashf etgan?', 'Gregor Mendel', 'Charlz Darvin', 'Lui Paster', 'Robert Guk'],
    ])],
    ['Odam anatomiyasi', '🫀', () => fixed('ub2', [
      ['Katta yoshli odam skeletida nechta suyak bor?', '206', '180', '250', '300'],
      ['Odam yuragi nechta kameradan iborat?', '4', '2', '3', '5'],
      ['Odam organizmidagi eng katta bez qaysi?', 'Jigar', 'Oshqozon osti bezi', 'Qalqonsimon bez', 'Buyrak usti bezi'],
      ['Qonda kislorodni qaysi hujayralar tashiydi?', 'Eritrotsitlar', 'Leykotsitlar', 'Trombotsitlar', 'Limfotsitlar'],
      ['Insulin gormonini qaysi a\'zo ishlab chiqaradi?', 'Oshqozon osti bezi', 'Jigar', 'Buyrak', 'Taloq'],
      ['Odam tanasidagi eng uzun suyak qaysi?', 'Son suyagi', 'Yelka suyagi', 'Boldir suyagi', 'Umurtqa'],
      ['Qon ivishida qaysi qon elementlari ishtirok etadi?', 'Trombotsitlar', 'Eritrotsitlar', 'Leykotsitlar', 'Neyronlar'],
      ['Organizmni yuqumli kasalliklardan qaysi hujayralar himoya qiladi?', 'Leykotsitlar', 'Eritrotsitlar', 'Trombotsitlar', 'Neyronlar'],
      ['AB0 tizimi bo\'yicha nechta qon guruhi mavjud?', '4', '2', '3', '6'],
      ['Harakat muvozanatini miyaning qaysi qismi boshqaradi?', 'Miyacha', 'Uzunchoq miya', 'Peshona bo\'lagi', 'Gipofiz'],
      ['Gaz almashinuvi o\'pkaning qaysi qismida sodir bo\'ladi?', 'Alveolalar', 'Traxeya', 'Bronxlar', 'Hiqildoq'],
      ['Sog\'lom odamning normal tana harorati taxminan qancha?', '36,6 °C', '35,0 °C', '38,0 °C', '34,5 °C'],
    ])],
    ['Mikrobiologiya va biotexnologiya', '🦠', () => fixed('ub3', [
      ['Penitsillinni kim kashf etgan?', 'Aleksandr Fleming', 'Lui Paster', 'Robert Kox', 'Edvard Jenner'],
      ['Pasterizatsiya usulini kim ishlab chiqqan?', 'Lui Paster', 'Aleksandr Fleming', 'Robert Kox', 'Antoni van Levenguk'],
      ['Mikroorganizmlarni mikroskopda birinchi bo\'lib kim kuzatgan?', 'Antoni van Levenguk', 'Lui Paster', 'Gregor Mendel', 'Charlz Darvin'],
      ['Sil kasalligi qo\'zg\'atuvchisini kim kashf etgan?', 'Robert Kox', 'Lui Paster', 'Aleksandr Fleming', 'Ilya Mechnikov'],
      ['Antibiotiklar asosan nimalarga qarshi ta\'sir qiladi?', 'Bakteriyalarga', 'Viruslarga', 'Vitaminlarga', 'Gormonlarga'],
      ['Achitqi qaysi organizmlar guruhiga kiradi?', 'Zamburug\'lar', 'Bakteriyalar', 'Viruslar', 'Suvo\'tlar'],
      ['PZR (polimeraza zanjir reaksiyasi) nima uchun ishlatiladi?', 'DNK nusxalarini ko\'paytirish uchun', 'Qon bosimini o\'lchash uchun', 'Oqsilni parchalash uchun', 'Suvni tozalash uchun'],
      ['GMO qisqartmasi nimani bildiradi?', 'Genetik modifikatsiyalangan organizm', 'Global mikrobiologiya organi', 'Gormonal modda oksidi', 'Genlar majmuasi omili'],
      ['Klonlangan birinchi sutemizuvchi qaysi hayvon?', 'Dolli ismli qo\'y', 'Layka ismli it', 'Sichqon', 'Maymun'],
      ['Chechakka qarshi birinchi vaksinani kim yaratgan?', 'Edvard Jenner', 'Lui Paster', 'Robert Kox', 'Aleksandr Fleming'],
    ])],
  ]);

  // ===================== HUQUQSHUNOSLIK =====================
  G('uh', '⚖️', 'Huquqshunoslik', [
    ['Davlat va huquq asoslari', '📜', () => fixed('uh1', [
      ['Konstitutsiya nima?', 'Davlatning asosiy qonuni', 'Hukumat qarori', 'Xalqaro shartnoma', 'Sud hukmi'],
      ['Hokimiyatlar bo\'linishi tamoyiliga ko\'ra hokimiyat qaysi tarmoqlarga bo\'linadi?', 'Qonun chiqaruvchi, ijro etuvchi va sud', 'Markaziy, viloyat va tuman', 'Harbiy, fuqarolik va diniy', 'Davlat, xususiy va jamoat'],
      ["O'zbekiston Oliy Majlisi qaysi palatalardan iborat?", 'Qonunchilik palatasi va Senat', 'Kongress va Senat', 'Duma va Federatsiya kengashi', 'Lordlar va Jamoalar palatasi'],
      ['Aybsizlik prezumpsiyasi nimani anglatadi?', 'Aybi sudda isbotlanmaguncha shaxs aybsiz hisoblanadi', 'Har bir gumonlanuvchi aybdor hisoblanadi', 'Aybni ayblanuvchi o\'zi isbotlashi shart', 'Sud hukmi shikoyat qilinmaydi'],
      ["O'zbekistonda fuqaro to'liq muomala layoqatiga necha yoshda ega bo'ladi?", '18 yoshda', '14 yoshda', '16 yoshda', '21 yoshda'],
      ['Inson huquqlari umumjahon deklaratsiyasi qaysi yili qabul qilingan?', '1948-yil', '1945-yil', '1966-yil', '1789-yil'],
      ["O'zbekistonda qonun chiqaruvchi hokimiyatni qaysi organ amalga oshiradi?", 'Oliy Majlis', 'Vazirlar Mahkamasi', 'Oliy sud', 'Bosh prokuratura'],
      ['Odil sudlovni kim amalga oshiradi?', 'Faqat sud', 'Prokuratura', 'Advokatura', 'Ichki ishlar organlari'],
      ['Advokatning asosiy vazifasi nima?', 'Shaxslarga malakali huquqiy yordam ko\'rsatish', 'Hukm chiqarish', 'Qonun qabul qilish', 'Jinoyat ishini qo\'zg\'atish'],
      ['Shartnoma nima?', 'Ikki yoki undan ortiq shaxsning huquq va majburiyatlar haqidagi kelishuvi', 'Davlat organining buyrug\'i', 'Sud qarori', 'Bir tomonlama va\'da'],
      ['Referendum nima?', 'Muhim masala bo\'yicha umumxalq ovoz berishi', 'Parlament majlisi', 'Sud jarayoni', 'Hukumat yig\'ilishi'],
      ['Fuqarolik huquqi asosan qanday munosabatlarni tartibga soladi?', 'Mulkiy va shaxsiy nomulkiy munosabatlarni', 'Faqat jinoyat va jazoni', 'Faqat soliq to\'lashni', 'Faqat harbiy xizmatni'],
    ])],
  ]);

  // ===================== PSIXOLOGIYA =====================
  G('up', '🧠', 'Psixologiya', [
    ['Umumiy psixologiya', '💭', () => fixed('up1', [
      ['Psixoanaliz ta\'limotining asoschisi kim?', 'Zigmund Freyd', 'Ivan Pavlov', 'Jan Piaje', 'Abraham Maslou'],
      ['Shartli reflekslar haqidagi ta\'limotni kim yaratgan?', 'Ivan Pavlov', 'Zigmund Freyd', 'Karl Yung', 'Vilgelm Vundt'],
      ['Ehtiyojlar piramidasi kimning nomi bilan bog\'liq?', 'Abraham Maslou', 'Jan Piaje', 'Jon Uotson', 'Erik Erikson'],
      ['Bixeviorizm yo\'nalishining asoschisi kim?', 'Jon Uotson', 'Zigmund Freyd', 'Karl Rojers', 'Vilgelm Vundt'],
      ['1879-yilda birinchi eksperimental psixologiya laboratoriyasini kim ochgan?', 'Vilgelm Vundt', 'Ivan Pavlov', 'Zigmund Freyd', 'Uilyam Jeyms'],
      ['Klassik ta\'limotga ko\'ra temperamentning nechta turi bor?', '4', '2', '3', '6'],
      ['Qaysi biri temperament turi emas?', 'Introvert', 'Sangvinik', 'Xolerik', 'Melanxolik'],
      ['IQ nimani bildiradi?', 'Intellekt koeffitsiyenti', 'Xotira hajmi', 'Hissiy barqarorlik', 'Reaksiya tezligi'],
      ['Bolalarning kognitiv rivojlanish bosqichlari nazariyasini kim yaratgan?', 'Jan Piaje', 'Zigmund Freyd', 'Ivan Pavlov', 'Jon Uotson'],
      ['Maslou piramidasining eng yuqori pog\'onasi qaysi?', 'O\'zini namoyon qilish', 'Xavfsizlik', 'Fiziologik ehtiyojlar', 'Hurmat'],
      ['Empatiya nima?', 'Boshqa insonning his-tuyg\'ularini tushunish va his qilish', 'O\'zini boshqalardan ustun qo\'yish', 'Xotiraning susayishi', 'Diqqatning tarqoqligi'],
      ['«Stress» tushunchasini fanga kim kiritgan?', 'Gans Selye', 'Zigmund Freyd', 'Karl Yung', 'Jan Piaje'],
    ])],
  ]);

  // ===================== FALSAFA VA MANTIQ =====================
  G('ul', '🏛️', 'Falsafa va mantiq', [
    ['Falsafa va mantiq asoslari', '🤔', () => fixed('ul1', [
      ['«Falsafa» (filosofiya) so\'zining ma\'nosi nima?', 'Donolikni sevish', 'Tabiatni o\'rganish', 'Son haqidagi fan', 'Jamiyatni boshqarish'],
      ['«Men fikrlayapman, demak, mavjudman» iborasi kimga tegishli?', 'Rene Dekart', 'Immanuil Kant', 'Aristotel', 'Fridrix Nitsshe'],
      ['Aflotunning ustozi kim bo\'lgan?', 'Suqrot', 'Aristotel', 'Pifagor', 'Geraklit'],
      ['Aristotelning ustozi kim bo\'lgan?', 'Aflotun', 'Suqrot', 'Demokrit', 'Epikur'],
      ['Formal mantiq fanining asoschisi kim?', 'Aristotel', 'Aflotun', 'Dekart', 'Gegel'],
      ['«Sof aqlning tanqidi» asarining muallifi kim?', 'Immanuil Kant', 'Georg Gegel', 'Rene Dekart', 'Jon Lokk'],
      ['Sharqda «Ikkinchi muallim» (Muallimi soniy) deb kim atalgan?', 'Abu Nasr Forobiy', 'Abu Ali ibn Sino', 'Abu Rayhon Beruniy', 'Imom G\'azzoliy'],
      ['Gnoseologiya nima haqidagi ta\'limot?', 'Bilish haqidagi', 'Borliq haqidagi', 'Go\'zallik haqidagi', 'Axloq haqidagi'],
      ['Ontologiya nima haqidagi ta\'limot?', 'Borliq haqidagi', 'Bilish haqidagi', 'Axloq haqidagi', 'Jamiyat haqidagi'],
      ['Etika nimani o\'rganadi?', 'Axloqni', 'Go\'zallikni', 'Tafakkur qonunlarini', 'Tabiat hodisalarini'],
      ['Estetika nimani o\'rganadi?', 'Go\'zallik va san\'atni', 'Axloqni', 'Davlatni', 'Sonlarni'],
      ['Sillogizm nima?', 'Ikki asosdan xulosa chiqarish shakli', 'So\'zning ko\'chma ma\'nosi', 'Tajriba usuli', 'Sanoq tizimi'],
    ])],
  ]);

  // ===================== FILOLOGIYA =====================
  const AUTHORS = [['Xamsa', 'Alisher Navoiy'], ["O'tkan kunlar", 'Abdulla Qodiriy'], ['Mehrobdan chayon', 'Abdulla Qodiriy'], ['Kecha va kunduz', "Cho'lpon"], ['Boburnoma', 'Zahiriddin Muhammad Bobur'], ["Qutadg'u bilig", 'Yusuf Xos Hojib'], ["Devonu lug'otit turk", "Mahmud Koshg'ariy"], ['Sarob', 'Abdulla Qahhor'], ['Navoiy', 'Oybek'], ["Qutlug' qon", 'Oybek'], ["Ulug'bek xazinasi", 'Odil Yoqubov'], ['Yulduzli tunlar', 'Pirimqul Qodirov'], ['Shum bola', "G'afur G'ulom"], ['Dunyoning ishlari', "O'tkir Hoshimov"], ['Ikki eshik orasi', "O'tkir Hoshimov"], ['Lison ut-tayr', 'Alisher Navoiy'], ['Hibat ul-haqoyiq', 'Ahmad Yugnakiy'], ['Sinchalak', 'Abdulla Qahhor']];
  G('ui', '📚', "Filologiya va o'zbek filologiyasi", [
    ["O'zbek adabiyoti: asar va muallif", '✒️', () => pairs('ui1', a => `«${a}» asarining muallifi kim?`, AUTHORS)],
    ['Tilshunoslik asoslari', '🔤', () => fixed('ui2', [
      ['Fonetika nimani o\'rganadi?', 'Nutq tovushlarini', 'So\'z ma\'nolarini', 'Gap tuzilishini', 'Imlo qoidalarini'],
      ['Morfologiya nimani o\'rganadi?', 'So\'z turkumlari va so\'z shakllarini', 'Nutq tovushlarini', 'Tinish belgilarini', 'So\'zlarning kelib chiqishini'],
      ['Sintaksis nimani o\'rganadi?', 'So\'z birikmasi va gap qurilishini', 'Tovushlarni', 'So\'z yasalishini', 'Harflarni'],
      ['Leksikologiya nimani o\'rganadi?', 'Tilning lug\'at boyligini', 'Gap bo\'laklarini', 'Tovush o\'zgarishlarini', 'Tinish belgilarini'],
      ['Sinonimlar qanday so\'zlar?', 'Ma\'nosi bir-biriga yaqin so\'zlar', 'Zid ma\'noli so\'zlar', 'Shakli bir xil so\'zlar', 'Eskirgan so\'zlar'],
      ['Antonimlar qanday so\'zlar?', 'Zid ma\'noli so\'zlar', 'Ma\'nodosh so\'zlar', 'Shakldosh so\'zlar', 'Yangi so\'zlar'],
      ['Omonimlar qanday so\'zlar?', 'Shakli bir xil, ma\'nosi har xil so\'zlar', 'Ma\'nodosh so\'zlar', 'Zid ma\'noli so\'zlar', 'Chetdan kirgan so\'zlar'],
      ['Predmetning nomini bildiruvchi so\'z turkumi qaysi?', 'Ot', 'Sifat', 'Fe\'l', 'Ravish'],
      ['Harakat va holatni bildiruvchi so\'z turkumi qaysi?', 'Fe\'l', 'Ot', 'Sifat', 'Son'],
      ['Predmetning belgisini bildiruvchi so\'z turkumi qaysi?', 'Sifat', 'Ot', 'Fe\'l', 'Olmosh'],
      ['O\'zbek tilida nechta unli tovush bor?', '6 ta', '5 ta', '8 ta', '10 ta'],
      ['Arxaizm nima?', 'Eskirib, iste\'moldan chiqqan so\'z', 'Yangi paydo bo\'lgan so\'z', 'Kasbga oid so\'z', 'Sheva so\'zi'],
      ['Neologizm nima?', 'Tilda yangi paydo bo\'lgan so\'z', 'Eskirgan so\'z', 'Zid ma\'noli so\'z', 'Shevaga xos so\'z'],
    ])],
  ]);

  // ===================== JURNALISTIKA =====================
  G('uj', '📰', 'Jurnalistika', [
    ['Jurnalistika asoslari', '🎙️', () => fixed('uj1', [
      ['«To\'rtinchi hokimiyat» deb nimaga aytiladi?', 'Ommaviy axborot vositalariga', 'Sud tizimiga', 'Parlamentga', 'Mahalliy hokimiyatga'],
      ['Intervyu qanday janr?', 'Savol-javobga asoslangan suhbat', 'Voqea joyidan hikoya', 'Kitobga taqriz', 'Statistik hisobot'],
      ['Reportaj nima?', 'Voqea joyidan jonli, guvoh sifatida hikoya qilish', 'Olim bilan suhbat', 'Rasmiy hujjat matni', 'She\'riy asar'],
      ['Xabar boshidagi eng muhim ma\'lumot jamlangan qism qanday ataladi?', 'Lid', 'Epigraf', 'Kolontitul', 'Anons'],
      ['Fakt-cheking nima?', 'Ma\'lumotlarning to\'g\'riligini tekshirish', 'Matnni bezash', 'Reklama joylash', 'Sarlavha tanlash'],
      ['Plagiat nima?', 'O\'zganing asarini o\'ziniki qilib ko\'rsatish', 'Manbani to\'g\'ri ko\'rsatish', 'Asarni tarjima qilish', 'Matnni qisqartirish'],
      ['Xabarning «5W + 1H» qoidasiga qaysi savollar kiradi?', 'Kim, nima, qachon, qayerda, nima uchun, qanday', 'Kim, qancha, kimga, nega, qaysi, nechta', 'Nima, nega, kimning, qancha, qaysi, qay', 'Qachon, qayerda, kimga, nechta, qancha, qaysi'],
      ['Press-reliz nima?', 'Tashkilotning OAV uchun tayyorlagan rasmiy xabari', 'Jurnalistning shaxsiy kundaligi', 'Gazetaning reklama sahifasi', 'Telekanal dasturlari jadvali'],
      ['Senzura nima?', 'Axborotni chop etishdan oldin nazorat qilish va cheklash', 'Maqolani tahrir qilish', 'Gazetani tarqatish', 'Muxbirni taqdirlash'],
      ['Jurnalist etikasining asosiy talabi qaysi?', 'Xolislik va haqqoniylik', 'Faqat shov-shuv izlash', 'Manbani oshkor qilish majburiyati', 'Reklama beruvchiga xizmat qilish'],
    ])],
  ]);

  // ===================== CHET TILLARI =====================
  G('uc', '🗣️', 'Chet tillari', [
    ['Ingliz tili grammatikasi', '🇬🇧', () => fixed('uc1', [
      ['«go» fe\'lining o\'tgan zamon (Past Simple) shakli qaysi?', 'went', 'goed', 'gone', 'going'],
      ['«child» so\'zining ko\'plik shakli qaysi?', 'children', 'childs', 'childes', 'childrens'],
      ['She ___ to school every day.', 'goes', 'go', 'going', 'gone'],
      ['I ___ watching TV now.', 'am', 'is', 'are', 'be'],
      ['«good» sifatining qiyosiy darajasi qaysi?', 'better', 'gooder', 'best', 'more good'],
      ['«bad» sifatining orttirma darajasi qaysi?', 'worst', 'baddest', 'worse', 'most bad'],
      ['They ___ already finished their homework.', 'have', 'has', 'is', 'did'],
      ['I saw ___ elephant at the zoo.', 'an', 'a', 'two', 'many'],
      ['«mouse» so\'zining ko\'plik shakli qaysi?', 'mice', 'mouses', 'mices', 'mouse'],
      ['«write» fe\'lining uchinchi shakli (Past Participle) qaysi?', 'written', 'wrote', 'writed', 'writing'],
      ['If I ___ rich, I would travel the world.', 'were', 'am', 'will be', 'be'],
      ['He ___ play football yesterday.', "didn't", "doesn't", "don't", "isn't"],
      ['«big» so\'zining antonimi qaysi?', 'small', 'large', 'huge', 'tall'],
      ['There ___ many books on the table.', 'are', 'is', 'am', 'be'],
    ])],
  ]);

  // ===================== IJTIMOIY FANLAR =====================
  G('us', '👥', 'Ijtimoiy fanlar', [
    ['Sotsiologiya va siyosatshunoslik', '🗳️', () => fixed('us1', [
      ['«Sotsiologiya» atamasini fanga kim kiritgan?', 'Ogyust Kont', 'Karl Marks', 'Maks Veber', 'Emil Dyurkgeym'],
      ['Demokratiya so\'zining ma\'nosi nima?', 'Xalq hokimiyati', 'Bir kishi hokimiyati', 'Boylar hokimiyati', 'Harbiylar hokimiyati'],
      ['Hokimiyat meros tariqasida o\'tadigan boshqaruv shakli qaysi?', 'Monarxiya', 'Respublika', 'Federatsiya', 'Konfederatsiya'],
      ['«Kapital» asarining muallifi kim?', 'Karl Marks', 'Adam Smit', 'Maks Veber', 'Jon Keyns'],
      ['Sotsializatsiya nima?', 'Shaxsning jamiyat me\'yor va qadriyatlarini o\'zlashtirish jarayoni', 'Aholining ko\'chishi', 'Shaharlarning o\'sishi', 'Narxlarning oshishi'],
      ['Urbanizatsiya nima?', 'Shaharlar va shahar aholisining o\'sishi', 'Qishloq xo\'jaligining rivojlanishi', 'Aholi sonining kamayishi', 'Sanoatning qisqarishi'],
      ['Demografiya nimani o\'rganadi?', 'Aholi soni, tarkibi va o\'zgarishini', 'Davlat boshqaruvini', 'Narx shakllanishini', 'Til tarixini'],
      ['«Ijtimoiy shartnoma» asarining muallifi kim?', 'Jan-Jak Russo', 'Volter', 'Ogyust Kont', 'Karl Marks'],
      ['Migratsiya nima?', 'Aholining bir joydan boshqa joyga ko\'chishi', 'Tug\'ilishning ko\'payishi', 'Shaharlarning kengayishi', 'Mehnat unumdorligi'],
      ['«Xalqlar boyligi» asarining muallifi kim?', 'Adam Smit', 'Karl Marks', 'David Rikardo', 'Jon Keyns'],
    ])],
  ]);

  // ===================== GEOLOGIYA =====================
  G('ug', '⛏️', 'Geologiya', [
    ['Geologiya asoslari', '🪨', () => fixed('ug1', [
      ['Yer qobig\'ida eng ko\'p tarqalgan kimyoviy element qaysi?', 'Kislorod', 'Temir', 'Uglerod', 'Vodorod'],
      ['Moos shkalasi bo\'yicha eng qattiq mineral qaysi?', 'Olmos', 'Kvars', 'Korund', 'Topaz'],
      ['Moos shkalasi bo\'yicha eng yumshoq mineral qaysi?', 'Talk', 'Gips', 'Kalsit', 'Olmos'],
      ['Qaysi biri magmatik tog\' jinsi?', 'Granit', 'Ohaktosh', 'Marmar', 'Qumtosh'],
      ['Qaysi biri cho\'kindi tog\' jinsi?', 'Ohaktosh', 'Granit', 'Bazalt', 'Marmar'],
      ['Qaysi biri metamorfik tog\' jinsi?', 'Marmar', 'Granit', 'Ohaktosh', 'Bazalt'],
      ['Yer yadrosi asosan qaysi moddalardan tashkil topgan?', 'Temir va nikel', 'Kremniy va kislorod', 'Uglerod va vodorod', 'Oltin va kumush'],
      ['Zilzila tebranishlarini qayd qiluvchi asbob qaysi?', 'Seysmograf', 'Barometr', 'Gigrometr', 'Anemometr'],
      ['Yerning yoshi taxminan qancha?', '4,5 milliard yil', '450 million yil', '45 milliard yil', '6 ming yil'],
      ['Vulqondan yer yuzasiga oqib chiqqan erigan jins nima deyiladi?', 'Lava', 'Magma kamerasi', 'Morena', 'Lyoss'],
      ['Moos shkalasi mineralning qaysi xususiyatini o\'lchaydi?', 'Qattiqligini', 'Zichligini', 'Rangini', 'Erish haroratini'],
      ['Qadimgi organizmlarning toshga aylangan qoldiqlarini qaysi fan o\'rganadi?', 'Paleontologiya', 'Petrografiya', 'Mineralogiya', 'Gidrologiya'],
    ])],
  ]);

  // ===================== GEOGRAFIYA FAKULTETI =====================
  G('uq', '🧭', 'Geografiya', [
    ['Tabiiy geografiya', '🏔️', () => fixed('uq1', [
      ['Dunyodagi eng katta okean qaysi?', 'Tinch okeani', 'Atlantika okeani', 'Hind okeani', 'Shimoliy Muz okeani'],
      ['Dunyodagi eng baland cho\'qqi qaysi?', 'Everest (Jomolungma)', 'K2 (Chogori)', 'Elbrus', 'Kilimanjaro'],
      ['Dunyodagi eng chuqur ko\'l qaysi?', 'Baykal', 'Kaspiy', 'Tanganika', 'Viktoriya'],
      ['Dunyodagi eng katta materik qaysi?', 'Yevrosiyo', 'Afrika', 'Shimoliy Amerika', 'Antarktida'],
      ['Dunyodagi eng kichik materik qaysi?', 'Avstraliya', 'Yevropa', 'Antarktida', 'Janubiy Amerika'],
      ['Yer atmosferasida eng ko\'p uchraydigan gaz qaysi?', 'Azot', 'Kislorod', 'Karbonat angidrid', 'Argon'],
      ['Dunyo okeanining eng chuqur joyi qaysi?', 'Mariana botig\'i', 'Puerto-Riko botig\'i', 'Yava botig\'i', 'Kuril botig\'i'],
      ['Ekvator uzunligi taxminan qancha?', '40 000 km', '20 000 km', '60 000 km', '12 700 km'],
      ['Yer o\'z o\'qi atrofida taxminan qancha vaqtda bir marta aylanadi?', '24 soat', '12 soat', '365 kun', '30 kun'],
      ['Dunyodagi eng katta issiq cho\'l qaysi?', 'Sahroi Kabir', 'Gobi', 'Qoraqum', 'Kalaxari'],
      ['Dunyodagi eng katta orol qaysi?', 'Grenlandiya', 'Madagaskar', 'Yangi Gvineya', 'Kalimantan'],
      ['Eng sovuq materik qaysi?', 'Antarktida', 'Yevrosiyo', 'Shimoliy Amerika', 'Avstraliya'],
    ])],
  ]);
})();
