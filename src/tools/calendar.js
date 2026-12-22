// Year calendar with ISO week numbers and public holidays (bytebuddydev.com/tools/2027-calendar/).
// Pure functions, no DOM: used by the page script and by build.mjs (the static calendar and week table).
// Days are 'YYYY-MM-DD' strings; maths uses UTC so time zones and daylight saving never shift a day.

const DAY = 86400000;
const pad = (n) => String(n).padStart(2, '0');
export const key = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`; // m is 1-12
const ms = (k) => Date.parse(k + 'T00:00:00Z');
const fromMs = (t) => { const d = new Date(t); return key(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); };
export const addDays = (k, n) => fromMs(ms(k) + n * DAY);
export const weekday = (k) => new Date(ms(k)).getUTCDay(); // 0 = Sunday
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

// ---------------------------------------------------------------- ISO 8601 weeks
/** ISO week of a day: weeks start on Monday, week 1 holds the year's first Thursday. → { year, week } */
export function isoWeek(k) {
  const thu = addDays(k, 3 - ((weekday(k) + 6) % 7));
  const y = Number(thu.slice(0, 4));
  return { year: y, week: Math.floor((ms(thu) - ms(key(y, 1, 1))) / DAY / 7) + 1 };
}
export const weeksInYear = (y) => isoWeek(key(y, 12, 28)).week;
/** Monday of ISO week 1 */
export const week1Monday = (y) => { const j4 = key(y, 1, 4); return addDays(j4, -((weekday(j4) + 6) % 7)); };
/** [{ week, start (Mon), end (Sun) }] for every ISO week of the year */
export function weekTable(y) {
  const first = week1Monday(y);
  return Array.from({ length: weeksInYear(y) }, (_, i) => ({ week: i + 1, start: addDays(first, i * 7), end: addDays(first, i * 7 + 6) }));
}

/** A month as rows of 7 cells (null = blank). weekStart 1 = Monday, 0 = Sunday. Each row carries its ISO week. */
export function monthGrid(y, m, weekStart = 1) {
  const first = key(y, m, 1);
  const lead = (weekday(first) - weekStart + 7) % 7;
  const n = daysInMonth(y, m);
  const cells = [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => key(y, m, i + 1))];
  while (cells.length % 7) cells.push(null);
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) {
    const days = cells.slice(i, i + 7);
    const any = days.find(Boolean);
    // the ISO week is the week of the row's Monday (works for Sunday-first rows too)
    const mon = addDays(any, -((weekday(any) + 6) % 7));
    rows.push({ week: isoWeek(weekStart === 0 && weekday(any) === 0 ? addDays(any, 1) : mon).week, days });
  }
  return rows;
}

/** Facts for the page: weekday of Jan 1 and Dec 31, leap year, ISO weeks, week 1 start. */
export function yearFacts(y) {
  return { days: isLeap(y) ? 366 : 365, leap: isLeap(y), starts: DAYS[weekday(key(y, 1, 1))], ends: DAYS[weekday(key(y, 12, 31))], weeks: weeksInYear(y), week1: week1Monday(y) };
}

// ---------------------------------------------------------------- holidays
/** Easter Sunday (Gregorian, anonymous algorithm) */
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return key(y, month, day);
}
/** nth weekday (0 = Sun) of a month; n = -1 for the last one */
export function nth(y, m, wd, n) {
  if (n > 0) { const f = key(y, m, 1); return addDays(f, ((wd - weekday(f) + 7) % 7) + (n - 1) * 7); }
  const l = key(y, m, daysInMonth(y, m));
  return addDays(l, -((weekday(l) - wd + 7) % 7));
}
const isWeekend = (k) => weekday(k) === 0 || weekday(k) === 6;

/** Dates in the Umm al-Qura Islamic calendar that fall in year y: [{ date, m, d }] (estimates: sighting can move them a day) */
function hijriDays(y, wanted) {
  let fmt;
  try { fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', timeZone: 'UTC' }); } catch { return []; }
  const out = [];
  for (let k = key(y, 1, 1); k.startsWith(String(y)); k = addDays(k, 1)) {
    const p = fmt.formatToParts(new Date(ms(k) + 12 * 3600000));
    const m = Number(p.find((x) => x.type === 'month')?.value);
    const d = Number(p.find((x) => x.type === 'day')?.value);
    const w = wanted.find((x) => x.m === m && x.d === d);
    if (w) out.push({ date: k, name: w.name });
  }
  return out;
}

// Substitute days when a holiday lands on a weekend.
// 'nearest': Saturday → Friday, Sunday → Monday (US federal). 'next': the next weekday not already a holiday (UK, AU, CA).
function observe(list, rule, which) {
  const out = [];
  const taken = new Set(list.map((h) => h.date));
  for (const h of list) {
    out.push(h);
    if (!which.includes(h.name) || !isWeekend(h.date)) continue;
    let sub;
    if (rule === 'nearest') sub = addDays(h.date, weekday(h.date) === 6 ? -1 : 1);
    else { sub = h.date; do sub = addDays(sub, 1); while (isWeekend(sub) || taken.has(sub)); }
    taken.add(sub);
    out.push({ date: sub, name: h.name + (rule === 'nearest' ? ' (observed)' : ' (substitute day)'), sub: true });
  }
  return out;
}

export const COUNTRIES = {
  us: { name: 'United States', note: 'Federal holidays. When one falls on a Saturday it is observed on Friday; on a Sunday, on Monday. States and employers can differ.', src: 'https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/' },
  uk: { name: 'United Kingdom (England and Wales)', note: 'Bank holidays in England and Wales. Scotland and Northern Ireland have a few different days.', src: 'https://www.gov.uk/bank-holidays' },
  ca: { name: 'Canada', note: 'Federal statutory holidays. Each province sets its own list, so check yours (Easter Monday, for example, is mainly for federal workers).', src: 'https://www.canada.ca/en/revenue-agency/services/tax/public-holidays.html' },
  au: { name: 'Australia', note: 'National public holidays. States and territories add their own (like the King\'s Birthday and Labour Day) and some move Anzac Day when it falls on a weekend.', src: 'https://www.australia.gov.au/public-holidays' },
  pk: { name: 'Pakistan', note: 'Islamic holidays are expected dates from the Umm al-Qura calendar. The government confirms them after the moon is sighted, so they can move by a day, and the number of Eid days is announced each year.', src: 'https://cabinet.gov.pk/' },
};

/** Public holidays for a country code in COUNTRIES, sorted. [{ date, name, sub?, estimate? }] */
export function holidays(y, c) {
  const e = easter(y);
  let list = [];
  if (c === 'us') {
    list = [
      { date: key(y, 1, 1), name: 'New Year\'s Day' },
      { date: nth(y, 1, 1, 3), name: 'Martin Luther King Jr. Day' },
      { date: nth(y, 2, 1, 3), name: 'Washington\'s Birthday (Presidents\' Day)' },
      { date: nth(y, 5, 1, -1), name: 'Memorial Day' },
      { date: key(y, 6, 19), name: 'Juneteenth' },
      { date: key(y, 7, 4), name: 'Independence Day' },
      { date: nth(y, 9, 1, 1), name: 'Labor Day' },
      { date: nth(y, 10, 1, 2), name: 'Columbus Day' },
      { date: key(y, 11, 11), name: 'Veterans Day' },
      { date: nth(y, 11, 4, 4), name: 'Thanksgiving Day' },
      { date: key(y, 12, 25), name: 'Christmas Day' },
    ];
    list = observe(list, 'nearest', list.map((h) => h.name));
    // next year's New Year's Day on a Saturday is observed on Dec 31 of this year
    if (weekday(key(y + 1, 1, 1)) === 6) list.push({ date: key(y, 12, 31), name: 'New Year\'s Day ' + (y + 1) + ' (observed)', sub: true });
    list = list.filter((h) => h.date.startsWith(String(y)));
  } else if (c === 'uk') {
    list = [
      { date: key(y, 1, 1), name: 'New Year\'s Day' },
      { date: addDays(e, -2), name: 'Good Friday' },
      { date: addDays(e, 1), name: 'Easter Monday' },
      { date: nth(y, 5, 1, 1), name: 'Early May bank holiday' },
      { date: nth(y, 5, 1, -1), name: 'Spring bank holiday' },
      { date: nth(y, 8, 1, -1), name: 'Summer bank holiday' },
      { date: key(y, 12, 25), name: 'Christmas Day' },
      { date: key(y, 12, 26), name: 'Boxing Day' },
    ];
    list = observe(list, 'next', ['New Year\'s Day', 'Christmas Day', 'Boxing Day']);
  } else if (c === 'ca') {
    const vic = addDays(key(y, 5, 25), -(((weekday(key(y, 5, 25)) + 6) % 7) || 7)); // Monday before May 25
    list = [
      { date: key(y, 1, 1), name: 'New Year\'s Day' },
      { date: addDays(e, -2), name: 'Good Friday' },
      { date: addDays(e, 1), name: 'Easter Monday' },
      { date: vic, name: 'Victoria Day' },
      { date: key(y, 7, 1), name: 'Canada Day' },
      { date: nth(y, 9, 1, 1), name: 'Labour Day' },
      { date: key(y, 9, 30), name: 'National Day for Truth and Reconciliation' },
      { date: nth(y, 10, 1, 2), name: 'Thanksgiving' },
      { date: key(y, 11, 11), name: 'Remembrance Day' },
      { date: key(y, 12, 25), name: 'Christmas Day' },
      { date: key(y, 12, 26), name: 'Boxing Day' },
    ];
    list = observe(list, 'next', ['New Year\'s Day', 'Christmas Day', 'Boxing Day']);
    const cd = list.find((h) => h.name === 'Canada Day');
    if (weekday(cd.date) === 0) list.push({ date: key(y, 7, 2), name: 'Canada Day (substitute day)', sub: true });
  } else if (c === 'au') {
    list = [
      { date: key(y, 1, 1), name: 'New Year\'s Day' },
      { date: key(y, 1, 26), name: 'Australia Day' },
      { date: addDays(e, -2), name: 'Good Friday' },
      { date: addDays(e, 1), name: 'Easter Monday' },
      { date: key(y, 4, 25), name: 'Anzac Day' },
      { date: key(y, 12, 25), name: 'Christmas Day' },
      { date: key(y, 12, 26), name: 'Boxing Day' },
    ];
    list = observe(list, 'next', ['New Year\'s Day', 'Australia Day', 'Christmas Day', 'Boxing Day']);
  } else if (c === 'pk') {
    list = [
      { date: key(y, 2, 5), name: 'Kashmir Solidarity Day' },
      { date: key(y, 3, 23), name: 'Pakistan Day' },
      { date: key(y, 5, 1), name: 'Labour Day' },
      { date: key(y, 8, 14), name: 'Independence Day' },
      { date: key(y, 11, 9), name: 'Iqbal Day' },
      { date: key(y, 12, 25), name: 'Quaid-e-Azam Day' },
      ...hijriDays(y, [
        { m: 10, d: 1, name: 'Eid ul Fitr' }, { m: 10, d: 2, name: 'Eid ul Fitr (day 2)' }, { m: 10, d: 3, name: 'Eid ul Fitr (day 3)' },
        { m: 12, d: 10, name: 'Eid ul Adha' }, { m: 12, d: 11, name: 'Eid ul Adha (day 2)' }, { m: 12, d: 12, name: 'Eid ul Adha (day 3)' },
        { m: 1, d: 9, name: 'Ashura (9 Muharram)' }, { m: 1, d: 10, name: 'Ashura (10 Muharram)' },
        { m: 3, d: 12, name: 'Eid Milad un Nabi' },
      ]).map((h) => ({ ...h, estimate: true })),
    ];
  }
  return list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

// ---------------------------------------------------------------- .ics export
const icsDate = (k) => k.replace(/-/g, '');
const icsText = (s) => s.replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
/** An iCalendar file of all-day events: [{ date, name, desc? }] */
export function ics(events, calName, stamp = '20261222T000000Z') {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//bytebuddydev.com//Calendar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsText(calName)];
  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:${icsDate(e.date)}-${e.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}@bytebuddydev.com`, 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + icsDate(e.date), 'DTEND;VALUE=DATE:' + icsDate(addDays(e.date, 1)), 'SUMMARY:' + icsText(e.name), 'TRANSP:TRANSPARENT');
    if (e.desc) lines.push('DESCRIPTION:' + icsText(e.desc));
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
/** One all-day event on each Monday: "Week 1" ... */
export const weekEvents = (y) => weekTable(y).map((w) => ({ date: w.start, name: `Week ${w.week}`, desc: `ISO week ${w.week} of ${y}: ${w.start} to ${w.end}` }));

