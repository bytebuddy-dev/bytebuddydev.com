// AI rules converter (bytebuddydev.com/tools/cursor-rules-converter/). Runs fully in the browser.
// Left: the rule files you paste, drop or pick. Right: the same rules for the tool you pick, file by file.
import { TARGETS, FORMATS, SCOPE_NAMES, EXAMPLE, detect, parseAll, emit } from './rules-convert.js';
import { escapeHtml as esc } from './skill-rules.js';
import { copyText } from './ui.js';
import { makeZip } from './zip.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const state = { files: [], to: TARGETS.some((t) => t.id === params.get('to')) ? params.get('to') : null, open: 0 };
const input = $('#rc-in');
const nameIn = $('#rc-name');
const listEl = $('#rc-files');
const res = $('#rc-result');

// every file we convert: the dropped/picked ones, plus whatever is in the paste box
const allFiles = () => {
  const pasted = input.value.trim() ? [{ path: nameIn.value.trim() || guessName(input.value), text: input.value, pasted: true }] : [];
  return [...state.files, ...pasted];
};
const guessName = (text) => {
  const k = detect('', text);
  return { cursor: '.cursor/rules/rule.mdc', 'claude-rule': '.claude/rules/rule.md', 'claude-skill': '.claude/skills/rule/SKILL.md', windsurf: '.windsurf/rules/rule.md', 'copilot-path': '.github/instructions/rule.instructions.md', claude: 'CLAUDE.md' }[k] || 'AGENTS.md';
};
const sourceKinds = (files) => new Set(files.map((f) => detect(f.path, f.text)));
// default target: something other than what came in
const pickTarget = (files) => {
  if (state.to) return state.to;
  const kinds = sourceKinds(files);
  if ([...kinds].some((k) => k.startsWith('cursor'))) return 'claude';
  if ([...kinds].some((k) => k.startsWith('claude'))) return 'cursor';
  return 'claude';
};

const scopeBadge = (r) => {
  if (r.dir) return `<span class="sc folder">📁 ${esc(r.dir)}/</span>`;
  if (r.scope === 'files') return `<span class="sc files">📄 ${esc(r.globs.join(', '))}</span>`;
  return `<span class="sc ${r.scope}">${{ always: '● Always', agent: '✦ When relevant', manual: '✋ On request' }[r.scope]}</span>`;
};

