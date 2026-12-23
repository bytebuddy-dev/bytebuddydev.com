// Private stats page (served by the Worker at a secret address, see worker/src/admin-page.js). Reads totals from the Worker's /stats with the admin key.
// The key is kept in this browser's localStorage only after you sign in here.
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = (n) => Number(n || 0).toLocaleString('en-US');
const base = (document.documentElement.dataset.statsUrl || '').replace(/\/hit$/, '');
const KEY = 'bb-admin-key';
const regions = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
const flag = (cc) => (/^[A-Z]{2}$/.test(cc) && cc !== 'XX' ? String.fromCodePoint(...[...cc].map((c) => 127397 + c.charCodeAt(0))) : '🌐');
const country = (cc) => {
  if (cc === 'XX' || cc === 'T1') return 'Unknown';
  try { return regions?.of(cc) || cc; } catch { return cc; }
};
const dayLabel = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short', timeZone: 'UTC' });

let days = Number(sessionStorage.getItem('bb-admin-days')) || 7;

const login = $('#ad-login');
const out = $('#ad-out');
const note = $('#ad-note');

async function load() {
  const key = localStorage.getItem(KEY);
  if (!key) { login.hidden = false; out.hidden = true; return; }
  note.textContent = 'Loading…';
  let res;
  try {
    res = await fetch(`${base}/stats?days=${days}&tz=${-new Date().getTimezoneOffset()}`, { headers: { Authorization: 'Bearer ' + key }, cache: 'no-store' });
  } catch {
    note.textContent = "Couldn't reach the stats server. Check your connection and try again.";
    return;
  }
  if (res.status === 401) {
    localStorage.removeItem(KEY);
    login.hidden = false; out.hidden = true;
    note.textContent = 'That key is wrong. Try again.';
    return;
  }
  if (!res.ok) { note.textContent = `The stats server answered ${res.status}. Try again in a minute.`; return; }
  const data = await res.json();
  login.hidden = true; out.hidden = false; note.textContent = '';
  render(data);
}

function fillDays(data) {
  const byDay = new Map(data.daily.map((d) => [d.day, d]));
  const list = [];
  const tz = data.tz * 60_000;
  for (let i = data.days - 1; i >= 0; i--) {
    const d = new Date(Date.now() + tz - i * 86_400_000).toISOString().slice(0, 10);
    list.push({ day: d, visits: 0, views: 0, uses: 0, reads: 0, chats: 0, ...byDay.get(d) });
  }
  return list;
}

