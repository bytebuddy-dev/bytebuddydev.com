// WhatsApp chat analyzer UI (bytebuddydev.com/tools/whatsapp-chat-analyzer/). Everything runs in the browser.
import { parseChat, analyze, textFromZip, sampleChat, duration } from './chat.js';
import { escapeHtml as esc } from './skill-rules.js';

const $ = (s) => document.querySelector(s);
const MAX_FILE = 200e6;
const drop = $('#wa-drop');
const note = $('#wa-note');
const out = $('#wa-result');
const state = { stats: null, hide: false, sample: false, msgs: null, years: [], year: null, missing: false };
// On /tools/whatsapp-wrapped/ the page sets data-wrapped="2026": start on that year, word the card as a "Wrapped"
const WRAP = Number($('.wa-grid')?.dataset.wrapped) || null;
const COLORS = ['#ffd400', '#25d366', '#4cc2ff', '#ff5c8a', '#a78bfa', '#ff9f43', '#2dd4bf', '#f472b6'];
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const n = (x) => Math.round(x).toLocaleString('en-US');
const fmtDate = (d) => d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
const fmtDay = (k) => new Date(k + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
const bugsy = (text, mood) => dispatchEvent(new CustomEvent('bugsy:say', { detail: { text, mood } }));

// names: "Sam" → "S." when hidden (for screenshots)
const nameOf = (name) => (state.hide ? initials(name) : name);
function initials(name) {
  const parts = name.replace(/[^\p{L}\p{N}\s+]/gu, '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Someone';
  if (/^\+?\d/.test(parts[0])) return 'A number';
  return parts.slice(0, 2).map((p) => [...p][0].toUpperCase() + '.').join(' ');
}
const title = (s) => {
  const ppl = s.people;
  if (ppl.length === 1) return nameOf(ppl[0].name);
  if (ppl.length === 2) return `${nameOf(ppl[0].name)} & ${nameOf(ppl[1].name)}`;
  return `${ppl.length} people`;
};

// ---------------------------------------------------------------- load
async function load(file) {
  if (!file) return;
  if (file.size > MAX_FILE) return fail('That file is over 200 MB. Export the chat again and choose "Without media".');
  note.textContent = `Reading ${file.name}…`;
  let text;
  try {
    const buf = await file.arrayBuffer();
    const b = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
    text = b[0] === 0x50 && b[1] === 0x4b ? await textFromZip(buf) : new TextDecoder().decode(buf);
  } catch {
    return fail('We couldn\'t open that file. Upload the .txt or .zip file that WhatsApp\'s "Export chat" made.');
  }
  if (text == null) return fail('There\'s no chat text in that zip. Use the .zip from WhatsApp\'s "Export chat".');
  show(text, file.name);
}
function fail(msg) {
  note.textContent = '';
  out.hidden = false;
  out.innerHTML = `<div class="panel wa-error"><span aria-hidden="true">🤔</span><p>${esc(msg)}</p></div>`;
}
function show(text, label) {
  const msgs = parseChat(text);
  if (msgs.length < 2) return fail('This doesn\'t look like a WhatsApp export. Open the chat in WhatsApp, choose "Export chat", then upload the file it makes (.txt or .zip).');
  state.msgs = msgs;
  const count = new Map();
  for (const m of msgs) count.set(m.date.getFullYear(), (count.get(m.date.getFullYear()) || 0) + 1);
  state.years = [...count].filter(([, c]) => c >= 2).map(([y]) => y).sort((a, b) => b - a);
  state.missing = Boolean(WRAP) && !state.years.includes(WRAP);
  state.year = WRAP && !state.missing ? WRAP : null;
  compute();
  note.textContent = state.sample ? 'Showing a made-up sample chat.' : `Analyzed ${label}`;
  render();
  out.hidden = false;
  out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (!state.sample) bugsy(`${n(state.stats.total)} messages${state.year ? ` in ${state.year}` : ''}! Your chat never left your browser.`, 'happy');
}
function compute() {
  const y = state.year;
  state.stats = analyze(y ? state.msgs.filter((m) => m.date.getFullYear() === y) : state.msgs);
}
const yearPicker = () => {
  if (state.years.length < 2 && !state.missing) return '';
  const chip = (y, label) => `<button type="button" class="chip" data-year="${y ?? ''}" aria-pressed="${state.year === y}">${label}</button>`;
  return `<div class="wa-years" role="group" aria-label="Which year to show">${state.years.map((y) => chip(y, y)).join('')}${chip(null, 'All time')}</div>${state.missing ? `<p class="hint">No messages from ${WRAP} in this chat, so this shows all time.</p>` : ''}`;
};

// ---------------------------------------------------------------- render
const bars = (vals, labels, cls, fmt = n) => {
  const max = Math.max(1, ...vals);
  return `<div class="wa-bars ${cls}">${vals.map((v, i) => `<div class="wa-bar" title="${esc(labels[i])}: ${fmt(v)}"><span style="--h:${((v / max) * 100).toFixed(1)}%"></span><small>${esc(labels[i])}</small></div>`).join('')}</div>`;
};
const hourLabel = (h) => (h === 0 ? '12a' : h < 12 ? `${h}a` : h === 12 ? '12p' : `${h - 12}p`);

function render() {
  const s = state.stats;
  const ppl = s.people;
  const shown = ppl.slice(0, 8);
  const rest = ppl.slice(8).reduce((a, p) => a + p.messages, 0);
  const peak = s.hours.indexOf(Math.max(...s.hours));
  const peakDay = s.weekdays.indexOf(Math.max(...s.weekdays));
  const months = s.months.length > 36 ? s.months.slice(-36) : s.months;
  out.innerHTML = `
<div class="panel wa-head">
  <p class="qr-label">${state.sample ? 'Sample chat' : 'Your chat'}${state.year ? `, ${state.year} wrapped` : ''}</p>
  ${yearPicker()}
  <h2>${esc(title(s))}</h2>
  <p class="hint">${fmtDate(s.first)} to ${fmtDate(s.last)} · ${n(s.span)} day${s.span === 1 ? '' : 's'}</p>
  <div class="wa-stats">
    <div><b>${n(s.total)}</b><span>messages</span></div>
    <div><b>${s.perDay >= 10 ? n(s.perDay) : s.perDay.toFixed(1)}</b><span>per day</span></div>
    <div><b>${n(s.streak)}</b><span>day streak</span></div>
    <div><b>${n(s.activeDays)}</b><span>days you talked</span></div>
  </div>
  <label class="check wa-hide"><input type="checkbox" id="wa-hide"${state.hide ? ' checked' : ''}><span>Hide names (for screenshots)</span></label>
</div>

<div class="panel">
  <h3>Who talks more?</h3>
  <div class="wa-share" role="img" aria-label="Share of messages per person">${shown.map((p, i) => `<span style="--w:${((p.messages / s.total) * 100).toFixed(2)}%;--c:${COLORS[i % 8]}"></span>`).join('')}${rest ? `<span style="--w:${((rest / s.total) * 100).toFixed(2)}%;--c:#888"></span>` : ''}</div>
  <ul class="wa-legend">${shown.map((p, i) => `<li><i style="--c:${COLORS[i % 8]}"></i>${esc(nameOf(p.name))} <b>${Math.round((p.messages / s.total) * 100)}%</b> <small>${n(p.messages)}</small></li>`).join('')}${rest ? `<li><i style="--c:#888"></i>${ppl.length - 8} others <small>${n(rest)}</small></li>` : ''}</ul>
</div>

${s.awards.length ? `<div class="panel"><h3>Awards</h3><div class="wa-awards">${s.awards.map((a) => `<div class="wa-award"><span aria-hidden="true">${a.icon}</span><div><p class="qr-label">${esc(a.title)}</p><strong>${esc(nameOf(a.name))}</strong><small>${esc(a.line)}</small></div></div>`).join('')}</div></div>` : ''}

<div class="wa-two">
  <div class="panel"><h3>When you talk</h3><p class="hint">Busiest hour: <b>${hourLabel(peak).replace('a', ' am').replace('p', ' pm')}</b>. Busiest day: <b>${['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'][peakDay]}</b>.</p>
    ${bars(s.hours, s.hours.map((_, h) => hourLabel(h)), 'wa-hours')}
    ${bars(s.weekdays, WEEK, 'wa-week')}
  </div>
  <div class="panel"><h3>Over time</h3>${s.busiest ? `<p class="hint">Biggest day: <b>${fmtDay(s.busiest.day)}</b> with ${n(s.busiest.count)} messages.</p>` : ''}
    ${bars(months.map((m) => m[1]), months.map((m) => new Date(m[0] + '-15T12:00:00').toLocaleDateString('en-US', { month: 'short', year: '2-digit' })), 'wa-months')}
  </div>
</div>

<div class="wa-two">
  <div class="panel"><h3>Top emoji</h3>${s.topEmoji.length ? `<div class="wa-emoji">${s.topEmoji.map(([e, c]) => `<span><b>${esc(e)}</b><small>${n(c)}</small></span>`).join('')}</div>` : '<p class="hint">No emoji in this chat.</p>'}</div>
  <div class="panel"><h3>Top words</h3>${s.topWords.length ? `<div class="wa-words">${s.topWords.map(([w, c]) => `<span>${esc(w)} <small>${n(c)}</small></span>`).join('')}</div>` : '<p class="hint">Not enough text.</p>'}<p class="hint">Common words like "the" and "hai" are skipped.</p></div>
</div>

<div class="panel"><h3>Everyone's numbers</h3>
<div class="table-wrap"><table class="wa-table"><thead><tr><th>Person</th><th>Messages</th><th>Words per message</th><th>Usual reply time</th><th>Started chats</th><th>Media</th><th>Emoji</th><th>Deleted</th></tr></thead>
<tbody>${ppl.slice(0, 30).map((p) => `<tr><td>${esc(nameOf(p.name))}</td><td>${n(p.messages)}</td><td>${p.avgWords.toFixed(1)}</td><td>${p.replyCount >= 3 ? duration(p.replyMedian) : '–'}</td><td>${n(p.starts)}</td><td>${n(p.media)}</td><td>${n(p.emoji)}</td><td>${n(p.deleted)}</td></tr>`).join('')}</tbody></table></div>
${ppl.length > 30 ? `<p class="hint">Showing the 30 most active of ${ppl.length} people.</p>` : ''}
<p class="hint">"Usual reply time" is the median time to answer someone else, ignoring gaps over 12 hours. A chat "starts" after 6 hours of silence.</p>
</div>

<div class="panel wa-card-panel"><h3>Your chat, wrapped</h3><p class="hint">A card to share. Tick "Hide names" above to use initials.</p>
  <canvas id="wa-card" width="1080" height="1350" aria-label="Shareable summary card"></canvas>
  <div class="res-actions"><button type="button" class="btn btn-primary" id="wa-dl">Download card</button><button type="button" class="btn btn-ghost" id="wa-again">Analyze another chat</button></div>
</div>`;
  $('#wa-hide').addEventListener('change', (e) => { state.hide = e.target.checked; render(); });
  out.querySelectorAll('[data-year]').forEach((b) => b.addEventListener('click', () => {
    state.year = b.dataset.year ? Number(b.dataset.year) : null;
    state.missing = false;
    compute();
    render();
  }));
  $('#wa-dl').addEventListener('click', download);
  $('#wa-again').addEventListener('click', () => { out.hidden = true; out.innerHTML = ''; note.textContent = ''; $('#wa-file').value = ''; drop.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  drawCard($('#wa-card'), s);
}

// ---------------------------------------------------------------- share card
function drawCard(cv, s) {
  const c = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const g = c.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#1b1036');
  g.addColorStop(1, '#0b3d2e');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const font = (w, px, fam = 'Bricolage Grotesque, Inter, system-ui, sans-serif') => `${w} ${px}px ${fam}`;
  const fit = (text, max, w, px, fam) => { let p = px; c.font = font(w, p, fam); while (c.measureText(text).width > max && p > 20) c.font = font(w, (p -= 2), fam); return p; };
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#ffd400';
  c.font = font(800, 34, 'Inter, system-ui, sans-serif');
  c.fillText(state.year ? `OUR ${state.year}, WRAPPED` : 'OUR CHAT, WRAPPED', 80, 130);
  c.fillStyle = '#fff';
  const t = title(s);
  fit(t, W - 160, 800, 84);
  c.fillText(t, 80, 230);
  c.fillStyle = 'rgba(255,255,255,0.75)';
  c.font = font(500, 32, 'Inter, system-ui, sans-serif');
  c.fillText(`${fmtDate(s.first)} – ${fmtDate(s.last)}`, 80, 285);
  // three big numbers
  const big = [[n(s.total), 'messages'], [n(s.streak), 'day streak'], [s.perDay >= 10 ? n(s.perDay) : s.perDay.toFixed(1), 'a day']];
  big.forEach(([v, l], i) => {
    const x = 80 + i * 320;
    c.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(c, x, 340, 290, 190, 28);
    c.fill();
    c.fillStyle = '#fff';
    fit(v, 250, 800, 76);
    c.fillText(v, x + 24, 445);
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.font = font(600, 28, 'Inter, system-ui, sans-serif');
    c.fillText(l, x + 24, 495);
  });
  // awards
  let y = 610;
  c.fillStyle = '#ffd400';
  c.font = font(800, 30, 'Inter, system-ui, sans-serif');
  c.fillText(s.awards.length ? 'AWARDS' : 'TOP EMOJI', 80, y);
  y += 30;
  const em = s.topEmoji.slice(0, 5).map((e) => e[0]).join('  ');
  for (const a of s.awards.slice(0, em ? 3 : 4)) {
    c.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(c, 80, y, W - 160, 110, 24);
    c.fill();
    c.fillStyle = '#fff';
    c.font = font(400, 54, 'Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif');
    c.fillText(a.icon, 108, y + 76);
    c.fillStyle = '#fff';
    c.font = font(700, 36);
    const who = nameOf(a.name);
    c.fillText(a.title, 200, y + 50);
    c.fillStyle = 'rgba(255,255,255,0.75)';
    fit(`${who} · ${a.line}`, W - 330, 500, 28, 'Inter, system-ui, sans-serif');
    c.fillText(`${who} · ${a.line}`, 200, y + 90);
    y += 128;
  }
  // emoji row
  if (em) {
    if (s.awards.length) {
      c.fillStyle = '#ffd400';
      c.font = font(800, 30, 'Inter, system-ui, sans-serif');
      c.fillText('TOP EMOJI', 80, y + 42);
      y += 42;
    }
    c.fillStyle = '#fff';
    c.font = font(400, 72, 'Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif');
    c.fillText(em, 80, y + 100);
  }
  c.fillStyle = 'rgba(255,255,255,0.6)';
  c.font = font(600, 28, 'Inter, system-ui, sans-serif');
  const foot = `Get yours: bytebuddydev.com${location.pathname.replace(/\/$/, '')}`;
  fit(foot, W - 160, 600, 28, 'Inter, system-ui, sans-serif');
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
  const cv = $('#wa-card');
  cv.toBlob((b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = state.year ? `whatsapp-wrapped-${state.year}.png` : 'chat-wrapped.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, 'image/png');
}

// ---------------------------------------------------------------- input
$('#wa-file').addEventListener('change', (e) => { state.sample = false; load(e.target.files[0]); });
$('#wa-sample').addEventListener('click', () => { state.sample = true; show(sampleChat(), 'sample'); });
drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  drop.classList.remove('over');
  state.sample = false;
  load(e.dataTransfer.files[0]);
});
document.querySelectorAll('.wa-how [data-os]').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.wa-how [data-os]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
  document.querySelectorAll('.wa-how [data-steps]').forEach((ol) => (ol.hidden = ol.dataset.steps !== b.dataset.os));
}));
