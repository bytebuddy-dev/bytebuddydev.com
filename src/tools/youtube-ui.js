// YouTube Wrapped UI (bytebuddydev.com/tools/youtube-wrapped/). Everything runs in the browser.
import { parseHistory, analyze, years, sampleHistory } from './youtube.js';
import { zipEntries, zipText, isZip } from './unzip.js';
import { escapeHtml as esc } from './skill-rules.js';

const $ = (s) => document.querySelector(s);
const drop = $('#yt-drop');
const note = $('#yt-note');
const out = $('#yt-result');
const WRAP = Number($('.yt-grid')?.dataset.wrapped) || null;
const state = { data: null, years: [], year: null, missing: false, sample: false, s: null };
const n = (x) => Math.round(x).toLocaleString('en-US');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fmtDay = (k) => new Date(k + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const fmtDate = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const bugsy = (text, mood) => dispatchEvent(new CustomEvent('bugsy:say', { detail: { text, mood } }));
const hourLabel = (h) => (h === 0 ? '12a' : h < 12 ? `${h}a` : h === 12 ? '12p' : `${h - 12}p`);
const hourLong = (h) => hourLabel(h).replace('a', ' am').replace('p', ' pm');
const titleOf = (x) => (/^https?:\/\//.test(x.title) || !x.channel ? 'a video that is no longer on YouTube' : x.title);

// ---------------------------------------------------------------- load
async function load(file) {
  if (!file) return;
  if (file.size > 800e6) return fail('That file is too big. In Google Takeout, choose only "history" for YouTube, or open the watch-history file from the zip on its own.');
  note.textContent = `Reading ${file.name}…`;
  let text;
  try {
    const buf = await file.arrayBuffer();
    if (isZip(buf)) {
      const all = zipEntries(buf).filter((e) => /watch[-_ ]?history\.(json|html?)$/i.test(e.name));
      const e = all.find((x) => /\.json$/i.test(x.name)) || all[0];
      if (!e) return fail('We couldn\'t find your watch history in that zip. Look for watch-history.html or watch-history.json (in YouTube and YouTube Music, then history) and open that file.');
      text = await zipText(buf, e);
    } else text = new TextDecoder().decode(buf);
  } catch {
    return fail('We couldn\'t open that file. Use the zip from Google Takeout, or the watch-history file inside it.');
  }
  show(text, file.name);
}
function fail(msg) {
  note.textContent = '';
  out.hidden = false;
  out.innerHTML = `<div class="panel wa-error"><span aria-hidden="true">🤔</span><p>${esc(msg)}</p></div>`;
}
function show(text, label) {
  const data = parseHistory(text);
  if (!data) return fail('This doesn\'t look like a YouTube watch history. Use the Google Takeout download (YouTube and YouTube Music, history only) and open watch-history.html or watch-history.json here. Search history files won\'t work.');
  state.data = data;
  state.years = years(data.items);
  state.missing = Boolean(WRAP) && !state.years.includes(WRAP);
  state.year = WRAP && !state.missing ? WRAP : null;
  compute();
  note.textContent = state.sample ? 'Showing a made-up sample history.' : `Opened ${label}`;
  render();
  out.hidden = false;
  out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (!state.sample) bugsy(`${n(state.s.total)} videos${state.year ? ` in ${state.year}` : ''}! Your history never left your browser.`, 'happy');
}
const compute = () => { state.s = analyze(state.data.items, { year: state.year }); };

// ---------------------------------------------------------------- render
const bars = (vals, labels, cls) => {
  const max = Math.max(1, ...vals);
  return `<div class="wa-bars ${cls}">${vals.map((v, i) => `<div class="wa-bar" title="${esc(labels[i])}: ${n(v)}"><span style="--h:${((v / max) * 100).toFixed(1)}%"></span><small>${esc(labels[i])}</small></div>`).join('')}</div>`;
};
const chips = (list, cur) => `<div class="wa-years" role="group">${list.map((v) => `<button type="button" class="chip" data-year="${v}" aria-pressed="${cur === v}">${v}</button>`).join('')}<button type="button" class="chip" data-year="" aria-pressed="${!cur}">All time</button></div>`;

function render() {
  const s = state.s;
  const d = state.data;
  const head = `<p class="qr-label">${state.sample ? 'Sample history' : 'Your YouTube'}${state.year ? `, ${state.year} wrapped` : ''}</p>
  ${state.years.length > 1 || state.missing ? chips(state.years, state.year) : ''}
  ${state.missing ? `<p class="hint">Nothing from ${WRAP} in this file, so this shows all time.</p>` : ''}`;
  if (!s.total) {
    out.innerHTML = `<div class="panel wa-head">${head}<p>Nothing watched${state.year ? ` in ${state.year}` : ''}.</p></div>`;
    wire();
    return;
  }
  const t = s.type;
  const peak = s.hoursOfDay.indexOf(Math.max(...s.hoursOfDay));
  const left = [d.ads ? `${n(d.ads)} ad${d.ads === 1 ? '' : 's'}` : '', d.music ? `${n(d.music)} YouTube Music song${d.music === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and ');
  out.innerHTML = `
<div class="panel wa-head nf-head">
  ${head}
  <h2><span aria-hidden="true">${t.icon}</span> ${esc(t.title)}</h2>
  <p class="hint">${esc(t.line)}</p>
  <div class="wa-stats">
    <div><b>${n(s.total)}</b><span>videos watched</span></div>
    <div><b>${n(s.channelCount)}</b><span>channels</span></div>
    <div><b>${n(s.activeDays)}</b><span>days on YouTube</span></div>
    <div><b>${s.perDay >= 10 ? n(s.perDay) : s.perDay.toFixed(1)}</b><span>videos a day (on those days)</span></div>
  </div>
  ${left ? `<p class="hint">Not counted: ${left}. Only videos you chose to watch count.</p>` : ''}
</div>

<div class="wa-two">
  <div class="panel"><h3>Top channels</h3>${s.topChannels.length ? `<ol class="nf-top">${s.topChannels.map(([name, c]) => `<li><span>${esc(name)}</span><small>${n(c)} video${c === 1 ? '' : 's'}</small></li>`).join('')}</ol>` : '<p class="hint">No channel names in this file.</p>'}</div>
  <div class="panel"><h3>On repeat</h3>${s.rewatched.length ? `<ol class="nf-top">${s.rewatched.map((v) => `<li><span>${esc(v.title)}<br><small>${esc(v.channel)}</small></span><small>${n(v.count)}×</small></li>`).join('')}</ol>` : '<p class="hint">You never watched the same video twice. Impressive.</p>'}</div>
</div>

<div class="panel"><h3>Highlights</h3><div class="wa-awards">
  ${s.busiestDay ? `<div class="wa-award"><span aria-hidden="true">🏃</span><div><p class="qr-label">Biggest day</p><strong>${n(s.busiestDay[1])} videos</strong><small>${fmtDay(s.busiestDay[0])}</small></div></div>` : ''}
  <div class="wa-award"><span aria-hidden="true">🔥</span><div><p class="qr-label">Longest streak</p><strong>${n(s.streak)} day${s.streak === 1 ? '' : 's'} in a row</strong><small>watching something every day</small></div></div>
  <div class="wa-award"><span aria-hidden="true">🦉</span><div><p class="qr-label">After midnight</p><strong>${Math.round(s.night * 100)}% of your videos</strong><small>between 12 am and 5 am</small></div></div>
  <div class="wa-award"><span aria-hidden="true">🎬</span><div><p class="qr-label">First video${state.year ? ` of ${state.year}` : ''}</p><strong>${esc(titleOf(s.first))}</strong><small>${fmtDate(s.first.date)}</small></div></div>
</div></div>

<div class="wa-two">
  <div class="panel"><h3>${state.year ? 'Month by month' : 'By month of the year'}</h3><p class="hint">Busiest month: <b>${MONTHS[s.months.indexOf(Math.max(...s.months))]}</b>.</p>${bars(s.months, MONTHS, 'wa-months')}
  <p class="hint">${Math.round(s.weekend * 100)}% of your videos were on weekends.</p>${bars(s.weekdays, WEEK, 'wa-week')}</div>
  <div class="panel"><h3>Time of day</h3><p class="hint">Your YouTube hour: <b>${hourLong(peak)}</b>.</p>${bars(s.hoursOfDay, s.hoursOfDay.map((_, h) => hourLabel(h)), 'wa-hours')}</div>
</div>

<div class="panel wa-card-panel"><h3>Your card</h3><p class="hint">Download it and share it.</p>
  <canvas id="yt-card" width="1080" height="1350" aria-label="Shareable YouTube Wrapped card"></canvas>
  <div class="res-actions"><button type="button" class="btn btn-primary" id="yt-dl">Download card</button><button type="button" class="btn btn-ghost" id="yt-again">Open another file</button></div>
</div>`;
  wire();
  $('#yt-dl').addEventListener('click', download);
  $('#yt-again').addEventListener('click', () => { out.hidden = true; out.innerHTML = ''; note.textContent = ''; $('#yt-file').value = ''; drop.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  drawCard($('#yt-card'), s, peak);
}
function wire() {
  out.querySelectorAll('[data-year]').forEach((b) => b.addEventListener('click', () => { state.year = b.dataset.year ? Number(b.dataset.year) : null; state.missing = false; compute(); render(); }));
}

// ---------------------------------------------------------------- share card
function drawCard(cv, s, peak) {
  const c = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const g = c.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#4a0707');
  g.addColorStop(1, '#14101f');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const SANS = 'Inter, system-ui, sans-serif';
  const EMOJI = 'Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif';
  const font = (w, px, fam = 'Bricolage Grotesque, Inter, system-ui, sans-serif') => `${w} ${px}px ${fam}`;
  const fit = (text, max, w, px, fam) => { let p = px; c.font = font(w, p, fam); while (c.measureText(text).width > max && p > 18) c.font = font(w, (p -= 2), fam); return p; };
  const clip = (text, max) => { let t = text; while (c.measureText(t).width > max && t.length > 4) t = t.slice(0, -2); return t === text ? t : t.trimEnd() + '…'; };
  const RED = '#ff4e45';
  c.textBaseline = 'alphabetic';
  c.fillStyle = RED;
  c.font = font(800, 34, SANS);
  c.fillText(state.year ? `MY ${state.year} ON YOUTUBE, WRAPPED` : 'MY YOUTUBE, WRAPPED', 80, 130);
  c.fillStyle = '#fff';
  c.font = font(400, 92, EMOJI);
  c.fillText(s.type.icon, 80, 255);
  fit(s.type.title, W - 290, 800, 84);
  c.fillText(s.type.title, 200, 250);
  c.fillStyle = 'rgba(255,255,255,0.78)';
  fit(s.type.line, W - 160, 500, 32, SANS);
  c.fillText(clip(s.type.line, W - 160), 80, 310);
  const big = [[n(s.total), 'videos'], [n(s.channelCount), 'channels'], [n(s.activeDays), 'days']];
  big.forEach(([v, l], i) => {
    const x = 80 + i * 320;
    c.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(c, x, 360, 290, 180, 28);
    c.fill();
    c.fillStyle = '#fff';
    fit(v, 250, 800, 76);
    c.fillText(v, x + 24, 460);
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.font = font(600, 28, SANS);
    c.fillText(l, x + 24, 508);
  });
  let y = 620;
  c.fillStyle = RED;
  c.font = font(800, 30, SANS);
  c.fillText('TOP CHANNELS', 80, y);
  y += 24;
  s.topChannels.slice(0, 5).forEach(([t, k], i) => {
    c.fillStyle = i === 0 ? 'rgba(255,78,69,0.2)' : 'rgba(255,255,255,0.07)';
    roundRect(c, 80, y, W - 160, 76, 20);
    c.fill();
    c.fillStyle = '#fff';
    c.font = font(800, 34);
    c.fillText(String(i + 1), 108, y + 51);
    c.font = font(700, 34);
    c.fillText(clip(t, W - 400), 160, y + 51);
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.font = font(600, 28, SANS);
    const lab = `${n(k)} videos`;
    c.fillText(lab, W - 108 - c.measureText(lab).width, y + 51);
    y += 88;
  });
  // one more fact that isn't already the viewer type
  y += 40;
  const re = s.rewatched[0];
  const extra = re && re.count >= 3 && s.type.id !== 'rewatcher' ? ['ON REPEAT', `"${re.title}", ${re.count} times`]
    : s.busiestDay && s.type.id !== 'marathon' ? ['BIGGEST DAY', `${n(s.busiestDay[1])} videos on ${fmtDay(s.busiestDay[0])}`]
    : ['YOUR YOUTUBE HOUR', hourLong(peak)];
  c.fillStyle = RED;
  c.font = font(800, 30, SANS);
  c.fillText(extra[0], 80, y);
  c.fillStyle = '#fff';
  fit(extra[1], W - 160, 700, 36);
  c.fillText(clip(extra[1], W - 160), 80, y + 50);
  c.fillStyle = 'rgba(255,255,255,0.6)';
  const foot = `Get yours: bytebuddydev.com${location.pathname.replace(/\/$/, '')}`;
  fit(foot, W - 160, 600, 28, SANS);
  c.fillText(foot, 80, H - 70);
}
function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function download() {
  $('#yt-card').toBlob((b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = state.year ? `youtube-wrapped-${state.year}.png` : 'youtube-wrapped.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, 'image/png');
}

// ---------------------------------------------------------------- input
$('#yt-file').addEventListener('change', (e) => { state.sample = false; load(e.target.files[0]); });
$('#yt-sample').addEventListener('click', () => { state.sample = true; show(sampleHistory(), 'sample'); });
drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  drop.classList.remove('over');
  state.sample = false;
  load(e.dataTransfer.files[0]);
});
