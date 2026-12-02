// Secret leak checker (bytebuddydev.com/tools/secret-leak-checker/). Everything runs in this page:
// pasted text and picked files are read here and never sent anywhere.
// Tabs: Paste code · Scan a folder · Check .gitignore.
import { REVOKE, RULES, scanText, redact, envExample, looksLikeEnv } from './secret-rules.js';
import { parseGitignore, isIgnored, checkGitignore } from './gitignore.js';
import { escapeHtml as esc } from './skill-rules.js';
import { copyText, download, setupTabs } from './ui.js';

const $ = (s) => document.querySelector(s);
const showTab = setupTabs({ 't-folder': 'folder', 't-gi': 'gitignore' });
if (location.hash === '#folder') showTab('t-folder');
if (location.hash === '#gitignore') showTab('t-gi');

let lastSay = 0;
const bugsy = (text, mood) => {
  if (performance.now() - lastSay < 2500) return;
  lastSay = performance.now();
  dispatchEvent(new CustomEvent('bugsy:say', { detail: { text, mood } }));
};
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// fake keys for the example, made here so the repo never holds anything key-shaped
const rnd = (n, abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => abc[x % abc.length]).join('');
const example = () =>
  [
    '// server.js',
    "import OpenAI from 'openai';",
    '',
    `const openai = new OpenAI({ apiKey: '${'sk-' + 'proj-'}${rnd(48)}' });`,
    `const db = 'postgres://admin:${rnd(14)}@db.example.com:5432/app';`,
    'const port = process.env.PORT || 3000;',
    '',
    '# .env',
    `GITHUB_TOKEN=${'gh' + 'p_'}${rnd(36)}`,
    `VITE_STRIPE_SECRET=${'sk' + '_live_'}${rnd(32)}`,
    'OPENAI_API_KEY=your_api_key_here',
    'DEBUG=true',
  ].join('\n');

// ---------------------------------------------------------------- shared: one finding
const revokeHtml = (f) => {
  const [who, url, how] = REVOKE[f.rv] || REVOKE.generic;
  if (url) return `<a href="${url}" target="_blank" rel="noopener">Revoke it at ${esc(who)} ↗</a>`;
  return esc(how);
};
const findingHtml = (f, withLine = true) =>
  `<li class="leak ${f.level}">
    <div class="leak-top">${withLine ? `<span class="ln">Line ${f.line}</span>` : ''}<strong>${esc(f.what[0].toUpperCase() + f.what.slice(1))}</strong>${f.level === 'medium' ? '<span class="lv">Check</span>' : ''}</div>
    <code class="peek">${f.name ? `${esc(f.name)} = ` : ''}${esc(f.masked)}</code>
    ${f.frontend ? `<p class="warn">⚠️ <code>${esc(f.frontend)}</code> is built into your frontend, so every visitor can read it. Secret keys belong on a server.</p>` : ''}
    ${f.note ? `<p>${esc(f.note)}</p>` : ''}
    <p class="fix">${revokeHtml(f)}</p>
  </li>`;

