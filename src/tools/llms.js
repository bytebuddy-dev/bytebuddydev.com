// llms.txt generator & checker (bytebuddydev.com/tools/llms-txt-generator/). Runs fully in the browser.
// Create: paste a sitemap.xml or URLs, or drop a built site / docs folder → an llms.txt grouped into sections.
// Check: paste an llms.txt → problems against the spec (v2.1), with line numbers.
import { parseSource, group, emit, emitFull, check, readMarkdown, commonTitleSuffix, stripSuffix, fileToUrl, estimateTokens, EXAMPLE_SITEMAP, SPEC_VERSION } from './llms-txt.js';
import { escapeHtml as esc } from './skill-rules.js';
import { copyText, download, setupTabs, statusCallout } from './ui.js';

const $ = (s) => document.querySelector(s);
const showTab = setupTabs({ 't-check': 'check' });
if (location.hash === '#check') showTab('t-check');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const bugsy = (text, mood) => dispatchEvent(new CustomEvent('bugsy:say', { detail: { text, mood } }));

// ---------------------------------------------------------------- tab 1: create
const input = $('#lt-in');
const nameIn = $('#lt-name');
const sumIn = $('#lt-sum');
const baseIn = $('#lt-base');
const detailsIn = $('#lt-details');
const res = $('#lt-result');
const listEl = $('#lt-files');
const opt = (n) => $(`#lt-opts [name="${n}"]`);
// pages from a dropped folder: { url, title, note, md? } plus the markdown bodies for llms-full.txt
const state = { folder: null, off: new Set(), guessedName: '' };

const pagesNow = () => {
  if (state.folder) {
    const base = baseIn.value.trim();
    return { pages: state.folder.pages.map((p) => ({ ...p, url: p.canonical || fileToUrl(p.path, base || 'https://example.com') })), sitemaps: [] };
  }
  return parseSource(input.value);
};

