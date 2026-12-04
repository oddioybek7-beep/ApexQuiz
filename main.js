const { app, BrowserWindow, ipcMain, session, shell, clipboard, nativeImage, dialog } = require('electron');
const { spawn } = require('child_process');
const crypto = require('crypto');
const http = require('http');
const path = require('path');
const fs = require('fs');

const QRCode = require('qrcode');
const https = require('https');

// O'rnatilgan ilovada server fayllari "resources" papkasida (asar arxivdan tashqarida) turadi,
// shunda har bir kompyuterda server o'z fayllarini fayl qamog'i ichida o'qiy oladi.
const RES = app.isPackaged ? process.resourcesPath : __dirname;
const SERVER_SCRIPT = path.join(RES, 'server', 'server.js');
const PLAYER_PAGE = path.join(RES, 'server', 'player.html');
// Avatar chizuvchi kutubxona — bitta manba (src/avatar.js), o'rnatilgan ilovada resources/server ga nusxalanadi
const AVATAR_JS = app.isPackaged ? path.join(RES, 'server', 'avatar.js') : path.join(__dirname, 'src', 'avatar.js');
const FLAGS_DIR = app.isPackaged ? path.join(RES, 'server', 'flags') : path.join(__dirname, 'src', 'flags');

// Internet tunnel dasturi: o'rnatuvchi ichida kelgan bo'lsa o'shani, bo'lmasa agent o'zi
// yuklab olib ilovaning shaxsiy papkasiga (AppData\Roaming\ApexQuiz\bin) joylaydi.
const CF_URL = 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe';
const userBin = () => path.join(app.getPath('userData'), 'bin');
function cloudflaredPath() {
  const bundled = path.join(RES, 'bin', 'cloudflared.exe');
  return fs.existsSync(bundled) ? bundled : path.join(userBin(), 'cloudflared.exe');
}
let win = null;
let quitting = false; // ilova yopilayotganda tunnel/server to'xtashi xato deb yozilmasin

// Faqat bitta nusxa: ilova ikkinchi marta ochilsa yangi server/tunnel yaratilmaydi,
// mavjud oyna oldinga chiqariladi (aks holda bir nechta server bitta tests.json'ga yozadi)
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  });
}

// ================== Server boshqaruvi ==================
const srv = {
  proc: null,
  port: null,
  gamePort: null,
  token: null,
  startedAt: null,
  status: 'stopped', // stopped | starting | running | stopping
  stopping: false,
  stats: { requests: 0, blocked: 0, games: 0, players: 0, memoryMB: 0 },
  logs: [],
  poll: null,
};

// Internet tunnel (Cloudflare) — kompyuterda port ochmasdan o'yinchi eshigini internetga chiqaradi
const tunnel = { proc: null, status: 'off', url: null, progress: null }; // off | installing | connecting | online | error

// Server uchun ajratilgan yagona papka. Server faqat shu yerni ko'radi.
const dataDir = () => path.join(app.getPath('userData'), 'server-data');

function publicState() {
  return {
    status: srv.status,
    port: srv.port,
    gamePort: srv.gamePort,
    startedAt: srv.startedAt,
    ...srv.stats,
    tunnel: { status: tunnel.status, url: tunnel.url, progress: tunnel.progress },
    lockdown: srv.lockdown || null,
    dataDir: dataDir(),
    logs: srv.logs.slice(-60),
  };
}

function push() {
  if (win && !win.isDestroyed()) win.webContents.send('server:update', publicState());
}

function log(text, level = 'info') {
  const entry = { t: Date.now(), level, text: String(text).slice(0, 300) };
  srv.logs.push(entry);
  if (srv.logs.length > 200) srv.logs.splice(0, srv.logs.length - 200);
  push();
  writeLogFile(entry);
}

// Agent terminali faylga ham yoziladi — muammo bo'lsa keyin ko'rib chiqish uchun
// (AppData\Roaming\ApexQuiz\logs\agent.log, 1 MB dan oshsa eskisi agent.old.log bo'ladi)
let logFile = null;
function writeLogFile(e) {
  try {
    if (!logFile) {
      const dir = path.join(app.getPath('userData'), 'logs');
      fs.mkdirSync(dir, { recursive: true });
      logFile = path.join(dir, 'agent.log');
    }
    if (fs.existsSync(logFile) && fs.statSync(logFile).size > 1024 * 1024) {
      fs.renameSync(logFile, logFile.replace('agent.log', 'agent.old.log'));
    }
    const time = new Date(e.t).toISOString().replace('T', ' ').slice(0, 19);
    fs.appendFileSync(logFile, `${time} [${e.level}] ${e.text}\n`);
  } catch { /* log yozilmasa ham ilova ishlashda davom etadi */ }
}

