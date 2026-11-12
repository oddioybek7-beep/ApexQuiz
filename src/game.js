// ---------- O'yinni boshqarish ekrani (o'qituvchi kompyuteri) ----------
(() => {
  const el = document.getElementById('game');
  const api = window.apex;

  const SHAPES = [
    '<svg viewBox="0 0 24 24"><path d="M12 3 22 20H2z" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M12 2 22 12 12 22 2 12z" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3" fill="currentColor"/></svg>',
  ];

  let info = null;      // { pin, joinUrl, qr, online }
  let poll = null;
  let timerId = null;
  let lastKey = '';
  let deadline = 0;
  let qTime = 0;
  let seen = new Set(); // lobby: qaysi o'yinchilar allaqachon ko'rsatilgan (yangilari "sakrab" chiqadi)

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Avatar SVG faqat raqamdan chiziladi (src/avatar.js — telefon sahifasidagi bilan bir xil kod)
  const av = (code, cls = '') => `<span class="g-av ${cls}">${ApexAvatar.svg(Number(code) || 0)}</span>`;
  const badge = i => `<span class="g-hex">${SHAPES[i]}</span>`;
  // Savol rasmi: bayroq (flags/xx.svg) yoki katta emoji/belgi
  const IMG_OK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
  let localQs = []; // ustoz yuklagan rasmlar shu yerda (serverdan qayta so'ralmaydi)
  const media = q => q.image && IMG_OK.test(q.image) ? `<img class="g-qimg" src="${q.image}" alt="">` : q.flag && /^[a-z]{2}$/.test(q.flag) ? `<img class="g-qflag" src="flags/${q.flag}.svg" alt="">` : q.visual && /^#[0-9a-f]{6}$/i.test(q.visual) ? `<div class="g-qcolor" style="background:${q.visual}"></div>` : q.visual ? `<div class="g-qvisual ${q.visual.length > 8 ? 'many' : ''}">${esc(q.visual)}</div>` : '';

  function open() {
    el.hidden = false;
    document.body.classList.add('in-game');
  }
  function stop() {
    clearInterval(poll);
    clearInterval(timerId);
    poll = null;
  }
  async function close() {
    stop();
    stopAuto();
    if (info) {
      try { await api.game.end(info.pin); } catch {}
    }
    info = null;
    el.hidden = true;
    el.innerHTML = '';
    document.body.classList.remove('in-game');
  }

  function message(text, isError = false) {
    clearInterval(timerId);
    el.innerHTML = `
      <div class="g-top"><span class="g-title">ApexQuiz</span><button class="g-close" data-g="close">Yopish ✕</button></div>
      <div class="g-msg ${isError ? 'err' : ''}">${isError ? '⚠️' : '<div class="g-spinner"></div>'}<p>${esc(text)}</p></div>`;
  }

  async function startGame(levelKey, quizIndex) {
    const lvl = LEVELS[levelKey];
    const quiz = lvl && lvl.quizzes[quizIndex];
    if (!quiz || !quiz.questions || !quiz.questions.length) return;
    const questions = quiz.questions.map(([text, options, correct]) => ({ text, options, correct }));
    return launch(`${quiz.name} · ${lvl.title}`, questions, lvl.time);
  }

  // Ustoz yaratgan testdan o'yin (editor.js chaqiradi)
  function startCustom(test) {
    if (info) return;
    // Rasm maydonlari (bayroq, katta emoji/belgi) ham birga uzatiladi
    const questions = test.questions.map(q => ({
      text: q.text, options: q.options, correct: q.correct,
      ...(q.visual ? { visual: q.visual } : {}),
      ...(q.flag ? { flag: q.flag } : {}),
      ...(q.image ? { image: q.image } : {}),
    }));
    return launch(test.name, questions, test.timer);
  }
  window.ApexGame = { startCustom };

  async function launch(title, questions, timer) {
    localQs = questions;
    open();
    message("O'yin tayyorlanmoqda...");
    try {
      info = await api.game.create(title, questions, timer);
    } catch {
      message("O'yin yaratib bo'lmadi. Server ishlayotganini tekshiring.", true);
      return;
    }
    lastKey = '';
    seen = new Set();
    boardFor = -1;
    fxKey = ''; fxPlayers = 0;
    acc.correct = 0; acc.total = 0; acc.counted = new Set();
    poll = setInterval(refresh, 700);
    refresh();
  }

  async function refresh() {
    if (!info) return;
    let s;
    try {
      s = await api.game.state(info.pin);
    } catch {
      stop();
      message("O'yin topilmadi — server o'chirilgan bo'lishi mumkin.", true);
      return;
    }
    if (s.state === 'question' && s.remainingMs != null) deadline = Date.now() + s.remainingMs;
    const key = JSON.stringify({ ...s, remainingMs: 0 });
    if (key === lastKey) return;
    lastKey = key;
    render(s);
  }

  function top(s, label) {
    return `<div class="g-top">
      <span class="g-title">${esc(s.title)}</span>
      ${label ? `<span class="g-step">${label}</span>` : ''}
      <button class="g-close" data-g="close">Yopish ✕</button>
    </div>`;
  }

  function options(q, dist) {
    const max = dist ? Math.max(1, ...dist) : 1;
    return `<div class="g-opts">${q.options.map((o, i) => {
      const reveal = q.correct != null;
      const cls = reveal ? (i === q.correct ? 'correct' : 'dim') : '';
      return `<div class="g-opt a${i} ${cls}">
        ${badge(i)}<span class="g-letter">${"ABCD"[i]}</span><span class="g-opt-text">${esc(o)}</span>
        ${reveal && i === q.correct ? '<span class="g-opt-mark">✓</span>' : ''}
        ${dist ? `<span class="g-dist"><i style="width:${(dist[i] / max) * 100}%"></i><b>${dist[i]}</b></span>` : ''}
      </div>`;
    }).join('')}</div>`;
  }

  // ---------- Lobby ----------
  function renderLobby(s) {
    // Skelet bir marta chiziladi — taymer sozlamasini yozayotganda o'chib ketmasin
    if (!el.querySelector('.g-lobby')) {
      el.innerHTML = `${top(s)}
        <div class="g-lobby">
          <aside class="g-side">
            <div class="g-join">
              <div class="g-label">📷 Telefon kamerasi bilan skanerlang</div>
              <img class="g-qr" src="${info.qr}" alt="QR kod">
              ${info.online
                ? `<div class="g-net ok">🌐 Internet orqali istalgan joydan</div>`
                : `<div class="g-net warn">⚠️ Internet tunnel yo'q — faqat shu kompyuterdan</div>`}
            </div>
            <div class="g-timer-set">
              <label class="g-switch"><input type="checkbox" id="g-timer-on"> <span>Taymer</span></label>
              <div class="g-timer-row" id="g-timer-row">
                <input type="number" id="g-timer-sec" min="5" max="300" step="5">
                <span>soniya</span>
              </div>
              <div class="g-presets">${[10, 20, 30, 60].map(t => `<button data-preset="${t}">${t}s</button>`).join('')}</div>
              <small class="muted" id="g-timer-note"></small>
            </div>
          </aside>
          <section class="g-stage">
            <div class="g-stage-head">
              <h2>O'yinchilar</h2>
              <span class="g-count" id="g-count"></span>
            </div>
            <div class="g-crowd" id="g-crowd"></div>
            <button class="btn btn-primary g-big" data-g="next" id="g-start">Boshlash ▶</button>
          </section>
        </div>`;
      setupTimerControls(s.timer);
    }

    const n = s.players.length;
    el.querySelector('#g-count').textContent = `${n} / ${s.maxPlayers}`;
    el.querySelector('#g-start').disabled = !n;
    const crowd = el.querySelector('#g-crowd');
    crowd.innerHTML = n
      ? s.players.map(p => {
          const fresh = !seen.has(p.id);
          return `<div class="g-player ${fresh ? 'fresh' : ''}">${av(p.avatar)}<b>${esc(p.name)}</b></div>`;
        }).join('')
      : `<div class="g-wait"><div class="g-spinner"></div><p>O'yinchilar kutilmoqda...<br><small>QR kodni skanerlab, nik va avatar tanlab qo'shiladi</small></p></div>`;
    s.players.forEach(p => seen.add(p.id));
  }

  function setupTimerControls(timer) {
    const on = el.querySelector('#g-timer-on');
    const sec = el.querySelector('#g-timer-sec');
    const row = el.querySelector('#g-timer-row');
    const note = el.querySelector('#g-timer-note');
    let lastOn = timer || 20;
    on.checked = timer > 0;
    sec.value = timer || lastOn;

    const sync = () => {
      row.classList.toggle('off', !on.checked);
      el.querySelectorAll('[data-preset]').forEach(b => {
        b.disabled = !on.checked;
        b.classList.toggle('on', on.checked && Number(b.dataset.preset) === Number(sec.value));
      });
      note.textContent = on.checked
        ? `Har bir savolga ${sec.value} soniya`
        : "Vaqt cheklanmagan — hamma javob berganda yoki siz bosganingizda tugaydi";
    };
    const save = async () => {
      let t = 0;
      if (on.checked) {
        t = Math.min(300, Math.max(5, Math.round(Number(sec.value) || 20)));
        sec.value = t;
        lastOn = t;
      }
      sync();
      try { await api.game.settings(info.pin, t); } catch {}
    };
    on.addEventListener('change', () => { if (on.checked) sec.value = lastOn; save(); });
    sec.addEventListener('change', save);
    el.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => { sec.value = b.dataset.preset; save(); }));
    sync();
  }

  // ---------- Reyting (ballar ro'yxati) ----------
  let boardFor = -1;   // qaysi savol uchun reyting ekrani ochilgan
  let lastState = null;

  function row(p, i, top1, withPlus = true) {
    const pct = top1 > 0 ? Math.max(4, Math.round((p.score / top1) * 100)) : 4;
    const plus = p.last && p.last.points ? p.last.points : 0;
    const move = p.move > 0 ? `<i class="lb-move up">▲${p.move}</i>` : p.move < 0 ? `<i class="lb-move down">▼${-p.move}</i>` : '';
    return `<div class="lb-row ${i < 3 ? 'r' + (i + 1) : ''}" style="--d:${(i * 0.07).toFixed(2)}s">
      <span class="lb-rank">${i + 1}</span>
      ${av(p.avatar, 'md')}
      <div class="lb-main">
        <div class="lb-name"><b>${esc(p.name)}</b>${move}</div>
        <div class="lb-bar"><i style="--w:${pct}%"></i></div>
      </div>
      ${withPlus ? `<span class="lb-plus ${plus ? '' : 'zero'}">${plus ? '+' + plus : '—'}</span>` : ''}
      <b class="lb-score" data-from="${withPlus ? Math.max(0, p.score - plus) : p.score}" data-to="${p.score}">${withPlus ? Math.max(0, p.score - plus) : p.score}</b>
    </div>`;
  }

  function board(lb, subtitle) {
    if (!lb.length) return `<div class="lb"><p class="muted">O'yinchilar yo'q</p></div>`;
    return `<div class="lb">
      <div class="lb-head"><h1>🏆 Reyting</h1><span>${esc(subtitle)} · top ${Math.min(10, lb.length)}</span></div>
      <div class="lb-list">${lb.slice(0, 10).map((p, i) => row(p, i, lb[0].score)).join('')}</div>
    </div>`;
  }

  // Ballar sanab ko'tariladi
  function animateBoard() {
    const els = [...el.querySelectorAll('.lb-score')];
    const t0 = performance.now() + 350;
    const step = now => {
      const k = Math.min(1, Math.max(0, (now - t0) / 1100));
      const e = 1 - Math.pow(1 - k, 3);
      for (const x of els) {
        const a = Number(x.dataset.from), b = Number(x.dataset.to);
        x.textContent = Math.round(a + (b - a) * e).toLocaleString('uz-UZ');
      }
      if (k < 1 && el.contains(els[0])) requestAnimationFrame(step);
    };
    if (els.length) requestAnimationFrame(step);
    // Kafolat: animatsiya ishlamasa ham (masalan oyna yashirin bo'lsa) yakuniy ball ko'rinadi
    setTimeout(() => els.forEach(x => { x.textContent = Number(x.dataset.to).toLocaleString('uz-UZ'); }), 1700);
  }

  // ---------- Avtomatik o'tish ----------
  const ANSWER_SECONDS = 5;  // to'g'ri javob ko'rsatiladi
  const BOARD_SECONDS = 10;  // reyting turadi
  let autoOn = true;         // o'qituvchi ⏸ bilan to'xtatishi mumkin (o'yin davomida eslab qoladi)
  let autoTimer = null;

  function autoActions(action, label) {
    return `<div class="g-actions g-auto">
      <div class="g-autobar"><i data-bar></i></div>
      <button class="btn btn-ghost" data-g="pause">${autoOn ? "⏸ To'xtatish" : '▶ Avtomatik'}</button>
      <button class="btn btn-primary g-big" data-g="${action}">${label} <span class="g-cd" data-count></span></button>
    </div>`;
  }

  function stopAuto() {
    clearInterval(autoTimer);
    autoTimer = null;
  }

  function startAuto(seconds, action) {
    stopAuto();
    let left = seconds;
    const paint = () => {
      el.querySelectorAll('[data-count]').forEach(x => { x.textContent = autoOn ? `${left}s` : '⏸'; });
      el.querySelectorAll('[data-bar]').forEach(x => { x.style.width = autoOn ? `${(left / seconds) * 100}%` : x.style.width; x.classList.toggle('paused', !autoOn); });
    };
    paint();
    autoTimer = setInterval(() => {
      if (!autoOn) return paint();
      left--;
      paint();
      if (left <= 0) {
        stopAuto();
        action();
      }
    }, 1000);
  }

  async function goNext() {
    stopAuto();
    if (!info) return;
    try { await api.game.next(info.pin); } catch {}
    refresh();
  }

  // ---------- Ovoz effektlari (Sozlamalar → Ovoz effektlari) ----------
  let audio = null;
  function soundOn() { try { return (JSON.parse(localStorage.getItem('quizuz-settings')) || {}).sound !== false; } catch { return true; } }
  function tone(freqs, dur = 0.14, type = 'sine', vol = 0.07) {
    if (!soundOn()) return;
    try {
      audio = audio || new AudioContext();
      freqs.forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * dur * 0.9;
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
      });
    } catch {}
  }
  const SFX = {
    join: () => tone([660, 880], 0.09),
    question: () => tone([392, 523, 659], 0.12, 'triangle'),
    tick: () => tone([880], 0.05, 'square', 0.03),
    reveal: () => tone([523, 659, 784], 0.16, 'triangle'),
    board: () => tone([440, 554, 659, 880], 0.1),
    win: () => tone([523, 659, 784, 1047, 784, 1047], 0.18, 'triangle', 0.09),
  };
  let fxKey = '', fxPlayers = 0;
  function fx(s) {
    if (s.state === 'lobby' && s.players.length > fxPlayers) SFX.join();
    fxPlayers = s.players.length;
    const key = `${s.state}:${s.qIndex}`;
    if (key === fxKey) return;
    fxKey = key;
    if (s.state === 'question') SFX.question();
    else if (s.state === 'reveal') SFX.reveal();
    else if (s.state === 'end') { SFX.win(); saveStats(s); }
  }

  // ---------- Statistika (Dashboard) ----------
  const acc = { correct: 0, total: 0, counted: new Set() };
  function countAccuracy(s) {
    if (s.state !== 'reveal' || !s.distribution || acc.counted.has(s.qIndex)) return;
    acc.counted.add(s.qIndex);
    acc.correct += s.distribution[s.question.correct] || 0;
    acc.total += s.players.length;
  }
  function saveStats(s) {
    try {
      const st = JSON.parse(localStorage.getItem('apex-stats')) || { games: 0, players: 0, correct: 0, answers: 0, best: 0 };
      st.games++; st.players += s.players.length; st.correct += acc.correct; st.answers += acc.total;
      st.best = Math.max(st.best, s.leaderboard[0] ? s.leaderboard[0].score : 0);
      localStorage.setItem('apex-stats', JSON.stringify(st));
    } catch {}
    if (window.refreshStats) window.refreshStats();
  }
  const confetti = () => `<div class="confetti">${Array.from({ length: 60 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 10) * 0.25}s;--t:${3 + (i % 5) * 0.6}s;--c:${['#f59e0b', '#ef4444', '#3b82f6', '#10b981', '#c084fc', '#f472b6'][i % 6]};--r:${(i * 47) % 360}deg"></i>`).join('')}</div>`;

  // ---------- Ekranlar ----------
  function render(s) {
    lastState = s;
    if (s.question && localQs[s.qIndex] && localQs[s.qIndex].image) s.question.image = localQs[s.qIndex].image;
    stopAuto();
    countAccuracy(s);
    fx(s);
    clearInterval(timerId);

    if (s.state === 'lobby') return renderLobby(s);

    if (s.state === 'question') {
      const timed = s.remainingMs != null && s.question.time > 0;
      qTime = s.question.time;
      el.innerHTML = `${top(s, `Savol ${s.qIndex + 1} / ${s.total}`)}
        <div class="g-question">${media(s.question)}<h1>${esc(s.question.text)}</h1></div>
        <div class="g-mid">
          <div class="g-timer ${timed ? '' : 'inf'}">
            ${timed ? '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="bg"/><circle cx="50" cy="50" r="44" class="fg" id="g-ring"/></svg>' : ''}
            <span id="g-secs">${timed ? '' : '∞'}</span>
          </div>
          <div class="g-answered"><b>${s.answers}</b><small>/ ${s.players.length} javob berdi</small></div>
        </div>
        ${options(s.question)}
        <div class="g-actions"><button class="btn ${timed ? 'btn-ghost' : 'btn-primary g-big'}" data-g="next">${timed ? 'Vaqtni tugatish ⏭' : 'Javoblarni ko\'rsatish ✓'}</button></div>`;
      if (timed) {
        const ring = document.getElementById('g-ring');
        const secs = document.getElementById('g-secs');
        const C = 2 * Math.PI * 44;
        ring.style.strokeDasharray = C;
        const tick = () => {
          const left = Math.max(0, deadline - Date.now());
          const sec = Math.ceil(left / 1000);
          if (sec <= 5 && sec > 0 && secs.textContent !== String(sec)) { SFX.tick(); secs.parentElement.classList.add('low'); }
          secs.textContent = sec;
          ring.style.strokeDashoffset = C * (1 - left / (qTime * 1000));
        };
        tick();
        timerId = setInterval(tick, 100);
      }
      return;
    }

    if (s.state === 'reveal') {
      const last = s.qIndex + 1 >= s.total;
      // 1) To'g'ri javob va taqsimot → 2) Reyting ekrani → keyingi savol
      if (boardFor !== s.qIndex) {
        const right = s.distribution ? s.distribution[s.question.correct] : 0;
        el.innerHTML = `${top(s, `Savol ${s.qIndex + 1} / ${s.total}`)}
          <div class="g-question small">${media(s.question)}<h1>${esc(s.question.text)}</h1></div>
          <div class="g-reveal-sum">✓ ${right} / ${s.players.length} kishi to'g'ri topdi</div>
          ${options(s.question, s.distribution)}
          ${autoActions('board', 'Reyting 🏆')}`;
        // 5 soniyadan keyin avtomatik reytingga o'tadi
        startAuto(ANSWER_SECONDS, () => { boardFor = s.qIndex; render(lastState); });
        return;
      }
      el.innerHTML = `${top(s, `Savol ${s.qIndex + 1} / ${s.total}`)}
        ${board(s.leaderboard, `${s.qIndex + 1}-savoldan keyin`)}
        ${autoActions('next', last ? "G'oliblar 🏆" : 'Keyingi savol ▶')}`;
      animateBoard();
      // Reyting 10 soniya turadi, keyin avtomatik keyingi savol (yoki g'oliblar)
      startAuto(BOARD_SECONDS, () => goNext());
      return;
    }

    if (s.state === 'end') {
      const lb = s.leaderboard;
      const pod = [lb[1], lb[0], lb[2]];
      el.innerHTML = `${top(s, "O'yin tugadi")}
        ${confetti()}
        <div class="g-end">
          <h1>🏆 G'oliblar</h1>
          <div class="g-podium">${pod.map((p, i) => p ? `
            <div class="g-pod p${[2, 1, 3][i]}">
              ${av(p.avatar, 'lg')}
              <div class="g-pod-name">${esc(p.name)}</div>
              <div class="g-pod-score">${p.score} ball</div>
              <div class="g-pod-bar">${['🥈', '🥇', '🥉'][i]}</div>
            </div>` : '<div class="g-pod empty"></div>').join('')}
          </div>
          ${lb.length > 3 ? `<div class="lb lb-compact"><div class="lb-list">${lb.slice(3).map((p, i) => row(p, i + 3, lb[0].score, false)).join('')}</div></div>` : ''}
          <button class="btn btn-primary g-big" data-g="close">Yopish</button>
        </div>`;
    }
  }

  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-g]');
    if (!b) return;
    if (b.dataset.g === 'close') return close();
    if (b.dataset.g === 'pause') {
      autoOn = !autoOn;
      b.textContent = autoOn ? "⏸ To'xtatish" : '▶ Avtomatik';
      return;
    }
    if (b.dataset.g === 'board' && lastState) {
      boardFor = lastState.qIndex;
      return render(lastState);
    }
    if (b.dataset.g === 'next' && info) {
      b.disabled = true;
      return goNext();
    }
  });

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-play]');
    if (!t || info) return;
    const [lvl, idx] = t.dataset.play.split(':');
    startGame(lvl, Number(idx));
  });
})();
