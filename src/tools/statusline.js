// Claude Code status line generator (bytebuddydev.com/tools/claude-code-statusline-generator/). Runs fully in the browser.
// Left: what the status line shows. Right: a live preview, then the script, the settings.json and a test command.
import { DEFAULTS, LANGS, SHOWN, SAMPLES, SEGMENTS, SEPS, byId, defaultLang, needs, render, sampleInput, script, settingsText, testCommand } from './statusline-gen.js';
import { escapeHtml as esc } from './skill-rules.js';
import { copyText, download } from './ui.js';

const $ = (s) => document.querySelector(s);
const form = $('#sl');
form.addEventListener('submit', (e) => e.preventDefault());
const osGuess = () => {
  const p = (navigator.userAgentData?.platform || navigator.platform || '').toLowerCase();
  return p.includes('win') ? 'win' : p.includes('mac') ? 'mac' : 'linux';
};
const state = { ...DEFAULTS, picked: [...DEFAULTS.picked], os: osGuess(), lang: null, sample: 'busy' };
const lang = () => state.lang || defaultLang(state.os);

// ---------------------------------------------------------------- result
const res = $('#sl-result');
res.innerHTML = `<div class="sl-preview">
  <div class="sl-term" aria-label="Preview of your status line">
    <div class="sl-bar" aria-hidden="true"><i></i><i></i><i></i><span>claude</span></div>
    <div class="sl-screen"><p class="sl-dim">● Done. The tests pass and the README is updated.</p><p class="sl-prompt">&gt; <span class="sl-caret"></span></p><div id="sl-rows" class="sl-rows"></div></div>
  </div>
  <div class="chips sl-samples" id="sl-samples" role="group" aria-label="Preview with">${Object.entries(SAMPLES)
    .map(([k, s]) => `<button type="button" class="chip${k === state.sample ? ' on' : ''}" data-sample="${k}">${esc(s.label)}</button>`)
    .join('')}</div>
</div>
<div class="app-tabs" id="sl-langs" role="group" aria-label="Script language"></div>
<ol class="sl-steps">
  <li><p class="save-line">Save this script as <code id="sl-file"></code></p>
    <pre class="out"><code id="sl-script"></code></pre>
    <div class="res-actions"><button type="button" class="btn btn-primary" data-act="copy-script" data-label="Copy script">Copy script</button><button type="button" class="btn btn-ghost" data-act="dl" data-label="Download">Download</button></div>
    <p class="hint" id="sl-chmod"></p></li>
  <li><p class="save-line">Add this to <code id="sl-settings-file"></code></p>
    <pre class="out"><code id="sl-settings"></code></pre>
    <div class="res-actions"><button type="button" class="btn btn-ghost" data-act="copy-settings" data-label="Copy settings">Copy settings</button></div>
    <p class="hint">Already have a settings.json? Add just the <code>"statusLine"</code> part inside its outer braces.</p></li>
  <li><p class="save-line">Test it <small id="sl-test-where"></small></p>
    <pre class="out sl-test"><code id="sl-test"></code></pre>
    <div class="res-actions"><button type="button" class="btn btn-ghost" data-act="copy-test" data-label="Copy test command">Copy test command</button></div>
    <p class="hint">Your status line appears in Claude Code after your next message. No restart needed.</p></li>
</ol>
<div id="sl-needs"></div>`;

