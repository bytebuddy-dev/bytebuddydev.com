// Shared by all course pages: progress, step rail, quiz, tabs. Everything stays in this browser (localStorage "bb-course").
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const KEY = 'bb-course';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };
export const COLORS = ['#ffd400', '#38bdf8', '#ff8fb8', '#4ade80', '#c4a5ff', '#ff9f5a'];

export function confetti(el) {
  if (calm) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 36; i++) {
    const d = document.createElement('i');
    d.className = 'cz-fly';
    d.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;background:${COLORS[i % 6]}`;
    document.body.append(d);
    const a = Math.random() * 6.28, v = 90 + Math.random() * 190;
    d.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * v}px,${Math.sin(a) * v - 90}px) rotate(${v}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${Math.cos(a) * v * 1.2}px,${Math.sin(a) * v + 200}px) rotate(${v * 3}deg)`, opacity: 0 }], { duration: 1500, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => d.remove();
  }
}

// course home: mark finished lessons
for (const id of load().done || []) {
  $$(`[data-lesson="${id}"]`).forEach((e) => { e.classList.add('done'); const s = $('.st', e); if (s) s.textContent = '✓ Done'; });
}

// lesson: rail
const rail = $('.rail');
if (rail) {
  const links = $$('a', rail), steps = links.map((a) => $(a.getAttribute('href'))), label = $('p', rail);
  let last = -1;
  const upd = () => {
    let n = 0;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) n = i; });
    if (n === last) return;
    last = n;
    links.forEach((a, i) => { a.classList.toggle('done', i < n); a.classList.toggle('now', i === n); i === n ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'); });
    label.textContent = `${n + 1}. ${links[n].title}`;
    label.dataset.n = `Step ${n + 1} of ${steps.length}`;
  };
  addEventListener('scroll', upd, { passive: true });
  upd();
}

// text size: normal → large → extra large
const aa = $('.aa');
if (aa) {
  const SIZES = [[1, 'normal'], [1.13, 'large'], [1.27, 'extra large']], root = $('.cz');
  let k = Math.min(2, Math.max(0, load().size | 0));
  const set = () => { root.style.setProperty('--fs', SIZES[k][0]); aa.textContent = 'Text ' + ['A', 'A+', 'A++'][k]; aa.setAttribute('aria-label', `Text size: ${SIZES[k][1]}. Press to change`); };
  aa.addEventListener('click', () => { k = (k + 1) % 3; save({ ...load(), size: k }); set(); });
  set();
}

// "Ask Bugsy to explain this" → the chat (src/chat.js)
document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-ask]'); if (b) dispatchEvent(new CustomEvent('bugsy:ask', { detail: b.dataset.ask })); });

// "For coders": language tabs, remembered
for (const tabs of $$('.lang-tabs')) {
  const set = (l) => { $$('button', tabs).forEach((b) => b.setAttribute('aria-pressed', b.dataset.l === l)); $$('div[data-l]', tabs.parentElement).forEach((d) => (d.hidden = d.dataset.l !== l)); };
  tabs.addEventListener('click', (e) => { const l = e.target.dataset?.l; if (l) { set(l); save({ ...load(), lang: l }); } });
  if (load().lang) set(load().lang);
}

// quiz
for (const box of $$('.cz-quiz')) {
  const qs = JSON.parse(box.dataset.quiz);
  let i = 0, marks = [];
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const bar = () => `<div class="qz-top" aria-hidden="true">${qs.map((_, k) => `<i class="${marks[k] === undefined ? '' : marks[k] ? 'ok' : 'no'}"></i>`).join('')}</div>`;
  const show = (focus) => {
    const q = qs[i];
    box.innerHTML = `${bar()}<fieldset><legend tabindex="-1">${esc(q.q)}</legend><div class="qz-a">${q.a.map((a, k) => `<button type="button" data-k="${k}">${esc(a)}</button>`).join('')}</div></fieldset><div class="qz-say" aria-live="polite"></div>`;
    if (focus) $('legend', box).focus({ preventScroll: true });
  };
  const end = () => {
    const n = marks.filter(Boolean).length;
    box.innerHTML = `${bar()}<div class="qz-end"><p class="score">${n}/${qs.length}</p><p>${n === qs.length ? box.dataset.perfect : n >= qs.length / 2 ? 'Nice work. Read the explanations once more and you have it.' : 'No problem, that is how learning works. Scroll up, play the games again, then retry.'}</p><button type="button" class="flip qz-again">Try again</button></div>`;
    if (n === qs.length) confetti($('.score', box));
  };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('qz-again')) { i = 0; marks = []; return show(true); }
    if (b.classList.contains('qz-go')) { i++; return i < qs.length ? show(true) : end(); }
    if (b.disabled || !b.dataset.k) return;
    const q = qs[i], k = +b.dataset.k;
    marks[i] = k === q.ok;
    $$('.qz-a button', box).forEach((x, j) => { x.disabled = true; if (j === q.ok) x.classList.add('ok'); else if (j === k) x.classList.add('no'); });
    $('.qz-top', box).outerHTML = bar();
    $('.qz-say', box).innerHTML = `<div class="qz-why"><p><b>${marks[i] ? 'Yes!' : 'Not this time.'}</b> ${esc(q.why)}</p><button type="button" class="flip qz-go">${i < qs.length - 1 ? 'Next question' : 'See my score'}</button></div>`;
  });
  show();
}