const render = () => {
  const src = pagesNow();
  if (!src.pages.length) {
    if (src.sitemaps.length) {
      res.innerHTML = `<div class="callout meh"><strong>That's a sitemap index</strong><p class="callout-p">It lists other sitemaps instead of pages. Open the one with your pages, copy it, and paste it here:</p><ul>${src.sitemaps.slice(0, 12).map((u) => `<li><a href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(u)}</a></li>`).join('')}</ul></div>`;
      return;
    }
    res.innerHTML = input.value.trim()
      ? `<div class="callout meh"><strong>No page URLs found</strong><p class="callout-p">Paste a sitemap.xml, or one full URL per line (https://…). A title after the URL is optional.</p></div>`
      : `<div class="res-empty"><span>📄</span><p>Paste your <code>sitemap.xml</code> or a list of URLs, drop your site's folder, or <button type="button" class="link-btn" data-ex>load an example</button>.</p></div>`;
    return;
  }
  const g = group(src.pages, { skipBoring: opt('boring').checked, base: baseIn.value.trim() });
  if (opt('legal').checked) g.sections = g.sections.filter((s) => s.name !== 'Legal');
  const sections = g.sections.filter((s) => !state.off.has(s.name));
  let host = '';
  try {
    host = new URL(g.origin).hostname.replace(/^www\./, '');
  } catch {}
  const name = nameIn.value.trim() || state.guessedName || host || 'My site';
  nameIn.placeholder = state.guessedName || host || 'Acme Docs';
  const text = emit({ name, summary: sumIn.value, details: detailsIn.value, sections, links: $('#lt-opts [name="links"]:checked').value, md: opt('md').checked });
  const { results } = check(text);
  const count = sections.reduce((a, s) => a + s.pages.length, 0);
  const skipped = Object.entries(g.skipped);
  const skippedN = skipped.reduce((a, [, n]) => a + n, 0);
  const docs = state.folder?.docs || [];
  const full = docs.length ? emitFull({ name, summary: sumIn.value, docs: docs.map((d) => ({ ...d, url: fileToUrl(d.path, baseIn.value.trim() || 'https://example.com') })) }) : '';
  state.text = text;
  state.full = full;
  const secChips = g.sections
    .map((s) => `<label class="lt-sec${state.off.has(s.name) ? '' : ' on'}"><input type="checkbox" data-sec="${esc(s.name)}"${state.off.has(s.name) ? '' : ' checked'}> ${esc(s.name)} <small>${s.pages.length}</small></label>`)
    .join('');
  const noSummary = !sumIn.value.trim();
  const folderNoBase = state.folder && !baseIn.value.trim() && state.folder.pages.some((p) => !p.canonical);
  res.innerHTML = `
    <p class="lt-stats"><strong>${plural(count, 'link')}</strong> in ${plural(sections.length, 'section')} · about ${estimateTokens(text).toLocaleString('en-US')} tokens${skippedN ? ` · <span title="${esc(skipped.map(([w, n]) => `${n} ${w}`).join(', '))}">left out ${skippedN} (${esc(skipped.map(([w]) => w).join(', '))})</span>` : ''}</p>
    <div class="lt-secs" role="group" aria-label="Sections to include">${secChips}</div>
    ${folderNoBase ? `<div class="callout meh"><strong>Add your site address</strong><p class="callout-p">The links below use example.com. Type your site's address on the left (e.g. https://docs.mysite.com) and they update.</p></div>` : ''}
    ${noSummary ? `<p class="lt-nudge">💡 Add a one-line summary on the left. It's the first thing an agent reads.</p>` : ''}
    <div class="res-file"><p class="save save-line">Save as <code>llms.txt</code> at the top of your site <small>so it opens at ${esc((g.origin || 'https://yoursite.com') + '/llms.txt')}</small></p></div>
    <pre class="out"><code id="lt-out"></code></pre>
    <div class="res-actions">
      <button type="button" class="btn btn-primary" data-act="copy" data-label="Copy llms.txt">Copy llms.txt</button>
      <button type="button" class="btn btn-ghost" data-act="dl" data-label="Download">Download</button>
      ${full ? `<button type="button" class="btn btn-ghost" data-act="full" data-label="llms-full.txt (${Math.max(1, Math.round(full.length / 1024))} KB)">llms-full.txt (${Math.max(1, Math.round(full.length / 1024))} KB)</button>` : ''}
    </div>
    ${statusCallout(results, `Follows the llms.txt spec (${SPEC_VERSION})`)}
    <p class="also">Titles come from your ${state.folder ? 'pages' : 'URLs'}${state.folder ? '' : ': put a title after a URL (<code>https://… Getting started</code>) to set your own'}. Add a short note after each link in your editor; it helps agents pick the right page.</p>`;
  $('#lt-out').textContent = text;
};

let t;
for (const el of [input, nameIn, sumIn, baseIn, detailsIn])
  el.addEventListener('input', () => {
    if (el === input && input.value.trim()) clearFolder(false);
    clearTimeout(t);
    t = setTimeout(render, 120);
  });
$('#lt-opts').addEventListener('change', render);
const loadExample = () => {
  clearFolder(false);
  input.value = EXAMPLE_SITEMAP;
  nameIn.value = 'Acme Queue';
  sumIn.value = 'A hosted job queue for Node.js apps: push jobs from your code, we run them with retries and schedules.';
  baseIn.value = '';
  state.off.clear();
  render();
};
$('#lt-ex').addEventListener('click', loadExample);
res.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act], [data-ex]');
  if (!b) return;
  if (b.dataset.ex !== undefined) return loadExample();
  if (b.dataset.act === 'copy') copyText(b, state.text);
  if (b.dataset.act === 'dl') download('llms.txt', state.text);
  if (b.dataset.act === 'full') download('llms-full.txt', state.full);
});
res.addEventListener('change', (e) => {
  const c = e.target.closest('[data-sec]');
  if (!c) return;
  if (c.checked) state.off.delete(c.dataset.sec);
  else state.off.add(c.dataset.sec);
  render();
});

// ---------------------------------------------------------------- create: from a folder
const SKIP = /(^|\/)(?:node_modules|\.git|\.github|\.venv|vendor|assets|static|_next|\.next|\.vitepress\/cache|\.docusaurus|images?|img|fonts?|css|js)(\/|$)/i;
const PAGE = /\.(?:html?|mdx?)$/i;
const clearFolder = (doRender = true) => {
  if (!state.folder) return;
  state.folder = null;
  state.guessedName = '';
  listEl.hidden = true;
  listEl.innerHTML = '';
  if (doRender) render();
};
listEl.addEventListener('click', (e) => e.target.closest('[data-clear]') && clearFolder());

const readFolder = async (items) => {
  const roots = new Set(items.map((x) => x.path.split('/')[0]));
  const strip = roots.size === 1 && items.length > 1 && items.every((x) => x.path.includes('/'));
  const html = [];
  const docs = [];
  let skipped = 0;
  for (const x of items) {
    const path = strip ? x.path.split('/').slice(1).join('/') : x.path;
    if (!PAGE.test(path) || SKIP.test(path) || x.file.size > 2 * 1024 * 1024 || /(^|\/)(?:404|500)\.html?$/i.test(path)) continue;
    const text = await x.file.text();
    if (/\.html?$/i.test(path)) {
      const d = new DOMParser().parseFromString(text, 'text/html');
      const meta = (n) => d.querySelector(`meta[name="${n}"], meta[property="${n}"]`)?.getAttribute('content')?.trim() || '';
      if (/noindex/i.test(meta('robots')) || d.querySelector('meta[http-equiv="refresh" i]')) {
        skipped++;
        continue;
      }
      html.push({ path, title: (d.querySelector('title')?.textContent || d.querySelector('h1')?.textContent || '').trim(), note: meta('description') || meta('og:description'), canonical: d.querySelector('link[rel="canonical"]')?.getAttribute('href') || '', site: meta('og:site_name') });
    } else {
      const m = readMarkdown(text);
      if (m.draft) {
        skipped++;
        continue;
      }
      docs.push({ path, title: m.title || path.split('/').pop().replace(/\.mdx?$/i, ''), note: m.note, body: m.body });
    }
  }
  // HTML titles usually end in " | Site name": use that as the name and strip it from every title
  const suffix = commonTitleSuffix(html.map((h) => h.title));
  const siteName = html.find((h) => h.site)?.site || suffix;
  for (const h of html) h.title = stripSuffix(h.title, suffix || siteName);
  const absCanon = html.filter((h) => /^https?:\/\//i.test(h.canonical));
  if (absCanon.length && !baseIn.value.trim()) {
    try {
      baseIn.value = new URL(absCanon[0].canonical).origin;
    } catch {}
  }
  for (const h of html) if (!/^https?:\/\//i.test(h.canonical)) h.canonical = '';
  const pages = [...html, ...docs.map(({ path, title, note }) => ({ path, title, note }))];
  if (!pages.length) {
    res.innerHTML = `<div class="callout meh"><strong>No pages in there</strong><p class="callout-p">Drop the folder with your built site (the .html files, e.g. dist, build, public or docs) or your Markdown docs (.md, .mdx).</p></div>`;
    return;
  }
  input.value = '';
  state.folder = { pages, docs };
  state.guessedName = siteName;
  state.off.clear();
  const kinds = [html.length && plural(html.length, 'HTML page'), docs.length && plural(docs.length, 'Markdown file')].filter(Boolean).join(' and ');
  listEl.innerHTML = `<li><span>📁 ${kinds}${skipped ? ` <small>(${skipped} drafts or redirects left out)</small>` : ''}</span><button type="button" class="link-btn" data-clear>Clear</button></li>`;
  listEl.hidden = false;
  render();
  bugsy(`${plural(pages.length, 'page')}! I sorted them into sections for you.`, 'laughing');
};
const walk = async (entry, prefix, out) => {
  const p = prefix ? `${prefix}/${entry.name}` : entry.name;
  if (entry.isFile) {
    const file = await new Promise((ok, no) => entry.file(ok, no)).catch(() => null);
    if (file) out.push({ path: p, file });
  } else if (entry.isDirectory && !/(^|\/)(?:node_modules|\.git)$/.test(p)) {
    const reader = entry.createReader();
    for (;;) {
      const batch = await new Promise((ok, no) => reader.readEntries(ok, no)).catch(() => []);
      if (!batch.length) break;
      for (const e of batch) await walk(e, p, out);
    }
  }
  return out;
};
const pick = $('#lt-pick');
$('#lt-folder').addEventListener('click', () => pick.click());
pick.addEventListener('change', () => {
  const items = [...pick.files].map((f) => ({ path: f.webkitRelativePath || f.name, file: f }));
  pick.value = '';
  readFolder(items);
});
const drop = $('#lt-drop');
for (const ev of ['dragenter', 'dragover']) drop.addEventListener(ev, (e) => (e.preventDefault(), drop.classList.add('over')));
for (const ev of ['dragleave', 'drop']) drop.addEventListener(ev, () => drop.classList.remove('over'));
drop.addEventListener('drop', async (e) => {
  e.preventDefault();
  const entries = [...(e.dataTransfer?.items || [])].map((i) => i.webkitGetAsEntry?.()).filter(Boolean);
  if (entries.length) {
    const out = [];
    for (const en of entries) await walk(en, '', out);
    return readFolder(out);
  }
  readFolder([...(e.dataTransfer?.files || [])].map((f) => ({ path: f.name, file: f })));
});
// a sitemap.xml dropped on the paste box
input.addEventListener('dragover', (e) => e.preventDefault());
input.addEventListener('drop', async (e) => {
  const f = e.dataTransfer?.files?.[0];
  if (!f) return;
  e.preventDefault();
  input.value = await f.text();
  clearFolder(false);
  render();
});

// ---------------------------------------------------------------- tab 2: check
const cIn = $('#lc-in');
const cRes = $('#lc-result');
const BROKEN = `## Acme Queue docs

