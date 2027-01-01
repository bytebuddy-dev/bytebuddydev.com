// Lesson 3 demos. The real o200k_base word list (~1 MB compressed) loads on first use of the playground.
import { Tiktoken } from 'js-tiktoken/lite';
import { pieces, encode, fmt } from './tools/tokens.js';
import { $, $$, calm, confetti, COLORS } from './course.js';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const show = (k) => { const e = $(`[data-after="${k}"]`); if (e) e.hidden = false; };

// hero: type the sentence, then the bricks turn into numbers
const mc = $('.machine');
if (mc && !calm) {
  const text = mc.dataset.text, toks = JSON.parse(mc.dataset.toks), line = $('.mc-text', mc), out = $('.mc-out', mc);
  let seen = true;
  new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(mc);
  (async () => {
    await wait(2200);
    for (;;) {
      while (!seen || document.hidden) await wait(500);
      line.textContent = ''; out.textContent = '';
      for (const c of text) { line.textContent += c; await wait(55); }
      await wait(300);
      for (const [i, p] of toks.entries()) { out.insertAdjacentHTML('beforeend', `<span class="brick k${i % 6}"><span class="bt">${esc(p.t).replace(/^ /, '<i>·</i>')}</span><small>${p.id}</small></span>`); out.lastChild.animate([{ transform: 'translateY(-26px)', opacity: 0 }, { transform: 'translateY(4px)', opacity: 1, offset: 0.7 }, { transform: 'none' }], 320); await wait(170); }
      await wait(5200);
    }
  })();
}

// 1. count the r's
const straw = $('[data-straw]');
if (straw) {
  let n = 0;
  const say = $('.straw-say');
  straw.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.c !== 'r') { b.classList.remove('miss'); void b.offsetWidth; b.classList.add('miss'); say.innerHTML = `That's <b>${b.dataset.c}</b>. You found <b>${n}</b> so far.`; return; }
    b.classList.add('hit'); b.disabled = true; n++;
    say.innerHTML = n < 3 ? `You found <b>${n}</b> so far.` : 'You found all <b>3</b>.';
    if (n === 3) show('straw');
  });
}

// 2. playground
const lab = $('[data-lab]');
if (lab) {
  const ta = $('textarea', lab), out = $('.lab-out', lab), cnt = $('.lab-count', lab), flip = $('.flip', lab);
  let enc, loading, ai = false, t = 0;
  const get = () => (loading ||= import('/assets/tok-o200k.js').then((m) => (enc = new Tiktoken(m.default))).catch((e) => { loading = null; throw e; }));
  const ok = (g) => { const l = $(`[data-g="${g}"]`); if (l && !l.classList.contains('ok')) { l.classList.add('ok'); if ($$('.goals li').every((x) => x.classList.contains('ok'))) confetti(l.parentElement); } };
  const draw = async () => {
    const text = ta.value;
    if (!enc) { cnt.textContent = 'Opening the brick box…'; try { await get(); } catch { cnt.textContent = "The brick box didn't load. Check your connection, then type again."; return; } if (ta.value !== text) return draw(); }
    const ps = pieces(enc, encode(enc, text));
    out.classList.toggle('ai', ai);
    out.innerHTML = ps.map((p, i) => `<span class="brick k${i % 6}" style="--i:${i}"><span class="bt">${ai ? p.ids.join(' ') : esc(p.text).replace(/\n/g, '↵').replace(/^ +/, (m) => `<i>${'·'.repeat(m.length)}</i>`)}</span></span>`).join('');
    const n = ps.reduce((a, p) => a + p.ids.length, 0);
    cnt.innerHTML = `<b>${fmt(n)}</b> token${n === 1 ? '' : 's'}`;
    const w = text.trim();
    if (w && !/\s/.test(w) && /^\p{L}+$/u.test(w) && ps.length >= 4) ok('long');
    if (/^\p{L}{2,20}$/u.test(w) && ta.dataset.typed) ok('name');
  };
  const later = () => { clearTimeout(t); t = setTimeout(draw, 140); };
  ta.addEventListener('focus', () => get().catch(() => {}), { once: true });
  ta.addEventListener('input', () => { ta.dataset.typed = 1; later(); });
  $('.lab-chips', lab).addEventListener('click', (e) => { const v = e.target.dataset?.t; if (v) { ta.value = v; draw(); } });
  flip.addEventListener('click', () => { ai = !ai; flip.setAttribute('aria-pressed', ai); flip.textContent = ai ? '🙂 See it like a human' : '👁 See it like the AI'; if (ai) ok('ai'); draw(); });
}

