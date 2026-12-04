// ---------- Ustoz paneli: testlar ro'yxati va test muharriri ----------
(() => {
  const $ = id => document.getElementById(id);
  const api = window.apex;
  const MAX_Q = 50;
  const LETTERS = 'ABCD';
  const SHAPES = [
    '<svg viewBox="0 0 24 24"><path d="M12 3 22 20H2z" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M12 2 22 12 12 22 2 12z" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3" fill="currentColor"/></svg>',
  ];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const blank = () => ({ text: '', options: ['', '', '', ''], correct: 0 });
  const IMG_OK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
  const complete = q => q.text.trim() && q.options.every(o => o.trim());

  let serverOnline = false;

  // =================== RO'YXAT ===================
  function showEmpty(title, text) {
    $('my-tests').innerHTML = '';
    $('empty-title').textContent = title;
    $('empty-text').textContent = text;
    $('my-tests-empty').hidden = false;
  }

  async function renderList() {
    $('new-test-btn').disabled = !serverOnline;
    if (!serverOnline) {
      $('profile-test-count').textContent = '—';
      $('new-test-form').hidden = true;
      showEmpty('Server ishga tushmoqda…', 'Testlar serverda saqlanadi. Agent serverni yoqqach, testlaringiz shu yerda ko\'rinadi.');
      return;
    }
    let tests;
    try {
      tests = await api.tests.list();
    } catch {
      showEmpty("Serverga ulanib bo'lmadi", "Birozdan so'ng qayta urinib ko'ring.");
      return;
    }
    $('profile-test-count').textContent = tests.length;
    allTests = tests.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    $('tests-filter-box').hidden = !tests.length;
    if (!tests.length) {
      showEmpty('Hali test yaratmagansiz', '"Yangi test" tugmasi orqali birinchi testingizni yarating');
      return;
    }
    drawCards();
  }

  // --- Testlarim ichida qidiruv ---
  let allTests = [];
  const norm = s => String(s).toLowerCase().replace(/[‘’`ʻʼ']/g, "'").trim();

  function drawCards() {
    const q = norm($('tests-filter').value);
    const list = q ? allTests.filter(t => norm(t.name).includes(q) || norm((LEVELS[t.level] || {}).title || '').includes(q)) : allTests;
    $('tests-filter-count').textContent = q ? `${list.length} / ${allTests.length}` : '';
    if (!list.length) {
      showEmpty('Hech narsa topilmadi', `"${$('tests-filter').value}" bo'yicha test yo'q`);
      return;
    }
    $('my-tests-empty').hidden = true;
    $('my-tests').innerHTML = list
      .map(t => {
        const lvl = LEVELS[t.level] || LEVELS.middle;
        const when = t.updatedAt ? new Date(t.updatedAt).toLocaleDateString('uz-UZ') : '';
        return `<div class="test-card ${esc(t.level)}" data-id="${esc(t.id)}">
          <div class="tc-top">
            <span class="level-badge">${lvl.title}</span>
            ${t.ready ? '<span class="tc-ok">✓ Tayyor</span>' : `<span class="tc-warn">${t.count ? '⚠ To\'liq emas' : '○ Savol yo\'q'}</span>`}
          </div>
          <h3>${esc(t.name)}</h3>
          <div class="tc-meta">
            <span>${t.count} ta savol</span>
            <span>${t.timer ? `⏱ ${t.timer} s` : '⏱ taymersiz'}</span>
            ${when ? `<span>${when}</span>` : ''}
          </div>
          <div class="tc-actions">
            <button class="btn btn-primary" data-act="play" ${t.ready ? '' : 'disabled title="Avval savollarni to\'ldiring"'}>▶ O'ynash</button>
            <button class="btn btn-ghost" data-act="edit">✎ Tahrirlash</button>
            <button class="btn btn-ghost tc-del" data-act="del" title="O'chirish">🗑</button>
          </div>
        </div>`;
      })
      .join('');
  }

  $('tests-filter').addEventListener('input', drawCards);
  $('tests-filter').addEventListener('keydown', e => { if (e.key === 'Escape') { e.target.value = ''; drawCards(); } });

  $('new-test-btn').addEventListener('click', () => {
    const form = $('new-test-form');
    form.hidden = !form.hidden;
    if (!form.hidden) $('new-test-name').focus();
  });

  $('new-test-form').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('new-test-name').value.trim();
    if (!name) return;
    try {
      const t = await api.tests.add(name, $('new-test-level').value);
      $('new-test-name').value = '';
      $('new-test-form').hidden = true;
      t.questions = [blank()];
      openEditor(t, true);
    } catch {
      showEmpty("Testni yaratib bo'lmadi", 'Server ishlayotganini tekshiring.');
    }
  });

  $('my-tests').addEventListener('click', async e => {
    const btn = e.target.closest('[data-act]');
    const card = e.target.closest('.test-card');
    if (!btn || !card) return;
    const id = card.dataset.id;
    if (btn.dataset.act === 'del') {
      // Ikki bosqichli tasdiq (oyna chiqarmasdan)
      if (!btn.classList.contains('confirm')) {
        btn.classList.add('confirm');
        btn.textContent = "O'chirilsinmi?";
        setTimeout(() => { btn.classList.remove('confirm'); btn.textContent = '🗑'; }, 3000);
        return;
      }
      try { await api.tests.remove(id); } catch {}
      return renderList();
    }
    let t;
    try { t = await api.tests.get(id); } catch { return renderList(); }
    if (btn.dataset.act === 'edit') openEditor(t);
    if (btn.dataset.act === 'play') play(t);
  });

  function play(t) {
    const bad = t.questions.findIndex(q => !complete(q));
    if (!t.questions.length || bad >= 0) return;
    window.ApexGame && window.ApexGame.startCustom(t);
  }

  // =================== MUHARRIR ===================
  let test = null;       // tahrirlanayotgan test
  let sel = 0;           // tanlangan savol
  let dirty = false;
  let saveTimer = null;
  let saving = null;

  function status(text, cls = '') {
    $('ed-status').textContent = text;
    $('ed-status').className = 'ed-status ' + cls;
  }

  function openEditor(t, isNew = false) {
    test = { ...t, questions: (t.questions || []).map(q => ({ text: q.text, options: [...q.options], correct: q.correct, ...(q.image ? { image: q.image } : {}) })) };
    if (!test.questions.length) test.questions.push(blank());
    sel = 0;
    dirty = isNew;
    $('ed-name').value = test.name;
    $('ed-level').value = test.level;
    $('ed-timer').value = String(test.timer);
    if ($('ed-timer').value !== String(test.timer)) $('ed-timer').value = '20';
    status(isNew ? 'Yangi test' : '✓ Saqlangan', isNew ? '' : 'ok');
    showPage('editor');
    renderEditor();
    if (isNew) scheduleSave();
    setTimeout(() => { const ta = $('ed-main').querySelector('textarea'); if (ta) ta.focus(); }, 50);
  }

  function renderSidebar() {
    $('ed-list').innerHTML = test.questions.map((q, i) => `
      <button class="ed-item ${i === sel ? 'on' : ''} ${complete(q) ? '' : 'todo'}" data-i="${i}">
        <span class="ed-num">${i + 1}</span>
        <span class="ed-item-text">${q.text.trim() ? esc(q.text) : '<i>Yangi savol</i>'}</span>
        ${complete(q) ? '' : '<span class="ed-dot" title="To\'liq emas"></span>'}
      </button>`).join('');
    $('ed-add').disabled = test.questions.length >= MAX_Q;
    $('ed-add').textContent = test.questions.length >= MAX_Q ? `Ko'pi bilan ${MAX_Q} ta savol` : "＋ Savol qo'shish";
  }

  function renderMain() {
    const q = test.questions[sel];
    $('ed-main').innerHTML = `
      <div class="ed-card">
        <div class="ed-card-head">
          <span class="ed-qnum">Savol ${sel + 1} <small>/ ${test.questions.length}</small></span>
          <div class="ed-tools">
            <button class="ed-tool" data-tool="up" ${sel === 0 ? 'disabled' : ''} title="Yuqoriga">↑</button>
            <button class="ed-tool" data-tool="down" ${sel === test.questions.length - 1 ? 'disabled' : ''} title="Pastga">↓</button>
            <button class="ed-tool" data-tool="dup" ${test.questions.length >= MAX_Q ? 'disabled' : ''} title="Nusxa olish">⧉</button>
            <button class="ed-tool danger" data-tool="del" ${test.questions.length <= 1 ? 'disabled' : ''} title="O'chirish">🗑</button>
          </div>
        </div>
        <label class="ed-label">Savol matni <span class="ed-count" id="ed-qcount">${q.text.length}/200</span></label>
        <textarea class="ed-q" id="ed-q" maxlength="200" rows="3" placeholder="Masalan: O'zbekistonning poytaxti qaysi shahar?">${esc(q.text)}</textarea>
        <div class="ed-img">
          ${q.image && IMG_OK.test(q.image) ? `<img src="${q.image}" alt="">` : ''}
          <button class="btn btn-ghost" data-img="pick">🖼 ${q.image ? 'Rasmni almashtirish' : "Rasm qo'shish"}</button>
          ${q.image ? '<button class="btn btn-ghost" data-img="del">Olib tashlash</button>' : ''}
          <small>ixtiyoriy · JPG, PNG yoki WebP</small>
        </div>
        <label class="ed-label">Javoblar <span class="muted">— to'g'ri javobni belgilang</span></label>
        <div class="ed-opts">
          ${q.options.map((o, i) => `
            <div class="ed-opt a${i} ${q.correct === i ? 'right' : ''}">
              <span class="g-hex">${SHAPES[i]}</span>
              <span class="ed-letter">${LETTERS[i]}</span>
              <input type="text" data-opt="${i}" maxlength="80" placeholder="${i + 1}-javob" value="${esc(o)}">
              <button class="ed-right" data-right="${i}" title="To'g'ri javob">${q.correct === i ? "✓ To'g'ri" : "To'g'ri"}</button>
            </div>`).join('')}
        </div>
        ${complete(q) ? '' : '<p class="ed-hint">⚠ O\'yinni boshlash uchun savol matni va 4 ta javobni to\'ldiring</p>'}
      </div>`;
  }

  function renderEditor() {
    renderSidebar();
    renderMain();
  }

  // --- O'zgarishlar ---
  function changed(refreshSidebar = true) {
    dirty = true;
    status('Saqlanmagan o\'zgarishlar…');
    if (refreshSidebar) renderSidebar();
    scheduleSave();
  }

  $('ed-main').addEventListener('input', e => {
    const q = test.questions[sel];
    if (e.target.id === 'ed-q') {
      q.text = e.target.value;
      $('ed-qcount').textContent = `${q.text.length}/200`;
    } else if (e.target.dataset.opt != null) {
      q.options[Number(e.target.dataset.opt)] = e.target.value;
    } else return;
    changed();
    const hint = $('ed-main').querySelector('.ed-hint');
    if (hint && complete(q)) hint.remove();
  });

  // --- Savolga rasm yuklash ---
  // Rasm ilovada kichraytiriladi (eng ko'pi 640 px, JPEG) — tez yuklanishi va server chegarasiga sig'ishi uchun
  function shrinkImage(file) {
    return new Promise((resolve, reject) => {
      if (!/^image\/(jpeg|png|webp|gif|bmp)$/.test(file.type) || file.size > 25 * 1024 * 1024) return reject(new Error('type'));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('decode'));
        img.onload = () => {
          let max = 640, quality = 0.82, out = '';
          for (let i = 0; i < 7; i++) {
            const k = Math.min(1, max / Math.max(img.width, img.height));
            const cv = document.createElement('canvas');
            cv.width = Math.max(1, Math.round(img.width * k));
            cv.height = Math.max(1, Math.round(img.height * k));
            const ctx = cv.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, cv.width, cv.height);
            ctx.drawImage(img, 0, 0, cv.width, cv.height);
            out = cv.toDataURL('image/jpeg', quality);
            if (out.length <= 200000) return resolve(out);
            max = Math.round(max * 0.8);
            quality -= 0.07;
          }
          reject(new Error('big'));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = 'image/jpeg,image/png,image/webp';
  picker.id = 'ed-file';
  picker.hidden = true;
  document.body.append(picker);
  picker.addEventListener('change', async () => {
    const file = picker.files[0];
    picker.value = '';
    if (!file || !test) return;
    try {
      test.questions[sel].image = await shrinkImage(file);
      changed(false);
      renderMain();
    } catch {
      status("Rasmni yuklab bo'lmadi (JPG/PNG/WebP tanlang)", 'err');
    }
  });

  $('ed-main').addEventListener('click', e => {
    const im = e.target.closest('[data-img]');
    if (im) {
      if (im.dataset.img === 'pick') return picker.click();
      delete test.questions[sel].image;
      changed(false);
      return renderMain();
    }
    const r = e.target.closest('[data-right]');
    if (r) {
      test.questions[sel].correct = Number(r.dataset.right);
      changed();
      return renderMain();
    }
    const t = e.target.closest('[data-tool]');
    if (!t || t.disabled) return;
    const qs = test.questions;
    if (t.dataset.tool === 'up' && sel > 0) { [qs[sel - 1], qs[sel]] = [qs[sel], qs[sel - 1]]; sel--; }
    if (t.dataset.tool === 'down' && sel < qs.length - 1) { [qs[sel + 1], qs[sel]] = [qs[sel], qs[sel + 1]]; sel++; }
    if (t.dataset.tool === 'dup' && qs.length < MAX_Q) { qs.splice(sel + 1, 0, { ...qs[sel], options: [...qs[sel].options] }); sel++; }
    if (t.dataset.tool === 'del' && qs.length > 1) { qs.splice(sel, 1); sel = Math.min(sel, qs.length - 1); }
    changed(false);
    renderEditor();
  });

  $('ed-list').addEventListener('click', e => {
    const it = e.target.closest('[data-i]');
    if (!it) return;
    sel = Number(it.dataset.i);
    renderEditor();
  });

  $('ed-add').addEventListener('click', () => {
    if (test.questions.length >= MAX_Q) return;
    test.questions.push(blank());
    sel = test.questions.length - 1;
    changed(false);
    renderEditor();
    $('ed-q').focus();
  });

  $('ed-name').addEventListener('input', () => { test.name = $('ed-name').value; changed(false); });
  $('ed-level').addEventListener('change', () => { test.level = $('ed-level').value; changed(false); });
  $('ed-timer').addEventListener('change', () => { test.timer = Number($('ed-timer').value); changed(false); });

  // --- Saqlash (avtomatik, 1.2 soniya jimlikdan keyin) ---
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 1200);
  }

  async function save() {
    clearTimeout(saveTimer);
    if (!test || !dirty) return true;
    if (!test.name.trim()) { status('Test nomini kiriting', 'err'); return false; }
    if (saving) await saving;
    dirty = false;
    status('Saqlanmoqda…');
    saving = api.tests.save(test).then(
      saved => { status('✓ Saqlandi', 'ok'); test.updatedAt = saved.updatedAt; return true; },
      err => {
        dirty = true;
        const big = /Hajm juda katta|TOO_LARGE/.test(String(err && err.message));
        status(big ? 'Saqlab bo\'lmadi — rasmlar hajmi juda katta, ayrim rasmlarni olib tashlang' : 'Saqlab bo\'lmadi — server ishlayaptimi?', 'err');
        return false;
      },
    );
    const ok = await saving;
    saving = null;
    return ok;
  }

  $('ed-save').addEventListener('click', () => { dirty = true; save(); });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && document.getElementById('page-editor').classList.contains('active')) {
      e.preventDefault();
      dirty = true;
      save();
    }
  });

  $('ed-back').addEventListener('click', async () => {
    await save();
    test = null;
    showPage('tests');
    renderList();
  });

  $('ed-play').addEventListener('click', async () => {
    const bad = test.questions.findIndex(q => !complete(q));
    if (bad >= 0) {
      sel = bad;
      renderEditor();
      status(`${bad + 1}-savol to'liq emas`, 'err');
      return;
    }
    if (!(await save()) && dirty) return;
    play(test);
  });

  // Testlar sahifasi ochilganda ro'yxatni yangilash
  document.addEventListener('click', e => {
    const nav = e.target.closest('[data-page="tests"], [data-goto="tests"]');
    if (nav) setTimeout(renderList, 0);
  });

  function onServerState(s) {
    const online = s.status === 'running';
    if (online !== serverOnline) {
      serverOnline = online;
      renderList();
    }
  }
  api.server.onUpdate(onServerState);
  api.server.state().then(onServerState);
  renderList();

  // Umumiy qidiruv (search.js) uchun
  window.ApexEditor = {
    async open(id) { openEditor(await api.tests.get(id)); },
    async play(id) { play(await api.tests.get(id)); },
  };
})();
