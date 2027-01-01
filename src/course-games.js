// Games of lessons 1, 2, 4 and 5. Each block only runs when its game is on the page.
import { $, $$, calm, confetti, reveal } from './course.js';
import { TEXT } from '../content/course/mini-text.mjs';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
const press = (bs, on) => bs.forEach((b) => b.setAttribute('aria-pressed', b === on));

// ---------- lesson 1: rules for a cat ----------
const rules = $('[data-rules]');
if (rules) {
  const zoo = JSON.parse(rules.dataset.rules), bs = $$('.chips-row button', rules);
  let tries = 0;
  const draw = () => {
    const on = bs.map((b) => b.getAttribute('aria-pressed') === 'true');
    let ok = 0;
    $('.zoo', rules).innerHTML = zoo.map(([name, e, cat, ...has]) => { const says = on.some(Boolean) && on.every((o, i) => !o || has[i]); const right = says === !!cat; ok += right; return `<div class="an ${right ? 'ok' : 'no'}"><i>${e}</i><b>${name}</b><small>Rules say: ${says ? 'cat' : 'not a cat'} ${right ? '✓' : '✗'}</small></div>`; }).join('');
    $('.zoo-s', rules).innerHTML = `<b>${ok} of 8</b> right. ${ok === 6 ? 'That is the best you can get!' : 'Try other rules.'}`;
    if (tries >= 4 || ok === 6) reveal('rules');
  };
  $('.chips-row', rules).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); tries++; draw(); } });
  draw();
}
// ---------- lesson 1: circles inside circles ----------
const dolls = $('.dolls');
dolls?.addEventListener('click', (e) => { const b = e.target.closest('.dl'); if (!b) return; press($$('.dl', dolls), b); $$('.dl-say > div').forEach((d, i) => (d.hidden = i !== +b.dataset.i)); });

// ---------- lesson 2: how wrong are you? ----------
const hot = $('[data-hot]');
if (hot) {
  let n = 1 + Math.floor(Math.random() * 100), log = [], over = false;
  const inp = $('input', hot), ol = $('.hot-log', hot), btn = $('button', hot);
  const go = () => {
    if (over) { n = 1 + Math.floor(Math.random() * 100); log = []; over = false; btn.textContent = 'Guess'; ol.innerHTML = ''; inp.value = ''; inp.focus(); return; }
    const g = Math.round(+inp.value);
    if (!(g >= 1 && g <= 100)) { inp.focus(); return; }
    const off = Math.abs(g - n), was = log.at(-1)?.off;
    log.push({ g, off });
    ol.insertAdjacentHTML('beforeend', `<li><b>${g}</b><span class="hot-bar"><i style="width:${Math.max(2, off)}%"></i></span><span>${off ? `wrong by ${off}${was === undefined ? '' : off < was ? ' · better' : off > was ? ' · worse' : ''}` : 'found it!'}</span></li>`);
    inp.select();
    if (!off) { over = true; btn.textContent = 'Play again'; confetti(btn); }
    if (!off || log.length >= 4) reveal('hot');
  };
  btn.addEventListener('click', go);
  inp.addEventListener('keydown', (e) => e.key === 'Enter' && go());
}
// ---------- lesson 2: two knobs, real gradient descent ----------
const kn = $('[data-knobs]');
if (kn) {
  const pts = JSON.parse(kn.dataset.knobs), svg = $('.fit', kn), k = { a: 0.5, b: 12 }, ins = $$('input', kn), btn = $('.flip', kn), say = $('.fit-s', kn);
  const X = (s) => 46 + s * 48, Y = (p) => 300 - p * 12.5;
  let run = 0;
  const miss = () => pts.reduce((s, [x, y]) => s + Math.abs(k.b + k.a * x - y), 0) / pts.length;
  const draw = () => {
    svg.innerHTML = `${[0, 5, 10, 15, 20].map((p) => `<line class="ax" x1="46" x2="628" y1="${Y(p)}" y2="${Y(p)}"/><text x="38" y="${Y(p) + 5}" text-anchor="end">$${p}</text>`).join('')}${[2, 4, 6, 8, 10, 12].map((s) => `<text x="${X(s)}" y="322" text-anchor="middle">${s}</text>`).join('')}
${pts.map(([x, y]) => `<line class="gap" x1="${X(x)}" x2="${X(x)}" y1="${Y(y)}" y2="${Y(k.b + k.a * x)}"/>`).join('')}<line class="ln" x1="${X(0)}" x2="${X(12)}" y1="${Y(k.b)}" y2="${Y(k.b + k.a * 12)}"/>${pts.map(([x, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="9"/>`).join('')}<text x="628" y="290" text-anchor="end">slices →</text>`;
    $('[data-v="a"]', kn).textContent = k.a.toFixed(2); $('[data-v="b"]', kn).textContent = k.b.toFixed(1);
    $('.fit-m', kn).textContent = miss().toFixed(2);
  };
  ins.forEach((i) => i.addEventListener('input', () => { run++; btn.disabled = false; k[i.dataset.k] = +i.value; draw(); if (miss() < 0.45) say.innerHTML = '<b>Wow, very close.</b> Now press the robot button. Can it beat you?'; }));
  btn.addEventListener('click', async () => {
    const mine = miss(), me = ++run;
    btn.disabled = true;
    let round = 0;
    for (let f = 1; f <= 90; f++) {
      const steps = calm ? 60 : Math.ceil(f * f / 60) + 1;
      for (let s = 0; s < steps; s++, round++) { let ga = 0, gb = 0; for (const [x, y] of pts) { const m = k.b + k.a * x - y; ga += m * x; gb += m; } k.a -= (0.01 * ga) / pts.length; k.b -= (0.01 * gb) / pts.length; }
      ins.forEach((i) => (i.value = k[i.dataset.k])); draw();
      say.innerHTML = `Round ${round.toLocaleString('en-US')}: guess, check, nudge…`;
      await wait(40);
      if (me !== run) return;
    }
    btn.disabled = false;
    say.innerHTML = `The AI needed ${round.toLocaleString('en-US')} tiny nudges. Your mistake was <b>${mine.toFixed(2)}</b>, the AI's is <b>${miss().toFixed(2)}</b>. ${miss() < mine - 0.005 ? 'It was not smarter. It just tried much more often.' : 'You did as well as the machine!'}`;
  });
  draw();
}
// ---------- lesson 2: wolf or dog ----------
const wolf = $('[data-wolf]');
if (wolf) {
  // [animal is a wolf, snow in the photo]
  const SETS = { bad: [[1, 1], [1, 1], [1, 1], [1, 1], [0, 0], [0, 0], [0, 0], [0, 0]], good: [[1, 1], [1, 0], [1, 1], [1, 0], [0, 0], [0, 1], [0, 0], [0, 1]] };
  const seen = new Set();
  wolf.addEventListener('click', (e) => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    const set = SETS[b.dataset.s]; press($$('[data-s]', wolf), b); seen.add(b.dataset.s);
    const snowWorks = set.every(([w, s]) => w === s); // the easiest clue wins if it explains every photo
    $('.wolf-set', wolf).innerHTML = set.map(([w, s], i) => `<div class="photo ${s ? 'snow' : 'grass'}" style="--d:${i}"><span>${w ? '🐺' : '🐕'}</span><b>${w ? 'wolf' : 'dog'}</b></div>`).join('');
    $('.wolf-clue', wolf).innerHTML = snowWorks ? 'The AI found an easy trick that fits all eight photos: <b>white background = wolf</b>.' : 'The background doesn\'t help here. The AI has to look at <b>the animal itself</b>.';
    $('.wolf-test', wolf).hidden = false;
    $('.wolf-ans', wolf).innerHTML = snowWorks ? '<b class="bad">AI says: wolf ✗</b> It only saw the snow.' : '<b class="good">AI says: dog ✓</b> It looked at the animal.';
    if (seen.size === 2 || snowWorks) reveal('wolf');
  });
}

