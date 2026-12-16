// AI API cost calculator UI (bytebuddydev.com/tools/ai-api-cost-calculator/). Runs fully in the browser.
// Describe a workload once → its cost on your model, where the money goes, and the same workload on every model.
import { MODELS, PROVIDERS, TIERS, PRESETS, DEFAULTS, cost, compare, money, estimateTokens, tokensLabel, CHECKED } from './ai-cost.js';
import { escapeHtml as esc } from './skill-rules.js';
import { copyText } from './ui.js';

const $ = (s) => document.querySelector(s);
const res = $('#cc-result');
const form = $('#cc-form');
const field = (n) => form.querySelector(`[name="${n}"]`);
const bugsy = (text, mood) => dispatchEvent(new CustomEvent('bugsy:say', { detail: { text, mood } }));
const byId = Object.fromEntries(MODELS.map((m) => [m.id, m]));

const state = { model: 'claude-sonnet-5-5', said: false };

// ---------------------------------------------------------------- read / write the form
const read = () => ({
  perDay: +field('perDay').value || 0,
  input: +field('input').value || 0,
  cached: +field('cached').value || 0,
  output: +field('output').value || 0,
  hit: +field('hit').value,
  cacheOn: field('cacheOn').checked,
  ttl: +form.querySelector('[name="ttl"]:checked').value,
  batch: field('batch').checked,
  days: 30,
});
const shown = () => {
  const on = new Set([...form.querySelectorAll('[name="prov"]:checked')].map((c) => c.value));
  const older = field('older').checked;
  return MODELS.filter((m) => on.has(m.p) && (older || m.tier !== 'older' || m.id === state.model));
};
const fill = (w) => {
  for (const k of ['perDay', 'input', 'cached', 'output']) if (w[k] !== undefined) field(k).value = w[k];
};

// share link: ?m=model&d=perDay&i=input&c=cached&o=output (+ b=1 batch, h=hit, t=1 long cache, nc=1 no cache)
const fromUrl = () => {
  const q = new URLSearchParams(location.search);
  if (byId[q.get('m')]) state.model = q.get('m');
  const map = { d: 'perDay', i: 'input', c: 'cached', o: 'output', h: 'hit' };
  for (const [k, n] of Object.entries(map)) if (q.has(k) && Number.isFinite(+q.get(k))) field(n).value = Math.max(0, +q.get(k));
  if (['d', 'i', 'c', 'o'].some((k) => q.has(k))) for (const b of document.querySelectorAll('.cc-presets .chip')) b.classList.remove('on');
  if (q.get('b') === '1') field('batch').checked = true;
  if (q.get('nc') === '1') field('cacheOn').checked = false;
  if (q.get('t') === '1') form.querySelector('[name="ttl"][value="1"]').checked = true;
  if ([...q.keys()].some((k) => ['h', 'b', 'nc', 't'].includes(k))) $('#cc-opts').open = true;
};
const shareUrl = (w) => {
  const q = new URLSearchParams({ m: state.model, d: w.perDay, i: w.input, c: w.cached, o: w.output });
  if (w.batch) q.set('b', '1');
  if (!w.cacheOn) q.set('nc', '1');
  if (w.ttl) q.set('t', '1');
  if (w.hit !== DEFAULTS.hit) q.set('h', w.hit);
  return `${location.origin}${location.pathname}?${q}`;
};

// ---------------------------------------------------------------- render
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const lifetime = (m, ttl) => ({ anthropic: ['5-minute', '1-hour'], openai: ['30-minute', '12-hour'], google: ['', ''] })[m.p][ttl];