function startServer() {
  if (srv.proc) return Promise.resolve(publicState());

  const dir = dataDir();
  fs.mkdirSync(dir, { recursive: true });

  srv.token = crypto.randomBytes(32).toString('hex');
  srv.status = 'starting';
  srv.stopping = false;
  srv.stats = { requests: 0, blocked: 0, games: 0, players: 0, memoryMB: 0 };
  log('Server ishga tushirilmoqda...');

  log(`$ apex-server --sandbox --data "${dir}"`, 'cmd');

  // Node Permission Model — fayl qamog'i:
  //  o'qish: faqat server.js va server-data papkasi
  //  yozish: faqat server-data papkasi
  //  cmd/shell, worker, native addon — taqiqlangan (ruxsat berilmagan)
  const args = [
    '--experimental-permission',
    `--allow-fs-read=${SERVER_SCRIPT}`,
    `--allow-fs-read=${PLAYER_PAGE}`,
    `--allow-fs-read=${AVATAR_JS}`,
    // Diqqat: papkaning o'zi va "papka\*" ni birga berish Node 20 da xatoga olib keladi — faqat "papka\*"
    `--allow-fs-read=${path.join(FLAGS_DIR, '*')}`,
    `--allow-fs-read=${path.join(dir, '*')}`,
    `--allow-fs-write=${path.join(dir, '*')}`,
    '--disallow-code-generation-from-strings', // eval() taqiqlangan
    '--no-warnings',
    SERVER_SCRIPT,
  ];

  // Minimal muhit: foydalanuvchining boshqa o'zgaruvchilari serverga berilmaydi
  const env = {
    ELECTRON_RUN_AS_NODE: '1',
    APEX_TOKEN: srv.token,
    APEX_DATA_DIR: dir,
    APEX_AVATAR_JS: AVATAR_JS,
    APEX_FLAGS_DIR: FLAGS_DIR,
    SystemRoot: process.env.SystemRoot || 'C:\\Windows',
  };

  const proc = spawn(process.execPath, args, { env, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
  srv.proc = proc;

  return new Promise(resolve => {
    const timer = setTimeout(() => {
      if (srv.status === 'starting') {
        log('Server javob bermadi', 'error');
        stopServer().then(resolve);
      }
    }, 8000);

    let buf = '';
    proc.stdout.setEncoding('utf8');
    proc.stdout.on('data', chunk => {
      buf += chunk;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i);
        buf = buf.slice(i + 1);
        let msg;
        try { msg = JSON.parse(line); } catch { continue; }

        if (msg.type === 'ready' && Number.isInteger(msg.port) && Number.isInteger(msg.gamePort)) {
          clearTimeout(timer);
          srv.port = msg.port;
          srv.gamePort = msg.gamePort;
          srv.status = 'running';
          srv.startedAt = Date.now();
          log(`Server yoqildi (boshqaruv 127.0.0.1:${msg.port}, o'yinchilar 127.0.0.1:${msg.gamePort})`, 'ok');
          startPolling();
          startTunnel();
          resolve(publicState());
        } else if (msg.type === 'log') {
          log(msg.text, ['ok', 'warn', 'error'].includes(msg.level) ? msg.level : 'info');
        } else if (msg.type === 'alert') {
          // HUJUM: internetni darhol uzamiz, ma'lumotlar server ichida bloklangan
          srv.lockdown = { since: Date.now(), reason: String(msg.reason || '').slice(0, 200) };
          stopTunnel();
          log('$ apex-agent lockdown', 'cmd');
          log("Agent: internet uzildi, o'yinlar yopildi, ma'lumotlar bloklandi", 'error');
          if (win && !win.isDestroyed()) win.webContents.send('server:alert', srv.lockdown.reason);
          push();
        }
      }
    });
    proc.stderr.setEncoding('utf8');
    proc.stderr.on('data', d => log(d.trim(), 'error'));
    // Jarayonni ishga tushirib bo'lmasa (masalan antivirus bloklasa) — main jarayon qulamasin
    proc.on('error', e => log('Serverni ishga tushirib bo\'lmadi: ' + e.message, 'error'));

    proc.on('exit', code => {
      clearTimeout(timer);
      stopPolling();
      stopTunnel();
      const expected = srv.stopping;
      Object.assign(srv, { proc: null, port: null, gamePort: null, token: null, startedAt: null, status: 'stopped', stopping: false, lockdown: null });
      srv.stats = { requests: 0, blocked: 0, games: 0, players: 0, memoryMB: 0 };
      log(expected ? "Server o'chirildi" : `Server kutilmaganda to'xtadi (kod ${code})`, expected ? 'info' : 'error');
      if (!expected && win && !win.isDestroyed()) win.webContents.send('server:crash');
      resolve(publicState());
    });
  });
}