A hosted job queue for Node.js apps.

## Docs
- [Quickstart](/docs/quickstart)
- [Install](https://acme-queue.example/docs/install) How to install the SDK
- https://acme-queue.example/docs/configuration

### Advanced
- [Retries](https://acme-queue.example/docs/retries)

## Optional
- [Blog](http://acme-queue.example/blog/)
- [Blog](http://acme-queue.example/blog/)
`;
let lastBad = null;
const renderCheck = () => {
  const v = cIn.value;
  if (!v.trim()) {
    cRes.innerHTML = `<div class="res-empty"><span>🔍</span><p>Paste an <code>llms.txt</code> to check it against the spec, or <button type="button" class="link-btn" data-cex>try a broken one</button>.</p></div>`;
    return;
  }
  const { results, outline, tokens } = check(v);
  const tips = results.filter((r) => r.level === 'info');
  const total = outline.sections.reduce((a, s) => a + s.links, 0);
  const bad = results.some((r) => r.level === 'error');
  cRes.innerHTML = `
    ${statusCallout(results, `Valid llms.txt (spec ${SPEC_VERSION})`)}
    ${tips.map((r) => `<p class="lt-nudge">💡 ${esc(r.text)}</p>`).join('')}
    <div class="rc-found lt-outline">
      <p class="rc-h">What an agent sees</p>
      <p class="lt-o-title">${outline.title ? esc(outline.title) : '<em>No title</em>'}</p>
      ${outline.summary ? `<p class="lt-o-sum">${esc(outline.summary)}</p>` : ''}
      ${outline.base ? `<p class="lt-o-sum">Base URL: <code>${esc(outline.base)}</code></p>` : ''}
      ${outline.sections.length ? `<ul>${outline.sections.map((s) => `<li><strong>${esc(s.name)}</strong><span class="sc ${s.links ? 'always' : 'manual'}">${plural(s.links, 'link')}</span></li>`).join('')}</ul>` : ''}
      <p class="lt-o-sum">${plural(total, 'link')} · about ${tokens.toLocaleString('en-US')} tokens</p>
    </div>`;
  if (lastBad !== null && lastBad && !bad) bugsy('Clean! Agents can read that now.', 'laughing');
  lastBad = bad;
};
let ct;
cIn.addEventListener('input', () => {
  clearTimeout(ct);
  ct = setTimeout(renderCheck, 150);
});
const loadBroken = () => {
  cIn.value = BROKEN;
  renderCheck();
};
$('#lc-ex').addEventListener('click', loadBroken);
cRes.addEventListener('click', (e) => e.target.closest('[data-cex]') && loadBroken());
cIn.addEventListener('dragover', (e) => e.preventDefault());
cIn.addEventListener('drop', async (e) => {
  const f = e.dataTransfer?.files?.[0];
  if (!f) return;
  e.preventDefault();
  cIn.value = await f.text();
  renderCheck();
});

render();
renderCheck();
