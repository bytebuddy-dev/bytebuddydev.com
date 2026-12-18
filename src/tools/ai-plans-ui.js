// "Which AI subscription should I buy?" picker (bytebuddydev.com/tools/which-ai-subscription/). Runs in the browser.
import { PROVIDERS, USES, fromQuery, money, rank, reasons, toQuery, yearlyCost } from './ai-plans.js';
import { escapeHtml as esc } from './skill-rules.js';
import { copyText } from './ui.js';

const $ = (s) => document.querySelector(s);
const res = $('#ap-result');
const a = fromQuery(location.search);

function sync() {
  document.querySelectorAll('[data-use]').forEach((b) => b.setAttribute('aria-pressed', String(a.uses.includes(b.dataset.use))));
  for (const k of ['budget', 'how', 'eco']) document.querySelectorAll(`[data-${k}]`).forEach((b) => b.setAttribute('aria-pressed', String(String(a[k]) === b.dataset[k])));
  $('#ap-storage').checked = a.storage;
  $('#ap-family').checked = a.family;
}

const priceLine = (p) => (p.priceNote ? esc(p.priceNote) : p.price === 0 ? 'Free' : `${money(p.price)}<small>/month</small>`);

function card(r, top) {
  const p = r.plan;
  const pr = PROVIDERS[p.p];
  const why = reasons(p, a);
  const yr = yearlyCost(p);
  return `<article class="ap-card${top ? ' ap-top' : ''}" style="--c:${pr.color}">
  ${top ? '<span class="ap-badge">Best fit for you</span>' : ''}
  <div class="ap-head"><div><p class="ap-by">${esc(pr.by)}</p><h3>${esc(p.name)}</h3></div><p class="ap-price">${priceLine(p)}</p></div>
  ${p.price ? `<p class="ap-year">${money(yr)} a year${p.yearly ? ' with yearly billing' : ''}</p>` : ''}
  ${why.length ? `<ul class="ap-why">${why.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
  ${top ? `<p class="qr-label">What you get</p><ul class="ap-has">${p.has.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
  <p class="qr-label">Watch out</p><ul class="ap-cons">${p.cons.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
  <a class="ap-link" href="${pr.url}" rel="noopener" target="_blank">Check ${esc(pr.name)} prices ↗</a>
</article>`;
}

function render() {
  sync();
  history.replaceState(null, '', `?${toQuery(a)}`);
  const ranked = rank(a);
  if (!a.uses.length || !ranked.length) { res.innerHTML = '<div class="res-empty"><span>🤔</span><p>Pick at least one thing you want to use AI for.</p></div>'; return; }
  const [top, ...rest] = ranked;
  // a second pick from a different company, so the runner-ups are real alternatives
  const others = [];
  for (const r of rest) if (r.plan.p !== top.plan.p && !others.some((o) => o.plan.p === r.plan.p)) { others.push(r); if (others.length === 2) break; }
  const free = ranked.find((r) => r.plan.price === 0);
  const tips = [];
  if (top.plan.price > 0 && free && a.how === 'light') tips.push(`Using it a few times a week? Try <strong>${esc(free.plan.name)}</strong> for two weeks first. Pay only when you keep hitting the limit.`);
  if (top.plan.yearly) tips.push(`Yearly billing brings ${esc(top.plan.name)} to ${money(Math.round((top.plan.yearly / 12) * 100) / 100)} a month, if you're sure you'll keep it.`);
  if (top.plan.price >= 100) tips.push('Start on the $20 plan for a month. Upgrade only if you hit the limit most weeks.');
  tips.push('Don\'t stack subscriptions. One good plan plus the free tiers of the others covers almost everyone.');
  res.innerHTML = `${card(top, true)}
${others.length ? `<p class="qr-label ap-also">Also worth a look</p><div class="ap-alts">${others.map((r) => card(r, false)).join('')}</div>` : ''}
<div class="ap-tips"><p class="qr-label">💡 Save money</p><ul>${tips.map((t) => `<li>${t}</li>`).join('')}</ul></div>
<div class="res-actions"><button type="button" class="btn btn-ghost btn-sm" id="ap-share" data-label="Copy link to this result">Copy link to this result</button></div>`;
  $('#ap-share').addEventListener('click', (e) => copyText(e.currentTarget, location.href));
}

document.querySelectorAll('[data-use]').forEach((b) => b.addEventListener('click', () => {
  const u = b.dataset.use;
  a.uses = a.uses.includes(u) ? a.uses.filter((x) => x !== u) : [...a.uses, u].filter((x) => USES[x]);
  render();
}));
for (const k of ['budget', 'how', 'eco']) document.querySelectorAll(`[data-${k}]`).forEach((b) => b.addEventListener('click', () => { a[k] = k === 'budget' ? Number(b.dataset[k]) : b.dataset[k]; render(); }));
$('#ap-storage').addEventListener('change', (e) => { a.storage = e.target.checked; render(); });
$('#ap-family').addEventListener('change', (e) => { a.family = e.target.checked; render(); });
render();