// 3. letters / words / tokens
const three = $('[data-three]');
three?.addEventListener('click', (e) => {
  const k = e.target.closest('.three-tabs button')?.dataset.k;
  if (!k) return;
  $$('.three-tabs button', three).forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === k));
  $$('.three-out > div', three).forEach((d) => (d.hidden = d.dataset.k !== k));
});

// 4. the glue game: real byte pair encoding on eight words (same steps as my-tokenizer.mjs)
const glueBox = $('[data-glue]');
if (glueBox) {
  const ROUNDS = 9, words = 'playing played player singing singer jumping jumped jumper'.split(' ').map((w) => [...w]), rules = [], colour = {};
  const area = $('.glue-words', glueBox), bars = $('.glue-bars', glueBox), go = $('.glue-go', glueBox), msg = $('.glue-msg', glueBox);
  const count = () => { const c = new Map(); for (const w of words) for (let i = 0; i < w.length - 1; i++) { const k = w[i] + ' ' + w[i + 1]; c.set(k, (c.get(k) || 0) + 1); } return [...c].sort((a, b) => b[1] - a[1]); };
  const glue = (w, a, b) => { const o = []; for (let i = 0; i < w.length; i++) { if (w[i] === a && w[i + 1] === b) { o.push(a + b); i++; } else o.push(w[i]); } return o; };
  const brick = (p, fresh) => `<span class="brick${p.length > 1 ? ' big' : ''}${p === fresh ? ' new' : ''}"${p.length > 1 ? ` style="--gc:${colour[p] || '#ffd400'}"` : ''}><span class="bt">${esc(p)}</span></span>`;
  const draw = (fresh) => {
    area.innerHTML = words.map((w) => `<div class="glue-w">${w.map((p) => brick(p, fresh)).join('')}</div>`).join('');
    const top = count().slice(0, 3), max = top[0]?.[1] || 1;
    bars.innerHTML = top.map(([k, n]) => { const [a, b] = k.split(' '); return `<div class="gbar">${esc(a)}+${esc(b)}<span><i style="width:${(n / max) * 100}%"></i></span>${n}</div>`; }).join('');
  };
  const tryWord = () => { const v = $('#glue-in').value.toLowerCase().replace(/[^a-z]/g, ''); let w = [...v]; for (const [a, b] of rules) w = glue(w, a, b); $('.glue-res').innerHTML = w.map((p, i) => `<span class="brick k${i % 6}"><span class="bt">${p}</span></span>`).join(''); };
  go.addEventListener('click', () => {
    const [k, n] = count()[0], [a, b] = k.split(' ');
    rules.push([a, b]); colour[a + b] = COLORS[(rules.length - 1) % 6];
    words.forEach((w, i) => (words[i] = glue(w, a, b)));
    draw(a + b);
    msg.innerHTML = `Round ${rules.length} of ${ROUNDS}: <b>${a}</b> and <b>${b}</b> were together ${n} times, so they are now one brick: <b>${a + b}</b>.`;
    if (rules.length === ROUNDS) { go.disabled = true; go.textContent = 'All glued!'; show('glue'); tryWord(); confetti(go); }
  });
  $('#glue-in').addEventListener('input', tryWord);
  draw();
}

// 5. the desk
const desk = $('[data-desk]');
if (desk) {
  const DESK = 128000, r = $('input', desk), upd = () => {
    const raw = 50 * 10 ** ((r.value / 100) * 3.9), step = raw < 1000 ? 50 : raw < 20000 ? 250 : 5000, w = Math.round(raw / step) * step, t = Math.round(w / 0.75), pct = Math.min(100, (t / DESK) * 100);
    $('[data-w]', desk).textContent = fmt(w); $('[data-t]', desk).textContent = fmt(t < 1000 ? Math.round(t / 10) * 10 : Math.round(t / 100) * 100);
    $('.desk-bar span', desk).style.width = pct + '%'; $('.desk-bar', desk).classList.toggle('full', t > DESK);
    const like = w < 400 ? 'A short email.' : w < 1500 ? 'A one or two page letter.' : w < 8000 ? 'A long article or school essay.' : w < 40000 ? 'A short book.' : w <= 96000 ? 'A whole novel.' : 'More than a whole novel.';
    $('[data-s]', desk).textContent = t > DESK ? `${like} Too big! It no longer fits on a desk of 128,000 tokens.` : `${like} It takes ${pct < 1 ? 'less than 1' : Math.round(pct)}% of a desk of 128,000 tokens, the size GPT-4o has.`;
  };
  r.addEventListener('input', upd); upd();
}
