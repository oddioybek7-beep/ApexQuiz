// ---------- Apex administrator: serverni yoqadi, o'chiradi va nazorat qiladi ----------
(() => {
  const $ = id => document.getElementById(id);
  const api = window.apex;

  const panel = $('agent-panel');
  const walker = $('agent-fab');
  const badge = $('agent-badge');
  const bubble = $('agent-bubble');
  const serverEl = $('agent-server');
  const sidebar = document.querySelector('.sidebar');

  // ================== Server holati ==================
  let state = { status: 'stopped', logs: [] };
  let busy = false;
  let prevNet = 'off';

  const STATUS = {
    stopped: ["O'chiq", 'off'],
    starting: ['Yoqilmoqda...', 'busy'],
    running: ['Ishlayapti', 'on'],
    stopping: ["O'chirilmoqda...", 'busy'],
  };

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  function clock(ms) {
    const s = Math.floor(ms / 1000);
    return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  }

  function render() {
    const running = state.status === 'running';
    const [label, cls] = STATUS[state.status] || STATUS.stopped;

    $('srv-card').className = 'srv-status ' + cls;
    $('srv-state').textContent = label;
    $('srv-addr').textContent = running ? `127.0.0.1:${state.port} · faqat shu kompyuter` : 'Server ishlamayapti';

    $('srv-start').disabled = busy || state.status !== 'stopped';
    $('srv-stop').disabled = busy || !running;
    $('srv-restart').disabled = busy || !running;

    $('m-uptime').textContent = running && state.startedAt ? clock(Date.now() - state.startedAt) : '—';
    $('m-req').textContent = running ? state.games ?? 0 : '—';
    $('m-mem').textContent = running ? state.players ?? 0 : '—';
    $('m-blocked').textContent = running ? state.blocked ?? 0 : '—';

    const t = state.tunnel || {};
    const NET = {
      off: ['off', '🌐 Internet: o\'chiq'],
      installing: ['busy', `📦 Agent internet dasturini o'rnatyapti... ${t.progress ?? 0}%`],
      connecting: ['busy', '🌐 Internetga ulanmoqda...'],
      online: ['on', `🌐 Internetda: ${t.url || ''}`],
      error: ['err', '🌐 Internetga ulanib bo\'lmadi'],
    };
    const netStatus = running ? t.status || 'off' : 'off';
    const [netCls, netText] = NET[netStatus] || NET.off;
    const net = $('srv-net');
    net.className = 'srv-net ' + netCls;
    net.textContent = netText;
    if (netStatus === 'error') {
      const retry = document.createElement('button');
      retry.className = 'srv-retry';
      retry.textContent = 'Qayta urinish';
      retry.onclick = () => api.server.retryTunnel();
      net.append(' ', retry);
    }

    // Agent tunnel holati o'zgarganda gapiradi
    if (netStatus !== prevNet) {
      if (netStatus === 'installing') say("Internet dasturini o'rnatyapman 📦", 4000);
      else if (netStatus === 'online') say('Internetga chiqdik 🌐', 3500);
      else if (netStatus === 'error') say("Internetga ulana olmadim 😟", 4000);
      prevNet = netStatus;
    }

    $('srv-security').classList.toggle('active', running);

    serverEl.classList.toggle('off', !running);
    $('server-pill-text').textContent = running ? 'Onlayn' : label;

    // Himoya rejimi
    const ld = running && state.lockdown;
    $('srv-alarm').hidden = !ld;
    if (ld) $('srv-alarm-reason').textContent = 'Sabab: ' + ld.reason;
    serverEl.classList.toggle('alarm', !!ld);

    // Terminal: eski qatorlar tepada, yangilari pastda
    const logs = (state.logs || []).slice(-60);
    const box = $('srv-log');
    const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 30;
    const html = logs.length
      ? logs.map(l => l.level === 'cmd'
          ? `<div class="log cmd"><span>${esc(l.text)}</span></div>`
          : `<div class="log ${esc(l.level)}"><time>${new Date(l.t).toLocaleTimeString('uz-UZ', { hour12: false })}</time><span>${esc(l.text)}</span></div>`).join('')
      : '<div class="log"><span>Terminal bo\'sh</span></div>';
    if (html !== lastLogHtml) {
      lastLogHtml = html;
      box.innerHTML = html + '<div class="log cursor"><span>$ </span><i></i></div>';
      if (atBottom) box.scrollTop = box.scrollHeight;
    }
  }
  let lastLogHtml = '';

  $('srv-unlock').addEventListener('click', async () => {
    try {
      state = await api.server.unlock();
      say('Blokdan chiqarildi, nazorat davom etadi 🛡️');
    } catch {
      say('Blokdan chiqarib bo\'lmadi 😟');
    }
    render();
  });

  async function act(fn, before) {
    busy = true;
    render();
    say(before);
    try {
      state = await fn();
      if (state.status === 'running') say('Server ishlayapti ✅');
      else if (state.status === 'stopped') say("Server o'chirildi ⏻");
    } catch {
      say('Xatolik yuz berdi 😟', 3500);
    }
    busy = false;
    render();
  }

  $('srv-start').addEventListener('click', () => act(api.server.start, 'Serverni yoqyapman 🔌'));
  $('srv-stop').addEventListener('click', () => act(api.server.stop, "Serverni o'chiryapman..."));
  $('srv-restart').addEventListener('click', () => act(api.server.restart, 'Qayta ishga tushiryapman ↻'));

  api.server.onUpdate(s => { state = s; render(); });
  api.server.onAlert(() => {
    badge.hidden = false;
    say('Hujum aniqlandi! Serverni blokladim 🛡️', 6000);
    togglePanel(true);
  });
  api.server.onCrash(() => {
    badge.hidden = false;
    say("Server to'xtab qoldi! ⚠️", 5000);
  });
  api.server.state().then(s => { state = s; render(); });
  setInterval(() => { if (state.status === 'running') render(); }, 1000);

  // ================== Yuradigan personaj ==================
  const W = 64;
  const SPEED = 55; // px / soniya

  const PHRASES_ON = ['Server ishlayapti ✅', 'Hammasi nazoratda 🛡️', 'Eshiklar yopiq 🔒', 'Server barqaror 🟢'];
  const PHRASES_OFF = ["Server o'chiq. Yoqaymi?", 'Menga bosing — serverni yoqaman 🔌', 'Server dam olyapti 😴'];
  const DESK_PHRASES = ['Serverni kuzatyapman 💻', 'Jurnallarni tekshiryapman 📋', 'Himoyani tekshiryapman 🛡️'];
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  // walk | idle | toDesk | sit | panel
  const st = { x: 0, dir: 1, mode: 'walk', resume: 'walk', timer: rand(4, 8), last: performance.now() };

  function rand(a, b) { return a + Math.random() * (b - a); }

  // O'ngdan: server (20px, 46px eni), stol (72px, 150px eni), stul stol chap tomonida.
  function layout() {
    const vw = window.innerWidth;
    const min = sidebar.getBoundingClientRect().right + 12;
    const sitX = vw - 250;
    const maxWalk = Math.max(min, vw - 315);
    return { min, sitX, maxWalk };
  }

  let bubbleTimer;
  function say(text, ms = 2600) {
    bubble.textContent = text;
    bubble.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove('show'), ms);
  }

  function setMode(mode) {
    st.mode = mode;
    const sitting = mode === 'sit' || (mode === 'panel' && st.resume === 'sit');
    walker.classList.toggle('walking', mode === 'walk' || mode === 'toDesk');
    walker.classList.toggle('sitting', sitting);
    walker.classList.toggle('idle', mode === 'idle' || (mode === 'panel' && !sitting));
    walker.classList.toggle('paused', mode === 'panel');
    if (mode !== 'idle') walker.classList.remove('waving');
  }

  function placePanel() {
    const { min } = layout();
    const pw = 380;
    const left = Math.min(Math.max(st.x + W / 2 - pw / 2, min), window.innerWidth - pw - 16);
    panel.style.left = left + 'px';
  }

  function tick(now) {
    const dt = Math.min((now - st.last) / 1000, 0.1);
    st.last = now;
    const { min, sitX, maxWalk } = layout();

    if (st.mode === 'walk') {
      st.x += st.dir * SPEED * dt;
      if (st.x <= min) { st.x = min; st.dir = 1; }
      if (st.x >= maxWalk && st.dir > 0) st.dir = -1;
      st.timer -= dt;
      if (st.timer <= 0) {
        if (Math.random() < 0.4) {
          setMode('toDesk');
        } else {
          setMode('idle');
          st.timer = rand(2, 4);
          if (Math.random() < 0.6) {
            walker.classList.add('waving');
            say(pick(state.status === 'running' ? PHRASES_ON : PHRASES_OFF));
          }
        }
      }
    } else if (st.mode === 'toDesk') {
      st.dir = sitX >= st.x ? 1 : -1;
      st.x += st.dir * SPEED * dt;
      if (Math.abs(st.x - sitX) < 2) {
        st.x = sitX; st.dir = 1;
        setMode('sit');
        st.timer = rand(8, 14);
        say(pick(DESK_PHRASES), 3000);
      }
    } else if (st.mode === 'sit') {
      st.x = sitX; st.dir = 1;
      st.timer -= dt;
      if (st.timer <= 0) {
        setMode('walk');
        st.dir = -1;
        st.timer = rand(5, 9);
        say('Biroz yurib kelay 🚶');
      }
    } else if (st.mode === 'idle') {
      st.timer -= dt;
      if (st.timer <= 0) {
        if (Math.random() < 0.35) st.dir *= -1;
        setMode('walk');
        st.timer = rand(5, 10);
      }
    } else {
      if (st.resume === 'sit') { st.x = sitX; st.dir = 1; }
      placePanel();
    }

    st.x = Math.min(Math.max(st.x, min), sitX);
    walker.classList.toggle('left', st.dir < 0);
    walker.style.transform = `translateX(${st.x}px)`;
    requestAnimationFrame(tick);
  }

  function jump() {
    walker.classList.remove('jump');
    void walker.offsetWidth;
    walker.classList.add('jump');
  }

  function togglePanel(open = panel.hidden) {
    if (open === !panel.hidden) return;
    if (open) {
      st.resume = st.mode === 'sit' ? 'sit' : 'walk';
      setMode('panel');
      if (st.resume !== 'sit') jump();
      badge.hidden = true;
      placePanel();
      panel.hidden = false;
      render();
      say(state.status === 'running' ? 'Server nazoratda 🛡️' : "Server o'chiq — yoqamizmi?");
    } else {
      panel.hidden = true;
      setMode(st.resume === 'sit' ? 'sit' : 'walk');
      st.timer = rand(4, 8);
    }
  }

  st.x = layout().min + 40;
  setMode('walk');
  requestAnimationFrame(tick);
  setTimeout(() => say('Serverni ishga tushiryapman ⚙️', 3500), 900);

  walker.addEventListener('click', () => togglePanel());
  serverEl.addEventListener('click', () => togglePanel(true));
  $('agent-desk').addEventListener('click', () => togglePanel());
  $('agent-chair').addEventListener('click', () => togglePanel());
  $('agent-close').addEventListener('click', () => togglePanel(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') togglePanel(false); });
})();
