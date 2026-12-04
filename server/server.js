'use strict';
/*
 * ApexQuiz server — har bir kompyuterning o'z shaxsiy serveri.
 *
 * Ikkita alohida eshik (ikkalasi ham faqat 127.0.0.1 da — kompyuterda tashqi port ochilmaydi):
 *
 *  A) BOSHQARUV eshigi (admin API) — faqat shu ilova ishlatadi.
 *     - har ishga tushishda yangi 256-bit maxfiy kalit
 *     - Host tekshiruvi, brauzer so'rovlari bloklanadi, urinishlar cheklangan
 *
 *  B) O'YINCHI eshigi — o'yinchilar (telefon, boshqa kompyuter) ulanadi.
 *     - internetga faqat Cloudflare tunnel orqali chiqadi (tunnel ichkaridan tashqariga ulanadi,
 *       routerda yoki Windows'da port ochilmaydi)
 *     - faqat 3 ta amal: qo'shilish, o'yin holatini olish, javob berish
 *     - har o'yinchiga alohida maxfiy kalit; PIN taxmin qilishga urinish cheklangan
 *     - fayl tizimiga umuman tegmaydi: sahifa xotiradan beriladi
 *
 * Node Permission Model (main.js beradi): server faqat o'z papkasini o'qiy/yoza oladi,
 * boshqa fayllar, cmd/shell va eval() taqiqlangan.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const TOKEN = process.env.APEX_TOKEN || '';
const DATA_DIR = process.env.APEX_DATA_DIR || '';
delete process.env.APEX_TOKEN;

if (!/^[a-f0-9]{64}$/.test(TOKEN) || !DATA_DIR) {
  process.stderr.write('Konfiguratsiya xato\n');
  process.exit(1);
}

const TOKEN_BUF = Buffer.from(TOKEN);
const TESTS_FILE = path.join(DATA_DIR, 'tests.json');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');
const MAX_HISTORY = 200;
// Rasmli testlar uchun: 50 savol × ~220 KB rasm ≈ 11 MB (har bir rasm alohida cheklangan)
const MAX_BODY = 12 * 1024 * 1024;
// Savol rasmi: faqat JPEG/PNG/WebP (SVG emas — unda skript bo'lishi mumkin), ~160 KB gacha
const IMG_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
const MAX_IMG = 220_000;
const validImage = s => typeof s === 'string' && s.length <= MAX_IMG && IMG_RE.test(s);
const MAX_TESTS = 500;
const LEVELS = new Set(['middle', 'normal', 'professional']);
const ID_RE = /^[a-f0-9]{16}$/;
const PIN_RE = /^\d{6}$/;

// O'yinchi sahifasi ishga tushganda bir marta o'qiladi, keyin faqat xotiradan beriladi.
// Avatar kutubxonasi sahifa ichiga joylanadi (ilovadagi bilan aynan bir xil kod).
const AVATAR_LIB = fs.readFileSync(process.env.APEX_AVATAR_JS || path.join(__dirname, 'avatar.js'), 'utf8');
if (/<\/script/i.test(AVATAR_LIB)) throw new Error('avatar.js yaroqsiz');
const PLAYER_PAGE = fs.readFileSync(path.join(__dirname, 'player.html'), 'utf8').replace('/*AVATAR_LIB*/', () => AVATAR_LIB);
// Bayroqlar (flag-icons, MIT): ishga tushganda xotiraga yuklanadi, so'rovda faylga murojaat yo'q
const FLAGS = new Map();
(() => {
  const dir = process.env.APEX_FLAGS_DIR;
  if (!dir) return;
  let names = [];
  try { names = fs.readdirSync(dir); } catch { return; }
  for (const f of names) {
    const m = /^([a-z]{2})\.svg$/.exec(f);
    if (!m) continue;
    const svg = fs.readFileSync(path.join(dir, f), 'utf8');
    if (/<script|javascript:|on\w+=|<foreignObject/i.test(svg) || svg.length > 200_000) continue;
    FLAGS.set(m[1], svg);
  }
})();

const PLAYER_SCRIPT_HASH = (() => {
  const m = PLAYER_PAGE.match(/<script>([\s\S]*?)<\/script>/);
  return m ? crypto.createHash('sha256').update(m[1]).digest('base64') : '';
})();

const stats = { requests: 0, blocked: 0 };
const authFails = [];
let adminPort = 0;

// ---------- Himoya rejimi (hujum aniqlanganda) ----------
// 1 daqiqada 30 tadan ko'p bloklangan so'rov = hujum. Shunda:
//  - barcha o'yinlar yopiladi, o'yinchi eshigi va ma'lumotlar bloklanadi
//  - Electron'ga signal yuboriladi va u internet tunnelini uzadi
//  - faqat shu kompyuterdagi ilova "Blokdan chiqarish" tugmasi bilan ochishi mumkin
let lockdown = null; // null | { since, reason }
let publicOrigin = ''; // agent aytgan tunnel manzili, masalan https://xxx.trycloudflare.com
const attackEvents = [];
const banned = new Map(); // ip -> ban tugash vaqti
const ipStrikes = new Map(); // ip -> [vaqtlar]

// ---------- Ota jarayon (Electron) bilan aloqa ----------
function emit(type, data = {}) {
  process.stdout.write(JSON.stringify({ type, ...data }) + '\n');
}
function log(text, level = 'info') {
  emit('log', { text, level });
}

