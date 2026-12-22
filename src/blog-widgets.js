// Small interactive pieces that blog posts can drop into their Markdown as plain HTML placeholders.
// Everything stays in the visitor's browser (localStorage); nothing is sent anywhere.
//
//  <div class="vote" data-set="ai-2027" data-vote="id" data-odds="80" data-title="Short label">fallback text</div>
//  <div class="vote-summary" data-set="ai-2027"></div>
//  <div class="lang-quiz">fallback text</div>

const load = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch { return {}; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const bugsy = (text, mood = 'happy') => dispatchEvent(new CustomEvent('bugsy:say', { detail: { text, mood } }));

// ---------------------------------------------------------------- prediction votes
const CHOICES = [['yes', '👍', 'I agree'], ['maybe', '🤔', 'Not sure'], ['no', '👎', 'No way']];
const PERSONAS = [
  [0.75, '🚀', 'The Accelerationist', 'You think 2027 is going to move fast. Buckle up.'],
  [0.5, '🌤️', 'The Optimistic Realist', 'You expect big change, just not all of it at once.'],
  [0.25, '🧐', 'The Skeptic', 'You\'ve heard "next year changes everything" before.'],
  [0, '🧊', 'The Ice-Cold Doubter', 'You think most of this is hype. Bold. We\'ll see in December.'],
];

function votes() {
  const boxes = [...document.querySelectorAll('.vote[data-vote]')];
  if (!boxes.length) return;
  const sets = new Map();
  for (const b of boxes) {
    const set = b.dataset.set || 'votes';
    const k = 'bb-votes-' + set;
    if (!sets.has(set)) sets.set(set, { key: k, boxes: [], data: load(k) });
    const s = sets.get(set);
    s.boxes.push(b);
    const odds = Number(b.dataset.odds);
    b.innerHTML = `${odds ? `<div class="vote-odds"><span>Our odds</span><div class="vote-meter" role="img" aria-label="${odds}%"><i style="width:${odds}%"></i></div><b>${odds}%</b></div>` : ''}
<div class="vote-row"><span class="vote-q">Your call:</span>${CHOICES.map(([v, icon, label]) => `<button type="button" class="chip" data-v="${v}" aria-pressed="false"><span aria-hidden="true">${icon}</span> ${label}</button>`).join('')}</div>`;
    const paint = () => b.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', String(s.data[b.dataset.vote] === x.dataset.v)));
    paint();
    b.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-v]');
      if (!btn) return;
      const id = b.dataset.vote;
      s.data[id] = s.data[id] === btn.dataset.v ? undefined : btn.dataset.v;
      if (!s.data[id]) delete s.data[id];
      save(s.key, s.data);
      paint();
      summary(set);
      const n = Object.keys(s.data).length;
      if (n === s.boxes.length) bugsy('All voted! Scroll down to see what kind of forecaster you are.', 'happy');
    });
  }
  const summary = (set) => {
    const s = sets.get(set);
    for (const el of document.querySelectorAll(`.vote-summary[data-set="${set}"]`)) {
      const total = s.boxes.length;
      const done = s.boxes.filter((b) => s.data[b.dataset.vote]);
      if (done.length < Math.ceil(total / 2)) {
        el.innerHTML = `<p class="vote-sum-head">🔮 Your 2027 forecast</p><p>You've voted on <b>${done.length} of ${total}</b> predictions. Vote on at least ${Math.ceil(total / 2)} to see what kind of forecaster you are.</p><div class="vote-progress"><i style="width:${(done.length / total) * 100}%"></i></div>`;
        continue;
      }
      const score = done.reduce((a, b) => a + ({ yes: 1, maybe: 0.5, no: 0 })[s.data[b.dataset.vote]], 0) / done.length;
      const p = PERSONAS.find(([min]) => score >= min);
      const agree = done.filter((b) => s.data[b.dataset.vote] === 'yes').length;
      const lines = done.map((b) => `${({ yes: '✅', maybe: '🤔', no: '❌' })[s.data[b.dataset.vote]]} ${b.dataset.title}`);
      const text = `My 2027 AI forecast (${p[2]}):\n${lines.join('\n')}\nMake yours: ${location.origin}${location.pathname}`;
      el.innerHTML = `<p class="vote-sum-head">🔮 Your 2027 forecast</p>
<div class="vote-persona"><span aria-hidden="true">${p[1]}</span><div><strong>${p[2]}</strong><small>${esc(p[3])}</small></div></div>
<p>You agreed with <b>${agree} of ${done.length}</b>${done.length < total ? `, with ${total - done.length} still to vote on` : ''}. Your votes are saved in this browser, so come back in December 2027 and see how you did.</p>
<ul class="vote-list">${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
<div class="vote-actions"><button type="button" class="btn btn-primary btn-sm" data-copy-forecast>Copy my forecast</button><button type="button" class="btn btn-ghost btn-sm" data-reset-forecast>Start over</button></div>`;
      el.querySelector('[data-copy-forecast]').addEventListener('click', async (e) => {
        try { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied ✓'; } catch { e.target.textContent = 'Copy failed'; }
        setTimeout(() => { e.target.textContent = 'Copy my forecast'; }, 2000);
      });
      el.querySelector('[data-reset-forecast]').addEventListener('click', () => {
        s.data = {};
        save(s.key, s.data);
        s.boxes.forEach((b) => b.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', 'false')));
        summary(set);
      });
    }
  };
  for (const set of sets.keys()) summary(set);
}

// ---------------------------------------------------------------- "which language should I learn?" quiz
const QUIZ = [
  ['What do you want to build?', [['web', '🌐', 'Websites and web apps'], ['ai', '🤖', 'AI, data and automation'], ['mobile', '📱', 'Phone apps'], ['games', '🎮', 'Games'], ['systems', '⚙️', 'Fast tools, servers and infrastructure'], ['job', '💼', 'Not sure yet, I just want a tech job']]],
  ['Have you coded before?', [['new', '🌱', 'Never'], ['some', '🌿', 'A little'], ['yes', '🌳', 'Yes, I know a language']]],
  ['What matters most to you?', [['hired', '⚡', 'Getting hired soon'], ['pay', '💰', 'The highest pay ceiling'], ['fun', '🎨', 'Making cool things']]],
];
const LANGS = {
  python: ['🐍', 'Python', 'The #1 language on the TIOBE index and the top language people use with AI coding tools. It reads almost like English, and it runs most of AI and data work.', 'Write a script that renames 100 files, then a small bot that summarises a web page with an AI API.', 'python'],
  ts: ['🟦', 'TypeScript', 'The #1 language on GitHub in 2026. It is JavaScript with types, which catch mistakes early, for you and for AI agents writing code with you.', 'Build a to-do app with React, then deploy it for free.', 'typescript-and-javascript'],
  js: ['🟨', 'JavaScript, then TypeScript', 'The most used language in the Stack Overflow survey (62%). Every browser runs it, so you can see results in minutes. Move to TypeScript once the basics click.', 'Make a personal homepage with a button that does something fun.', 'typescript-and-javascript'],
  rust: ['🦀', 'Rust', 'A record #9 on TIOBE and the fastest-growing contributor community on GitHub. Fast and safe, but the hardest one on this list: it rewards patience.', 'Rewrite a small command-line tool you use (like a word counter) in Rust.', 'rust'],
  go: ['🐹', 'Go', 'Small, simple and built for servers and cloud tools. You can learn the whole language in a few weeks, which makes it a friendly way into back-end work.', 'Build a tiny web API that returns a random quote.', 'go'],
  csharp: ['🎯', 'C#', 'The language of Unity, one of the most used game engines, and a big part of business software on Windows and the cloud.', 'Make a one-level platformer in Unity.', 'c-for-games-and-business-apps'],
  mobile: ['📱', 'Kotlin (Android) or Swift (iPhone)', 'The official languages for each phone. Pick the phone you own, so you can test on it every day.', 'A habit tracker app that sends you a reminder.', 'kotlin-and-swift'],
  sql: ['🗃️', 'SQL (plus Python)', 'SQL is used by 58% of developers and sits under almost every app and dashboard. It is the fastest skill on this list to turn into a job in data.', 'Load a CSV of your spending into a database and answer 5 questions about it.', 'sql'],
};
function pickLang([goal, exp, want]) {
  if (goal === 'web') return exp === 'new' ? 'js' : 'ts';
  if (goal === 'ai') return want === 'hired' && exp !== 'yes' ? 'sql' : 'python';
  if (goal === 'mobile') return 'mobile';
  if (goal === 'games') return 'csharp';
  if (goal === 'systems') return exp === 'yes' || want === 'pay' ? 'rust' : 'go';
  return exp === 'yes' ? 'ts' : 'python';
}
function quiz() {
  for (const el of document.querySelectorAll('.lang-quiz')) {
    const answers = [];
    const step = () => {
      if (answers.length < QUIZ.length) {
        const [q, opts] = QUIZ[answers.length];
        el.innerHTML = `<p class="quiz-step">Question ${answers.length + 1} of ${QUIZ.length}</p><div class="vote-progress"><i style="width:${(answers.length / QUIZ.length) * 100}%"></i></div><h3>${q}</h3><div class="quiz-opts">${opts.map(([v, icon, label]) => `<button type="button" class="quiz-opt" data-a="${v}"><span aria-hidden="true">${icon}</span>${label}</button>`).join('')}</div>${answers.length ? '<button type="button" class="quiz-back" data-back>← Back</button>' : ''}`;
        el.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => { answers.push(b.dataset.a); step(); }));
        el.querySelector('[data-back]')?.addEventListener('click', () => { answers.pop(); step(); });
        return;
      }
      const [icon, name, why, project, anchor] = LANGS[pickLang(answers)];
      el.innerHTML = `<p class="quiz-step">Your 2027 language</p><div class="quiz-result"><span aria-hidden="true">${icon}</span><div><h3>${name}</h3><p>${why}</p></div></div><p class="quiz-project"><b>Your first project:</b> ${project}</p><div class="vote-actions"><a class="btn btn-primary btn-sm" href="#${anchor}">Read why ↓</a><button type="button" class="btn btn-ghost btn-sm" data-again>Take it again</button></div>`;
      el.querySelector('[data-again]').addEventListener('click', () => { answers.length = 0; step(); });
      bugsy(`${name} it is! Good pick for 2027.`, 'happy');
    };
    step();
  }
}

votes();
quiz();