function stopServer() {
  if (!srv.proc) return Promise.resolve(publicState());
  const p = srv.proc;
  srv.stopping = true;
  srv.status = 'stopping';
  push();
  return new Promise(resolve => {
    const force = setTimeout(() => p.kill(), 3000);
    p.once('exit', () => {
      clearTimeout(force);
      setImmediate(() => resolve(publicState()));
    });
    p.stdin.end(); // server stdin uzilganini ko'rib o'zi to'xtaydi
  });
}

// Serverga so'rov (faqat main jarayon kalitni biladi)
function api(method, urlPath, body) {
  return new Promise((resolve, reject) => {
    if (srv.status !== 'running') return reject(new Error('SERVER_OFF'));
    const data = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        host: '127.0.0.1',
        port: srv.port,
        method,
        path: urlPath,
        timeout: 8000,
        headers: {
          Authorization: `Bearer ${srv.token}`,
          'Content-Type': 'application/json',
          ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
        },
      },
      res => {
        let out = '';
        res.setEncoding('utf8');
        res.on('data', c => {
          out += c;
          if (out.length > 16_000_000) req.destroy(new Error('TOO_LARGE'));
        });
        res.on('end', () => {
          let json;
          try { json = JSON.parse(out); } catch { return reject(new Error('BAD_RESPONSE')); }
          if (res.statusCode < 400) resolve(json);
          else reject(new Error(json.error || `HTTP ${res.statusCode}`));
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('TIMEOUT')));
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

function startPolling() {
  stopPolling();
  srv.poll = setInterval(async () => {
    try {
      const h = await api('GET', '/api/health');
      srv.stats = { requests: h.requests, blocked: h.blocked, banned: h.banned, games: h.games, players: h.players, memoryMB: h.memoryMB };
      if (!h.lockdown) srv.lockdown = null;
      push();
    } catch { /* server o'chayotgan bo'lishi mumkin */ }
  }, 2000);
}
function stopPolling() {
  clearInterval(srv.poll);
  srv.poll = null;
}

// ================== Internet tunnel ==================
function setTunnel(status, url = null) {
  tunnel.status = status;
  tunnel.url = url;
  push();
}

// ---------- Agent: tunnel dasturini o'zi yuklab olib o'rnatadi ----------
function download(url, dest, onProgress, redirects = 0) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    // Faqat GitHub'ning rasmiy manzillaridan
    const allowed = u.protocol === 'https:' && (u.hostname === 'github.com' || u.hostname.endsWith('.githubusercontent.com'));
    if (!allowed) return reject(new Error('ruxsat etilmagan manzil: ' + u.hostname));

    const req = https.get(u, { headers: { 'User-Agent': 'ApexQuiz' }, timeout: 30000 }, res => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        if (redirects >= 5) return reject(new Error("juda ko'p yo'naltirish"));
        return resolve(download(new URL(res.headers.location, u).toString(), dest, onProgress, redirects + 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error('HTTP ' + res.statusCode));
      }
      const total = Number(res.headers['content-length']) || 0;
      const LIMIT = 150 * 1024 * 1024;
      if (total > LIMIT) {
        res.destroy();
        return reject(new Error('fayl juda katta'));
      }
      let got = 0;
      const out = fs.createWriteStream(dest);
      res.on('data', c => {
        got += c.length;
        if (got > LIMIT) res.destroy(new Error('fayl juda katta'));
        else onProgress(total ? got / total : 0);
      });
      res.on('error', e => { out.destroy(); reject(e); });
      out.on('error', reject);
      out.on('finish', () => out.close(() => resolve()));
      res.pipe(out);
    });
    req.on('timeout', () => req.destroy(new Error('internet javob bermadi')));
    req.on('error', reject);
  });
}