// ---------- Umumiy yordamchilar ----------
function clean(s, max) {
  if (typeof s !== 'string') return '';
  return s.replace(/[\u0000-\u001f\u007f​-‏‪-‮]/g, '').trim().slice(0, max);
}

function send(res, status, obj, extra = {}) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'",
    ...extra,
  });
  res.end(body);
}

function block(req, res, status, reason, ip = req.clientIp) {
  stats.blocked++;
  log(`Bloklandi: ${reason}${ip ? ' · ' + ip : ''} (${req.method} ${String(req.url).slice(0, 40)})`, 'warn');
  send(res, status, { error: reason });
  noteAttack(ip, reason);
}

function noteAttack(ip, reason) {
  const t = Date.now();
  // Bitta manzildan 10 daqiqada 20 marta bloklansa — 1 soatga taqiqlanadi
  if (ip) {
    const arr = ipStrikes.get(ip) || [];
    arr.push(t);
    while (arr.length && t - arr[0] > 600_000) arr.shift();
    ipStrikes.set(ip, arr);
    if (arr.length >= 20 && !banned.has(ip)) {
      banned.set(ip, t + 3600_000);
      log(`Manzil 1 soatga taqiqlandi: ${ip}`, 'error');
    }
  }
  // Umumiy hujum: 1 daqiqada 30 ta blok
  attackEvents.push(t);
  while (attackEvents.length && t - attackEvents[0] > 60_000) attackEvents.shift();
  if (attackEvents.length >= 30 && !lockdown) enterLockdown(`1 daqiqada ${attackEvents.length} ta shubhali so'rov (${reason})`);
}

function enterLockdown(reason) {
  lockdown = { since: Date.now(), reason };
  for (const g of [...games.values()]) closeGame(g, 'Server himoya rejimiga o\'tdi');
  log(`HUJUM ANIQLANDI — server himoya rejimida: ${reason}`, 'error');
  emit('alert', { reason });
}

function isBanned(ip) {
  const until = banned.get(ip);
  if (!until) return false;
  if (Date.now() > until) {
    banned.delete(ip);
    return false;
  }
  return true;
}

function readBody(req, max = MAX_BODY) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      // Chegaradan oshsa saqlash to'xtaydi; ulanishni readJson javob yuborgach yopadi
      if (size > max) reject(new Error('TOO_LARGE'));
      else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function readJson(req, res, max) {
  // Kalit bilan tasdiqlangan ilova so'rovi hujum hisoblanmaydi — aks holda, masalan, juda katta
  // testni avtomatik saqlash qayta-qayta urinib, butun serverni himoya rejimiga tushirib qo'yardi
  const reject = (status, msg) => (req.trusted ? send(res, status, { error: msg }) : block(req, res, status, msg));
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) {
    reject(415, 'Faqat JSON');
    return null;
  }
  try {
    const v = JSON.parse(await readBody(req, max));
    if (!v || typeof v !== 'object') throw new Error('BAD');
    return v;
  } catch (e) {
    if (e.message === 'TOO_LARGE') {
      if (req.trusted) {
        // Ilova so'rovi: qolgan ma'lumot tashlab yuboriladi, so'ng tushunarli xato qaytariladi
        if (!req.complete) await new Promise(r => { req.once('end', r); req.once('close', r); });
        reject(413, 'Hajm juda katta (rasmlar sonini kamaytiring)');
      } else {
        reject(413, "Yaroqsiz so'rov");
        res.on('finish', () => req.destroy()); // begona so'rov: javobdan keyin ulanish uziladi
      }
    } else reject(400, "Yaroqsiz so'rov");
    return null;
  }
}

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// ---------- Testlar (faqat tests.json) ----------
function readTests() {
  let raw;
  try {
    raw = fs.readFileSync(TESTS_FILE, 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
  const arr = JSON.parse(raw);
  if (!Array.isArray(arr)) return [];
  return arr
    .filter(t => t && ID_RE.test(t.id) && typeof t.name === 'string' && LEVELS.has(t.level))
    .map(t => ({
      id: t.id,
      name: t.name,
      level: t.level,
      timer: validTimer(t.timer) ? t.timer : 20,
      questions: Array.isArray(t.questions) ? cleanDraft(t.questions) || [] : [], // eski formatdan ko'chirish
      createdAt: t.createdAt || null,
      updatedAt: t.updatedAt || t.createdAt || null,
    }));
}

// Ustoz testining savollari (qoralama: bo'sh maydonlar ham saqlanadi)
const MAX_QUESTIONS = 50;
function cleanDraft(qs) {
  if (!Array.isArray(qs) || qs.length > MAX_QUESTIONS) return null;
  return qs.map(q => ({
    text: clean(q && q.text, 200),
    options: [0, 1, 2, 3].map(i => clean(q && Array.isArray(q.options) ? q.options[i] : '', 80)),
    correct: q && Number.isInteger(q.correct) && q.correct >= 0 && q.correct <= 3 ? q.correct : 0,
    ...(q && validImage(q.image) ? { image: q.image } : {}),
  }));
}
const isComplete = q => q.text && q.options.every(Boolean);
const summary = t => ({
  id: t.id, name: t.name, level: t.level, timer: t.timer,
  count: t.questions.length,
  ready: t.questions.length > 0 && t.questions.every(isComplete),
  updatedAt: t.updatedAt,
});

function writeTests(tests) {
  const tmp = TESTS_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(tests, null, 2));
  fs.renameSync(tmp, TESTS_FILE);
}

// ---------- O'yin tarixi (faqat tests/history kabi server-data ichida, faqat ustoz uchun) ----------
function readHistory() {
  let raw;
  try {
    raw = fs.readFileSync(HISTORY_FILE, 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
  const arr = JSON.parse(raw);
  if (!Array.isArray(arr)) return [];
  return arr.filter(h => h && ID_RE.test(h.id) && typeof h.title === 'string' && Array.isArray(h.records));
}

function writeHistory(list) {
  const tmp = HISTORY_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(list, null, 2));
  fs.renameSync(tmp, HISTORY_FILE);
}

function historySummary(h) {
  const players = Array.isArray(h.players) ? h.players : [];
  let correct = 0;
  let total = 0;
  for (const r of h.records) {
    const resps = Array.isArray(r.responses) ? r.responses : [];
    for (const rp of resps) {
      total++;
      if (rp.correct) correct++;
    }
  }
  return {
    id: h.id,
    pin: h.pin || '',
    title: h.title,
    playedAt: h.playedAt || null,
    timer: Number.isInteger(h.timer) ? h.timer : 0,
    totalQuestions: Number(h.totalQuestions) || h.records.length,
    revealedQuestions: h.records.length,
    playerCount: players.length,
    accuracy: total ? Math.round((correct / total) * 100) : 0,
    top: players.slice(0, 3).map(p => ({ name: p.name, avatar: p.avatar, score: p.score })),
    playerNames: players.map(p => p.name),
  };
}

function saveGameHistory(g) {
  if (!g || g.historySaved || !g.records.length) return;
  g.historySaved = true;
  try {
    const entry = {
      id: g.historyId,
      pin: g.pin,
      title: g.title,
      playedAt: new Date().toISOString(),
      timer: g.timer,
      totalQuestions: g.questions.length,
      players: ranking(g).map((p, idx) => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        score: p.score,
        rank: idx + 1,
      })),
      records: g.records,
    };
    const list = readHistory();
    list.unshift(entry);
    if (list.length > MAX_HISTORY) list.length = MAX_HISTORY;
    writeHistory(list);
    log(`O'yin tarixi saqlandi: "${g.title}" (${g.records.length} savol, ${entry.players.length} o'yinchi)`, 'ok');
  } catch (e) {
    log(`Tarixni saqlashda xato: ${e.message}`, 'warn');
  }
}