const rowsHtml = (rows, o) => {
  const sep = `<span class="${o.color ? 'a90' : ''}">${esc(SEPS[o.sep])}</span>`;
  return rows.map((r) => `<div class="sl-row" style="padding-left:${o.padding}ch">${r.map((seg) => seg.map((p) => `<span class="${o.color && p.c ? 'a' + p.c : ''}">${esc(p.t)}</span>`).join('')).join(sep)}</div>`).join('');
};
let out = { script: '', settings: '', test: '' };
const generate = () => {
  const L = lang();
  const o = { ...state };
  const rows = render(sampleInput(state.sample), o, 'main');
  $('#sl-rows').innerHTML = rows.length ? rowsHtml(rows, o) : '<div class="sl-row sl-dim">(pick something on the left)</div>';
  $('#sl-langs').innerHTML = Object.entries(LANGS).filter(([k]) => SHOWN.includes(k))
    .map(([k, l]) => `<button type="button" class="app-tab${k === L ? ' on' : ''}" data-lang="${k}" aria-pressed="${k === L}">${l.name}</button>`)
    .join('');
  out = { script: script(L, o), settings: settingsText(L, state.os, o), test: testCommand(L, state.os) };
  const file = `~/.claude/${LANGS[L].file}`;
  $('#sl-file').textContent = state.os === 'win' ? `%USERPROFILE%\\.claude\\${LANGS[L].file}` : file;
  $('#sl-script').textContent = out.script;
  $('#sl-chmod').innerHTML = L === 'bash' ? `Then make it runnable: <code>chmod +x ~/.claude/statusline.sh</code>${state.os === 'win' ? ' (in Git Bash)' : ''}` : '';
  $('#sl-chmod').hidden = L !== 'bash';
  $('#sl-settings-file').textContent = state.os === 'win' ? '%USERPROFILE%\\.claude\\settings.json' : '~/.claude/settings.json';
  $('#sl-settings').textContent = out.settings;
  $('#sl-test').textContent = out.test;
  $('#sl-test-where').textContent = state.os === 'win' ? (L === 'bash' ? 'in Git Bash' : 'in PowerShell') : 'in your terminal';
  const n = needs(L, state.os);
  const limitsNote = state.picked.includes('limits') ? '<p class="callout-p">Usage limits only show on Pro, Max and Ultra plans, after the first reply. With an API key they stay hidden.</p>' : '';
  $('#sl-needs').innerHTML = `<div class="callout ${n.length ? 'meh' : 'good'}"><strong>${n.length ? '⚠️ Install first' : '✅ Nothing to install'}</strong>${
    n.length ? `<ul>${n.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''
  }${limitsNote}</div>`;
  const q = new URLSearchParams();
  if (state.picked.join() !== DEFAULTS.picked.join()) q.set('show', state.picked.join(','));
  if (state.lang) q.set('lang', state.lang);
  if (state.layout === 'two') q.set('layout', 'two');
  if (!state.icons) q.set('icons', '0');
  history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
};
res.addEventListener('click', (e) => {
  const t = e.target.closest('[data-lang], [data-act], [data-sample]');
  if (!t) return;
  if (t.dataset.lang) state.lang = t.dataset.lang;
  if (t.dataset.sample) {
    state.sample = t.dataset.sample;
    for (const c of res.querySelectorAll('[data-sample]')) c.classList.toggle('on', c === t);
  }
  if (t.dataset.act === 'copy-script') return copyText(t, out.script);
  if (t.dataset.act === 'copy-settings') return copyText(t, out.settings);
  if (t.dataset.act === 'copy-test') return copyText(t, out.test);
  if (t.dataset.act === 'dl') return download(LANGS[lang()].file, out.script);
  generate();
});

// ---------------------------------------------------------------- picks + options
const picks = $('#sl-picks');
const renderPicks = () => {
  picks.innerHTML = SEGMENTS.map((s) => {
    const on = state.picked.includes(s.id);
    return `<button type="button" class="pick${on ? ' on' : ''}" data-id="${s.id}" aria-pressed="${on}" title="${esc(s.sub)}"><span class="ic" aria-hidden="true">${s.icon}</span>${esc(s.label)}<span class="tick" aria-hidden="true">${on ? '✓' : '+'}</span></button>`;
  }).join('');
};
picks.addEventListener('click', (e) => {
  const b = e.target.closest('[data-id]');
  if (!b) return;
  const id = b.dataset.id;
  // Keep the order of the list, so the line reads the same way every time.
  state.picked = state.picked.includes(id) ? state.picked.filter((x) => x !== id) : SEGMENTS.map((s) => s.id).filter((x) => x === id || state.picked.includes(x));
  renderPicks();
  generate();
});
form.addEventListener('input', (e) => {
  const t = e.target;
  if (t.name === 'os') {
    state.os = t.value;
    if (state.lang === 'ps' && t.value !== 'win') state.lang = null;
  }
  if (t.name === 'layout') state.layout = t.value;
  if (t.name === 'sep') state.sep = t.value;
  if (['icons', 'color', 'bar'].includes(t.name)) state[t.name] = t.checked;
  if (t.name === 'padding') state.padding = Math.min(Math.max(parseInt(t.value, 10) || 0, 0), 20);
  if (t.name === 'refresh') state.refresh = Math.min(Math.max(parseInt(t.value, 10) || 0, 0), 3600);
  generate();
});

// ---------------------------------------------------------------- start
// ?show=model,ctx&lang=node&os=win&layout=two&icons=0 (Bugsy's chat and the blog link here)
{
  const q = new URLSearchParams(location.search);
  const want = (q.get('show') || '').split(',').filter((id) => byId[id]);
  if (want.length) state.picked = SEGMENTS.map((s) => s.id).filter((id) => want.includes(id));
  if (SHOWN.includes(q.get('lang'))) state.lang = q.get('lang');
  if (['mac', 'linux', 'win'].includes(q.get('os'))) state.os = q.get('os');
  if (q.get('layout') === 'two') state.layout = 'two';
  if (q.get('icons') === '0') state.icons = false;
  form.querySelector(`input[name="layout"][value="${state.layout}"]`).checked = true;
  form.elements.icons.checked = state.icons;
  form.querySelector(`input[name="os"][value="${state.os}"]`).checked = true;
  renderPicks();
  generate();
}
