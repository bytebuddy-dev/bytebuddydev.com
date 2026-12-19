// QR code generator UI (bytebuddydev.com/tools/qr-code-generator/). Runs fully in the browser.
// After drawing, the code is scanned back with jsQR so we can say "tested: it scans".
import jsQR from 'jsqr';
import { TYPES, payload, matrix, toSvg, contrast } from './qr-gen.js';
import { escapeHtml as esc } from './skill-rules.js';

const $ = (s) => document.querySelector(s);
const form = $('#qg-form');
const out = $('#qg-result');
const state = { type: 'link', style: 'square', fg: '#000000', bg: '#ffffff', caption: '', ecc: 'M' };
const FIELDS = {
  link: [['url', 'Web address', 'url', 'example.com/menu']],
  text: [['text', 'Text', 'area', 'Any text, up to about 2,000 characters']],
  wifi: [['ssid', 'Network name (SSID)', 'text', 'MyHomeWiFi'], ['password', 'Password', 'text', ''], ['auth', 'Security', 'select', [['WPA', 'WPA / WPA2 / WPA3'], ['WEP', 'WEP (old)'], ['nopass', 'No password']]], ['hidden', 'Hidden network', 'check']],
  whatsapp: [['phone', 'WhatsApp number with country code', 'tel', '+92 300 1234567'], ['message', 'Message they start with (optional)', 'area', 'Hi! I saw your ad…']],
  email: [['to', 'Email address', 'email', 'hello@example.com'], ['subject', 'Subject (optional)', 'text', ''], ['body', 'Message (optional)', 'area', '']],
  phone: [['phone', 'Phone number', 'tel', '+1 555 010 9999']],
  sms: [['phone', 'Phone number', 'tel', '+1 555 010 9999'], ['message', 'Message (optional)', 'area', '']],
  contact: [['first', 'First name', 'text', ''], ['last', 'Last name', 'text', ''], ['phone', 'Phone', 'tel', ''], ['email', 'Email', 'email', ''], ['org', 'Company (optional)', 'text', ''], ['title', 'Job title (optional)', 'text', ''], ['website', 'Website (optional)', 'url', '']],
};
const values = {};