// =====================================================================
//                              O'YINLAR
// =====================================================================
const games = new Map(); // pin -> game
const MAX_GAMES = 20;
const MAX_PLAYERS = 150; // bitta o'yinda 1–150 ishtirokchi
const AVATAR_COUNT = 768; // shakl(4) × rang(8) × ko'z(4) × aksessuar(6) — src/avatar.js bilan bir xil
const MAX_POINTS = 1000;
const MIN_POINTS = 100;

// Taymer: 0 = o'chiq (vaqt cheklanmagan), aks holda 5–300 soniya
function validTimer(t) {
  return Number.isInteger(t) && (t === 0 || (t >= 5 && t <= 300));
}
const now = () => Date.now();

// PIN: 6 xonali, kriptografik tasodifiy, shu serverdagi faol o'yinlar orasida takrorlanmaydi.
// Boshqa kompyuterdagi o'yinga tasodifan tushib qolish imkonsiz: har kompyuterning
// o'z internet manzili bor, PIN faqat o'sha manzil ichida ishlaydi.
function newPin() {
  for (let i = 0; i < 1000; i++) {
    const pin = String(crypto.randomInt(100000, 1000000));
    if (!games.has(pin)) return pin;
  }
  throw new Error('PIN_EXHAUSTED');
}

function validateQuestions(qs) {
  if (!Array.isArray(qs) || qs.length < 1 || qs.length > 50) return null;
  const out = [];
  for (const q of qs) {
    const text = clean(q && q.text, 200);
    const options = Array.isArray(q && q.options) ? q.options.map(o => clean(o, 80)) : [];
    const { correct } = q || {};
    if (!text || options.length !== 4 || options.some(o => !o)) return null;
    if (!Number.isInteger(correct) || correct < 0 || correct > 3) return null;
    const item = { text, options, correct };
    // Ixtiyoriy: katta ko'rinadigan belgi/emoji va bayroq (faqat mavjud bayroq kodi)
    const visual = clean(q.visual, 60);
    if (visual) item.visual = visual;
    if (typeof q.flag === 'string' && FLAGS.has(q.flag)) item.flag = q.flag;
    if (validImage(q.image)) item.image = q.image;
    out.push(item);
  }
  return out;
}

function createGame(title, questions, timer) {
  const pin = newPin();
  const g = {
    pin,
    historyId: crypto.randomBytes(8).toString('hex'),
    // QR kod ichidagi maxfiy kod (96-bit). PIN ekranda ko'rsatilmaydi, faqat QR orqali
    // qo'shiladi — QR'ni ko'rmagan odam kodni taxmin qila olmaydi.
    joinToken: crypto.randomBytes(12).toString('hex'),
    title,
    questions,
    timer, // soniya; 0 = taymer o'chiq
    state: 'lobby', // lobby | question | reveal | end
    qIndex: -1,
    qStart: 0,
    deadline: 0,
    players: new Map(),
    records: [],
    historySaved: false,
    clock: null,
    lastActive: now(),
  };
  games.set(pin, g);
  log(`Yangi o'yin: PIN ${pin} — "${title}"`, 'ok');
  return g;
}

