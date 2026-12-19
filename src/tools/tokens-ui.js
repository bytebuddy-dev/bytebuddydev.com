// AI token counter UI (bytebuddydev.com/tools/ai-token-counter/). Runs fully in the browser.
// The o200k_base word list (~2 MB) is a separate file, loaded on first use.
import { Tiktoken } from 'js-tiktoken/lite';
import { PROVIDERS, money } from './ai-cost.js';
import { stats, geminiTokens, claudeTokens, priceTable, pieces, encode, fmt } from './tokens.js';
import { escapeHtml as esc } from './skill-rules.js';
import { copyText } from './ui.js';

const RANKS_URL = '/assets/tok-o200k.js';
const MAX_FILE = 5e6;
const $ = (s) => document.querySelector(s);
const ta = $('#tk-in');
const res = $('#tk-result');
const state = { view: 'count', runs: 1 };
let enc = null;
let loading = null;

const EXAMPLES = {
  email: 'Hi Sam,\n\nThanks for sending the report over. I had a quick look and the numbers for Q3 look right to me. Could you add a short summary at the top before we share it with the team on Friday?\n\nBest,\nAlex',
  code: 'def fibonacci(n: int) -> list[int]:\n    """Return the first n Fibonacci numbers."""\n    seq = [0, 1]\n    while len(seq) < n:\n        seq.append(seq[-1] + seq[-2])\n    return seq[:n]\n\nprint(fibonacci(10))',
  langs: 'English: Good morning, how are you today?\nSpanish: Buenos días, ¿cómo estás hoy?\nJapanese: おはようございます、今日はお元気ですか？\nHindi: सुप्रभात, आज आप कैसे हैं?\nEmoji: ☀️👋😊',
};

const getEnc = () =>
  (loading ||= import(RANKS_URL)
    .then((m) => (enc = new Tiktoken(m.default)))
    .catch((e) => {
      loading = null;
      throw e;
    }));

// ---------------------------------------------------------------- render
const SURE = { exact: 'exact', close: 'very close', estimate: 'estimate' };
const plural = (n, w) => `${fmt(n)} ${w}${n === 1 ? '' : 's'}`;

