// Scam QR code & link checker (bytebuddydev.com/tools/qr-code-scam-checker/). Runs in the browser; never opens the link.
import jsQR from 'jsqr';
import { readQr, scanMessage } from './link-check.js';
import { escapeHtml as esc } from './skill-rules.js';

const $ = (s) => document.querySelector(s);
const res = $('#qr-result');
const ICON = { url: '🌐', wifi: '📶', sms: '💬', tel: '📞', email: '✉️', pay: '💸', otp: '🔑', contact: '👤', geo: '📍', event: '📅', app: '📲', text: '📝' };
const VICON = { danger: '🚨', warn: '⚠️', good: '✅', ok: '🟢' };
const FICON = { danger: '🚨', warn: '⚠️', info: 'ℹ️', good: '✅' };

// ---------------------------------------------------------------- tabs
const tabs = [...document.querySelectorAll('.qr-tabs [role=tab]')];
const showTab = (id) => {
  for (const t of tabs) {
    const on = t.id === id;
    t.setAttribute('aria-selected', on);
    t.classList.toggle('on', on);
    $('#' + t.getAttribute('aria-controls')).hidden = !on;
  }
  if (id !== 'tab-scan') stopCamera();
};
tabs.forEach((t) => t.addEventListener('click', () => showTab(t.id)));

// ---------------------------------------------------------------- rendering
const flagsHtml = (flags) =>
  flags.length ? `<ul class="qr-flags">${flags.map((f) => `<li class="qf-${f.level}"><span aria-hidden="true">${FICON[f.level]}</span><span><strong>${esc(f.title)}</strong> ${esc(f.detail)}</span></li>`).join('')}</ul>` : '';

function hostHtml(a) {
  const shown = a.unicodeHost || a.host || '';
  const dom = a.unicodeDomain || a.domain || '';
  if (!shown) return '';
  const i = shown.lastIndexOf(dom);
  return i > 0 ? `<span class="qr-sub">${esc(shown.slice(0, i))}</span><strong>${esc(dom)}</strong>` : `<strong>${esc(shown)}</strong>`;
}

function linkCard(a, label = 'You would open') {
  if (!a.ok) return '';
  const v = a.verdict;
  const enc = encodeURIComponent(a.href);
  return `<div class="qr-link qv-${v.level}">
  <p class="qr-label">${esc(label)}</p>
  <p class="qr-host">${hostHtml(a)}</p>
  <p class="qr-full"><code>${esc(a.href)}</code></p>
  <div class="qr-verdict"><span aria-hidden="true">${VICON[v.level]}</span><div><strong>${esc(v.title)}</strong><p>${esc(v.text)}</p></div></div>
  ${flagsHtml(a.flags)}
  ${a.inner ? `<div class="qr-inner">${linkCard(a.inner, 'Then it sends you to')}</div>` : ''}
  <p class="qr-more">Double-check it (opens in a new tab, shares the link with that service): <a href="https://transparencyreport.google.com/safe-browsing/search?url=${enc}" target="_blank" rel="noopener noreferrer">Google Safe Browsing</a> · <a href="https://www.virustotal.com/gui/search/${encodeURIComponent(enc)}" target="_blank" rel="noopener noreferrer">VirusTotal</a></p>
</div>`;
}

const TIPS = `<div class="qr-tips"><p class="qr-label">Before you scan a code in public</p><ul>
<li><strong>Feel for a sticker.</strong> Scammers paste their own QR code over the real one on parking meters, EV chargers and posters.</li>
<li><strong>Pay in the official app</strong> or type the address yourself instead of scanning.</li>
<li><strong>Never enter a password or card number</strong> on a page you reached from a QR code or a text message.</li></ul></div>`;