const render = () => {
  const files = allFiles();
  // the file list on the left
  listEl.innerHTML = state.files.length
    ? state.files.map((f, i) => `<li><code>${esc(f.path)}</code><small>${esc(FORMATS[detect(f.path, f.text)] || '')}</small><button type="button" class="x" data-rm="${i}" aria-label="Remove ${esc(f.path)}">✕</button></li>`).join('') + `<li class="clear"><button type="button" class="link-btn" data-rm="all">Remove all</button></li>`
    : '';
  listEl.hidden = !state.files.length;
  if (!files.length) {
    res.innerHTML = `<div class="res-empty"><span>🔁</span><p>Paste a rules file on the left, drop your <code>.cursor/rules</code> folder, or <button type="button" class="link-btn" data-ex>load an example</button>.</p></div>`;
    return;
  }
  const { rules, notes: inNotes } = parseAll(files);
  const to = pickTarget(files);
  const { files: out, notes } = emit(to, rules);
  state.out = out;
  state.toNow = to;
  if (state.open >= out.length) state.open = 0;
  const t = TARGETS.find((x) => x.id === to);
  const tabs = TARGETS.map((x) => `<button type="button" class="app-tab${x.id === to ? ' on' : ''}" data-to="${x.id}" aria-pressed="${x.id === to}">${x.icon} ${esc(x.name)}</button>`).join('');
  const found = `<div class="rc-found"><p class="rc-h">Found ${rules.length} rule${rules.length === 1 ? '' : 's'}</p><ul>${rules.map((r) => `<li><strong>${esc(r.title)}</strong>${scopeBadge(r)}</li>`).join('')}</ul></div>`;
  const fileTabs = out.length > 1 ? `<div class="rc-ftabs" role="group" aria-label="Files">${out.map((f, i) => `<button type="button" class="rc-ftab${i === state.open ? ' on' : ''}" data-open="${i}" aria-pressed="${i === state.open}">${esc(f.path)}</button>`).join('')}</div>` : '';
  const f = out[state.open];
  const allNotes = [...inNotes, ...notes];
  res.innerHTML = `
    <div class="app-tabs" role="group" aria-label="Convert to">${tabs}</div>
    ${found}
    <p class="rc-h">${out.length} file${out.length === 1 ? '' : 's'} for ${esc(t.name)}</p>
    ${fileTabs}
    ${f ? `<div class="res-file"><p class="save save-line">Save as <code>${esc(f.path)}</code>${f.helper ? ' <small>(optional)</small>' : ''}</p></div><pre class="out"><code id="rc-out"></code></pre>` : '<p class="meta">Nothing to write.</p>'}
    <div class="res-actions">
      ${f ? `<button type="button" class="btn btn-primary" data-act="copy" data-label="Copy this file">Copy this file</button>` : ''}
      ${out.length ? `<button type="button" class="btn btn-ghost" data-act="zip" data-label="Download ${out.length > 1 ? `all ${out.length} files` : 'it'} (.zip)">Download ${out.length > 1 ? `all ${out.length} files` : 'it'} (.zip)</button>` : ''}
    </div>
    <p class="also">Paths are from your project's top folder. Unzip there and the files land in the right places.</p>
    ${allNotes.length ? `<div class="callout meh"><strong>What changed in the move</strong><ul>${allNotes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>` : `<div class="callout good"><strong>✅ Nothing lost</strong> <small>every rule kept its type</small></div>`}`;
  if (f) $('#rc-out').textContent = f.text;
};

// ---------------------------------------------------------------- events
let t;
input.addEventListener('input', () => {
  clearTimeout(t);
  t = setTimeout(render, 120);
});
nameIn.addEventListener('input', render);
const loadExample = () => {
  state.files = EXAMPLE.map((f) => ({ ...f }));
  input.value = '';
  nameIn.value = '';
  state.open = 0;
  render();
};
$('#rc-ex').addEventListener('click', loadExample);
listEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-rm]');
  if (!b) return;
  if (b.dataset.rm === 'all') state.files = [];
  else state.files.splice(+b.dataset.rm, 1);
  render();
});
res.addEventListener('click', (e) => {
  const b = e.target.closest('[data-to], [data-open], [data-act], [data-ex]');
  if (!b) return;
  if (b.dataset.ex !== undefined) return loadExample();
  if (b.dataset.to) {
    state.to = b.dataset.to;
    state.open = 0;
    history.replaceState(null, '', `?to=${state.to}${location.hash}`);
    return render();
  }
  if (b.dataset.open) {
    state.open = +b.dataset.open;
    return render();
  }
  if (b.dataset.act === 'copy') copyText(b, state.out[state.open].text);
  if (b.dataset.act === 'zip') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([makeZip(state.out)], { type: 'application/zip' }));
    a.download = `${state.toNow}-rules.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
});

// ---------------------------------------------------------------- files and folders
const RULE_FILE = /(^|\/)(?:\.cursor\/rules\/.+\.(?:mdc|md)|\.cursorrules|\.windsurfrules|(?:\.windsurf|\.devin)\/rules\/.+\.md|\.claude\/rules\/.+\.md|\.claude\/skills\/[^/]+\/SKILL\.md|\.claude\/CLAUDE\.md|CLAUDE\.md|AGENTS\.md|GEMINI\.md|\.github\/copilot-instructions\.md|\.github\/instructions\/.+\.instructions\.md)$/;
const SKIP = /(^|\/)(?:node_modules|\.git|\.venv|venv|dist|build|\.next|vendor)(\/|$)/;
const addFiles = async (items) => {
  const roots = new Set(items.map((x) => x.path.split('/')[0]));
  const strip = roots.size === 1 && items.length > 1 && items.every((x) => x.path.includes('/')) && !/^\./.test([...roots][0]);
  let added = 0;
  for (const x of items) {
    const path = strip ? x.path.split('/').slice(1).join('/') : x.path;
    if (SKIP.test(path) || x.file.size > 512 * 1024) continue;
    // a single file dropped on its own is always taken; from a folder, only rule files
    if (items.length > 1 && !RULE_FILE.test(path)) continue;
    const text = await x.file.text();
    const i = state.files.findIndex((f) => f.path === path);
    if (i >= 0) state.files[i] = { path, text };
    else state.files.push({ path, text });
    added++;
  }
  state.open = 0;
  render();
  if (!added) res.insertAdjacentHTML('afterbegin', `<div class="callout meh"><strong>No rule files in there</strong><p class="callout-p">Looked for .cursor/rules, CLAUDE.md, AGENTS.md, .claude/rules, .github/instructions and .windsurf/rules.</p></div>`);
};
const walk = async (entry, prefix, out) => {
  const p = prefix ? `${prefix}/${entry.name}` : entry.name;
  if (entry.isFile) {
    const file = await new Promise((ok, no) => entry.file(ok, no)).catch(() => null);
    if (file) out.push({ path: p, file });
  } else if (entry.isDirectory && !SKIP.test(p + '/')) {
    const reader = entry.createReader();
    for (;;) {
      const batch = await new Promise((ok, no) => reader.readEntries(ok, no)).catch(() => []);
      if (!batch.length) break;
      for (const e of batch) await walk(e, p, out);
    }
  }
  return out;
};
const pick = $('#rc-pick');
$('#rc-folder').addEventListener('click', () => pick.click());
pick.addEventListener('change', () => {
  const items = [...pick.files].map((f) => ({ path: f.webkitRelativePath || f.name, file: f }));
  pick.value = '';
  addFiles(items);
});
const drop = $('#rc-drop');
for (const ev of ['dragenter', 'dragover']) drop.addEventListener(ev, (e) => (e.preventDefault(), drop.classList.add('over')));
for (const ev of ['dragleave', 'drop']) drop.addEventListener(ev, () => drop.classList.remove('over'));
drop.addEventListener('drop', async (e) => {
  e.preventDefault();
  const entries = [...(e.dataTransfer?.items || [])].map((i) => i.webkitGetAsEntry?.()).filter(Boolean);
  if (entries.length) {
    const out = [];
    for (const en of entries) await walk(en, '', out);
    return addFiles(out);
  }
  addFiles([...(e.dataTransfer?.files || [])].map((f) => ({ path: f.name, file: f })));
});

render();