function ranking(g) {
  return [...g.players.values()].sort((a, b) => b.score - a.score);
}

function playerView(g, p) {
  const v = {
    state: g.state,
    title: g.title,
    qIndex: g.qIndex,
    total: g.questions.length,
    name: p.name,
    avatar: p.avatar,
    score: p.score,
    players: g.players.size,
  };
  const q = g.questions[g.qIndex];
  if (g.state === 'question') {
    v.question = {
      text: q.text,
      options: q.options,
      time: g.timer,
      remainingMs: g.timer ? Math.max(0, g.deadline - now()) : null,
      visual: q.visual || null,
      flag: q.flag || null,
      img: !!q.image,
    };
    v.answered = p.answer ? p.answer.choice : null;
  }
  if (g.state === 'reveal' || g.state === 'end') {
    v.last = p.last;
    v.rank = ranking(g).indexOf(p) + 1;
  }
  if (g.state === 'reveal') {
    // Vaqt tugagach: savol, barcha javoblar, to'g'ri javob va o'yinchining o'z tanlovi
    v.question = { text: q.text, options: q.options, visual: q.visual || null, flag: q.flag || null, img: !!q.image };
    v.correct = q.correct;
    v.correctText = q.options[q.correct];
    v.myChoice = p.answer ? p.answer.choice : null;
  }
  if (g.state === 'end') {
    let correctCount = 0;
    let wrongCount = 0;
    let missedCount = 0;
    v.review = g.records.map(rec => {
      const rp = (rec.responses || []).find(x => x.playerId === p.id);
      const isCorrect = !!(rp && rp.correct);
      const myChoice = rp ? rp.choice : null;
      if (isCorrect) correctCount++;
      else if (myChoice != null) wrongCount++;
      else missedCount++;
      return {
        qIndex: rec.qIndex,
        text: rec.text,
        myChoice,
        myChoiceText: rp ? rp.choiceText : null,
        correct: rec.correct,
        correctText: rec.options ? rec.options[rec.correct] : '',
        isCorrect,
        points: rp ? rp.points : 0,
      };
    });
    v.summary = { correct: correctCount, wrong: wrongCount, missed: missedCount, total: g.records.length };
  }
  return v;
}

function hostView(g) {
  const q = g.questions[g.qIndex];
  const players = [...g.players.values()];
  const v = {
    pin: g.pin,
    historyId: g.historyId,
    title: g.title,
    state: g.state,
    qIndex: g.qIndex,
    total: g.questions.length,
    timer: g.timer,
    maxPlayers: MAX_PLAYERS,
    players: players.map(p => ({ id: p.id, name: p.name, avatar: p.avatar, score: p.score, answered: !!p.answer })),
    answers: players.filter(p => p.answer).length,
    leaderboard: ranking(g).slice(0, 10).map((p, i) => ({
      id: p.id, name: p.name, avatar: p.avatar, score: p.score, last: p.last,
      move: p.prevRank ? p.prevRank - (i + 1) : 0, // musbat = ko'tarildi
    })),
  };
  if (q && (g.state === 'question' || g.state === 'reveal')) {
    v.question = { text: q.text, options: q.options, time: g.timer, correct: g.state === 'reveal' ? q.correct : null, visual: q.visual || null, flag: q.flag || null };
    v.remainingMs = g.state === 'question' && g.timer ? Math.max(0, g.deadline - now()) : null;
  }
  if (g.state === 'reveal') {
    v.distribution = [0, 0, 0, 0];
    for (const p of players) if (p.answer) v.distribution[p.answer.choice]++;
  }
  return v;
}