// ---------------------------------------------------------------- tab 1: paste
const input = $('#sc-in');
const res = $('#sc-result');
let shown = { found: [], text: '' };
let hadLeaks = null;
const scanPaste = (fromUser) => {
  const text = input.value;
  if (!text.trim()) {
    res.innerHTML = `<div class="res-empty"><span>🔍</span><p>Paste code, a <code>.env</code> or a config file on the left. It's checked right here, in your browser.</p></div>`;
    hadLeaks = null;
    return;
  }
  const found = scanText(text);
  shown = { found, text };
  const high = found.filter((f) => f.level === 'high').length;
  const isEnv = looksLikeEnv(text);
  const lines = text.split(/\r?\n/).length;
  const head = found.length
    ? `<div class="leak-verdict bad"><span class="big">😱</span><div><strong>${plural(found.length, 'secret')} would leak</strong><p>${high ? `Commit this and ${high === 1 ? 'it\'s' : 'they\'re'} in your Git history for good. Bots scan public GitHub for keys like ${high === 1 ? 'this' : 'these'} all day.` : 'Nothing critical, but check these before you commit.'}</p></div></div>`
    : `<div class="leak-verdict good"><span class="big">✅</span><div><strong>No secrets found</strong><p>Checked ${plural(lines, 'line')} for ${RULES.length + 2} kinds of keys, tokens and passwords.${isEnv ? ' It\'s still a .env file, though: keep it out of git.' : ''}</p></div></div>`;
  const steps = found.length
    ? `<div class="callout meh"><strong>Fix it in this order</strong><ol class="steps">
        <li><strong>Revoke and replace</strong> each key (links above). Already pushed? This is the step that matters: deleting the file doesn't remove it from history.</li>
        <li><strong>Read keys from environment variables</strong>, e.g. <code>process.env.OPENAI_API_KEY</code>, and keep the values in a <code>.env</code> file.</li>
        <li><strong>Keep <code>.env</code> out of git:</strong> add it to <code>.gitignore</code>. <button type="button" class="link-btn" data-go="t-gi">Check your .gitignore</button></li>
      </ol></div>`
    : '';
  const safe = found.length
    ? `<details><summary>Safe-to-share copy <small>secrets replaced, for an issue or an AI chat</small></summary><pre class="out cli"><code id="sc-safe"></code></pre><div class="btns"><button type="button" class="btn btn-ghost" data-act="copy-safe" data-label="Copy safe copy">Copy safe copy</button></div></details>`
    : '';
  const ex = isEnv
    ? `<details${found.length ? '' : ' open'}><summary>Your <code>.env.example</code> <small>names only: this one you commit</small></summary><pre class="out cli"><code id="sc-ex"></code></pre><div class="btns"><button type="button" class="btn btn-ghost" data-act="copy-ex" data-label="Copy">Copy</button><button type="button" class="btn btn-ghost" data-act="dl-ex" data-label="Download">Download</button></div></details>`
    : '';
  res.innerHTML = `${head}${found.length ? `<ul class="leaks">${found.map((f) => findingHtml(f)).join('')}</ul>` : ''}${steps}${safe || ex ? `<div class="more">${safe}${ex}</div>` : ''}`;
  if (safe) $('#sc-safe').textContent = redact(text, found);
  if (ex) $('#sc-ex').textContent = envExample(text, found);
  const leaks = found.length > 0;
  if (fromUser && leaks !== hadLeaks) bugsy(leaks ? (found.length > 2 ? `${found.length} keys?! Bots would love this 😱` : 'Yikes, that looks like a real key! 😱') : 'Clean! Ship it 🚀', leaks ? 'shocked' : 'laughing');
  hadLeaks = leaks;
};
let t;
input.addEventListener('input', () => {
  clearTimeout(t);
  t = setTimeout(() => scanPaste(true), 120);
});
$('#sc-ex-btn').addEventListener('click', () => {
  input.value = example();
  scanPaste(true);
  input.focus();
});
res.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act], [data-go]');
  if (!b) return;
  if (b.dataset.go) return showTab(b.dataset.go, true);
  if (b.dataset.act === 'copy-safe') copyText(b, redact(shown.text, shown.found));
  if (b.dataset.act === 'copy-ex') copyText(b, envExample(shown.text, shown.found));
  if (b.dataset.act === 'dl-ex') download('.env.example', envExample(shown.text, shown.found));
});
// drop a file onto the box: read it in
input.addEventListener('dragover', (e) => e.preventDefault());
input.addEventListener('drop', async (e) => {
  const files = [...(e.dataTransfer?.files || [])];
  if (!files.length) return;
  e.preventDefault();
  input.value = (await Promise.all(files.slice(0, 20).map(async (f) => (files.length > 1 ? `# ${f.name}\n` : '') + (await f.text())))).join('\n\n');
  scanPaste(true);
});
scanPaste(false);

