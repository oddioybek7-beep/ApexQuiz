// ---------- Dashboard'dagi qidiruv (Ctrl+K yoki "/" bilan ham ochiladi) ----------
(() => {
  const $ = id => document.getElementById(id);
  const wrap = $('search');
  const input = $('search-input');
  const box = $('search-results');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // O'zbek apostroflari (o' / o‘ / oʻ) bir xil deb hisoblanadi
  const norm = s => String(s).toLowerCase().replace(/[‘’`ʻʼ']/g, "'").replace(/\s+/g, ' ').trim();

  const PAGES = [
    { page: 'library', title: 'Kutubxona', sub: "Tayyor savollar bazasi", icon: '📚', keys: "bog'cha boshlang'ich geografiya kimyo tadbirkorlik bayroq poytaxt" },
    { page: 'tests', title: 'Testlarim', sub: 'Ustoz paneli — testlar yaratish', icon: '📝', keys: 'ustoz yangi test yaratish savol' },
    { page: 'middle', title: 'Middle', sub: 'Daraja · oson', icon: '🟢', keys: 'oson daraja' },
    { page: 'normal', title: 'Normal', sub: "Daraja · o'rtacha", icon: '🔵', keys: "o'rtacha daraja" },
    { page: 'professional', title: 'Professional', sub: 'Daraja · murakkab', icon: '🔴', keys: 'qiyin murakkab daraja' },
    { page: 'profile', title: 'Profil', sub: 'Mening hisobim', icon: '👤', keys: 'hisob ism ustoz' },
    { page: 'settings', title: 'Sozlamalar', sub: 'Ism, ovoz, til', icon: '⚙️', keys: 'ovoz til musiqa ism' },
  ];

  let teacherTests = [];
  let items = [];
  let active = 0;

  async function loadTests() {
    try { teacherTests = await window.apex.tests.list(); } catch { teacherTests = []; }
  }

  function search() {
    const q = norm(input.value);
    if (!q) { hide(); return; }
    const match = (...fields) => fields.some(f => norm(f).includes(q));
    items = [];

    // Ustoz testlari
    teacherTests.filter(t => match(t.name, (LEVELS[t.level] || {}).title || '')).forEach(t =>
      items.push({
        group: 'Mening testlarim', icon: '📝', title: t.name,
        sub: `${(LEVELS[t.level] || {}).title || ''} · ${t.count} ta savol${t.ready ? '' : " · to'liq emas"}`,
        actions: t.ready ? [['play', "▶ O'ynash"], ['edit', '✎ Tahrirlash']] : [['edit', '✎ Tahrirlash']],
        run: act => (act === 'play' ? window.ApexEditor.play(t.id) : window.ApexEditor.open(t.id)),
      }));

    // Kutubxona mavzulari
    if (window.ApexLibrary) {
      window.ApexLibrary.topics().filter(t => match(t.title, t.cat)).slice(0, 12).forEach(t =>
        items.push({
          group: 'Kutubxona', icon: t.icon, title: t.title, sub: `${t.cat} · ${t.count} ta savol`,
          actions: [['play', "▶ O'ynash"], ['open', "Bo'limni ochish"]],
          run: act => (act === 'play' ? window.ApexLibrary.play(t.id) : window.ApexLibrary.open(t.catId)),
        }));
    }

    // Tayyor viktorinalar (savol matni bo'yicha ham)
    for (const [key, lvl] of Object.entries(LEVELS)) {
      lvl.quizzes.forEach((quiz, i) => {
        const byName = match(quiz.name, lvl.title);
        const byQuestion = !byName && quiz.questions.some(([text]) => norm(text).includes(q));
        if (!byName && !byQuestion) return;
        items.push({
          group: 'Viktorinalar', icon: { middle: '🟢', normal: '🔵', professional: '🔴' }[key], title: quiz.name,
          sub: `${lvl.title} · ${quiz.count} ta savol${byQuestion ? ' · savol matnida topildi' : ''}`,
          actions: [['play', "▶ O'ynash"]],
          run: () => {
            // game.js [data-play] bosilishini tinglaydi
            const b = document.createElement('button');
            b.dataset.play = `${key}:${i}`;
            b.hidden = true;
            document.body.append(b);
            b.click();
            b.remove();
          },
        });
      });
    }

    // Bo'limlar
    PAGES.filter(p => match(p.title, p.sub, p.keys)).forEach(p =>
      items.push({ group: "Bo'limlar", icon: p.icon, title: p.title, sub: p.sub, actions: [['open', 'Ochish']], run: () => showPage(p.page) }));

    active = 0;
    draw();
  }

  function highlight(text) {
    const q = input.value.trim();
    const i = norm(text).indexOf(norm(q));
    if (!q || i < 0) return esc(text);
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
  }

  function draw() {
    box.hidden = false;
    if (!items.length) {
      box.innerHTML = `<div class="search-empty">🔍<p>"${esc(input.value)}" bo'yicha hech narsa topilmadi</p></div>`;
      return;
    }
    let html = '', group = '';
    items.forEach((it, n) => {
      if (it.group !== group) { group = it.group; html += `<div class="search-group">${esc(group)}</div>`; }
      html += `<div class="search-item ${n === active ? 'on' : ''}" data-n="${n}">
        <span class="search-icon">${it.icon}</span>
        <span class="search-text"><b>${highlight(it.title)}</b><small>${esc(it.sub)}</small></span>
        <span class="search-acts">${it.actions.map(([a, label]) => `<button data-act="${a}">${label}</button>`).join('')}</span>
      </div>`;
    });
    html += `<div class="search-foot"><span><kbd>↑</kbd><kbd>↓</kbd> tanlash</span><span><kbd>Enter</kbd> ochish</span><span><kbd>Esc</kbd> tozalash</span></div>`;
    box.innerHTML = html;
    const cur = box.querySelector('.search-item.on');
    if (cur) cur.scrollIntoView({ block: 'nearest' });
  }

  function hide() {
    box.hidden = true;
    box.innerHTML = '';
  }

  function run(n, act) {
    const it = items[n];
    if (!it) return;
    input.value = '';
    hide();
    input.blur();
    it.run(act || it.actions[0][0]);
  }

  input.addEventListener('focus', () => { loadTests().then(() => { if (input.value) search(); }); });
  input.addEventListener('input', search);
  input.addEventListener('keydown', e => {
    if (box.hidden) { if (e.key === 'Escape') input.blur(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(items.length - 1, active + 1); draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); draw(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(active); }
    else if (e.key === 'Escape') { input.value = ''; hide(); }
  });
  box.addEventListener('mousemove', e => {
    const it = e.target.closest('.search-item');
    if (it && Number(it.dataset.n) !== active) {
      active = Number(it.dataset.n);
      box.querySelectorAll('.search-item').forEach(x => x.classList.toggle('on', x === it));
    }
  });
  // mousedown — input fokusini yo'qotishidan oldin ishlaydi
  box.addEventListener('mousedown', e => {
    const it = e.target.closest('.search-item');
    if (!it) return;
    e.preventDefault();
    const b = e.target.closest('[data-act]');
    run(Number(it.dataset.n), b && b.dataset.act);
  });
  // Qidiruvdan tashqariga bosilsa natijalar yopiladi
  document.addEventListener('mousedown', e => { if (!wrap.contains(e.target)) hide(); });

  function focusSearch() {
    if (!document.getElementById('game').hidden) return; // o'yin paytida emas
    showPage('dashboard');
    setTimeout(() => { input.focus(); input.select(); }, 0);
  }
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); focusSearch(); }
    else if (e.key === '/' && !typing) { e.preventDefault(); focusSearch(); }
  });
})();