// Windows raqamli imzosi: fayl rostdan Cloudflare, Inc. tomonidan imzolanganmi?
function verifySignature(file) {
  return new Promise(resolve => {
    const ps = spawn(
      path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
      ['-NoProfile', '-NonInteractive', '-Command',
        '$s = Get-AuthenticodeSignature -LiteralPath $env:APEX_FILE; "$($s.Status)|$($s.SignerCertificate.Subject)"'],
      { env: { ...process.env, APEX_FILE: file }, windowsHide: true }
    );
    let out = '';
    ps.stdout.on('data', d => { out += d; });
    ps.on('error', () => resolve({ ok: false, status: 'tekshirib bo\'lmadi' }));
    ps.on('exit', () => {
      const [status = '', subject = ''] = out.trim().split('|');
      resolve({ ok: status === 'Valid' && /O="?Cloudflare/i.test(subject), status, subject });
    });
  });
}

let installing = null;
function installTunnel() {
  if (installing) return installing;
  installing = (async () => {
    const dir = userBin();
    fs.mkdirSync(dir, { recursive: true });
    const final = path.join(dir, 'cloudflared.exe');
    const part = final + '.part';
    tunnel.progress = 0;
    setTunnel('installing');
    log('$ apex-agent install cloudflared', 'cmd');
    log('Agent: internet tunnel dasturini yuklab olyapman (github.com/cloudflare)...');
    try {
      let lastPct = 0;
      await download(CF_URL, part, f => {
        const pct = Math.floor(f * 100);
        if (pct >= lastPct + 5) {
          lastPct = pct;
          tunnel.progress = pct;
          push();
        }
      });
      log('Agent: raqamli imzoni tekshiryapman...');
      const sig = await verifySignature(part);
      if (!sig.ok) throw new Error(`raqamli imzo yaroqsiz (${sig.status}) — fayl o'chirildi`);
      fs.renameSync(part, final);
      log(`Agent: tunnel o'rnatildi, imzo tasdiqlandi (Cloudflare, Inc.) → ${final}`, 'ok');
      return true;
    } catch (e) {
      fs.rmSync(part, { force: true });
      log("Agent: tunnelni o'rnatib bo'lmadi — " + e.message, 'error');
      setTunnel('error');
      return false;
    } finally {
      tunnel.progress = null;
      installing = null;
    }
  })();
  return installing;
}

async function startTunnel() {
  if (tunnel.proc || !srv.gamePort || tunnel.status === 'installing') return;
  if (!fs.existsSync(cloudflaredPath())) {
    const ok = await installTunnel();
    if (!ok || srv.status !== 'running' || tunnel.proc) return;
  }
  if (srv.lockdown) return; // himoya rejimida internetga chiqilmaydi
  setTunnel('connecting');
  log(`$ cloudflared tunnel --url http://127.0.0.1:${srv.gamePort}`, 'cmd');
  log('Internetga ulanmoqda (Cloudflare tunnel)...');
  // Tunnel faqat o'yinchi eshigini chiqaradi. Boshqaruv eshigi hech qachon internetga chiqmaydi.
  const p = spawn(cloudflaredPath(), ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${srv.gamePort}`], {
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  tunnel.proc = p;
  const onData = chunk => {
    const m = String(chunk).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
    if (m && tunnel.status !== 'online') {
      setTunnel('online', m[0]);
      log(`Internetda: ${m[0]}`, 'ok');
      // Serverga tunnel manzilini aytamiz — o'yinchi so'rovlari "begona" deb bloklanmasin
      api('POST', '/api/public-origin', { origin: m[0] }).catch(e => log('Tunnel manzilini serverga aytib bo\'lmadi: ' + e.message, 'warn'));
    }
  };
  p.stdout.on('data', onData);
  p.stderr.on('data', onData);
  // cloudflared.exe ishga tushmasa (o'chirilgan/buzilgan) — ilova qulamasin
  p.on('error', e => {
    if (tunnel.proc === p) tunnel.proc = null;
    log('Tunnel dasturini ishga tushirib bo\'lmadi: ' + e.message, 'error');
    setTunnel('error');
  });
  p.on('exit', () => {
    if (tunnel.proc !== p) return; // ataylab to'xtatilgan (stopTunnel) yoki eski jarayon
    tunnel.proc = null;
    if (quitting) return;
    if (srv.status === 'running') {
      setTunnel('error');
      log('Internet tunnel uzildi', 'error');
    } else setTunnel('off');
  });
  setTimeout(() => {
    if (tunnel.proc === p && tunnel.status === 'connecting') log('Tunnel hali ulanmadi, internetni tekshiring', 'warn');
  }, 20000);
}

function stopTunnel() {
  if (tunnel.proc) {
    const p = tunnel.proc;
    tunnel.proc = null;
    p.kill();
  }
  setTunnel('off');
}

// O'yinchilar ulanadigan manzil: internet bo'lsa tunnel, bo'lmasa faqat shu kompyuter
function joinBase() {
  return tunnel.status === 'online' && tunnel.url ? tunnel.url : `http://127.0.0.1:${srv.gamePort}`;
}

const gameTokens = new Map();
const JOIN_URL_RE = /^(https:\/\/[a-z0-9-]+\.trycloudflare\.com|http:\/\/127\.0\.0\.1:\d+)\/\?pin=\d{6}&t=[a-f0-9]{24}$/;
const PNG_DATA_RE = /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/;

async function buildInvite(pin, token) {
  const joinUrl = `${joinBase()}/?pin=${pin}&t=${token}`;
  const qr = await QRCode.toDataURL(joinUrl, { margin: 1, width: 420, errorCorrectionLevel: 'M', color: { dark: '#0b0f19', light: '#ffffff' } });
  return { pin, joinUrl, qr, online: tunnel.status === 'online', tunnelStatus: tunnel.status };
}

async function createGame(data) {
  if (srv.status !== 'running') await startServer();
  const g = await api('POST', '/api/games', { title: String(data?.title ?? ''), questions: data?.questions, timer: Number(data?.timer) });
  gameTokens.set(g.pin, g.token);
  return buildInvite(g.pin, g.token);
}

const checkPin = pin => {
  if (!/^\d{6}$/.test(String(pin))) throw new Error('BAD_PIN');
  return String(pin);
};

// ================== IPC (faqat o'z oynamizdan) ==================
function handle(channel, fn) {
  ipcMain.handle(channel, async (event, ...args) => {
    const fromUs = win && event.sender === win.webContents && event.senderFrame?.url.startsWith('file://');
    if (!fromUs) throw new Error('FORBIDDEN');
    return fn(...args);
  });
}

handle('server:start', startServer);
handle('server:stop', stopServer);
handle('server:restart', async () => { await stopServer(); return startServer(); });
handle('server:state', () => publicState());
handle('tests:list', () => api('GET', '/api/tests'));
handle('tests:add', t => api('POST', '/api/tests', { name: String(t?.name ?? ''), level: String(t?.level ?? '') }));
handle('server:unlock', async () => {
  log('$ apex-agent unlock', 'cmd');
  await api('POST', '/api/unlock');
  srv.lockdown = null;
  push();
  startTunnel();
  return publicState();
});
handle('tunnel:retry', async () => {
  if (srv.status === 'running') startTunnel();
  return publicState();
});
handle('game:create', data => createGame(data));
handle('game:invite', async pin => {
  const p = checkPin(pin);
  const token = gameTokens.get(p);
  if (!token) throw new Error('NO_GAME');
  return buildInvite(p, token);
});
handle('game:openJoin', async url => {
  if (typeof url !== 'string' || !JOIN_URL_RE.test(url)) throw new Error('BAD_URL');
  await shell.openExternal(url);
  return { ok: true };
});
handle('game:share', async ({ platform, url, title } = {}) => {
  if (typeof url !== 'string' || !JOIN_URL_RE.test(url)) throw new Error('BAD_URL');
  const msg = `${String(title || 'ApexQuiz').slice(0, 80)} — o'yinga qo'shiling!`;
  const targets = {
    telegram: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(msg)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${msg} ${url}`)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(msg)}&url=${encodeURIComponent(url)}`,
  };
  const target = targets[platform];
  if (!target) throw new Error('BAD_PLATFORM');
  await shell.openExternal(target);
  return { ok: true };
});
handle('game:copyText', text => {
  clipboard.writeText(String(text ?? '').slice(0, 4000));
  return { ok: true };
});
handle('game:copyImage', dataUrl => {
  if (typeof dataUrl !== 'string' || dataUrl.length > 4_000_000 || !PNG_DATA_RE.test(dataUrl)) {
    throw new Error('BAD_IMAGE');
  }
  clipboard.writeImage(nativeImage.createFromDataURL(dataUrl));
  return { ok: true };
});
handle('game:saveCard', async ({ dataUrl, pin } = {}) => {
  const p = checkPin(pin);
  if (typeof dataUrl !== 'string' || dataUrl.length > 4_000_000 || !PNG_DATA_RE.test(dataUrl)) {
    throw new Error('BAD_IMAGE');
  }
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'QR kod va havolani saqlash',
    defaultPath: `ApexQuiz-${p}.png`,
    filters: [{ name: 'PNG rasm', extensions: ['png'] }],
  });
  if (canceled || !filePath) return { ok: false, canceled: true };
  fs.writeFileSync(filePath, nativeImage.createFromDataURL(dataUrl).toPNG());
  return { ok: true, filePath };
});
handle('game:state', pin => api('GET', `/api/games/${checkPin(pin)}`));
handle('game:next', pin => api('POST', `/api/games/${checkPin(pin)}/next`));
handle('game:settings', (pin, timer) => api('POST', `/api/games/${checkPin(pin)}/settings`, { timer: Number(timer) }));
handle('game:end', pin => {
  const p = checkPin(pin);
  gameTokens.delete(p);
  return api('DELETE', `/api/games/${p}`);
});
const checkId = id => {
  if (!/^[a-f0-9]{16}$/.test(String(id))) throw new Error('BAD_ID');
  return String(id);
};
handle('tests:get', id => api('GET', `/api/tests/${checkId(id)}`));
handle('tests:save', t => api('PUT', `/api/tests/${checkId(t?.id)}`, {
  name: String(t?.name ?? ''), level: String(t?.level ?? ''), timer: Number(t?.timer), questions: Array.isArray(t?.questions) ? t.questions : [],
}));
handle('tests:remove', id => {
  if (!/^[a-f0-9]{16}$/.test(String(id))) throw new Error('BAD_ID');
  return api('DELETE', `/api/tests/${id}`);
});
handle('history:list', () => api('GET', '/api/history'));
handle('history:get', id => api('GET', `/api/history/${checkId(id)}`));
handle('history:remove', id => api('DELETE', `/api/history/${checkId(id)}`));
handle('history:clear', () => api('DELETE', '/api/history'));

// ================== Oyna ==================
function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    title: 'ApexQuiz',
    backgroundColor: '#0b0f19',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
    },
  });

  // Begona sahifalarga o'tish va yangi oynalar ochish taqiqlangan
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());

  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.on('closed', () => { win = null; });

  // Ilova ochilishi bilan agent serverni sozlaydi va ishga tushiradi
  win.webContents.once('did-finish-load', () => setTimeout(autoSetup, 800));
}