// ---------------------------------------------------------------- tab 2: folder
const SKIP_DIRS = /(^|\/)(?:\.git|node_modules|\.venv|venv|__pycache__|\.next\/cache|\.turbo|\.gradle|\.idea|Pods|vendor\/bundle|\.terraform)(\/|$)/;
const BINARY = /\.(?:png|jpe?g|gif|webp|avif|ico|bmp|tiff?|psd|mp[34]|m4a|wav|ogg|flac|mov|avi|mkv|webm|woff2?|ttf|otf|eot|zip|gz|tgz|bz2|xz|7z|rar|jar|war|class|exe|dll|so|dylib|bin|o|a|pdf|docx?|xlsx?|pptx?|sqlite3?|db|lock|wasm|pyc|map)$/i;
const SECRET_FILE = /(?:^|\/)(?:\.env(?:\.(?!example$|sample$|template$|dist$)[\w.-]+)?|[^/]+\.(?:pem|key|p12|pfx)|id_(?:rsa|ed25519|ecdsa)|credentials\.json|service-account[^/]*\.json|[^/]+\.tfstate|\.npmrc|\.pypirc)$/i;
const MAX_FILES = 6000;
const MAX_SIZE = 2 * 1024 * 1024;

const fres = $('#fd-result');
const drop = $('#fd-drop');
const pick = $('#fd-pick');

// read a dropped folder through the entries API (files dropped plainly have no folder path)
const walk = async (entry, prefix, out) => {
  if (out.length > MAX_FILES * 2) return;
  const p = prefix ? `${prefix}/${entry.name}` : entry.name;
  if (entry.isFile) {
    const file = await new Promise((ok, no) => entry.file(ok, no)).catch(() => null);
    if (file) out.push({ path: p, file });
  } else if (entry.isDirectory) {
    if (SKIP_DIRS.test(p + '/')) return out.push({ path: p + '/', skippedDir: true });
    const reader = entry.createReader();
    for (;;) {
      const batch = await new Promise((ok, no) => reader.readEntries(ok, no)).catch(() => []);
      if (!batch.length) break;
      for (const e of batch) await walk(e, p, out);
    }
  }
  return out;
};

const scanFiles = async (items) => {
  // strip the picked folder's own name, so paths are relative to the repo root
  const roots = new Set(items.map((x) => x.path.split('/')[0]));
  const strip = roots.size === 1 && items.every((x) => x.path.includes('/'));
  const all = items.map((x) => ({ ...x, path: strip ? x.path.split('/').slice(1).join('/') : x.path })).filter((x) => x.path);
  const skippedDirs = new Set(all.filter((x) => x.skippedDir || SKIP_DIRS.test(x.path)).map((x) => (x.path.match(SKIP_DIRS)?.[0] || x.path).replace(/^\/|\/$/g, '')));
  const files = all.filter((x) => !x.skippedDir && !SKIP_DIRS.test(x.path));
  fres.innerHTML = `<div class="res-empty"><span class="spin">🔍</span><p>Reading ${plural(files.length, 'file')}…</p></div>`;
  // .gitignore files first: outermost wins first, deeper ones later
  const giFiles = files.filter((x) => /(^|\/)\.gitignore$/.test(x.path)).sort((a, b) => a.path.split('/').length - b.path.split('/').length);
  const rules = [];
  for (const g of giFiles) rules.push(...parseGitignore(await g.file.text(), g.path.split('/').slice(0, -1).join('/')));
  let skipped = 0;
  const hits = [];
  const secretFiles = [];
  let scanned = 0;
  for (const x of files.slice(0, MAX_FILES)) {
    const ig = isIgnored(x.path, rules);
    if (SECRET_FILE.test(x.path)) secretFiles.push({ path: x.path, ig });
    if (BINARY.test(x.path) || x.file.size > MAX_SIZE) {
      skipped++;
      continue;
    }
    const text = await x.file.text();
    if (text.includes('\u0000')) {
      skipped++;
      continue;
    }
    scanned++;
    const found = scanText(text, x.path);
    if (found.length) hits.push({ path: x.path, ig, found });
  }
  if (files.length > MAX_FILES) skipped += files.length - MAX_FILES;
  renderFolder({ hits, secretFiles, scanned, skipped, skippedDirs: [...skippedDirs], hasGi: giFiles.length > 0, rules });
};

