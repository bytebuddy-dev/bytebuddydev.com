// Screenshot beautifier (bytebuddydev.com/tools/screenshot-beautifier/). Everything runs in the browser.
import { BACKGROUNDS, DEFAULTS, averageColor, draw, layout } from './beautify.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#sb-canvas');
const ctx = canvas.getContext('2d');
const o = { ...DEFAULTS };
let image = null; // drawable source
let img = { w: 0, h: 0 };
let avg = null;
let name = 'screenshot';
let isSample = true;
// option -> data attribute (not data-theme: the site uses that on <html>)
const OPTS = [['frame', 'frame'], ['ratio', 'ratio'], ['theme', 'wtheme']];
const MAX_PIXELS = 36e6; // keep under browser canvas limits

function sample() {
  // A small fake code editor, so the preview is never empty.
  const c = document.createElement('canvas');
  c.width = 1200; c.height = 640;
  const g = c.getContext('2d');
  g.fillStyle = '#16161d'; g.fillRect(0, 0, c.width, c.height);
  const lines = [
    [['#c678dd', 'const '], ['#e5c07b', 'tools'], ['#abb2bf', ' = ['], ],
    [['#98c379', "  'AI image checker'"], ['#abb2bf', ',']],
    [['#98c379', "  'QR code scam checker'"], ['#abb2bf', ',']],
    [['#98c379', "  'Screenshot beautifier'"], ['#abb2bf', ',']],
    [['#abb2bf', '];']],
    [],
    [['#5c6370', '// free, no sign-up, nothing uploaded']],
    [['#c678dd', 'for '], ['#abb2bf', '('], ['#c678dd', 'const '], ['#e06c75', 't'], ['#c678dd', ' of '], ['#e5c07b', 'tools'], ['#abb2bf', ') '], ['#61afef', 'share'], ['#abb2bf', '('], ['#e06c75', 't'], ['#abb2bf', ');']],
  ];
  g.font = '500 34px ui-monospace, Consolas, Menlo, monospace';
  g.textBaseline = 'top';
  lines.forEach((parts, i) => {
    let x = 110;
    g.fillStyle = '#4b5263'; g.fillText(String(i + 1).padStart(2, ' '), 34, 60 + i * 64);
    for (const [col, t] of parts) { g.fillStyle = col; g.fillText(t, x, 60 + i * 64); x += g.measureText(t).width; }
  });
  return c;
}

function setImage(src, w, h, n, sampleImg = false) {
  image = src; img = { w, h }; name = n; isSample = sampleImg;
  const t = document.createElement('canvas');
  const k = Math.min(1, 64 / Math.max(w, h));
  t.width = Math.max(1, Math.round(w * k)); t.height = Math.max(1, Math.round(h * k));
  const tg = t.getContext('2d');
  tg.drawImage(src, 0, 0, t.width, t.height);
  avg = averageColor(tg.getImageData(0, 0, t.width, t.height).data);
  $('#sb-drop').classList.toggle('has', !sampleImg);
  $('#sb-file-name').textContent = sampleImg ? 'Showing a sample. Add your own screenshot.' : `${n} · ${w} × ${h}`;
  render();
}

function render() {
  if (!image) return;
  // scale down if the result would be too big for a canvas
  let L = layout(img, o);
  const k = Math.min(1, Math.sqrt(MAX_PIXELS / (L.cw * L.ch)), 16000 / Math.max(L.cw, L.ch));
  const s = { w: Math.round(img.w * k), h: Math.round(img.h * k) };
  L = layout(s, o);
  canvas.width = L.cw; canvas.height = L.ch;
  draw(ctx, image, s, o, avg);
  $('#sb-size').textContent = `${L.cw} × ${L.ch} px`;
  canvas.classList.toggle('sb-checker', o.bg === 'none');
  document.querySelectorAll('[data-bg]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.bg === o.bg)));
  for (const [k2, attr] of OPTS) document.querySelectorAll(`[data-${attr}]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[attr] === o[k2])));
  $('#sb-url-row').hidden = o.frame !== 'browser';
  $('#sb-theme-row').hidden = o.frame === 'none' && o.shadow === 0;
}

async function loadFile(file) {
  if (!file || !file.type.startsWith('image/')) { $('#sb-file-name').textContent = 'That isn\'t an image. Try a PNG, JPG or WebP.'; return; }
  try {
    const bmp = await createImageBitmap(file);
    setImage(bmp, bmp.width, bmp.height, (file.name || 'screenshot').replace(/\.[^.]+$/, ''));
  } catch {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => setImage(im, im.naturalWidth, im.naturalHeight, (file.name || 'screenshot').replace(/\.[^.]+$/, ''));
    im.onerror = () => { $('#sb-file-name').textContent = 'Could not open that image.'; };
    im.src = url;
  }
}

const blob = () => new Promise((r) => canvas.toBlob(r, 'image/png'));
function flash(btn, text) {
  const old = btn.dataset.label || btn.textContent;
  btn.dataset.label = old; btn.textContent = text;
  setTimeout(() => { btn.textContent = old; }, 1600);
}

// inputs
$('#sb-file').addEventListener('change', (e) => loadFile(e.target.files[0]));
const drop = $('#sb-drop');
drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); loadFile(e.dataTransfer.files[0]); });
document.addEventListener('paste', (e) => {
  const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
  if (f) { e.preventDefault(); loadFile(f); }
});
document.querySelectorAll('[data-bg]').forEach((b) => b.addEventListener('click', () => { o.bg = b.dataset.bg; render(); }));
for (const [k, attr] of OPTS) document.querySelectorAll(`[data-${attr}]`).forEach((b) => b.addEventListener('click', () => { o[k] = b.dataset[attr]; render(); }));
for (const k of ['padding', 'radius', 'shadow', 'angle']) $(`#sb-${k}`).addEventListener('input', (e) => { o[k] = Number(e.target.value); render(); });
$('#sb-url').addEventListener('input', (e) => { o.url = e.target.value; render(); });
$('#sb-watermark').addEventListener('change', (e) => { o.watermark = e.target.checked; render(); });

$('#sb-download').addEventListener('click', async (e) => {
  const btn = e.currentTarget; // read before await: currentTarget is null afterwards
  const b = await blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = `${isSample ? 'sample' : name}-beautified.png`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  flash(btn, 'Downloaded ✓');
});
$('#sb-copy').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob() })]);
    flash(btn, 'Copied ✓');
  } catch { flash(btn, 'Copy not supported here: use Download'); }
});
if (!('ClipboardItem' in window)) $('#sb-copy').hidden = true;

// background swatches get their colours from the presets
document.querySelectorAll('[data-bg]').forEach((b) => {
  const st = BACKGROUNDS[b.dataset.bg]?.stops;
  if (st) b.style.background = `linear-gradient(135deg, ${st.join(', ')})`;
});

const s = sample();
setImage(s, s.width, s.height, 'sample', true);
