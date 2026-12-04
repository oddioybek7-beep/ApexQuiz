// ---------- O'yin tarixi (faqat ustoz kompyuterida ko'rinadi) ----------
(() => {
  const root = document.getElementById('page-history');
  const api = window.apex;
  if (!root || !api || !api.history) return;

  const LETTERS = 'ABCD';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const av = (code, cls = 'sm') => `<span class="g-av ${cls}">${ApexAvatar.svg(Number(code) || 0)}</span>`;
  const norm = s => String(s || '').toLowerCase().replace(/[‘’`ʻʼ']/g, "'").trim();
  const fmtDate = iso => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('uz-UZ', {
        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
      });
    } catch { return ''; }
  };
  const fmtSec = ms => ms == null ? '—' : `${(ms / 1000).toFixed(1)}s`;

  let serverOnline = false;
  let items = [];
  let selected = null;
  let tab = 'questions'; // 'questions' | 'players'
  let search = '';
  let confirmClear = false;

  async function refresh() {
    if (!serverOnline) {
      render();
      return;
    }
    try {
      items = await api.history.list();
    } catch {
      items = [];
    }
    render();
  }

  async function open(id) {
    if (typeof showPage === 'function') showPage('history');
    else {
      const nav = document.querySelector('.nav-item[data-page="history"]');
      if (nav) nav.click();
    }
    if (!id) return refresh();
    try {
      selected = await api.history.get(id);
      tab = 'questions';
      render();
    } catch {
      selected = null;
      await refresh();
    }
  }

  window.ApexHistory = { refresh, open };

  function renderList() {
    const q = norm(search);
    const list = q
      ? items.filter(h => norm(h.title).includes(q) || (h.playerNames || []).some(n => norm(n).includes(q)))
      : items;

    const header = `
      <header class="page-header">
        <div>
          <p class="eyebrow">Faqat ustoz uchun</p>
          <h1>O'yinlar tarixi</h1>
          <p class="muted">Har bir savolga kim to'g'ri va kim noto'g'ri javob berganini ko'ring</p>
        </div>
        ${items.length ? (confirmClear
          ? `<div class="h-confirm">
               <span>Barcha tarix o'chirilsinmi?</span>
               <button class="btn btn-ghost" data-h="clear-cancel">Bekor</button>
               <button class="btn btn-danger" data-h="clear-yes">Ha, o'chirish</button>
             </div>`
          : `<button class="btn btn-ghost" data-h="clear-ask">🗑 Tarixni tozalash</button>`) : ''}
      </header>`;

    if (!serverOnline) {
      root.innerHTML = `${header}
        <div class="empty">
          <svg class="ico"><use href="#i-history"/></svg>
          <p>Server ishga tushmoqda…</p>
          <small class="muted">Server yoqilgach o'yinlar tarixi shu yerda ko'rinadi.</small>
        </div>`;
      return;
    }

    const searchBox = items.length ? `
      <div class="tests-filter">
        <svg class="ico"><use href="#i-search"/></svg>
        <input type="text" id="history-search" value="${esc(search)}" placeholder="Test nomi yoki o'quvchi ismi bo'yicha qidirish…" autocomplete="off" />
        <span class="tests-filter-count">${q ? `${list.length} / ${items.length}` : `${items.length} ta o'yin`}</span>
      </div>` : '';

    if (!items.length) {
      root.innerHTML = `${header}
        <div class="empty">
          <svg class="ico"><use href="#i-history"/></svg>
          <p>Hali o'yinlar tarixi yo'q</p>
          <small class="muted">Kamida bitta savol yakunlangan o'yinlar avtomatik tarzda shu yerda saqlanadi.</small>
        </div>`;
      return;
    }

    if (!list.length) {
      root.innerHTML = `${header}${searchBox}
        <div class="empty">
          <svg class="ico"><use href="#i-search"/></svg>
          <p>Hech narsa topilmadi</p>
          <small class="muted">"${esc(search)}" bo'yicha o'yin topilmadi.</small>
        </div>`;
      bindSearch();
      return;
    }

    root.innerHTML = `${header}${searchBox}
      <div class="h-grid">
        ${list.map(h => `
          <div class="h-card" data-hid="${esc(h.id)}">
            <div class="h-card-top">
              <span class="h-date">${esc(fmtDate(h.playedAt))}</span>
              <span class="h-acc ${h.accuracy >= 70 ? 'good' : h.accuracy >= 40 ? 'mid' : 'low'}">${h.accuracy}% aniqlik</span>
            </div>
            <h3>${esc(h.title)}</h3>
            <div class="h-meta">
              <span>👥 ${h.playerCount} ishtirokchi</span>
              <span>❓ ${h.revealedQuestions} / ${h.totalQuestions} savol</span>
            </div>
            ${h.top && h.top.length ? `
              <div class="h-top3">
                ${h.top.map((p, i) => `<span class="h-chip">${['🥇', '🥈', '🥉'][i] || ''} ${esc(p.name)} <b>${p.score}</b></span>`).join('')}
              </div>` : ''}
            <div class="h-card-actions">
              <button class="btn btn-primary" data-h="open" data-id="${esc(h.id)}">📊 Batafsil ko'rish</button>
              <button class="btn btn-ghost tc-del" data-h="del" data-id="${esc(h.id)}" title="O'chirish">🗑</button>
            </div>
          </div>`).join('')}
      </div>`;
    bindSearch();
  }

  function bindSearch() {
    const inp = document.getElementById('history-search');
    if (!inp) return;
    inp.addEventListener('input', () => {
      search = inp.value;
      const pos = inp.selectionStart;
      renderList();
      const next = document.getElementById('history-search');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    });
  }

  function renderQuestionCard(rec) {
    const resps = Array.isArray(rec.responses) ? rec.responses : [];
    const right = resps.filter(r => r.correct);
    const wrong = resps.filter(r => !r.correct && r.choice != null);
    const missed = resps.filter(r => r.choice == null);
    const total = resps.length;
    const pct = total ? Math.round((right.length / total) * 100) : 0;

    return `
      <div class="h-qcard">
        <div class="h-qhead">
          <span class="h-qnum">Savol ${rec.qIndex + 1}</span>
          <div class="h-qbadges">
            <span class="h-pill ok">✓ ${right.length} to'g'ri</span>
            <span class="h-pill bad">✗ ${wrong.length} noto'g'ri</span>
            ${missed.length ? `<span class="h-pill none">⏱ ${missed.length} javobsiz</span>` : ''}
            <span class="h-pill pct">${pct}%</span>
          </div>
        </div>
        <h3>${esc(rec.text)}</h3>
        <div class="h-opts">
          ${(rec.options || []).map((opt, i) => {
            const count = rec.distribution ? (rec.distribution[i] || 0) : 0;
            const isCorrect = i === rec.correct;
            return `<div class="h-opt ${isCorrect ? 'correct' : ''}">
              <span class="h-opt-let">${LETTERS[i]}</span>
              <span class="h-opt-txt">${esc(opt)}</span>
              ${isCorrect ? '<span class="h-opt-ok">✓ To\'g\'ri</span>' : ''}
              <span class="h-opt-cnt">${count} kishi</span>
            </div>`;
          }).join('')}
        </div>
        <div class="h-groups">
          <div class="h-group ok">
            <div class="h-group-title">✅ To'g'ri javob berganlar (${right.length})</div>
            ${right.length ? `<div class="h-people">${right.map(r => `
              <div class="h-person">
                ${av(r.avatar, 'sm')}
                <div class="h-person-info">
                  <strong>${esc(r.name)}</strong>
                  <small>${LETTERS[r.choice]} · ${fmtSec(r.timeMs)} · +${r.points} ball</small>
                </div>
              </div>`).join('')}</div>` : '<p class="muted h-empty-note">Hech kim to\'g\'ri topmadi</p>'}
          </div>
          <div class="h-group bad">
            <div class="h-group-title">❌ Noto'g'ri javob berganlar (${wrong.length})</div>
            ${wrong.length ? `<div class="h-people">${wrong.map(r => `
              <div class="h-person">
                ${av(r.avatar, 'sm')}
                <div class="h-person-info">
                  <strong>${esc(r.name)}</strong>
                  <small>Tanladi: ${LETTERS[r.choice]} (${esc(r.choiceText || '')}) · ${fmtSec(r.timeMs)}</small>
                </div>
              </div>`).join('')}</div>` : '<p class="muted h-empty-note">Noto\'g\'ri javob yo\'q</p>'}
          </div>
          ${missed.length ? `
          <div class="h-group none">
            <div class="h-group-title">⏱ Javob bermaganlar (${missed.length})</div>
            <div class="h-people">${missed.map(r => `
              <div class="h-person">
                ${av(r.avatar, 'sm')}
                <div class="h-person-info">
                  <strong>${esc(r.name)}</strong>
                  <small>Vaqt tugaguncha javob bermadi</small>
                </div>
              </div>`).join('')}</div>
          </div>` : ''}
        </div>
      </div>`;
  }

  function renderPlayersBreakdown(h) {
    const players = Array.isArray(h.players) ? h.players : [];
    const records = Array.isArray(h.records) ? h.records : [];
    if (!players.length) return '<div class="empty"><p>Ishtirokchilar bo\'lmagan</p></div>';

    return `<div class="h-players-list">
      ${players.map(p => {
        const answers = records.map(rec => {
          const r = (rec.responses || []).find(x => x.playerId ? x.playerId === p.id : x.name === p.name);
          const status = !r || r.choice == null ? 'none' : r.correct ? 'ok' : 'bad';
          return { rec, r, status };
        });
        const okCount = answers.filter(a => a.status === 'ok').length;
        const badCount = answers.filter(a => a.status === 'bad').length;
        const noneCount = answers.filter(a => a.status === 'none').length;

        return `
          <div class="h-pcard">
            <div class="h-phead">
              <span class="h-rank">#${p.rank || '—'}</span>
              ${av(p.avatar, 'sm')}
              <div class="h-ptitle">
                <strong>${esc(p.name)}</strong>
                <small>${p.score} ball</small>
              </div>
              <div class="h-qbadges">
                <span class="h-pill ok">✓ ${okCount}</span>
                <span class="h-pill bad">✗ ${badCount}</span>
                ${noneCount ? `<span class="h-pill none">⏱ ${noneCount}</span>` : ''}
              </div>
            </div>
            <div class="h-panswers">
              ${answers.map(({ rec, r, status }) => `
                <div class="h-pans ${status}">
                  <span class="h-pans-q"><b>${rec.qIndex + 1}.</b> ${esc(rec.text)}</span>
                  <span class="h-pans-a">
                    ${status === 'ok'
                      ? `✓ ${LETTERS[r.choice]}: ${esc(r.choiceText)} (${fmtSec(r.timeMs)}, +${r.points})`
                      : status === 'bad'
                      ? `✗ Tanladi: ${LETTERS[r.choice]} (${esc(r.choiceText)}) · To'g'risi: ${LETTERS[rec.correct]}`
                      : `⏱ Javob bermadi · To'g'risi: ${LETTERS[rec.correct]}`}
                  </span>
                </div>`).join('')}
            </div>
          </div>`;
      }).join('')}
    </div>`;
  }

  function renderDetail() {
    const h = selected;
    const records = Array.isArray(h.records) ? h.records : [];
    const players = Array.isArray(h.players) ? h.players : [];
    let okTotal = 0, respTotal = 0;
    for (const r of records) {
      for (const rp of (r.responses || [])) {
        respTotal++;
        if (rp.correct) okTotal++;
      }
    }
    const acc = respTotal ? Math.round((okTotal / respTotal) * 100) : 0;
    const best = players[0] ? players[0].score : 0;

    root.innerHTML = `
      <div class="h-detail-top">
        <button class="btn btn-ghost" data-h="back">← Tarixga qaytish</button>
        <div class="h-detail-title">
          <p class="eyebrow">Faqat ustoz hisoboti · ${esc(fmtDate(h.playedAt))}</p>
          <h1>${esc(h.title)}</h1>
        </div>
      </div>

      <div class="stats h-stats">
        <div class="stat-card"><div class="stat-label">Ishtirokchilar</div><div class="stat-value">${players.length}</div></div>
        <div class="stat-card"><div class="stat-label">Savollar</div><div class="stat-value">${records.length} / ${h.totalQuestions}</div></div>
        <div class="stat-card"><div class="stat-label">Umumiy aniqlik</div><div class="stat-value">${acc}%</div></div>
        <div class="stat-card"><div class="stat-label">Eng yuqori ball</div><div class="stat-value">${best.toLocaleString('uz-UZ')}</div></div>
      </div>

      <div class="h-tabs">
        <button class="h-tab ${tab === 'questions' ? 'active' : ''}" data-htab="questions">📋 Savollar bo'yicha (kim to'g'ri / noto'g'ri)</button>
        <button class="h-tab ${tab === 'players' ? 'active' : ''}" data-htab="players">👤 O'quvchilar bo'yicha</button>
      </div>

      ${tab === 'questions'
        ? `<div class="h-qlist">${records.map(renderQuestionCard).join('')}</div>`
        : renderPlayersBreakdown(h)}`;
  }

  function render() {
    if (selected) renderDetail();
    else renderList();
  }

  root.addEventListener('click', async e => {
    const tBtn = e.target.closest('[data-htab]');
    if (tBtn) {
      tab = tBtn.dataset.htab;
      render();
      return;
    }
    const btn = e.target.closest('[data-h]');
    if (!btn) return;
    const act = btn.dataset.h;
    if (act === 'back') {
      selected = null;
      await refresh();
    } else if (act === 'open') {
      await open(btn.dataset.id);
    } else if (act === 'del') {
      if (!btn.classList.contains('confirm')) {
        btn.classList.add('confirm');
        btn.textContent = "O'chirilsinmi?";
        setTimeout(() => { if (root.contains(btn)) { btn.classList.remove('confirm'); btn.textContent = '🗑'; } }, 3000);
        return;
      }
      try { await api.history.remove(btn.dataset.id); } catch {}
      await refresh();
    } else if (act === 'clear-ask') {
      confirmClear = true;
      render();
    } else if (act === 'clear-cancel') {
      confirmClear = false;
      render();
    } else if (act === 'clear-yes') {
      confirmClear = false;
      try { await api.history.clear(); } catch {}
      await refresh();
    }
  });

  document.addEventListener('click', e => {
    const nav = e.target.closest('[data-page="history"], [data-goto="history"]');
    if (nav) {
      selected = null;
      refresh();
    }
  });

  api.server.onUpdate(s => {
    const on = s && s.status === 'running';
    if (on !== serverOnline) {
      serverOnline = on;
      refresh();
    }
  });
  api.server.state().then(s => {
    serverOnline = !!(s && s.status === 'running');
    refresh();
  });
})();
