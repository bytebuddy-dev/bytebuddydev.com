// Netflix Wrapped UI (bytebuddydev.com/tools/netflix-wrapped/). Everything runs in the browser.
import { parseHistory, analyze, years, sampleHistory, EST_EPISODE, EST_MOVIE } from './netflix.js';
import { zipEntries, zipText, isZip } from './unzip.js';
import { escapeHtml as esc } from './skill-rules.js';

const $ = (s) => document.querySelector(s);
const drop = $('#nf-drop');
const note = $('#nf-note');
const out = $('#nf-result');
const WRAP = Number($('.nf-grid')?.dataset.wrapped) || null;
const state = { data: null, years: [], year: null, profile: '', missing: false, sample: false, s: null };
const n = (x) => Math.round(x).toLocaleString('en-US');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fmtDay = (k) => new Date(k + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const fmtDate = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const bugsy = (text, mood) => dispatchEvent(new CustomEvent('bugsy:say', { detail: { text, mood } }));
const hrs = (s) => (s.hours >= 10 ? n(s.hours) : s.hours.toFixed(1));

// ---------------------------------------------------------------- load
async function load(file) {
  if (!file) return;
  if (file.size > 300e6) return fail('That file is too big. Open the ViewingActivity.csv file on its own, or use "Download all" from your Watch history.');
  note.textContent = `Reading ${file.name}…`;
  let text;
  try {
    const buf = await file.arrayBuffer();
    if (isZip(buf)) {
      const csv = zipEntries(buf).filter((e) => /\.csv$/i.test(e.name));
      const e = csv.find((x) => /viewingactivity\.csv$/i.test(x.name)) || csv.find((x) => /viewinghistory/i.test(x.name));
      if (!e) return fail('We couldn\'t find your viewing history in that zip. Look for ViewingActivity.csv (in the CONTENT_INTERACTION folder) and open that file.');
      text = await zipText(buf, e);
    } else text = new TextDecoder().decode(buf);
  } catch {
    return fail('We couldn\'t open that file. Use the .csv from "Download all" at the bottom of your Netflix Watch history.');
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
  if (!data) return fail('This doesn\'t look like a Netflix viewing history. On netflix.com, open Account, then Profiles, pick a profile, open Watch history and choose "Download all" at the bottom. Then open that .csv file here.');
  state.data = data;
  state.years = years(data.items);
  state.missing = Boolean(WRAP) && !state.years.includes(WRAP);
  state.year = WRAP && !state.missing ? WRAP : null;
  state.profile = '';
  compute();
  note.textContent = state.sample ? 'Showing a made-up sample history.' : `Opened ${label}`;
  render();
  out.hidden = false;
  out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (!state.sample) bugsy(`${n(state.s.total)} things watched${state.year ? ` in ${state.year}` : ''}! Your history never left your browser.`, 'happy');
}
const compute = () => { state.s = analyze(state.data.items, { year: state.year, profile: state.profile }); };

// ---------------------------------------------------------------- render
const bars = (vals, labels, cls) => {
  const max = Math.max(1, ...vals);
  return `<div class="wa-bars ${cls}">${vals.map((v, i) => `<div class="wa-bar" title="${esc(labels[i])}: ${n(v)}"><span style="--h:${((v / max) * 100).toFixed(1)}%"></span><small>${esc(labels[i])}</small></div>`).join('')}</div>`;
};
const chips = (list, cur, attr, allLabel) => `<div class="wa-years" role="group">${list.map((v) => `<button type="button" class="chip" data-${attr}="${esc(String(v))}" aria-pressed="${cur === v}">${esc(String(v))}</button>`).join('')}<button type="button" class="chip" data-${attr}="" aria-pressed="${!cur}">${allLabel}</button></div>`;
const hourLabel = (h) => (h === 0 ? '12a' : h < 12 ? `${h}a` : h === 12 ? '12p' : `${h - 12}p`);

function render() {
  const s = state.s;
  const d = state.data;
  const head = `<p class="qr-label">${state.sample ? 'Sample history' : 'Your Netflix'}${state.year ? `, ${state.year} wrapped` : ''}</p>
  ${state.years.length > 1 || state.missing ? chips(state.years, state.year, 'year', 'All time') : ''}
  ${state.missing ? `<p class="hint">Nothing from ${WRAP} in this file, so this shows all time.</p>` : ''}
  ${d.profiles.length > 1 ? chips(d.profiles, state.profile, 'profile', 'Every profile') : ''}`;
  if (!s.total) {
    out.innerHTML = `<div class="panel wa-head">${head}<p>Nothing watched${state.year ? ` in ${state.year}` : ''}${state.profile ? ` on ${esc(state.profile)}` : ''}.</p></div>`;
    wire();
    return;
  }
  const t = s.type;
  out.innerHTML = `
<div class="panel wa-head nf-head">
  ${head}
  <h2><span aria-hidden="true">${t.icon}</span> ${esc(t.title)}</h2>
  <p class="hint">${esc(t.line)}</p>
  <div class="wa-stats">
    <div><b>${n(s.total)}</b><span>titles watched</span></div>
    <div><b>${n(s.episodes)}</b><span>episodes</span></div>
    <div><b>${s.timed ? '' : '≈'}${hrs(s)}</b><span>hours${s.timed ? '' : ' (estimate)'}</span></div>
    <div><b>${n(s.activeDays)}</b><span>days you watched</span></div>
  </div>
  ${s.timed ? '' : `<p class="hint">This file has no watch times, so hours are estimated at ${EST_EPISODE} minutes an episode and ${Math.floor(EST_MOVIE / 60)} h ${EST_MOVIE % 60} min a movie.</p>`}
</div>

<div class="wa-two">
  <div class="panel"><h3>Top shows</h3>${s.topShows.length ? `<ol class="nf-top">${s.topShows.map(([name, c]) => `<li><span>${esc(name)}</span><small>${n(c)} episode${c === 1 ? '' : 's'}</small></li>`).join('')}</ol>` : '<p class="hint">No series this time.</p>'}</div>
  <div class="panel"><h3>Movies</h3>${s.movies ? `<p class="hint">${n(s.movies)} movie${s.movies === 1 ? '' : 's'}${s.topMovies.length < s.movies ? ', including:' : ':'}</p><ul class="nf-movies">${s.topMovies.map(([name]) => `<li>${esc(name)}</li>`).join('')}</ul>` : '<p class="hint">No movies this time.</p>'}</div>
</div>

<div class="panel"><h3>Highlights</h3><div class="wa-awards">
  ${s.binge && s.binge.count >= 2 ? `<div class="wa-award"><span aria-hidden="true">🍿</span><div><p class="qr-label">Biggest binge</p><strong>${n(s.binge.count)} episodes of ${esc(s.binge.show)}</strong><small>${fmtDay(s.binge.day)}</small></div></div>` : ''}
  <div class="wa-award"><span aria-hidden="true">🔥</span><div><p class="qr-label">Longest streak</p><strong>${n(s.streak)} day${s.streak === 1 ? '' : 's'} in a row</strong><small>watching something every day</small></div></div>
  <div class="wa-award"><span aria-hidden="true">🎬</span><div><p class="qr-label">First watch${state.year ? ` of ${state.year}` : ''}</p><strong>${esc(s.first.title)}</strong><small>${fmtDate(s.first.date)}</small></div></div>
  <div class="wa-award"><span aria-hidden="true">📅</span><div><p class="qr-label">Latest watch</p><strong>${esc(s.last.title)}</strong><small>${fmtDate(s.last.date)}</small></div></div>
</div></div>

<div class="wa-two">
  <div class="panel"><h3>${state.year ? 'Month by month' : 'By month of the year'}</h3><p class="hint">Busiest month: <b>${MONTHS[s.months.indexOf(Math.max(...s.months))]}</b>.</p>${bars(s.months, MONTHS, 'wa-months')}</div>
  <div class="panel"><h3>Days of the week</h3><p class="hint">${Math.round(s.weekend * 100)}% of your watching was on weekends.</p>${bars(s.weekdays, WEEK, 'wa-week')}
  ${s.hoursOfDay ? `<p class="hint">Busiest hour: <b>${hourLabel(s.hoursOfDay.indexOf(Math.max(...s.hoursOfDay))).replace('a', ' am').replace('p', ' pm')}</b>.</p>${bars(s.hoursOfDay, s.hoursOfDay.map((_, h) => hourLabel(h)), 'wa-hours')}` : ''}</div>
</div>

<div class="panel wa-card-panel"><h3>Your card</h3><p class="hint">Download it and share it.</p>
  <canvas id="nf-card" width="1080" height="1350" aria-label="Shareable Netflix Wrapped card"></canvas>
  <div class="res-actions"><button type="button" class="btn btn-primary" id="nf-dl">Download card</button><button type="button" class="btn btn-ghost" id="nf-again">Open another file</button></div>
</div>`;
  wire();
  $('#nf-dl').addEventListener('click', download);
  $('#nf-again').addEventListener('click', () => { out.hidden = true; out.innerHTML = ''; note.textContent = ''; $('#nf-file').value = ''; drop.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  drawCard($('#nf-card'), s);
}
function wire() {
  out.querySelectorAll('[data-year]').forEach((b) => b.addEventListener('click', () => { state.year = b.dataset.year ? Number(b.dataset.year) : null; state.missing = false; compute(); render(); }));
  out.querySelectorAll('[data-profile]').forEach((b) => b.addEventListener('click', () => { state.profile = b.dataset.profile; compute(); render(); }));
}

// ---------------------------------------------------------------- share card
function drawCard(cv, s) {
  const c = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const g = c.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#3b0a1e');
  g.addColorStop(1, '#130d2b');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const SANS = 'Inter, system-ui, sans-serif';
  const EMOJI = 'Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif';
  const font = (w, px, fam = 'Bricolage Grotesque, Inter, system-ui, sans-serif') => `${w} ${px}px ${fam}`;
  const fit = (text, max, w, px, fam) => { let p = px; c.font = font(w, p, fam); while (c.measureText(text).width > max && p > 18) c.font = font(w, (p -= 2), fam); return p; };
  const clip = (text, max) => { let t = text; while (c.measureText(t).width > max && t.length > 4) t = t.slice(0, -2); return t === text ? t : t.trimEnd() + '…'; };
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#ffd400';
  c.font = font(800, 34, SANS);
  c.fillText(state.year ? `MY ${state.year} ON NETFLIX, WRAPPED` : 'MY NETFLIX, WRAPPED', 80, 130);
  // viewer type
  c.fillStyle = '#fff';
  c.font = font(400, 92, EMOJI);
  c.fillText(s.type.icon, 80, 255);
  fit(s.type.title, W - 290, 800, 84);
  c.fillText(s.type.title, 200, 250);
  c.fillStyle = 'rgba(255,255,255,0.78)';
  fit(s.type.line, W - 160, 500, 32, SANS);
  c.fillText(clip(s.type.line, W - 160), 80, 310);
  // three numbers
  const big = [[n(s.total), 'titles'], [n(s.episodes), 'episodes'], [(s.timed ? '' : '≈') + hrs(s), s.timed ? 'hours' : 'hours (est.)']];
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
  // top shows (or movies)
  let y = 620;
  const list = s.topShows.length ? s.topShows.map(([t, k]) => [t, `${n(k)} ep`]) : s.topMovies.map(([t]) => [t, '']);
  c.fillStyle = '#ffd400';
  c.font = font(800, 30, SANS);
  c.fillText(s.topShows.length ? 'TOP SHOWS' : 'MOVIES', 80, y);
  y += 24;
  list.slice(0, 5).forEach(([t, k], i) => {
    c.fillStyle = i === 0 ? 'rgba(255,212,0,0.16)' : 'rgba(255,255,255,0.07)';
    roundRect(c, 80, y, W - 160, 76, 20);
    c.fill();
    c.fillStyle = '#fff';
    c.font = font(800, 34);
    c.fillText(String(i + 1), 108, y + 51);
    c.font = font(700, 34);
    c.fillText(clip(t, W - 400), 160, y + 51);
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.font = font(600, 28, SANS);
    const kw = c.measureText(k).width;
    c.fillText(k, W - 108 - kw, y + 51);
    y += 88;
  });
  // biggest binge
  if (s.binge && s.binge.count >= 3 && s.type.id !== 'binger') {
    y += 40;
    c.fillStyle = '#ffd400';
    c.font = font(800, 30, SANS);
    c.fillText('BIGGEST BINGE', 80, y);
    c.fillStyle = '#fff';
    const line = `${s.binge.count} episodes of ${s.binge.show} in one day`;
    fit(line, W - 160, 700, 36);
    c.fillText(clip(line, W - 160), 80, y + 50);
  }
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
  $('#nf-card').toBlob((b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = state.year ? `netflix-wrapped-${state.year}.png` : 'netflix-wrapped.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, 'image/png');
}

// ---------------------------------------------------------------- input
$('#nf-file').addEventListener('change', (e) => { state.sample = false; load(e.target.files[0]); });
$('#nf-sample').addEventListener('click', () => { state.sample = true; show(sampleHistory(), 'sample'); });
drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  drop.classList.remove('over');
  state.sample = false;
  load(e.dataTransfer.files[0]);
});