// ---------- lesson 4: the tiny writer (real counts from 40 sentences) ----------
const lines = TEXT.split('\n').map((l) => l.trim().split(' ')), END = '.';
const next = new Map();
for (const l of lines) { const w = ['', '', ...l, END]; for (let i = 2; i < w.length; i++) for (const key of [w[i - 2] + '|' + w[i - 1], '|' + w[i - 1]]) { if (!next.has(key)) next.set(key, new Map()); const m = next.get(key); m.set(w[i], (m.get(w[i]) || 0) + 1); } }
/** chances for the next word: last two words, or only the last one if that pair was never seen */
export const chances = (ws) => { const a = ws.at(-2) || '', b = ws.at(-1) || ''; const m = next.get(a + '|' + b) || next.get('|' + b) || new Map([[END, 1]]); const t = [...m.values()].reduce((x, y) => x + y, 0); return [...m].map(([w, n]) => [w, n / t]).sort((x, y) => y[1] - x[1]); };
const pick = (ps, temp) => {
  if (temp <= 0) return ps[0][0];
  const w = ps.map(([, p]) => p ** (1 / temp)); let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ps.length; i++) if ((r -= w[i]) <= 0) return ps[i][0];
  return ps.at(-1)[0];
};
const wr = $('[data-writer]');
if (wr) {
  let ws = [], busy = 0;
  const out = $('.wr-text', wr), bars = $('.wr-bars', wr);
  const draw = () => {
    const done = ws.at(-1) === END || ws.length >= 16;
    out.innerHTML = ws.map((w, i) => `<span class="${i === ws.length - 1 ? 'new' : ''}">${i && w !== END ? ' ' : ''}${esc(i ? w : w[0].toUpperCase() + w.slice(1))}</span>`).join('') + (done ? '' : '<i class="cur"></i>');
    bars.innerHTML = done ? '<p>Finished! Press "Start again" for a new sentence.</p>' : chances(ws).slice(0, 6).map(([w, p]) => `<button type="button" data-w="${esc(w)}"><b>${w === END ? '. (stop)' : esc(w)}</b><span><i style="width:${p * 100}%"></i></span><em>${Math.round(p * 100)}%</em></button>`).join('');
    $$('[data-do="step"], [data-do="all"]', wr).forEach((b) => (b.disabled = done));
    return done;
  };
  const step = () => { ws.push(pick(chances(ws), 1)); return draw(); };
  wr.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const me = ++busy;
    if (b.dataset.w) { ws.push(b.dataset.w); return draw(); }
    if (b.dataset.do === 'new') { ws = []; return draw(); }
    if (b.dataset.do === 'step') return step();
    while (me === busy && !step()) await wait(420);
  });
  draw();
}
const once = $('[data-once]');
if (once) {
  const inp = $('input', once), go = () => {
    const v = inp.value.trim().toLowerCase().replace(/[^a-z' -]/g, '');
    if (!v) return inp.focus();
    $('.once-a', once).innerHTML = v === 'time' ? '<b>"Time".</b> I knew it! Almost everybody who knows English fairy tales says the same.' : `<b>"${esc(v)}"</b>? Nice and creative! Most people who know English fairy tales say <b>time</b>.`;
    reveal('once');
  };
  $('button', once).addEventListener('click', go); inp.addEventListener('keydown', (e) => e.key === 'Enter' && go());
}
// ---------- lesson 4: temperature ----------
const heat = $('[data-heat]');
if (heat) {
  const r = $('input', heat), t = () => r.value / 10;
  const allWords = [...new Set(lines.flat())];
  const write = () => {
    const ws = [], temp = t();
    while (ws.at(-1) !== END && ws.length < 14) {
      let ps = chances(ws);
      // like a real model, every word keeps a tiny chance; heat makes those tiny chances grow
      if (temp > 1) ps = [...ps, ...allWords.map((w) => [w, 0.0025 * (temp - 1)])];
      ws.push(pick(ps, temp));
    }
    const s = ws.filter((w) => w !== END).join(' ');
    return s ? s[0].toUpperCase() + s.slice(1) + '.' : '…';
  };
  const upd = () => { $('.heat-l b', heat).textContent = t().toFixed(1); heat.style.setProperty('--heat', r.value / 20); };
  const go = () => { $('.heat-out', heat).innerHTML = Array.from({ length: 5 }, (_, i) => `<li style="--d:${i}">${esc(write())}</li>`).join(''); };
  r.addEventListener('input', upd); r.addEventListener('change', go); $('button', heat).addEventListener('click', go); upd();
}
// hero of lesson 4: one word at a time
const ht = $('.hero-type');
if (ht && !calm) (async () => {
  const ws = JSON.parse(ht.dataset.words), p = $('.mc-text', ht);
  for (;;) { await wait(3500); while (document.hidden) await wait(500); p.textContent = ''; for (const w of ws) { p.textContent += (p.textContent ? ' ' : '') + w; await wait(330); } }
})();

// ---------- lesson 5: spot the fake ----------
const fake = $('[data-fake]');
fake?.addEventListener('click', (e) => {
  const b = e.target.closest('button'), bs = $$('button', fake); if (!b || b.disabled) return;
  const i = bs.indexOf(b), f = +fake.dataset.fake;
  bs.forEach((x, k) => { x.disabled = true; if (k === f) x.classList.add('ok'); else if (k === i) x.classList.add('no'); });
  $('.fake-a', fake).innerHTML = i === f ? '<b>You caught it!</b>' : '<b>It fooled you.</b> That one is true.';
  reveal('fake');
});
// ---------- lesson 5: how sure must it be? (answers with the closest name it knows) ----------
const sure = $('[data-sure]');
if (sure) {
  const { k, a } = JSON.parse(sure.dataset.sure), r = $('input', sure);
  const pairs = (s) => { const t = '^' + s.toLowerCase() + '$'; return Array.from({ length: t.length - 1 }, (_, i) => t.slice(i, i + 2)); };
  const alike = (x, y) => { const p = pairs(x), q = pairs(y); let n = 0; for (const c of p) { const i = q.indexOf(c); if (i >= 0) { n++; q.splice(i, 1); } } return (2 * n) / (pairs(x).length + pairs(y).length); };
  const res = a.map(([c, right]) => { const [s, cap] = k.map(([n, cp]) => [alike(c, n), cp]).sort((p, q) => q[0] - p[0])[0]; return { c, right, cap, s: Math.round(s * 100) }; });
  const draw = () => {
    const min = +r.value; let ok = 0, no = 0, idk = 0;
    $('.sure-grid', sure).innerHTML = res.map((x) => { const say = x.s >= min, good = say && x.cap === x.right; say ? (good ? ok++ : no++) : idk++; return `<div class="${say ? (good ? 'ok' : 'no') : 'idk'}"><b>${x.c}</b><span>${say ? x.cap + (good ? ' ✓' : ' ✗') : 'I don\'t know'}</span><small>${x.s}% sure</small></div>`; }).join('');
    $('.sure-sum', sure).innerHTML = `<p class="ok"><b>${ok}</b> right</p><p class="no"><b>${no}</b> wrong</p><p class="idk"><b>${idk}</b> "I don't know"</p>`;
    $('.heat-l b', sure).textContent = min + '%';
  };
  r.addEventListener('input', draw); draw();
}