// ---------------------------------------------------------------- form
function fields() {
  const f = FIELDS[state.type];
  $('#qg-fields').innerHTML = f
    .map(([k, label, kind, ph]) => {
      const id = `qg-${state.type}-${k}`;
      const v = values[id] ?? (kind === 'select' ? ph[0][0] : '');
      if (kind === 'check') return `<label class="check"><input type="checkbox" id="${id}" data-k="${k}"${v ? ' checked' : ''}><span>${esc(label)}</span></label>`;
      if (kind === 'select') return `<label class="qg-field"><span>${esc(label)}</span><select id="${id}" data-k="${k}">${ph.map(([o, l]) => `<option value="${o}"${o === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
      if (kind === 'area') return `<label class="qg-field"><span>${esc(label)}</span><textarea id="${id}" data-k="${k}" rows="3" placeholder="${esc(ph)}">${esc(v)}</textarea></label>`;
      return `<label class="qg-field"><span>${esc(label)}</span><input id="${id}" data-k="${k}" type="${kind === 'url' ? 'text' : kind}" inputmode="${kind === 'tel' ? 'tel' : kind === 'email' ? 'email' : kind === 'url' ? 'url' : 'text'}" autocomplete="off" spellcheck="false" placeholder="${esc(ph)}" value="${esc(v)}"></label>`;
    })
    .join('');
  $('#qg-fields').querySelectorAll('[data-k]').forEach((el) => el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => { values[el.id] = el.type === 'checkbox' ? el.checked : el.value; later(); }));
  if (state.type === 'wifi') {
    const auth = $('#qg-wifi-auth');
    const pw = $('#qg-wifi-password').closest('label');
    const sync = () => (pw.hidden = auth.value === 'nopass');
    auth.addEventListener('change', sync);
    sync();
  }
}
const read = () => {
  const f = {};
  $('#qg-fields').querySelectorAll('[data-k]').forEach((el) => (f[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value));
  return f;
};

// ---------------------------------------------------------------- render
let svg = '';
let text = '';
function render() {
  text = payload(state.type, read());
  const warn = [];
  if (!text) {
    out.innerHTML = `<div class="res-empty"><span>🔳</span><p>Fill in the ${esc(TYPES[state.type].label.toLowerCase())} details and your QR code appears here.</p></div>`;
    return;
  }
  let m;
  try {
    m = matrix(text, state.ecc);
  } catch {
    out.innerHTML = '<div class="res-empty"><span>📏</span><p>That\'s too much to fit in one QR code. Shorten the text, or put it on a web page and make a QR code of the link.</p></div>';
    return;
  }
  const c = contrast(state.fg, state.bg);
  if (c.inverted) warn.push('Light code on a dark background: some older phone cameras can\'t scan this. Use a dark code on a light background if it\'s for print.');
  else if (c.ratio < 4) warn.push('Low contrast between the code and the background. Pick a darker code color or a lighter background.');
  if (m.version > 15) warn.push('This code is very dense. Print it at least 4 cm (1.5 in) wide, or shorten the content.');
  svg = toSvg(m, { fg: state.fg, bg: state.bg, style: state.style, margin: 4, px: 1024 });
  out.innerHTML = `<div class="qg-stage"><div class="qg-code" style="background:${state.bg}">${svg}${state.caption ? `<p style="color:${state.fg}">${esc(state.caption)}</p>` : ''}</div></div>
<p class="qg-test" id="qg-test"><span class="spin" aria-hidden="true"></span> Testing that it scans…</p>
${warn.map((w) => `<p class="qg-warn">⚠️ ${esc(w)}</p>`).join('')}
<div class="res-actions"><button type="button" class="btn btn-primary" id="qg-png">Download PNG</button><button type="button" class="btn btn-ghost" id="qg-svg">Download SVG</button><button type="button" class="btn btn-ghost" id="qg-copy">Copy image</button></div>
<details class="ai-raw"><summary>What's inside this code</summary><pre class="out"><code>${esc(text)}</code></pre></details>
<p class="privacy"><span aria-hidden="true">♾️</span><span>This is a static code: the content is in the code itself. It never expires, has no scan limit, and no one tracks who scans it.</span></p>`;
  $('#qg-png').addEventListener('click', (e) => png(e.currentTarget, 'download'));
  $('#qg-svg').addEventListener('click', () => save(new Blob([finalSvg()], { type: 'image/svg+xml' }), `qr-${state.type}.svg`));
  $('#qg-copy').addEventListener('click', (e) => png(e.currentTarget, 'copy'));
  verify(text);
}
let t = 0;
const later = () => { clearTimeout(t); t = setTimeout(render, 150); };

// SVG with the optional caption underneath
function finalSvg() {
  if (!state.caption) return svg;
  const vb = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const w = +vb[1];
  const h = w + 6;
  return svg
    .replace(/viewBox="0 0 [\d.]+ [\d.]+" width="(\d+)" height="(\d+)"/, (_, px) => `viewBox="0 0 ${w} ${h}" width="${px}" height="${Math.round((px * h) / w)}"`)
    .replace(/<rect width="([\d.]+)" height="([\d.]+)"/, `<rect width="${w}" height="${h}"`)
    .replace('</svg>', `<text x="${w / 2}" y="${w + 2.6}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="700" font-size="${Math.min(3.2, (w * 1.6) / Math.max(8, state.caption.length))}" fill="${state.fg}">${esc(state.caption)}</text></svg>`);
}
function toCanvas() {
  return new Promise((ok, bad) => {
    const img = new Image();
    const url = URL.createObjectURL(new Blob([finalSvg()], { type: 'image/svg+xml' }));
    img.onload = () => {
      const cv = document.createElement('canvas');
      cv.width = img.naturalWidth || 1024;
      cv.height = img.naturalHeight || 1024;
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      ok(cv);
    };
    img.onerror = () => { URL.revokeObjectURL(url); bad(new Error('draw')); };
    img.src = url;
  });
}
async function verify(expected) {
  const el = $('#qg-test');
  try {
    const cv = await toCanvas();
    if (text !== expected) return; // the user typed again meanwhile
    // like a phone camera at different distances: pass if any size reads back correctly
    let r = null;
    for (const size of [400, 640, 900]) {
      const small = document.createElement('canvas');
      small.width = small.height = size;
      const ctx = small.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = state.bg;
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(cv, 0, 0, size, Math.round((size * cv.height) / cv.width));
      const d = ctx.getImageData(0, 0, size, size);
      r = jsQR(d.data, size, size, { inversionAttempts: 'attemptBoth' });
      if (r && r.data === expected) break;
    }
    if (r && r.data === expected) el.innerHTML = '✅ <b>Tested: it scans.</b> We read it back and got exactly what you typed.';
    else el.innerHTML = '⚠️ <b>We couldn\'t read this code back.</b> Try the square style, stronger contrast or less content.';
    el.className = 'qg-test ' + (r && r.data === expected ? 'ok' : 'bad');
  } catch {
    el.textContent = '';
  }
}
function save(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function png(btn, mode) {
  const label = btn.textContent;
  try {
    const cv = await toCanvas();
    const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
    if (mode === 'download') return save(blob, `qr-${state.type}.png`);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    btn.textContent = 'Copied ✓';
  } catch {
    btn.textContent = mode === 'copy' ? 'Copy not supported, use Download' : 'Something went wrong';
  }
  setTimeout(() => (btn.textContent = label), 2000);
}

// ---------------------------------------------------------------- controls
document.querySelectorAll('[data-type]').forEach((b) => b.addEventListener('click', () => {
  state.type = b.dataset.type;
  document.querySelectorAll('[data-type]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  fields();
  render();
}));
document.querySelectorAll('[data-style]').forEach((b) => b.addEventListener('click', () => {
  state.style = b.dataset.style;
  document.querySelectorAll('[data-style]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  render();
}));
$('#qg-fg').addEventListener('input', (e) => { state.fg = e.target.value; later(); });
$('#qg-bg').addEventListener('input', (e) => { state.bg = e.target.value; later(); });
$('#qg-caption').addEventListener('input', (e) => { state.caption = e.target.value.slice(0, 40); later(); });
$('#qg-ecc').addEventListener('change', (e) => { state.ecc = e.target.value; render(); });
form.addEventListener('submit', (e) => e.preventDefault());

// ?type=wifi deep links from the guide
const q = new URLSearchParams(location.search).get('type');
if (TYPES[q]) state.type = q;
document.querySelectorAll('[data-type]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.type === state.type));
fields();
render();
