// 2027 calendar page (bytebuddydev.com/tools/2027-calendar/). The page ships a static Monday-first calendar;
// this script redraws it with the visitor's choices and adds holidays, today, print and .ics downloads.
import { yearHtml, holidays, holidayRows, COUNTRIES, ics, weekEvents, isoWeek, key, isLeap } from './calendar.js';

const $ = (s) => document.querySelector(s);
const app = $('.cal-app');
const Y = Number(app.dataset.year);
const grid = $('#cal-grid');
const sel = $('#cal-country');
const wkBox = $('#cal-weeks');
const holPanel = $('#cal-hol');
const STORE = 'cal-prefs';

const now = new Date();
const today = key(now.getFullYear(), now.getMonth() + 1, now.getDate());
let prefs = {};
try { prefs = JSON.parse(localStorage.getItem(STORE) || '{}'); } catch { prefs = {}; }
const guess = () => {
  for (const l of navigator.languages || [navigator.language || '']) {
    const r = (l.split('-')[1] || '').toUpperCase();
    const m = { US: 'us', GB: 'uk', CA: 'ca', AU: 'au', PK: 'pk' }[r];
    if (m) return m;
  }
  return '';
};
const state = {
  country: prefs.country in COUNTRIES || prefs.country === '' ? prefs.country : guess(),
  weekStart: prefs.weekStart === 0 ? 0 : 1,
  weeks: prefs.weeks !== false,
};

function render() {
  const list = state.country ? holidays(Y, state.country) : [];
  const hol = new Map();
  for (const h of list) hol.set(h.date, [...(hol.get(h.date) || []), h.name]);
  grid.innerHTML = yearHtml(Y, { weekStart: state.weekStart, weeks: state.weeks, hol, today });
  grid.classList.toggle('no-wk', !state.weeks);
  sel.value = state.country;
  wkBox.checked = state.weeks;
  document.querySelectorAll('[data-ws]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.ws) === state.weekStart)));
  $('#cal-ics').hidden = !state.country;
  if (!state.country) {
    holPanel.innerHTML = '<p class="hint">Pick a country above to mark its public holidays on the calendar.</p>';
  } else {
    const c = COUNTRIES[state.country];
    holPanel.innerHTML = `<h3>${Y} public holidays: ${c.name}</h3>
<div class="table-wrap"><table class="cal-hols"><thead><tr><th>Date</th><th>Day</th><th>Holiday</th></tr></thead><tbody>${holidayRows(list)}</tbody></table></div>
<p class="hint">${c.note} <a href="${c.src}" rel="noopener">Official list</a>.</p>`;
  }
  try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* private mode */ }
}

function todayLine() {
  const w = isoWeek(today);
  const day = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const start = new Date(Y, 0, 1);
  const end = new Date(Y + 1, 0, 1);
  const mid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let extra = '';
  if (mid < start) {
    const n = Math.round((start - mid) / 86400000);
    extra = ` <b>${n} day${n === 1 ? '' : 's'}</b> until ${Y}.`;
  } else if (mid < end) {
    const n = Math.round((mid - start) / 86400000) + 1;
    extra = ` Day ${n} of ${isLeap(Y) ? 366 : 365}.`;
  }
  $('#cal-today').innerHTML = `Today is ${day}, <b>week ${w.week}</b>${w.year !== now.getFullYear() ? ` of ${w.year}` : ''}.${extra}`;
}

function save(text, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

sel.addEventListener('change', () => { state.country = sel.value; render(); });
wkBox.addEventListener('change', () => { state.weeks = wkBox.checked; render(); });
document.querySelectorAll('[data-ws]').forEach((b) => b.addEventListener('click', () => { state.weekStart = Number(b.dataset.ws); render(); }));
$('#cal-print').addEventListener('click', () => print());
$('#cal-ics').addEventListener('click', () => {
  const c = COUNTRIES[state.country];
  save(ics(holidays(Y, state.country).map((h) => ({ date: h.date, name: h.name, desc: h.estimate ? 'Expected date: confirmed after the moon is sighted.' : '' })), `${c.name} holidays ${Y}`), `holidays-${state.country}-${Y}.ics`);
});
$('#cal-wkics').addEventListener('click', () => save(ics(weekEvents(Y), `Week numbers ${Y}`), `week-numbers-${Y}.ics`));
todayLine();
render();