function showQr(text, source) {
  const q = readQr(text);
  const multi = q.links.length > 1 || (q.type !== 'url' && q.links.length);
  const worst = [...q.flags, ...q.links.map((l) => ({ level: l.verdict.level }))].some((f) => f.level === 'danger') ? 'danger' : [...q.flags, ...q.links.map((l) => ({ level: l.verdict.level }))].some((f) => f.level === 'warn') ? 'warn' : '';
  res.innerHTML = `<div class="qr-what${worst ? ` qw-${worst}` : ''}">
  <span class="qr-ic" aria-hidden="true">${ICON[q.type] || '🔳'}</span>
  <div><p class="qr-label">${esc(source)} · ${esc(q.title)}</p><p class="qr-action">${esc(q.action)}</p></div>
</div>
${q.fields.length ? `<table class="kv">${q.fields.filter(([, v]) => v).map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>` : ''}
${flagsHtml(q.flags)}
${q.links.map((a) => linkCard(a, multi ? 'Link inside' : 'You would open')).join('')}
${q.type === 'text' && !q.links.length ? '<p class="hint">Plain text can\'t do anything on its own. Just don\'t follow instructions in it from strangers.</p>' : ''}
${TIPS}
<details class="qr-rawd"><summary>Exact text in the QR code</summary><pre class="out"><code>${esc(text)}</code></pre></details>`;
  reveal();
}

function showMessage(text) {
  const m = scanMessage(text);
  if (!m.links.length && !m.phrases.length) {
    res.innerHTML = `<div class="qr-what"><span class="qr-ic" aria-hidden="true">🟢</span><div><p class="qr-label">Message check</p><p class="qr-action">No links and no common scam wording found.</p></div></div><p class="hint">If it asks you to pay, log in or call a number, contact the company through its official app or website instead.</p>`;
    return reveal();
  }
  const worst = m.links.some((l) => l.verdict.level === 'danger') ? 'danger' : m.phrases.length || m.links.some((l) => l.verdict.level === 'warn') ? 'warn' : 'ok';
  const head = { danger: ['🚨', 'This looks like a scam'], warn: ['⚠️', 'Warning signs found'], ok: ['🟢', 'No warning signs found'] }[worst];
  res.innerHTML = `<div class="qr-what qw-${worst}"><span class="qr-ic" aria-hidden="true">${head[0]}</span><div><p class="qr-label">Message check · ${m.links.length} link${m.links.length === 1 ? '' : 's'}</p><p class="qr-action">${head[1]}</p></div></div>
${m.phrases.length ? `<p class="qr-label">Scam wording</p>${flagsHtml(m.phrases)}` : ''}
${m.links.map((a) => linkCard(a, m.links.length > 1 ? 'Link in the message' : 'The link opens')).join('')}
<p class="hint">Real companies don't text you links to pay fees, unlock accounts or fix deliveries. When in doubt, open their official app.</p>`;
  reveal();
}
const reveal = () => { if (matchMedia('(max-width: 980px)').matches) res.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
const say = (icon, text) => (res.innerHTML = `<div class="res-empty"><span>${icon}</span><p>${text}</p></div>`);

// ---------------------------------------------------------------- reading QR codes from images
async function decodeImage(source) {
  const bmp = await createImageBitmap(source);
  const tries = [1600, 1000, 600, 2400];
  if ('BarcodeDetector' in window) {
    try {
      const det = new window.BarcodeDetector({ formats: ['qr_code'] });
      const found = await det.detect(bmp);
      if (found.length) return found[0].rawValue;
    } catch { /* fall back to jsQR */ }
  }
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d', { willReadFrequently: true });
  for (const max of tries) {
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const code = jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' });
    if (code && code.data) return code.data;
    if (k === 1) break;
  }
  return null;
}
async function checkImage(file, source = 'QR code') {
  if (!file || !file.type.startsWith('image/')) return say('🖼️', 'That isn\'t an image. Try a photo or screenshot of the QR code.');
  say('🔍', 'Looking for a QR code…');
  try {
    const text = await decodeImage(file);
    if (text == null) return say('😕', 'No QR code found. Try a sharper photo, closer to the code, with the whole code in the picture.');
    showQr(text, source);
  } catch (e) {
    say('⚠️', `Couldn't read that image (${esc(String(e.message || e))}).`);
  }
}

const drop = $('#qr-drop');
const input = $('#qr-file');
input.addEventListener('change', () => checkImage(input.files[0]));
for (const ev of ['dragenter', 'dragover']) drop.addEventListener(ev, (e) => (e.preventDefault(), drop.classList.add('over')));
for (const ev of ['dragleave', 'drop']) drop.addEventListener(ev, () => drop.classList.remove('over'));
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  const f = [...(e.dataTransfer?.files || [])][0];
  if (f) checkImage(f);
});
document.addEventListener('paste', (e) => {
  const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
  if (f) {
    e.preventDefault();
    showTab('tab-scan');
    checkImage(f, 'Pasted QR code');
  }
});

// ---------------------------------------------------------------- camera
const video = $('#qr-video');
const camBtn = $('#qr-cam');
let stream = null, timer = 0;
function stopCamera() {
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  clearTimeout(timer);
  video.hidden = true;
  camBtn.textContent = '📷 Use camera';
}
camBtn.addEventListener('click', async () => {
  if (stream) return stopCamera();
  if (!navigator.mediaDevices?.getUserMedia) return say('📷', 'This browser can\'t use the camera here. Take a photo of the code and drop it in instead.');
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
  } catch {
    return say('📷', 'Camera access was blocked. Allow it in your browser, or take a photo of the code and drop it in.');
  }
  video.srcObject = stream;
  video.hidden = false;
  await video.play();
  camBtn.textContent = '⏹ Stop camera';
  say('📷', 'Point the camera at the QR code. Nothing is recorded or uploaded.');
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const tick = () => {
    if (!stream) return;
    if (video.videoWidth) {
      const k = Math.min(1, 720 / video.videoWidth);
      c.width = Math.round(video.videoWidth * k);
      c.height = Math.round(video.videoHeight * k);
      ctx.drawImage(video, 0, 0, c.width, c.height);
      const img = ctx.getImageData(0, 0, c.width, c.height);
      const code = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
      if (code && code.data) {
        stopCamera();
        return showQr(code.data, 'Camera');
      }
    }
    timer = setTimeout(tick, 180);
  };
  tick();
});

// ---------------------------------------------------------------- link or message
const form = $('#qr-text-form');
const ta = $('#qr-text');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const t = ta.value.trim();
  if (!t) return ta.focus();
  const lines = t.split(/\s+/);
  // a single link on its own: show it like a scanned link; anything longer: treat it as a message
  if (lines.length === 1) showQr(t, 'Pasted link');
  else showMessage(t);
});

// ---------------------------------------------------------------- deep links: ?url=… or #link
const q = new URLSearchParams(location.search);
if (location.hash === '#link' || q.get('url')) showTab('tab-text');
if (q.get('url')) {
  ta.value = q.get('url');
  form.requestSubmit();
} else say('🔳', 'Scan or drop a QR code, or paste a link or text message. We\'ll show what it really does. Nothing is opened or uploaded.');