// ---------------------------------------------------------------- HTML (shared by build.mjs and the page script)
const escH = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
/** The 12 months as HTML tables. hol: Map date → [names]; today: 'YYYY-MM-DD' or '' */
export function yearHtml(y, { weekStart = 1, weeks = true, hol = new Map(), today = '' } = {}) {
  const heads = Array.from({ length: 7 }, (_, i) => SHORT[(i + weekStart) % 7]);
  return MONTHS.map((name, mi) => {
    const rows = monthGrid(y, mi + 1, weekStart).map((r) => `<tr>${weeks ? `<th scope="row" class="cal-wk" title="Week ${r.week}">${r.week}</th>` : ''}${r.days.map((d) => {
      if (!d) return '<td></td>';
      const h = hol.get(d);
      const cls = [isWeekend(d) ? 'we' : '', h ? 'hol' : '', d === today ? 'today' : ''].filter(Boolean).join(' ');
      return `<td${cls ? ` class="${cls}"` : ''}${h ? ` title="${escH(h.join(', '))}"` : ''}>${Number(d.slice(8))}</td>`;
    }).join('')}</tr>`).join('');
    return `<div class="cal-month"><h3>${name} ${y}</h3><table><thead><tr>${weeks ? '<th class="cal-wk" scope="col" title="ISO week number">Wk</th>' : ''}${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }).join('');
}
const fmt = (k, o) => new Date(ms(k)).toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
export const niceDay = (k) => fmt(k, { weekday: 'short', month: 'short', day: 'numeric' });
/** Holiday list rows: date, weekday, name */
export const holidayRows = (list) => list.map((h) => `<tr${h.sub ? ' class="sub"' : ''}><td>${fmt(h.date, { month: 'short', day: 'numeric' })}</td><td>${fmt(h.date, { weekday: 'long' })}</td><td>${escH(h.name)}${h.estimate ? ' <small>(expected)</small>' : ''}</td></tr>`).join('');