function countView(text, ids, s) {
  const gpt = ids.length;
  const cl = claudeTokens(gpt);
  const gem = geminiTokens(s.chars);
  const perWord = s.words ? (gpt / s.words).toFixed(2) : '–';
  const rows = priceTable(gpt, s.chars, state.runs);
  const runs = [[1, 'once'], [1000, '1,000 times'], [1e6, '1 million times']];
  return `<div class="tk-big">
  <p class="qr-label">OpenAI GPT tokens <span class="tk-sure tk-exact">exact</span></p>
  <p class="tk-num">${fmt(gpt)}</p>
  <p class="hint">Exact for GPT-4o to GPT-5.x, very close for GPT-6.</p>
  <p class="hint">${plural(s.chars, 'character')} · ${plural(s.words, 'word')} · ${plural(s.lines, 'line')} · ${perWord} tokens per word</p>
</div>
<div class="tk-cards">
  <div class="tk-card"><p class="qr-label">Claude <span class="tk-sure">estimate</span></p><p class="tk-mid">≈ ${fmt(cl.mid)}</p><p class="hint">likely ${fmt(cl.lo)}–${fmt(cl.hi)}</p></div>
  <div class="tk-card"><p class="qr-label">Gemini <span class="tk-sure">estimate</span></p><p class="tk-mid">≈ ${fmt(gem)}</p><p class="hint">Google's rule: ~4 characters each</p></div>
</div>
<div class="tk-cost">
  <div class="step-head"><h3>What this text costs on the API</h3>
    <label class="tk-runs"><span class="sr-only">How many times</span><select id="tk-runs">${runs.map(([v, l]) => `<option value="${v}"${v === state.runs ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
  </div>
  <div class="table-wrap"><table class="tk-table">
    <thead><tr><th>Model</th><th>Tokens</th><th>Sent to the AI</th><th>Written by the AI</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${esc(r.m.name)}<br><small>${esc(PROVIDERS[r.m.p].name)}</small></td><td>${r.sure === 'exact' ? '' : '≈ '}${fmt(r.tokens)}<br><small>${SURE[r.sure]}</small></td><td>${money(r.input)}</td><td>${money(r.output)}</td></tr>`).join('')}</tbody>
  </table></div>
  <p class="hint">Standard API prices, no caching or batch discount. "Written by the AI" is what it costs if a model's answer is this long. For a full monthly estimate, use the <a href="/tools/ai-api-cost-calculator/">AI API cost calculator</a>.</p>
</div>`;
}

function tokensView(ids) {
  const MAX = 3000;
  const ps = pieces(enc, ids, MAX);
  const html = ps
    .map((p, i) => {
      const t = p.text.replace(/ /g, '·').replace(/\t/g, '→').replace(/\r\n|\r|\n/g, '↵\n');
      return `<span class="tk-t tk-c${i % 6}" title="${esc(p.ids.length > 1 ? 'IDs ' + p.ids.join(', ') : 'ID ' + p.ids[0])}">${esc(t)}</span>`;
    })
    .join('');
  return `<p class="hint">Each colored block is one token, as GPT models see it. <code>·</code> is a space, <code>↵</code> a new line. Hover a block for its token ID.</p>
<pre class="tk-view">${html}${ids.length > MAX ? `<span class="hint">\n… showing the first ${fmt(MAX)} of ${fmt(ids.length)} tokens</span>` : ''}</pre>
<div class="res-actions"><button type="button" class="btn btn-ghost btn-sm" id="tk-ids" data-label="Copy token IDs">Copy token IDs</button></div>`;
}

function render() {
  const text = ta.value;
  if (!text) {
    res.innerHTML = '<div class="res-empty"><span>🔢</span><p>Paste text or drop a file on the left. The token count, the cost on every model and the tokens themselves show up here.</p></div>';
    return;
  }
  if (!enc) {
    res.innerHTML = '<div class="res-empty"><span>⏳</span><p>Loading the tokenizer (one time, about 1 MB)…</p></div>';
    getEnc().then(render, () => {
      res.innerHTML = '<div class="res-empty"><span>⚠️</span><p>The tokenizer didn\'t load. Check your connection and try again.</p></div>';
    });
    return;
  }
  const ids = encode(enc, text);
  const s = stats(text);
  const tabs = [['count', 'Count & cost'], ['tokens', 'See the tokens']];
  res.innerHTML = `<div class="qr-tabs tk-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-view="${k}" aria-selected="${state.view === k}" class="${state.view === k ? 'on' : ''}">${l}</button>`).join('')}</div>
<div class="tk-body">${state.view === 'tokens' ? tokensView(ids) : countView(text, ids, s)}</div>`;
  res.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { state.view = b.dataset.view; render(); }));
  $('#tk-runs')?.addEventListener('change', (e) => { state.runs = +e.target.value; render(); });
  $('#tk-ids')?.addEventListener('click', (e) => copyText(e.currentTarget, JSON.stringify(ids)));
}

// ---------------------------------------------------------------- input
let t = 0;
const later = () => { clearTimeout(t); t = setTimeout(render, ta.value.length > 200000 ? 400 : 120); };
ta.addEventListener('input', later);
document.querySelectorAll('[data-example]').forEach((b) => b.addEventListener('click', () => { ta.value = EXAMPLES[b.dataset.example]; render(); }));
$('#tk-clear').addEventListener('click', () => { ta.value = ''; render(); ta.focus(); });

const note = $('#tk-file-note');
async function readFile(f) {
  if (!f) return;
  if (f.size > MAX_FILE) { note.textContent = `${f.name} is over 5 MB. Paste part of it instead.`; return; }
  const text = await f.text();
  if (/\u0000/.test(text.slice(0, 4000))) { note.textContent = `${f.name} isn't a text file. For PDF or Word, copy the text and paste it.`; return; }
  note.textContent = `Counted ${f.name}`;
  ta.value = text;
  render();
}
$('#tk-file').addEventListener('change', (e) => readFile(e.target.files[0]));
const drop = $('.tk-pick');
drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('drag'); });
drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  drop.classList.remove('drag');
  if (e.dataTransfer.files.length) readFile(e.dataTransfer.files[0]);
});

render();
ta.addEventListener('focus', () => getEnc().catch(() => {}), { once: true }); // start loading as soon as they click in