const igBadge = (ig) =>
  ig.ignored
    ? `<span class="badge ok" title="${ig.by ? esc(`.gitignore${ig.by.base ? ` in ${ig.by.base}/` : ''}, line ${ig.by.line}: ${ig.by.raw.trim()}`) : ''}">Ignored by .gitignore</span>`
    : '<span class="badge bad">Would be committed</span>';

const renderFolder = ({ hits, secretFiles, scanned, skipped, skippedDirs, hasGi }) => {
  const exposed = hits.filter((h) => !h.ig.ignored);
  const exposedCount = exposed.reduce((a, h) => a + h.found.length, 0);
  const localCount = hits.reduce((a, h) => a + h.found.length, 0) - exposedCount;
  const unignored = secretFiles.filter((s) => !s.ig.ignored && !hits.some((h) => h.path === s.path));
  const bad = exposedCount > 0;
  const head = bad
    ? `<div class="leak-verdict bad"><span class="big">😱</span><div><strong>${plural(exposedCount, 'secret')} would be committed</strong><p>In ${plural(exposed.length, 'file')} that your .gitignore doesn't cover.${localCount ? ` ${localCount} more ${localCount === 1 ? 'sits' : 'sit'} in ignored files, which is fine.` : ''}</p></div></div>`
    : `<div class="leak-verdict good"><span class="big">✅</span><div><strong>Nothing would leak</strong><p>${localCount ? `${plural(localCount, 'secret')} found, all in files your .gitignore keeps out of git.` : 'No keys, tokens or passwords found.'}</p></div></div>`;
  const meta = `<p class="scan-meta">Scanned ${plural(scanned, 'file')}${skipped ? `, skipped ${skipped} (images, archives, big files)` : ''}${skippedDirs.length ? `. Not opened: ${skippedDirs.map((d) => `<code>${esc(d)}</code>`).join(', ')}` : ''}.</p>`;
  const warn = [];
  if (!hasGi) warn.push(`<div class="callout bad"><strong>❌ No .gitignore found</strong><p class="callout-p">Without one, <code>git add .</code> commits everything, .env included. <button type="button" class="link-btn" data-go="t-gi">Make one</button></p></div>`);
  if (unignored.length) warn.push(`<div class="callout meh"><strong>⚠️ ${plural(unignored.length, 'file')} that usually hold${unignored.length === 1 ? 's' : ''} secrets would be committed</strong><ul>${unignored.map((s) => `<li><code>${esc(s.path)}</code></li>`).join('')}</ul></div>`);
  const order = [...hits].sort((a, b) => a.ig.ignored - b.ig.ignored || a.path.localeCompare(b.path));
  const groups = order
    .map(
      (h) => `<details class="fgroup${h.ig.ignored ? '' : ' exposed'}"${h.ig.ignored ? '' : ' open'}><summary><code>${esc(h.path)}</code> ${igBadge(h.ig)} <small>${plural(h.found.length, 'secret')}</small></summary><ul class="leaks">${h.found.map((f) => findingHtml(f)).join('')}</ul></details>`,
    )
    .join('');
  const tracked = bad || unignored.length ? `<p class="scan-meta">Already committed one of these files? .gitignore doesn't untrack it: run <code>git rm --cached &lt;file&gt;</code>, commit, and revoke the keys that were in it.</p>` : '';
  fres.innerHTML = `${head}${meta}${warn.join('')}${groups ? `<div class="fgroups">${groups}</div>` : ''}${tracked}<button type="button" class="link-btn" id="fd-again">Scan another folder</button>`;
  bugsy(bad ? `${exposedCount === 1 ? 'A key' : `${exposedCount} keys`} would go to GitHub! 😱` : 'All clear, push away 🚀', bad ? 'shocked' : 'laughing');
};