// ---------- Agent: birinchi ishga tushirishda sozlash ----------
async function autoSetup() {
  if (srv.proc) return;
  log('$ apex-agent setup', 'cmd');
  try {
    for (const dir of [dataDir(), userBin()]) {
      fs.mkdirSync(dir, { recursive: true });
      log(`✓ papka tayyor: ${dir}`, 'ok');
    }
    for (const f of [SERVER_SCRIPT, PLAYER_PAGE, AVATAR_JS]) {
      if (!fs.existsSync(f)) throw new Error(`server fayli topilmadi: ${f}`);
      log(`✓ server fayli: ${path.basename(f)}`, 'ok');
    }
    log(fs.existsSync(cloudflaredPath()) ? '✓ internet tunnel dasturi bor' : "• internet tunnel dasturi yo'q — agent o'zi o'rnatadi");
  } catch (e) {
    log('Sozlashda xato: ' + e.message, 'error');
    return;
  }
  await startServer();
}

app.whenReady().then(() => {
  if (!gotLock) return; // ikkinchi nusxa — oyna ochilmaydi
  // Kamera, mikrofon, joylashuv va h.k. so'rovlari rad etiladi
  session.defaultSession.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  quitting = true;
  if (tunnel.proc) tunnel.proc.kill();
  if (srv.proc) {
    srv.stopping = true;
    srv.proc.stdin.end();
    setTimeout(() => srv.proc && srv.proc.kill(), 1000);
  }
});

// Ilova har qanday sababga ko'ra yopilsa ham server va tunnel qolib ketmasin
process.on('exit', () => {
  try { tunnel.proc && tunnel.proc.kill(); } catch {}
  try { srv.proc && srv.proc.kill(); } catch {}
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