// finish the lesson
const fin = $('[data-finish]');
if (fin) {
  const id = fin.dataset.finish, say = fin.nextElementSibling;
  const mark = () => { fin.textContent = '✓ Lesson done'; fin.disabled = true; say.textContent = 'Saved in this browser.'; };
  if ((load().done || []).includes(id)) mark();
  fin.addEventListener('click', () => { const s = load(); save({ ...s, done: [...new Set([...(s.done || []), id])] }); confetti(fin); mark(); });
}

// show a hidden "and here is why" part once a game is done
export const reveal = (k) => { const e = $(`[data-after="${k}"]`); if (e) e.hidden = false; };
const html = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// drawings start moving when you see them
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.25 });
$$('.cz-flow, .cz-map').forEach((e) => io.observe(e));

// mind map: draw a curved branch from the middle to every box (on phones: down the left side)
for (const map of $$('[data-map]')) {
  const svg = $('svg', map), mid = $('.mm-c', map), bs = $$('.mm-b', map);
  const draw = () => {
    const W = map.clientWidth, H = map.clientHeight, one = getComputedStyle(map).gridTemplateColumns.split(' ').length === 1;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const cx = mid.offsetLeft + mid.offsetWidth / 2, cy = mid.offsetTop + mid.offsetHeight / 2;
    svg.innerHTML = bs.map((b, i) => {
      const t = $('.mm-t', b), y = b.offsetTop + t.offsetTop + t.offsetHeight / 2, left = b.offsetLeft < cx - 10 && !one;
      const x = one ? b.offsetLeft : left ? b.offsetLeft + t.offsetLeft + t.offsetWidth : b.offsetLeft + t.offsetLeft;
      const d = one ? `M12 ${cy + mid.offsetHeight / 2 - 8}V${y - 16}Q12 ${y} 28 ${y}H${x + 4}` : `M${cx} ${cy}C${(cx + x) / 2} ${cy} ${(cx + x) / 2} ${y} ${x} ${y}`;
      return `<path class="k${i % 6}" style="--d:${i}" pathLength="1" d="${d}"/>`;
    }).join('');
  };
  new ResizeObserver(draw).observe(map);
  document.fonts?.ready.then(draw);
}

// tap-to-sort game
for (const box of $$('[data-sort]')) {
  const { labels, cards, end } = JSON.parse(box.dataset.sort);
  let i = 0, good = 0;
  const show = () => { box.innerHTML = `<p class="so-n">${i + 1} of ${cards.length}</p><p class="so-card">${html(cards[i][0])}</p><div class="so-b">${labels.map((l, k) => `<button type="button" data-k="${k}">${l}</button>`).join('')}</div><div class="so-say" aria-live="polite"></div>`; };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.go) {
      if (++i < cards.length) show();
      else { box.innerHTML = `<p class="so-n">Done</p><p class="so-card">${good} of ${cards.length} right</p><p class="so-end">${end}</p><button type="button" class="ask-again" data-again="1">Play again</button>`; if (good === cards.length) confetti(box); }
      return;
    }
    if (b.dataset.again) { i = good = 0; return show(); }
    const right = +b.dataset.k === cards[i][1];
    if (right) good++;
    $$('.so-b button', box).forEach((x, k) => { x.disabled = true; x.classList.add(k === cards[i][1] ? 'ok' : +b.dataset.k === k ? 'no' : 'off'); });
    $('.so-say', box).innerHTML = `<p><b>${right ? 'Right!' : 'Surprise!'}</b> ${html(cards[i][2])}</p><button type="button" class="flip" data-go="1">${i < cards.length - 1 ? 'Next' : 'See my result'}</button>`;
  });
  show();
}