function render(data) {
  const daily = fillDays(data);
  const sum = (k) => daily.reduce((a, d) => a + (d[k] || 0), 0);
  $('#ad-range').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.days) === days)));
  $('#ad-kpis').innerHTML = [
    ['Visits', sum('visits'), 'first page of each visit'],
    ['Page views', sum('views'), 'every page opened'],
    ['Tool uses', sum('uses'), 'someone used a tool'],
    ['Posts read', sum('reads'), 'scrolled 70% of a post'],
    ['Bugsy chats', sum('chats'), 'messages to Bugsy'],
    ['Right now', data.live, 'page views, last 30 min'],
  ].map(([t, n, s]) => `<div class="ad-kpi"><span>${t}</span><strong>${fmt(n)}</strong><small>${s}</small></div>`).join('');

  // daily visits: one series, so no legend; hover or focus a bar for the numbers
  const max = Math.max(1, ...daily.map((d) => d.visits));
  const chart = $('#ad-chart');
  chart.innerHTML = `<div class="ad-bars" style="--n:${daily.length}">${daily.map((d, i) => `<button type="button" class="ad-bar" data-i="${i}" aria-label="${esc(dayLabel(d.day))}: ${d.visits} visits, ${d.views} page views, ${d.uses} tool uses"><span style="height:${(d.visits / max) * 100}%"></span></button>`).join('')}</div>
<div class="ad-axis"><span>${esc(dayLabel(daily[0].day))}</span><span>Busiest day: ${fmt(Math.max(0, ...daily.map((d) => d.visits)))} visits</span><span>${esc(dayLabel(daily.at(-1).day))}</span></div>
<div class="ad-tip" role="status" hidden></div>`;
  const tip = chart.querySelector('.ad-tip');
  const show = (btn) => {
    const d = daily[btn.dataset.i];
    tip.innerHTML = `<b>${esc(dayLabel(d.day))}</b><span>${fmt(d.visits)} visits</span><span>${fmt(d.views)} page views</span><span>${fmt(d.uses)} tool uses · ${fmt(d.reads)} reads · ${fmt(d.chats)} chats</span>`;
    tip.hidden = false;
    const r = btn.getBoundingClientRect(), c = chart.getBoundingClientRect();
    tip.style.left = Math.min(Math.max(r.left - c.left + r.width / 2, 90), c.width - 90) + 'px';
  };
  chart.querySelectorAll('.ad-bar').forEach((b) => {
    b.addEventListener('mouseenter', () => show(b));
    b.addEventListener('focus', () => show(b));
    b.addEventListener('mouseleave', () => (tip.hidden = true));
    b.addEventListener('blur', () => (tip.hidden = true));
  });
  $('#ad-daytable').innerHTML = `<table><thead><tr><th>Day</th><th>Visits</th><th>Views</th><th>Uses</th><th>Reads</th><th>Chats</th></tr></thead><tbody>${[...daily].reverse().map((d) => `<tr><td>${esc(dayLabel(d.day))}</td><td>${fmt(d.visits)}</td><td>${fmt(d.views)}</td><td>${fmt(d.uses)}</td><td>${fmt(d.reads)}</td><td>${fmt(d.chats)}</td></tr>`).join('')}</tbody></table>`;

  const share = (rows, label, n = 'visits') => {
    const total = rows.reduce((a, r) => a + r[n], 0) || 1;
    return rows.length
      ? `<ul class="ad-share">${rows.map((r) => `<li><span class="ad-sl">${label(r)}</span><span class="ad-sn">${fmt(r[n])} <small>${Math.round((r[n] / total) * 100)}%</small></span><i style="width:${(r[n] / total) * 100}%"></i></li>`).join('')}</ul>`
      : '<p class="ad-empty">Nothing yet.</p>';
  };
  $('#ad-refs').innerHTML = share(data.refs, (r) => (r.ref ? esc(r.ref) : 'Direct, bookmark or app'));
  $('#ad-countries').innerHTML = share(data.countries, (r) => `${flag(r.country)} ${esc(country(r.country))}`);
  $('#ad-devices').innerHTML = share(data.devices, (r) => ({ mobile: '📱 Phone', tablet: '📟 Tablet', desktop: '💻 Computer' })[r.device] || esc(r.device));
  $('#ad-pages').innerHTML = data.pages.length
    ? `<table><thead><tr><th>Page</th><th>Views</th><th>Uses</th><th>Reads</th><th>Chats</th></tr></thead><tbody>${data.pages.map((p) => `<tr><td><a href="https://bytebuddydev.com${esc(p.path)}" target="_blank" rel="noopener">${esc(p.path)}</a></td><td>${fmt(p.views)}</td><td>${p.uses ? fmt(p.uses) : '–'}</td><td>${p.reads ? fmt(p.reads) : '–'}</td><td>${p.chats ? fmt(p.chats) : '–'}</td></tr>`).join('')}</tbody></table>`
    : '<p class="ad-empty">No visits counted yet. They start from the moment the counter went live.</p>';
  $('#ad-updated').textContent = `Updated ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
}

login.addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('#ad-key').value.trim();
  if (!v) return;
  localStorage.setItem(KEY, v);
  $('#ad-key').value = '';
  load();
});
$('#ad-range').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-days]');
  if (!b) return;
  days = Number(b.dataset.days);
  sessionStorage.setItem('bb-admin-days', days);
  load();
});
$('#ad-refresh').addEventListener('click', load);
$('#ad-logout').addEventListener('click', () => {
  localStorage.removeItem(KEY);
  login.hidden = false; out.hidden = true;
  note.textContent = 'Signed out on this browser.';
});
load();
