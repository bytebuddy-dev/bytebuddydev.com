// "Was this image made by AI?" checker (bytebuddydev.com/tools/ai-image-checker/).
// Reads the file's metadata in the browser. Nothing is uploaded.
import { scanImage } from './ai-image-meta.js';
import { escapeHtml as esc } from './skill-rules.js';

const $ = (s) => document.querySelector(s);
const drop = $('#ai-drop');
const input = $('#ai-file');
const res = $('#ai-result');

const ICON = { ai: '🤖', part: '🎨', likely: '🔎', touch: '✨', cred: '🔏', none: '🤷', empty: '🫥' };
const STRENGTH = { strong: 'Strong sign', medium: 'Hint', info: 'Info' };
const MAX = 200 * 1024 * 1024;

const row = (k, v) => `<tr><th scope="row">${esc(k)}</th><td>${esc(String(v))}</td></tr>`;
const table = (title, obj) => {
  const rows = Object.entries(obj).filter(([, v]) => v !== '' && v != null && !(Array.isArray(v) && !v.length));
  if (!rows.length) return '';
  return `<details class="ai-raw"><summary>${esc(title)} <small>${rows.length}</small></summary><table class="kv">${rows.map(([k, v]) => row(k, Array.isArray(v) ? v.join(', ') : v)).join('')}</table></details>`;
};
const short = (s, n = 600) => (s.length > n ? s.slice(0, n) + `… (${s.length.toLocaleString()} characters)` : s);

function c2paBlock(c) {
  if (!c) return '';
  const a = c.active;
  const signer = a.signer ? [a.signer.subject.O, a.signer.subject.CN].filter(Boolean).join(' · ') : '';
  const issuer = a.signer ? [a.signer.issuer.O, a.signer.issuer.CN].filter(Boolean).join(' · ') : '';
  const acts = a.actions.map((x) => `<li><code>${esc(x.action || '?')}</code>${x.sourceType ? ` · ${esc(x.sourceType.label)}` : ''}${x.agent ? ` · ${esc(x.agent)}` : ''}${x.when ? ` · <small>${esc(x.when)}</small>` : ''}</li>`).join('');
  const ings = a.ingredients.length ? `<p class="hint">Made from ${a.ingredients.length} earlier file${a.ingredients.length > 1 ? 's' : ''}: ${a.ingredients.map((i) => esc(i.title || 'untitled')).join(', ')}.</p>` : '';
  return `<details class="ai-raw" open><summary>Content Credentials (C2PA) <small>${c.manifests.length} manifest${c.manifests.length > 1 ? 's' : ''}</small></summary>
<table class="kv">${a.generator ? row('Made with', a.generator) : ''}${signer ? row('Signed by', signer) : ''}${issuer ? row('Certificate from', issuer) : ''}${a.title ? row('Title', a.title) : ''}</table>
${acts ? `<p class="ai-sub">Recorded steps</p><ul class="ai-acts">${acts}</ul>` : ''}${ings}
<p class="hint">We read the credentials but don't check the signature. To verify it, open the image in <a href="https://contentcredentials.org/verify" rel="noopener">contentcredentials.org/verify</a>.</p></details>`;
}

function render(r, file, url) {
  const v = r.verdict;
  const sigs = r.signals.length
    ? `<ul class="ai-sigs">${r.signals.map((s) => `<li class="ai-${s.strength}"><span class="ai-str">${STRENGTH[s.strength]}</span><strong>${esc(s.title)}</strong><span>${esc(s.detail)}</span>${s.prompt ? `<blockquote>${esc(short(s.prompt, 400))}</blockquote>` : ''}</li>`).join('')}</ul>`
    : '';
  const text = Object.fromEntries(Object.entries(r.text).map(([k, val]) => [k, short(val)]));
  const xmp = Object.fromEntries(Object.entries(r.xmp).map(([k, val]) => [k, val.map((x) => short(x, 300))]));
  const next = ['ai', 'part'].includes(v.level)
    ? ''
    : `<div class="ai-next"><p class="ai-sub">Still not sure? Try these</p><ul>
<li><strong>Reverse image search</strong> (Google Lens, TinEye) to find where it first appeared, often with the original, labeled version.</li>
<li><strong>Ask Gemini:</strong> upload it to the Gemini app and ask "Was this made with Google AI?" It checks Google's invisible SynthID watermark, which no metadata tool can read.</li>
<li><strong>Look closely</strong> at hands, text, earrings, reflections and backgrounds. Then check the account that posted it.</li></ul></div>`;
  res.innerHTML = `<div class="ai-file">
  <img src="${url}" alt="The image you checked" class="ai-thumb">
  <div><p class="ai-name">${esc(file.name || 'Pasted image')}</p><p class="hint">${esc(r.format || 'Unknown format')}${r.width ? ` · ${r.width} × ${r.height}` : ''} · ${(file.size / 1024).toFixed(file.size < 1024 * 100 ? 1 : 0)} KB</p></div>
</div>
<div class="ai-verdict ai-v-${v.level}" role="status"><span class="ai-ic" aria-hidden="true">${ICON[v.level]}</span><div><strong>${esc(v.title)}</strong><p>${esc(v.text)}</p></div></div>
${sigs}
${c2paBlock(r.c2pa)}
${table('EXIF', r.exif)}${table('XMP', xmp)}${table('Text blocks', text)}
${r.format ? '' : '<p class="hint">We did not recognize this file type. JPEG, PNG, WebP, HEIC and AVIF work best.</p>'}
${next}
<div class="res-actions"><button type="button" class="btn btn-ghost" id="ai-again">Check another image</button></div>`;
  $('#ai-again').addEventListener('click', () => input.click());
}

let lastUrl = '';
async function check(file) {
  if (!file) return;
  if (file.size > MAX) {
    res.innerHTML = '<div class="res-empty"><span>📦</span><p>That file is over 200 MB. Try a smaller copy.</p></div>';
    return;
  }
  res.innerHTML = '<div class="res-empty"><span>🔍</span><p>Reading the file…</p></div>';
  if (lastUrl) URL.revokeObjectURL(lastUrl);
  lastUrl = URL.createObjectURL(file);
  try {
    const r = await scanImage(new Uint8Array(await file.arrayBuffer()));
    render(r, file, lastUrl);
  } catch (e) {
    res.innerHTML = `<div class="res-empty"><span>⚠️</span><p>We couldn't read that file (${esc(String(e.message || e))}).</p></div>`;
  }
  if (matchMedia('(max-width: 980px)').matches) res.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

input.addEventListener('change', () => check(input.files[0]));
for (const ev of ['dragenter', 'dragover']) drop.addEventListener(ev, (e) => (e.preventDefault(), drop.classList.add('over')));
for (const ev of ['dragleave', 'drop']) drop.addEventListener(ev, () => drop.classList.remove('over'));
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  const f = [...(e.dataTransfer?.files || [])][0];
  if (f) check(f);
});
document.addEventListener('paste', (e) => {
  const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
  if (f) (e.preventDefault(), check(f));
});
res.innerHTML = '<div class="res-empty"><span>🖼️</span><p>Drop an image on the left or paste one with Ctrl+V. Your result shows up here.</p></div>';
