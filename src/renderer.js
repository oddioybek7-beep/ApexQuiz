// ---------- Yordamchi ----------
const icon = (id, cls = '') => `<svg class="ico ${cls}"><use href="#i-${id}"/></svg>`;

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const difficulty = n => `<div class="difficulty">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;

// ---------- Daraja ma'lumotlari ----------
const LEVELS = {
  middle: {
    title: 'Middle',
    level: 1,
    time: 30,
    desc: "Boshlang'ich savollar. Yangi boshlovchilar uchun ideal.",
    quizzes: [
      { name: 'Umumiy bilim', count: 10 },
      { name: 'Matematika asoslari', count: 8 },
      { name: "O'zbekiston tarixi", count: 12 },
    ],
  },
  normal: {
    title: 'Normal',
    level: 2,
    time: 20,
    desc: "O'rtacha qiyinlikdagi savollar. Bilimingizni mustahkamlang.",
    quizzes: [
      { name: 'Geografiya', count: 15 },
      { name: 'Fizika', count: 10 },
      { name: 'Ingliz tili', count: 12 },
    ],
  },
  professional: {
    title: 'Professional',
    level: 3,
    time: 10,
    desc: 'Murakkab savollar va qisqa vaqt. Haqiqiy mutaxassislar uchun.',
    quizzes: [
      { name: 'Dasturlash', count: 20 },
      { name: 'Oliy matematika', count: 15 },
      { name: 'Jahon tarixi', count: 18 },
    ],
  },
};

// Savollarni ulash (questions.js)
for (const [key, lvl] of Object.entries(LEVELS)) {
  lvl.quizzes.forEach((q, i) => {
    q.questions = (QUIZ_QUESTIONS[key] || [])[i] || [];
    q.count = q.questions.length;
  });
}

const totalQuestions = lvl => lvl.quizzes.reduce((s, q) => s + q.count, 0);

// Dashboard'dagi daraja kartalari
document.getElementById('level-cards').innerHTML = Object.entries(LEVELS)
  .map(([key, lvl]) => `
    <div class="level-card ${key}" data-goto="${key}">
      <div class="level-top">
        <span class="level-badge">${lvl.title}</span>
        ${difficulty(lvl.level)}
      </div>
      <h3>${lvl.title}</h3>
      <p>${lvl.desc}</p>
      <div class="level-meta">
        <span>${icon('clock')} ${lvl.time} soniya</span>
        <span>${icon('list')} ${lvl.quizzes.length} ta viktorina</span>
      </div>
      <div class="level-cta">Boshlash ${icon('arrow')}</div>
    </div>`)
  .join('');

// Daraja sahifalari
for (const [key, lvl] of Object.entries(LEVELS)) {
  document.getElementById(`page-${key}`).innerHTML = `
    <div class="level-hero ${key}">
      <div>
        <span class="level-badge">${difficulty(lvl.level)}</span>
        <h1>${lvl.title}</h1>
        <p class="muted">${lvl.desc}</p>
        <div class="level-meta">
          <span>${icon('clock')} Har bir savolga ${lvl.time} soniya</span>
          <span>${icon('list')} ${totalQuestions(lvl)} ta savol</span>
        </div>
      </div>
      <button class="btn btn-light" data-play="${key}:0">${icon('play', 'fill')} O'yinni boshlash</button>
    </div>
    <div class="section-head">
      <h2>Viktorinalar</h2>
      <p class="muted">Mavzuni tanlang va o'yinni boshlang</p>
    </div>
    <div class="quiz-list">
      ${lvl.quizzes.map((q, i) => `
        <div class="quiz-card ${key}" data-play="${key}:${i}" title="O'yinni boshlash">
          <div class="quiz-icon">${q.name[0]}</div>
          <h4>${q.name}</h4>
          <small>${q.count} ta savol · ${lvl.time} soniya</small>
        </div>`).join('')}
    </div>
  `;
}

// ---------- Navigatsiya ----------
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === `page-${name}`));
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === name));
  document.querySelector('.content').scrollTop = 0;
}

document.querySelectorAll('.nav-item').forEach(btn =>
  btn.addEventListener('click', () => showPage(btn.dataset.page))
);
document.addEventListener('click', e => {
  const el = e.target.closest('[data-goto]');
  if (el) showPage(el.dataset.goto);
});

// ---------- Sozlamalar ----------
const SETTINGS_KEY = 'quizuz-settings';

function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
    if (s.name) document.getElementById('set-name').value = s.name;
    if (s.sound !== undefined) document.getElementById('set-sound').checked = s.sound;
    if (s.music !== undefined) document.getElementById('set-music').checked = s.music;
    if (s.lang) document.getElementById('set-lang').value = s.lang;
  } catch {}
}

document.getElementById('save-settings').addEventListener('click', () => {
  const s = {
    name: document.getElementById('set-name').value.trim(),
    sound: document.getElementById('set-sound').checked,
    music: document.getElementById('set-music').checked,
    lang: document.getElementById('set-lang').value,
  };
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch {}
  const msg = document.getElementById('saved-msg');
  msg.classList.add('show');
  setTimeout(() => msg.classList.remove('show'), 1500);
  updateProfile();
});

function updateProfile() {
  const typed = document.getElementById('set-name').value.trim();
  const name = typed || 'Foydalanuvchi';
  const initial = name[0].toUpperCase();
  document.getElementById('profile-name').textContent = name;
  document.getElementById('profile-avatar').textContent = initial;
  document.getElementById('side-name').textContent = name;
  document.getElementById('side-avatar').textContent = initial;
  document.getElementById('greeting').textContent = typed ? `Xush kelibsiz, ${typed}` : 'Xush kelibsiz';
}

// Ustoz testlari (ro'yxat va muharrir) — editor.js da

loadSettings();
updateProfile();

// ---------- Dashboard statistikasi (o'yinlar tugaganda game.js yangilaydi) ----------
function refreshStats() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem('apex-stats')) || {}; } catch {}
  document.getElementById('stat-games').textContent = s.games || 0;
  document.getElementById('stat-score').textContent = s.players || 0;
  document.getElementById('stat-accuracy').textContent = s.answers ? Math.round((s.correct / s.answers) * 100) + '%' : '0%';
  document.getElementById('stat-best').textContent = (s.best || 0).toLocaleString('uz-UZ');
}
window.refreshStats = refreshStats;
refreshStats();
