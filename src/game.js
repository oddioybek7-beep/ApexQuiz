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
  function netBadge(inv) {
    if (inv.online) return { cls: 'ok', text: "🌐 Internet orqali istalgan joydan", retry: false };
    if (inv.tunnelStatus === 'installing' || inv.tunnelStatus === 'connecting') {
      return { cls: 'warn', text: "⏳ Internet havolasi yaratilmoqda...", retry: false };
    }
    return { cls: 'warn', text: "⚠️ Internet havolasi ulanmadi — hozircha faqat shu kompyuter", retry: true };
  }

  function renderNetBadge(netEl, inv) {
    const { cls, text, retry } = netBadge(inv);
    netEl.className = `g-net ${cls}`;
    netEl.innerHTML = `<span>${esc(text)}</span>${retry ? '<button type="button" class="g-net-retry" data-g="retry-tunnel">↻ Qayta yaratish</button>' : ''}`;
  }

  function syncInviteView() {
    if (!info) return;
    const qrEl = el.querySelector('#g-qr');
    const urlEl = el.querySelector('#g-url');
    const netEl = el.querySelector('#g-net');
    const warnEl = el.querySelector('#g-share-warn');
    if (qrEl) qrEl.src = info.qr;
    if (urlEl) urlEl.textContent = info.joinUrl;
    if (netEl) renderNetBadge(netEl, info);
    if (warnEl) warnEl.hidden = info.online;
    el.querySelectorAll('[data-share]').forEach(btn => {
      btn.disabled = !info.online;
      btn.title = info.online ? '' : "Avval internet havolasi yaratilishini kuting";
    });
  }

  function flashBtn(btn, label) {
    if (!btn) return;
    const orig = btn.dataset.origLabel || btn.textContent;
    btn.dataset.origLabel = orig;
    btn.textContent = label;
    clearTimeout(btn._flashTimer);
    btn._flashTimer = setTimeout(() => {
      if (el.contains(btn)) btn.textContent = orig;
    }, 1600);
  }

  async function copyText(text) {
    if (api.game.copyText) {
      await api.game.copyText(text);
    } else {
      await navigator.clipboard.writeText(text);
    }
  }

  function inviteText(inv, title) {
    const name = String(title || 'ApexQuiz').trim();
    return `🎯 ${name}\n🔗 Qo'shilish havolasi: ${inv.joinUrl}\n📷 Yoki o'yin ekranidagi QR kodni skanerlang (PIN: ${inv.pin})`;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapChars(ctx, text, maxWidth) {
    const lines = [];
    let cur = '';
    for (const ch of String(text)) {
      if (ctx.measureText(cur + ch).width > maxWidth && cur) {
        lines.push(cur);
        cur = ch;
      } else {
        cur += ch;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  async function buildInviteCard(inv, title) {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = inv.qr;
    });
    const W = 760, H = 940;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0b0f19';
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W / 2, 120, 20, W / 2, 120, 460);
    glow.addColorStop(0, 'rgba(99, 102, 241, 0.28)');
    glow.addColorStop(1, 'rgba(11, 15, 25, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    roundRect(ctx, 36, 36, W - 72, H - 72, 28);
    ctx.fillStyle = '#121826';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.stroke();

    // Brand + PIN badge
    ctx.textAlign = 'left';
    ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#a5b4fc';
    ctx.fillText('ApexQuiz', 72, 92);

    const pinLabel = `PIN: ${inv.pin}`;
    ctx.font = '700 20px Consolas, monospace';
    const pinW = ctx.measureText(pinLabel).width + 32;
    roundRect(ctx, W - 72 - pinW, 64, pinW, 38, 12);
    ctx.fillStyle = 'rgba(99, 102, 241, 0.18)';
    ctx.fill();
    ctx.fillStyle = '#c7d2fe';
    ctx.textAlign = 'center';
    ctx.fillText(pinLabel, W - 72 - pinW / 2, 90);

    // Title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8ebf2';
    ctx.font = '700 32px "Segoe UI", system-ui, sans-serif';
    const rawTitle = String(title || 'ApexQuiz Viktorina').trim();
    const titleWords = rawTitle.split(/\s+/);
    const tLines = [];
    let tCur = '';
    for (const w of titleWords) {
      const next = tCur ? `${tCur} ${w}` : w;
      if (ctx.measureText(next).width > W - 140 && tCur) {
        tLines.push(tCur);
        tCur = w;
      } else {
        tCur = next;
      }
    }
    if (tCur) tLines.push(tCur);
    const shownTitle = tLines.slice(0, 2);
    if (tLines.length > 2) shownTitle[1] = shownTitle[1].slice(0, -1) + '…';
    shownTitle.forEach((line, idx) => ctx.fillText(line, W / 2, 152 + idx * 40));

    ctx.fillStyle = '#8a93a8';
    ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("QR kodni skanerlang yoki havola orqali qo'shiling", W / 2, 232);

    // QR box
    const qrBox = 440;
    const qrX = (W - qrBox) / 2;
    const qrY = 264;
    roundRect(ctx, qrX, qrY, qrBox, qrBox, 24);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.drawImage(img, qrX + 20, qrY + 20, qrBox - 40, qrBox - 40);

    // URL box
    const urlY = qrY + qrBox + 28;
    roundRect(ctx, 68, urlY, W - 136, 126, 16);
    ctx.fillStyle = '#0b0f19';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.45)';
    ctx.stroke();

    ctx.fillStyle = '#8a93a8';
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("QO'SHILISH HAVOLASI", W / 2, urlY + 30);

    ctx.fillStyle = '#c7d2fe';
    ctx.font = '600 19px Consolas, monospace';
    const urlLines = wrapChars(ctx, inv.joinUrl, W - 176).slice(0, 3);
    urlLines.forEach((line, idx) => ctx.fillText(line, W / 2, urlY + 64 + idx * 26));

    ctx.fillStyle = '#5c6579';
    ctx.font = '500 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(inv.online ? 'Internet orqali istalgan joydan ulanish mumkin' : 'Faqat shu kompyuter (mahalliy manzil)', W / 2, H - 56);

    return canvas.toDataURL('image/png');
  }

  function renderLobby(s) {
    // Skelet bir marta chiziladi — taymer sozlamasini yozayotganda o'chib ketmasin
    if (!el.querySelector('.g-lobby')) {
      el.innerHTML = `${top(s)}
        <div class="g-lobby">
          <aside class="g-side">
            <div class="g-join">
              <div class="g-label">📷 QR kod yoki havola orqali qo'shiling</div>
              <img class="g-qr" id="g-qr" src="${info.qr}" alt="QR kod">
              <div class="g-link-box">
                <div class="g-link-head">
                  <span class="g-link-label">🔗 Qo'shilish havolasi</span>
                  <span class="g-pin-tag">PIN: ${esc(info.pin)}</span>
                </div>
                <a class="g-url" id="g-url" href="#" data-g="open-link" title="Brauzerda ochish">${esc(info.joinUrl)}</a>
                <div class="g-link-actions">
                  <button class="btn btn-ghost g-link-btn" type="button" data-g="copy" title="Havolani nusxalash">📋 Havola</button>
                  <button class="btn btn-ghost g-link-btn" type="button" data-g="copy-card" title="QR kod va havola rasmini nusxalash">🖼️ QR + Havola</button>
                  <button class="btn btn-primary g-link-btn" type="button" data-g="share-toggle" aria-expanded="false">📤 Ulashish</button>
                </div>
                <div class="g-share-menu" id="g-share-menu" hidden>
                  <div class="g-share-warn" id="g-share-warn" ${info.online ? 'hidden' : ''}>⏳ Internet havolasi yaratilgach Telegram va WhatsApp orqali ulashish faollashadi</div>
                  <button class="g-share-item" type="button" data-share="telegram" ${info.online ? '' : 'disabled'}>✈️ Telegram</button>
                  <button class="g-share-item" type="button" data-share="whatsapp" ${info.online ? '' : 'disabled'}>💬 WhatsApp</button>
                  <button class="g-share-item" type="button" data-share="facebook" ${info.online ? '' : 'disabled'}>📘 Facebook</button>
                  <button class="g-share-item" type="button" data-share="twitter" ${info.online ? '' : 'disabled'}>𝕏 Twitter / X</button>
                  <button class="g-share-item" type="button" data-g="open-link">🌐 Brauzerda ochish</button>
                  <button class="g-share-item" type="button" data-g="copy-invite">📝 Taklif matni</button>
                  <button class="g-share-item full" type="button" data-g="save-card">💾 QR kod + havolani PNG saqlash</button>
                </div>
              </div>
              <div class="g-net" id="g-net"></div>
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
      renderNetBadge(el.querySelector('#g-net'), info);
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
      : `<div class="g-wait"><div class="g-spinner"></div><p>O'yinchilar kutilmoqda...<br><small>QR kodni skanerlab yoki havola orqali kirib, nik va avatar tanlab qo'shiladi</small></p></div>`;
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
          <div class="g-end-actions">
            ${s.historyId ? '<button class="btn btn-ghost g-big" data-g="open-history">📋 Natijalar tarixi</button>' : ''}
            <button class="btn btn-primary g-big" data-g="close">Yopish</button>
          </div>
        </div>`;
    }
  }

  let inviteUpdating = false;
  api.server.onUpdate(async st => {
    if (!info || !st || !st.tunnel || inviteUpdating) return;
    const tStatus = st.tunnel.status || 'off';
    const isOnline = tStatus === 'online';
    const urlChanged = isOnline && st.tunnel.url && !info.joinUrl.startsWith(st.tunnel.url);
    if (isOnline !== info.online || tStatus !== info.tunnelStatus || urlChanged) {
      inviteUpdating = true;
      try {
        const nextInv = await api.game.invite(info.pin);
        if (info && info.pin === nextInv.pin) {
          info = nextInv;
          syncInviteView();
        }
      } catch {} finally {
        inviteUpdating = false;
      }
    }
  });

  el.addEventListener('click', async e => {
    const shareBtn = e.target.closest('[data-share]');
    if (shareBtn && info) {
      e.preventDefault();
      if (shareBtn.disabled) return;
      try { await api.game.share(shareBtn.dataset.share, info.joinUrl, lastState && lastState.title); } catch {}
      return;
    }

    const b = e.target.closest('[data-g]');
    if (!b) return;
    if (b.dataset.g === 'close') {
      await close();
      if (window.ApexHistory) window.ApexHistory.refresh();
      return;
    }
    if (b.dataset.g === 'open-history') {
      const hid = lastState && lastState.historyId;
      await close();
      if (window.ApexHistory) window.ApexHistory.open(hid);
      return;
    }
    if (b.dataset.g === 'retry-tunnel') {
      b.disabled = true;
      try { await api.server.retryTunnel(); } catch {}
      return;
    }
    if (b.dataset.g === 'share-toggle') {
      const menu = el.querySelector('#g-share-menu');
      if (!menu) return;
      menu.hidden = !menu.hidden;
      b.setAttribute('aria-expanded', String(!menu.hidden));
      return;
    }
    if (b.dataset.g === 'copy' && info) {
      e.preventDefault();
      try {
        await copyText(info.joinUrl);
        flashBtn(b, '✓ Nusxalandi');
      } catch {}
      return;
    }
    if (b.dataset.g === 'copy-invite' && info) {
      e.preventDefault();
      try {
        await copyText(inviteText(info, lastState && lastState.title));
        flashBtn(b, '✓ Matn nusxalandi');
      } catch {}
      return;
    }
    if (b.dataset.g === 'copy-card' && info) {
      e.preventDefault();
      try {
        const cardUrl = await buildInviteCard(info, lastState && lastState.title);
        await api.game.copyImage(cardUrl);
        flashBtn(b, '✓ QR + Havola nusxalandi');
      } catch {}
      return;
    }
    if (b.dataset.g === 'save-card' && info) {
      e.preventDefault();
      try {
        const cardUrl = await buildInviteCard(info, lastState && lastState.title);
        const res = await api.game.saveCard(cardUrl, info.pin);
        if (res && res.ok) flashBtn(b, '✓ PNG saqlandi');
      } catch {}
      return;
    }
    if (b.dataset.g === 'open-link' && info) {
      e.preventDefault();
      try { await api.game.openJoin(info.joinUrl); } catch {}
      return;
    }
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