function sse(res, data) {
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function broadcast(g) {
  g.lastActive = now();
  for (const p of g.players.values()) {
    if (!p.streams.size) continue;
    const v = playerView(g, p);
    for (const res of p.streams) sse(res, v);
  }
}

function startQuestion(g) {
  g.qIndex++;
  for (const p of g.players.values()) p.answer = null;
  g.state = 'question';
  g.qStart = now();
  clearTimeout(g.clock);
  if (g.timer) {
    g.deadline = g.qStart + g.timer * 1000;
    g.clock = setTimeout(() => reveal(g), g.timer * 1000 + 250);
  } else {
    g.deadline = 0; // taymer o'chiq: hamma javob berganda yoki o'qituvchi bosganda tugaydi
  }
  broadcast(g);
}

function reveal(g) {
  if (g.state !== 'question') return;
  clearTimeout(g.clock);
  const q = g.questions[g.qIndex];
  const players = [...g.players.values()];

  // Ball: to'g'ri javob berganlar javob tartibida saralanadi.
  // 1-o'rin 1000 ball, keyingilar teng qadam bilan kamayib boradi (eng kami 100).
  const correct = players.filter(p => p.answer && p.answer.choice === q.correct).sort((a, b) => a.answer.at - b.answer.at);
  const step = players.length > 1 ? (MAX_POINTS - MIN_POINTS) / (players.length - 1) : 0;
  const pointsFor = new Map(correct.map((p, k) => [p, Math.max(MIN_POINTS, Math.round(MAX_POINTS - k * step))]));

  // Reytingdagi o'rin o'zgarishini ko'rsatish uchun ball qo'shishdan oldingi o'rinlar
  ranking(g).forEach((p, i) => { p.prevRank = i + 1; });

  for (const p of players) {
    const points = pointsFor.get(p) || 0;
    p.score += points;
    p.last = { correct: points > 0, points, answered: !!p.answer, place: points ? correct.indexOf(p) + 1 : null };
  }
  const dist = [0, 0, 0, 0];
  for (const p of players) if (p.answer) dist[p.answer.choice]++;
  g.records.push({
    qIndex: g.qIndex,
    text: q.text,
    options: q.options,
    correct: q.correct,
    distribution: dist,
    responses: players.map(p => ({
      playerId: p.id,
      name: p.name,
      avatar: p.avatar,
      choice: p.answer ? p.answer.choice : null,
      choiceText: p.answer ? q.options[p.answer.choice] : null,
      correct: !!(p.answer && p.answer.choice === q.correct),
      points: pointsFor.get(p) || 0,
      timeMs: p.answer ? Math.max(0, p.answer.at - g.qStart) : null,
    })),
  });
  g.state = 'reveal';
  broadcast(g);
}

function nextStep(g) {
  if (g.state === 'question') return reveal(g);
  if (g.state !== 'lobby' && g.state !== 'reveal') return;
  if (g.qIndex + 1 < g.questions.length) startQuestion(g);
  else {
    g.state = 'end';
    saveGameHistory(g);
    broadcast(g);
    log(`O'yin tugadi: PIN ${g.pin}`, 'info');
  }
}

function closeGame(g, reason = "O'yin yopildi") {
  clearTimeout(g.clock);
  if (g.state === 'question' && [...g.players.values()].some(p => p.answer)) {
    reveal(g);
  }
  saveGameHistory(g);
  for (const p of g.players.values()) {
    for (const res of p.streams) {
      sse(res, { state: 'closed', reason });
      res.end();
    }
  }
  games.delete(g.pin);
  log(`O'yin yopildi: PIN ${g.pin}`, 'info');
}

// Eski o'yinlarni tozalash
setInterval(() => {
  for (const g of games.values()) if (now() - g.lastActive > 3 * 3600_000) closeGame(g, 'Vaqt tugadi');
}, 60_000).unref();

// =====================================================================
//                         A) BOSHQARUV ESHIGI
// =====================================================================
function tooManyFails() {
  const t = now();
  while (authFails.length && t - authFails[0] > 60_000) authFails.shift();
  return authFails.length >= 10;
}

function authorized(req) {
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') && safeEqual(h.slice(7), TOKEN_BUF.toString());
}

async function adminRoute(req, res) {
  if (req.headers.host !== `127.0.0.1:${adminPort}`) return block(req, res, 421, "Noto'g'ri host");
  if (req.headers.origin || req.headers.referer || req.headers['sec-fetch-site']) {
    return block(req, res, 403, "Brauzer so'rovi");
  }
  if (tooManyFails()) return block(req, res, 429, "Juda ko'p urinish");
  if (!authorized(req)) {
    authFails.push(now());
    return block(req, res, 401, "Kalit noto'g'ri");
  }
  req.trusted = true;

  const url = new URL(req.url, 'http://127.0.0.1');
  const parts = url.pathname.split('/').filter(Boolean);

  if (url.pathname === '/api/health' && req.method === 'GET') {
    let players = 0;
    for (const g of games.values()) players += g.players.size;
    return send(res, 200, {
      ok: true,
      uptime: Math.round(process.uptime()),
      requests: stats.requests,
      blocked: stats.blocked,
      banned: banned.size,
      games: games.size,
      players,
      lockdown,
      memoryMB: Math.round(process.memoryUsage().rss / 1048576),
    });
  }

  // Agent tunnel manzilini aytadi (faqat Cloudflare tunnel manzili qabul qilinadi)
  if (url.pathname === '/api/public-origin' && req.method === 'POST') {
    const body = await readJson(req, res, 512);
    if (!body) return;
    const o = String(body.origin || '');
    if (o && !/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(o)) return send(res, 400, { error: "Manzil noto'g'ri" });
    publicOrigin = o;
    log(o ? `Tunnel manzili qabul qilindi: ${o}` : 'Tunnel manzili olib tashlandi');
    return send(res, 200, { ok: true });
  }

  // Himoya rejimidan chiqarish (faqat shu kompyuterdagi ilova, maxfiy kalit bilan)
  if (url.pathname === '/api/unlock' && req.method === 'POST') {
    lockdown = null;
    attackEvents.length = 0;
    log('Himoya rejimi olib tashlandi', 'ok');
    return send(res, 200, { ok: true });
  }

  // Himoya rejimida ma'lumotlar bloklangan
  if (lockdown) return send(res, 423, { error: 'Server himoya rejimida' });

  stats.requests++;

  // ----- Testlar -----
  // ----- Ustoz testlari -----
  if (url.pathname === '/api/tests') {
    if (req.method === 'GET') return send(res, 200, readTests().map(summary));
    if (req.method === 'POST') {
      const body = await readJson(req, res, 16 * 1024);
      if (!body) return;
      const name = clean(body.name, 100);
      if (!name || !LEVELS.has(body.level)) return send(res, 400, { error: "Nom yoki daraja noto'g'ri" });
      const tests = readTests();
      if (tests.length >= MAX_TESTS) return send(res, 400, { error: 'Testlar soni chegarasiga yetdi' });
      const now8601 = new Date().toISOString();
      const test = {
        id: crypto.randomBytes(8).toString('hex'), name, level: body.level,
        timer: validTimer(body.timer) ? body.timer : 20, questions: [], createdAt: now8601, updatedAt: now8601,
      };
      tests.push(test);
      writeTests(tests);
      log(`Test yaratildi: "${name}"`, 'ok');
      return send(res, 201, test);
    }
  }
  if (parts.length === 3 && parts[0] === 'api' && parts[1] === 'tests') {
    if (!ID_RE.test(parts[2])) return send(res, 400, { error: "ID noto'g'ri" });
    const tests = readTests();
    const idx = tests.findIndex(t => t.id === parts[2]);
    if (idx < 0) return send(res, 404, { error: 'Test topilmadi' });

    if (req.method === 'GET') return send(res, 200, tests[idx]);

    if (req.method === 'PUT') {
      const body = await readJson(req, res, MAX_BODY);
      if (!body) return;
      const name = clean(body.name, 100);
      const questions = cleanDraft(body.questions);
      if (!name) return send(res, 400, { error: 'Test nomini kiriting' });
      if (!LEVELS.has(body.level)) return send(res, 400, { error: "Daraja noto'g'ri" });
      if (!validTimer(body.timer)) return send(res, 400, { error: "Taymer noto'g'ri" });
      if (!questions) return send(res, 400, { error: `Ko'pi bilan ${MAX_QUESTIONS} ta savol` });
      tests[idx] = { ...tests[idx], name, level: body.level, timer: body.timer, questions, updatedAt: new Date().toISOString() };
      writeTests(tests);
      log(`Test saqlandi: "${name}" (${questions.length} ta savol)`, 'ok');
      return send(res, 200, tests[idx]);
    }

    if (req.method === 'DELETE') {
      log(`Test o'chirildi: "${tests[idx].name}"`);
      tests.splice(idx, 1);
      writeTests(tests);
      return send(res, 200, { ok: true });
    }
  }

  // ----- O'yin tarixi (faqat ustoz kompyuterida) -----
  if (url.pathname === '/api/history') {
    if (req.method === 'GET') return send(res, 200, readHistory().map(historySummary));
    if (req.method === 'DELETE') {
      writeHistory([]);
      log("O'yin tarixi tozalandi");
      return send(res, 200, { ok: true });
    }
  }
  if (parts.length === 3 && parts[0] === 'api' && parts[1] === 'history') {
    if (!ID_RE.test(parts[2])) return send(res, 400, { error: "ID noto'g'ri" });
    const list = readHistory();
    const idx = list.findIndex(h => h.id === parts[2]);
    if (idx < 0) return send(res, 404, { error: 'Tarix topilmadi' });
    if (req.method === 'GET') return send(res, 200, list[idx]);
    if (req.method === 'DELETE') {
      list.splice(idx, 1);
      writeHistory(list);
      return send(res, 200, { ok: true });
    }
  }

  // ----- O'yinlar -----
  if (url.pathname === '/api/games' && req.method === 'POST') {
    const body = await readJson(req, res);
    if (!body) return;
    const title = clean(body.title, 100) || 'Viktorina';
    const questions = validateQuestions(body.questions);
    if (!questions) return send(res, 400, { error: "Savollar noto'g'ri" });
    if (games.size >= MAX_GAMES) return send(res, 400, { error: "Faol o'yinlar juda ko'p" });
    const g = createGame(title, questions, validTimer(body.timer) ? body.timer : 20);
    return send(res, 201, { pin: g.pin, token: g.joinToken });
  }
  if (parts[0] === 'api' && parts[1] === 'games' && parts[2]) {
    if (!PIN_RE.test(parts[2])) return send(res, 400, { error: "PIN noto'g'ri" });
    const g = games.get(parts[2]);
    if (!g) return send(res, 404, { error: "O'yin topilmadi" });
    if (parts.length === 3 && req.method === 'GET') return send(res, 200, hostView(g));
    // O'qituvchi taymerni o'chiradi yoki vaqtni belgilaydi (keyingi savoldan kuchga kiradi)
    if (parts.length === 4 && parts[3] === 'settings' && req.method === 'POST') {
      const body = await readJson(req, res, 1024);
      if (!body) return;
      if (!validTimer(body.timer)) return send(res, 400, { error: "Taymer 0 (o'chiq) yoki 5–300 soniya bo'lishi kerak" });
      g.timer = body.timer;
      log(`PIN ${g.pin}: taymer ${g.timer ? g.timer + ' soniya' : "o'chirildi"}`);
      return send(res, 200, hostView(g));
    }
    if (parts.length === 4 && parts[3] === 'next' && req.method === 'POST') {
      nextStep(g);
      return send(res, 200, hostView(g));
    }
    if (parts.length === 3 && req.method === 'DELETE') {
      closeGame(g);
      return send(res, 200, { ok: true });
    }
  }

  send(res, 404, { error: 'Topilmadi' });
}

// =====================================================================
//                          B) O'YINCHI ESHIGI
// =====================================================================
const buckets = new Map(); // ip -> { hits: [], badPin: [] }
function bucket(ip) {
  let b = buckets.get(ip);
  if (!b) buckets.set(ip, (b = { hits: [], badPin: [] }));
  return b;
}
function within(arr, ms) {
  const t = now();
  while (arr.length && t - arr[0] > ms) arr.shift();
  return arr.length;
}
setInterval(() => {
  for (const [ip, b] of buckets) if (!within(b.hits, 60_000) && !within(b.badPin, 600_000)) buckets.delete(ip);
}, 60_000).unref();

function clientIp(req) {
  // Tunnel orqali kelganda haqiqiy manzil shu sarlavhada
  return clean(req.headers['cf-connecting-ip'] || '', 64) || req.socket.remoteAddress || '?';
}

function findPlayer(g, id, key) {
  const p = g && typeof id === 'string' ? g.players.get(id) : null;
  return p && safeEqual(p.key, key) ? p : null;
}

function pageHeaders() {
  return {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy':
      `default-src 'none'; script-src 'sha256-${PLAYER_SCRIPT_HASH}'; style-src 'unsafe-inline'; ` +
      "connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  };
}

async function playerRoute(req, res) {
  const ip = clientIp(req);
  req.clientIp = ip;

  // Himoya rejimi: o'yinchi eshigi butunlay yopiq
  if (lockdown) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end('Server vaqtincha yopiq');
  }
  // Taqiqlangan manzil
  if (isBanned(ip)) {
    stats.blocked++;
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Taqiqlangan');
  }

  const b = bucket(ip);
  b.hits.push(now());
  // Maktab Wi-Fi'sida 150 ta telefon bitta umumiy internet manzildan chiqadi —
  // shuning uchun bitta manzilga katta chegara (oddiy o'yinchi daqiqasiga ~5 so'rov yuboradi)
  // (holat so'rovlari bilan: 150 o'yinchi × har soniyada ≈ 9000/daqiqa)
  if (within(b.hits, 60_000) > 20000) return block(req, res, 429, "Juda ko'p so'rov", ip);

  const url = new URL(req.url, 'http://x');
  // Sekin so'rov bilan ulanishni band qilib turishga yo'l qo'yilmaydi (jonli oqimdan tashqari)
  if (url.pathname !== '/p/events') req.setTimeout(15_000, () => req.destroy());

  // Sahifaning o'zi
  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/join')) {
    res.writeHead(200, pageHeaders());
    return res.end(PLAYER_PAGE);
  }
  // Bayroq rasmlari (faqat 2 harfli kod, faqat xotiradagi ro'yxatdan)
  const fm = req.method === 'GET' && /^\/flags\/([a-z]{2})\.svg$/.exec(url.pathname);
  if (fm) {
    const svg = FLAGS.get(fm[1]);
    if (!svg) return send(res, 404, { error: 'Topilmadi' });
    res.writeHead(200, {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
    });
    return res.end(svg);
  }
  if (req.method === 'GET' && url.pathname === '/favicon.ico') {
    res.writeHead(204);
    return res.end();
  }

  // POST so'rovlar faqat o'z sahifamizdan (CSRF himoyasi)
  if (req.method === 'POST') {
    const origin = req.headers.origin;
    const host = req.headers.host || '';
    // Ruxsat: shu manzilning o'zi yoki agent aytgan tunnel manzili (tunnel Host'ni o'zgartirishi mumkin)
    const ok = !origin || origin === `https://${host}` || origin === `http://${host}` || (publicOrigin && origin === publicOrigin);
    if (!ok) return block(req, res, 403, `Begona sahifa (${clean(origin, 60)})`);
  }

  // Qo'shilish
  if (req.method === 'POST' && url.pathname === '/p/join') {
    if (within(b.badPin, 600_000) >= 30) return block(req, res, 429, "Noto'g'ri QR kod bilan ko'p urinish");
    const body = await readJson(req, res, 1024);
    if (!body) return;
    const pin = String(body.pin || '');
    const g = PIN_RE.test(pin) ? games.get(pin) : null;
    if (!g || !safeEqual(String(body.t || ''), g.joinToken)) {
      b.badPin.push(now());
      return send(res, 404, { error: "O'yin topilmadi. QR kodni qayta skanerlang" });
    }
    if (g.state !== 'lobby') return send(res, 409, { error: "O'yin allaqachon boshlangan" });
    if (g.players.size >= MAX_PLAYERS) return send(res, 409, { error: "O'yin to'lgan" });

    // Nik vaqtinchalik va faqat shu o'yin uchun. Bir xil niklar ruxsat etilgan:
    // o'yinchilar nik bo'yicha emas, har biriga berilgan maxfiy ID bo'yicha ajratiladi.
    const name = clean(body.name, 20);
    if (!name) return send(res, 400, { error: 'Nik kiriting' });
    const avatar = body.avatar;
    if (!Number.isInteger(avatar) || avatar < 0 || avatar >= AVATAR_COUNT) return send(res, 400, { error: 'Avatar tanlang' });
    const p = {
      id: crypto.randomBytes(8).toString('hex'),
      key: crypto.randomBytes(24).toString('hex'),
      name,
      avatar,
      score: 0,
      answer: null,
      last: null,
      streams: new Set(),
    };
    g.players.set(p.id, p);
    log(`O'yinchi qo'shildi: ${name} (PIN ${g.pin})`, 'ok');
    broadcast(g);
    return send(res, 201, { pin: g.pin, id: p.id, key: p.key, name });
  }

  // Jonli holat (Server-Sent Events)
  if (req.method === 'GET' && url.pathname === '/p/events') {
    const g = games.get(url.searchParams.get('pin') || '');
    const p = findPlayer(g, url.searchParams.get('id'), url.searchParams.get('key') || '');
    if (!p) return send(res, 404, { error: "O'yin topilmadi" });
    if (p.streams.size >= 3) return send(res, 429, { error: "Juda ko'p ulanish" });
    // Muhim: Content-Type aynan "text/event-stream" bo'lishi kerak — Cloudflare tunnel
    // shunda xabarlarni ushlab qolmay, darhol telefonga yetkazadi.
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
      'X-Content-Type-Options': 'nosniff',
      Connection: 'keep-alive',
    });
    res.flushHeaders();
    res.write('retry: 2000\n\n');
    if (!p.streamed) {
      p.streamed = true;
      log(`${p.name}: jonli oqim ochildi`);
    }
    p.streams.add(res);
    sse(res, playerView(g, p));
    // Har 4 soniyada holat qayta yuboriladi: ulanish tirikligini bildiradi va
    // biror xabar yo'qolgan bo'lsa ham telefon to'g'ri holatga qaytadi
    const beat = setInterval(() => {
      if (games.get(g.pin) === g) sse(res, playerView(g, p));
    }, 4000);
    req.on('close', () => {
      clearInterval(beat);
      p.streams.delete(res);
    });
    return;
  }

  // Savol rasmi: faqat shu o'yin o'yinchisiga va faqat boshlangan savollar uchun
  if (req.method === 'GET' && url.pathname === '/p/img') {
    const g = games.get(url.searchParams.get('pin') || '');
    const p = findPlayer(g, url.searchParams.get('id'), url.searchParams.get('key') || '');
    if (!p) return send(res, 404, { error: "O'yin topilmadi" });
    const qi = Number(url.searchParams.get('q'));
    const q = Number.isInteger(qi) && qi >= 0 && qi <= g.qIndex ? g.questions[qi] : null;
    if (!q || !q.image) return send(res, 404, { error: 'Topilmadi' });
    const m = IMG_RE.exec(q.image);
    const buf = Buffer.from(q.image.slice(q.image.indexOf(',') + 1), 'base64');
    res.writeHead(200, { 'Content-Type': 'image/' + m[1], 'Content-Length': buf.length, 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' });
    return res.end(buf);
  }

  // Zaxira yo'l: jonli oqim ishlamasa telefon holatni o'zi so'rab oladi
  if (req.method === 'GET' && url.pathname === '/p/state') {
    const g = games.get(url.searchParams.get('pin') || '');
    const p = findPlayer(g, url.searchParams.get('id'), url.searchParams.get('key') || '');
    if (!p) return send(res, 404, { error: "O'yin topilmadi" });
    if (!p.polled) {
      p.polled = true;
      log(`${p.name}: holat so'rovi orqali ulandi`);
    }
    return send(res, 200, playerView(g, p));
  }

  // Javob berish
  if (req.method === 'POST' && url.pathname === '/p/answer') {
    const body = await readJson(req, res, 1024);
    if (!body) return;
    const g = games.get(String(body.pin || ''));
    const p = findPlayer(g, body.id, body.key || '');
    if (!p) return send(res, 404, { error: "O'yin topilmadi" });
    const choice = body.choice;
    if (!Number.isInteger(choice) || choice < 0 || choice > 3) return send(res, 400, { error: "Javob noto'g'ri" });
    if (g.state !== 'question' || (g.timer && now() > g.deadline)) return send(res, 409, { error: 'Vaqt tugadi' });
    if (p.answer) return send(res, 409, { error: 'Siz allaqachon javob bergansiz' });
    p.answer = { choice, at: now() };
    if ([...g.players.values()].every(x => x.answer)) reveal(g);
    else broadcast(g);
    return send(res, 200, { ok: true });
  }

  send(res, 404, { error: 'Topilmadi' });
}

// =====================================================================
//                              ISHGA TUSHIRISH
// =====================================================================
function makeServer(route, name) {
  const s = http.createServer((req, res) => {
    route(req, res).catch(e => {
      log(`Ichki xato (${name}): ${e.message}`, 'error');
      if (!res.headersSent) send(res, 500, { error: 'Ichki xato' });
    });
  });
  s.headersTimeout = 10_000;
  s.requestTimeout = 0; // SSE uzoq ulanishlar uchun; o'lcham va tezlik alohida cheklangan
  s.keepAliveTimeout = 5000;
  s.maxHeadersCount = 40;
  s.on('clientError', (_err, socket) => {
    stats.blocked++;
    socket.destroy();
  });
  return s;
}

const adminServer = makeServer(adminRoute, 'admin');
adminServer.requestTimeout = 10_000;
adminServer.maxConnections = 16;

const playerServer = makeServer(playerRoute, 'player');
playerServer.maxConnections = 600;

adminServer.listen(0, '127.0.0.1', () => {
  adminPort = adminServer.address().port;
  playerServer.listen(0, '127.0.0.1', () => {
    emit('ready', { port: adminPort, gamePort: playerServer.address().port });
  });
});

// Ilova yopilsa (stdin uziladi) — server ham o'chadi, yetim jarayon qolmaydi
function shutdown() {
  for (const g of [...games.values()]) closeGame(g, 'Server o\'chirildi');
  adminServer.close();
  playerServer.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
}
process.stdin.on('end', shutdown);
process.stdin.on('close', shutdown);
process.stdin.resume();