const start = async (items) => {
  if (!items.length) return;
  try {
    await scanFiles(items);
  } catch (err) {
    fres.innerHTML = `<div class="callout bad"><strong>❌ Couldn't read those files</strong><p class="callout-p">${esc(err?.message || String(err))}</p></div>`;
  }
};
pick.addEventListener('change', () => {
  const items = [...pick.files].map((f) => ({ path: f.webkitRelativePath || f.name, file: f }));
  pick.value = '';
  start(items);
});
$('#fd-btn').addEventListener('click', () => pick.click());
for (const ev of ['dragenter', 'dragover']) drop.addEventListener(ev, (e) => (e.preventDefault(), drop.classList.add('over')));
for (const ev of ['dragleave', 'drop']) drop.addEventListener(ev, () => drop.classList.remove('over'));
drop.addEventListener('drop', async (e) => {
  e.preventDefault();
  const entries = [...(e.dataTransfer?.items || [])].map((i) => i.webkitGetAsEntry?.()).filter(Boolean);
  if (entries.length) {
    const out = [];
    for (const en of entries) await walk(en, '', out);
    return start(out);
  }
  start([...(e.dataTransfer?.files || [])].map((f) => ({ path: f.name, file: f })));
});
fres.addEventListener('click', (e) => {
  if (e.target.id === 'fd-again') pick.click();
  const go = e.target.closest('[data-go]');
  if (go) showTab(go.dataset.go, true);
});

// ---------------------------------------------------------------- tab 3: .gitignore
const gi = $('#gi-in');
const gres = $('#gi-result');
const GI_EXAMPLE = 'node_modules/\ndist/\n.DS_Store\n.env\n*.log\n';
const checkGi = () => {
  const res3 = checkGitignore(gi.value);
  const missing = res3.filter((r) => !r.ok);
  const add = missing.map((r) => r.pat);
  const block = add.length ? `# secrets: never commit these\n${add.join('\n')}\n` : '';
  const empty = !gi.value.trim();
  gres.innerHTML = `${
    empty
      ? `<div class="leak-verdict meh"><span class="big">📄</span><div><strong>No .gitignore yet? Start with these lines</strong><p>Save them as <code>.gitignore</code> in your repo's top folder, before your first commit.</p></div></div>
         <pre class="out cli"><code id="gi-add"></code></pre><div class="res-actions"><button type="button" class="btn btn-primary" data-act="copy-gi" data-label="Copy these lines">Copy these lines</button></div>`
      : missing.length
      ? `<div class="leak-verdict ${missing.some((m) => /^\.env/.test(m.pat)) ? 'bad' : 'meh'}"><span class="big">${missing.some((m) => /^\.env/.test(m.pat)) ? '😱' : '⚠️'}</span><div><strong>${plural(missing.length, 'gap')} in your .gitignore</strong><p>Add the lines below to the end of the file.</p></div></div>
         <pre class="out cli"><code id="gi-add"></code></pre><div class="res-actions"><button type="button" class="btn btn-primary" data-act="copy-gi" data-label="Copy these lines">Copy these lines</button></div>`
      : `<div class="leak-verdict good"><span class="big">✅</span><div><strong>Your .gitignore covers the usual secret files</strong><p>${res3.length} checks passed.</p></div></div>`
  }<ul class="gi-list">${res3.map((r) => `<li class="${r.ok ? 'ok' : 'miss'}"><span>${r.ok ? '✓' : '✗'}</span><code>${esc(r.pat)}</code><small>${esc(r.why)}</small></li>`).join('')}</ul>
  <p class="scan-meta">Already committed a file before ignoring it? Ignoring doesn't untrack it: run <code>git rm --cached &lt;file&gt;</code> and commit.</p>`;
  if (block) $('#gi-add').textContent = block;
  gres.dataset.block = block;
};
gi.addEventListener('input', checkGi);
$('#gi-ex-btn').addEventListener('click', () => {
  gi.value = GI_EXAMPLE;
  checkGi();
});
gres.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act="copy-gi"]');
  if (b) copyText(b, gres.dataset.block);
});
checkGi();