const render = () => {
  const w = read();
  const list = shown();
  if (!list.length) {
    res.innerHTML = `<div class="res-empty"><span>💸</span><p>Pick at least one provider under <strong>More options</strong>.</p></div>`;
    return;
  }
  if (!list.some((x) => x.id === state.model)) state.model = (list.find((x) => x.id === 'claude-sonnet-5-5') || list.find((x) => x.tier === 'mid') || list[0]).id;
  const m = byId[state.model];
  const c = cost(m, w);
  const ranked = compare(w, list);
  const cheapest = ranked[0];
  const max = ranked[ranked.length - 1].c.perMonth || 1;
  const parts = [
    ['fresh', 'New input', c.parts.fresh],
    ['read', 'Cache reads', c.parts.read],
    ['write', 'Cache writes', c.parts.write],
    ['out', 'Output', c.parts.out],
  ].filter(([, , v]) => v > 0);
  const total = c.perRequest || 1;
  const notes = [];
  if (w.cached > w.input) notes.push('The repeated part is bigger than the whole prompt, so it was capped at the prompt size.');
  if (w.cacheOn && w.cached > 0 && !c.cacheApplies && c.why) notes.push(`No caching on ${esc(m.name)}: the repeated part is ${c.why}. Prompts shorter than that are billed in full.`);
  if (c.longTier) notes.push(`Prompts over ${m.long.over.toLocaleString('en-US')} tokens cost more on ${esc(m.name)}: $${m.long.in} input and $${m.long.out} output per 1M tokens, for the whole request.`);
  if (m.note) notes.push(esc(m.note));
  if (w.batch) notes.push('Batch prices are half price, but results can take up to 24 hours. Use them for jobs nobody waits on.');
  const saving = c.saved > 0.005 && c.cacheApplies;
  const cheaperBy = cheapest.m.id !== m.id && cheapest.c.perMonth > 0 ? c.perMonth / cheapest.c.perMonth : 0;

  res.innerHTML = `
    <label class="cc-pick">Your model
      <select id="cc-model">${Object.entries(PROVIDERS)
        .map(([p, info]) => {
          const opts = MODELS.filter((x) => x.p === p && (list.includes(x) || x.id === state.model));
          return opts.length ? `<optgroup label="${esc(info.name)}">${opts.map((x) => `<option value="${x.id}"${x.id === m.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>` : '';
        })
        .join('')}</select>
    </label>
    <div class="cc-big">
      <div><span class="cc-num">${money(c.perMonth)}</span><small>per month</small></div>
      <div><span>${money(c.perDay)}</span><small>per day</small></div>
      <div><span>${money(c.perRequest)}</span><small>per request</small></div>
    </div>
    <p class="cc-sub">${(w.perDay * 30).toLocaleString('en-US')} requests a month · ${tokensLabel(w.input * w.perDay * 30)} input + ${tokensLabel(w.output * w.perDay * 30)} output tokens${w.batch ? ' · Batch API' : ''}</p>
    ${
      parts.length
        ? `<div class="cc-bar" role="img" aria-label="Where the money goes">${parts.map(([k, , v]) => `<span class="cc-${k}" style="width:${Math.max(1.5, (v / total) * 100)}%"></span>`).join('')}</div>
    <ul class="cc-legend">${parts.map(([k, label, v]) => `<li><i class="cc-${k}"></i>${label} <strong>${pct(v, total)}%</strong></li>`).join('')}</ul>`
        : ''
    }
    ${
      saving
        ? `<div class="callout ok"><strong>Prompt caching saves ${money(c.saved)} a month</strong><p class="callout-p">Without it this would be ${money(c.noCache.perMonth)}. Assumes ${w.hit}% of requests reuse the cached part${lifetime(m, w.ttl) ? ` (${lifetime(m, w.ttl)} cache)` : ''}.</p></div>`
        : ''
    }
    ${cheaperBy >= 1.15 ? `<p class="lt-nudge">💡 <strong>${esc(cheapest.m.name)}</strong> would run this for ${money(cheapest.c.perMonth)} a month, ${cheaperBy >= 2 ? `${cheaperBy.toFixed(cheaperBy >= 10 ? 0 : 1)}× less` : `${Math.round((1 - 1 / cheaperBy) * 100)}% less`}. Cheaper models are fine for simple jobs; test on your own prompts first.</p>` : ''}
    ${notes.length ? `<ul class="cc-notes">${notes.map((n) => `<li>${n}</li>`).join('')}</ul>` : ''}
    <h3 class="cc-h">Same workload on every model</h3>
    <div class="table-wrap"><table class="cc-table">
      <thead><tr><th>Model</th><th>Per month</th><th class="cc-hide">Per request</th></tr></thead>
      <tbody>${ranked
        .map(
          ({ m: x, c: y }) => `<tr class="${x.id === m.id ? 'on' : ''}" data-model="${x.id}" tabindex="0">
        <td><strong>${esc(x.name)}</strong><small>${esc(PROVIDERS[x.p].name)} · ${esc(TIERS[x.tier])}${y.longTier ? ' · long-prompt price' : ''}${w.cacheOn && w.cached > 0 && !y.cacheApplies ? ' · no cache' : ''}</small></td>
        <td><span class="cc-row-bar"><i style="width:${Math.max(1, (y.perMonth / max) * 100)}%"></i></span>${money(y.perMonth)}</td>
        <td class="cc-hide">${money(y.perRequest)}</td></tr>`,
        )
        .join('')}</tbody>
    </table></div>
    <div class="res-actions">
      <button type="button" class="btn btn-primary" data-act="share" data-label="Copy link to this estimate">Copy link to this estimate</button>
    </div>
    <p class="also">Standard prices per 1M tokens from each provider's pricing page, checked ${esc(CHECKED)}. Thinking and reasoning tokens bill as output, so a model that thinks a lot costs more than its output price suggests. Taxes, tools like web search, images and audio aren't included.</p>`;
  state.url = shareUrl(w);
  if (!state.said && c.perMonth > 0) {
    state.said = true;
    bugsy(saving ? `Caching knocks ${money(c.saved)} a month off that one.` : `That's ${money(c.perMonth)} a month on ${m.name}.`, 'thinking');
  }
};

// ---------------------------------------------------------------- events
let t;
form.addEventListener('input', (e) => {
  if (e.target.id === 'cc-text') return;
  for (const b of document.querySelectorAll('.cc-presets .chip')) b.classList.remove('on');
  clearTimeout(t);
  t = setTimeout(render, 80);
});
form.addEventListener('change', render);
form.addEventListener('submit', (e) => e.preventDefault());
$('#cc-presets').addEventListener('click', (e) => {
  const b = e.target.closest('[data-preset]');
  if (!b) return;
  const p = PRESETS.find((x) => x.id === b.dataset.preset);
  fill(p);
  for (const x of document.querySelectorAll('.cc-presets .chip')) x.classList.toggle('on', x === b);
  render();
});
$('#cc-text').addEventListener('input', (e) => {
  const n = estimateTokens(e.target.value);
  $('#cc-count').textContent = e.target.value ? `≈ ${n.toLocaleString('en-US')} tokens` : '';
});
$('#cc-use').addEventListener('click', () => {
  const n = estimateTokens($('#cc-text').value);
  if (!n) return;
  field('input').value = n + (+field('input').value - +field('cached').value > 0 ? +field('input').value - +field('cached').value : 0);
  field('cached').value = n;
  render();
});
res.addEventListener('change', (e) => {
  if (e.target.id !== 'cc-model') return;
  state.model = e.target.value;
  render();
});
const pickRow = (e) => {
  const r = e.target.closest('tr[data-model]');
  if (!r || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault();
  state.model = r.dataset.model;
  render();
  $('#cc-model')?.focus();
};
res.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act="share"]');
  if (b) return copyText(b, state.url);
  pickRow(e);
});
res.addEventListener('keydown', pickRow);

fromUrl();
render();
