// Netflix Wrapped: read a Netflix viewing-history export and work out the year's stats
// (bytebuddydev.com/tools/netflix-wrapped/). Pure functions, no DOM: tested with Node.
//
// Two files work:
//  - the quick one: Account → Profiles → a profile → Watch history → "Download all" (Title, Date; one profile)
//  - the full one from "Download your personal information": ViewingActivity.csv (Profile Name, Start Time,
//    Duration, Title, Supplemental Video Type...), which has real watch time and every profile.
// Netflix doesn't document the formats, so columns are found by name and the date order is worked out from the data.

const DAY = 86400000;
export const EST_EPISODE = 40; // minutes, only used when the file has no durations (said so on the page)
export const EST_MOVIE = 110;

/** RFC 4180 CSV → rows of cells. Handles quotes, "" escapes, commas and newlines inside quotes. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else q = false;
      } else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

// ---------------------------------------------------------------- dates
const nums = (s) => (String(s).match(/\d+/g) || []).map(Number);
const fullYear = (y) => (y < 100 ? 2000 + y : y);
const mk = (y, m, d) => {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const t = new Date(fullYear(y), m - 1, d, 12);
  return t.getMonth() === m - 1 ? t : null;
};

/** Turn the Date column into Dates. The order (M/D, D/M or Y-M-D) is decided once for the whole file. */
export function parseDates(list) {
  const parts = list.map(nums);
  const ymd = parts.filter((p) => p.length >= 3).every((p) => p[0] > 31);
  if (ymd) return parts.map((p) => (p.length >= 3 ? mk(p[0], p[1], p[2]) : null));
  let order = null;
  for (const p of parts) {
    if (p.length < 3) continue;
    if (p[0] > 12) { order = 'dmy'; break; }
    if (p[1] > 12) { order = 'mdy'; break; }
  }
  const as = (o) => parts.map((p) => (p.length < 3 ? null : o === 'dmy' ? mk(p[2], p[1], p[0]) : mk(p[2], p[0], p[1])));
  if (!order) {
    // Every day ≤ 12: pick the order that keeps the list sorted (Netflix lists newest first)
    const bad = (ds) => {
      let up = 0;
      let down = 0;
      for (let i = 1; i < ds.length; i++) if (ds[i] && ds[i - 1]) (ds[i] > ds[i - 1] ? up++ : ds[i] < ds[i - 1] && down++);
      return Math.min(up, down);
    };
    order = bad(as('dmy')) < bad(as('mdy')) ? 'dmy' : 'mdy';
  }
  return as(order).map((d, i) => d || (Date.parse(list[i]) ? new Date(new Date(list[i]).setHours(12, 0, 0, 0)) : null));
}

const toSecs = (s) => {
  const p = nums(s);
  if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
  if (p.length === 2) return p[0] * 60 + p[1];
  return 0;
};
const utc = (s) => {
  const p = nums(s);
  return p.length >= 5 ? new Date(Date.UTC(p[0], p[1] - 1, p[2], p[3], p[4], p[5] || 0)) : null;
};

/**
 * Read an export. Returns { kind: 'quick' | 'full', items: [{ title, date, secs, profile }], profiles } or null.
 * items are sorted oldest first.
 */
export function parseHistory(raw) {
  const rows = parseCsv(String(raw || '').replace(/^\uFEFF/, ''));
  if (rows.length < 1) return null;
  const head = rows[0].map((c) => c.trim().toLowerCase());
  const col = (name) => head.indexOf(name);
  let items;
  let kind;
  if (col('start time') >= 0 && col('title') >= 0) {
    kind = 'full';
    const [ti, st, du, pr, sup] = [col('title'), col('start time'), col('duration'), col('profile name'), col('supplemental video type')];
    items = rows.slice(1)
      .filter((r) => !(sup >= 0 && (r[sup] || '').trim())) // trailers, previews and other extras
      .map((r) => ({ title: (r[ti] || '').trim(), date: utc(r[st]), secs: du >= 0 ? toSecs(r[du]) : null, profile: pr >= 0 ? (r[pr] || '').trim() : '' }))
      .filter((x) => x.title && x.date && !isNaN(x.date));
  } else {
    let ti = col('title');
    let da = col('date');
    let body = rows.slice(1);
    if (ti < 0 || da < 0) {
      // no header row: Title, Date
      if (rows[0].length < 2 || nums(rows[0][1]).length < 3) return null;
      [ti, da, body] = [0, 1, rows];
    }
    kind = 'quick';
    const dates = parseDates(body.map((r) => r[da] || ''));
    items = body.map((r, i) => ({ title: (r[ti] || '').trim(), date: dates[i], secs: null, profile: '' })).filter((x) => x.title && x.date);
  }
  if (!items.length) return null;
  items.sort((a, b) => a.date - b.date);
  const profiles = [...new Set(items.map((x) => x.profile).filter(Boolean))];
  return { kind, items, profiles };
}

// ---------------------------------------------------------------- shows vs movies
const MARK = /^(?:season|series|part|volume|vol\.|chapter|book|collection|limited series|miniseries|temporada|staffel|saison|stagione)\b/i;

/** "Show: Season 1: Pilot" → { show: 'Show', episode: true }; a movie → { show: title, episode: false } */
export function splitTitle(title, prefixCount) {
  const parts = title.split(': ');
  if (parts.length >= 2 && (parts.length >= 3 || MARK.test(parts[1]) || (prefixCount?.get(parts[0]) || 0) >= 3)) return { show: parts[0].trim(), episode: true };
  return { show: title, episode: false };
}

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const bump = (m, k, by = 1) => m.set(k, (m.get(k) || 0) + by);
const top = (m, n) => [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n);

/** Years in the file with at least 3 titles, newest first. */
export function years(items) {
  const c = new Map();
  for (const x of items) bump(c, x.date.getFullYear());
  return [...c].filter(([, n]) => n >= 3).map(([y]) => y).sort((a, b) => b - a);
}

/** Every stat the page and the card show. year = null for all time; profile = '' for every profile. */
export function analyze(all, { year = null, profile = '' } = {}) {
  let items = all.filter((x) => (!year || x.date.getFullYear() === year) && (!profile || x.profile === profile));
  const timed = items.some((x) => x.secs != null);
  if (timed) {
    // the full report logs every play session: one title counts once per day, its time adds up
    const merged = new Map();
    for (const x of items) {
      const k = dayKey(x.date) + '\u0000' + x.title;
      const m = merged.get(k);
      if (m) m.secs += x.secs || 0;
      else merged.set(k, { ...x, secs: x.secs || 0 });
    }
    items = [...merged.values()].filter((x) => x.secs >= 60);
  }
  const prefix = new Map();
  for (const x of all) { const p = x.title.split(': '); if (p.length >= 2) bump(prefix, p[0]); }
  const shows = new Map();
  const movies = new Map();
  const days = new Map();
  const binges = new Map();
  const months = Array(12).fill(0);
  const weekdays = Array(7).fill(0);
  const hours = Array(24).fill(0);
  const titles = new Set();
  let episodes = 0;
  let secs = 0;
  for (const x of items) {
    const t = splitTitle(x.title, prefix);
    titles.add(t.show);
    if (t.episode) {
      episodes++;
      bump(shows, t.show);
      bump(binges, dayKey(x.date) + '\u0000' + t.show);
    } else bump(movies, t.show);
    bump(days, dayKey(x.date));
    months[x.date.getMonth()]++;
    weekdays[x.date.getDay()]++;
    if (timed) { hours[x.date.getHours()]++; secs += x.secs; }
  }
  const movieCount = items.length - episodes;
  const minutes = timed ? secs / 60 : episodes * EST_EPISODE + movieCount * EST_MOVIE;
  // longest run of days in a row
  let streak = 0;
  let run = 0;
  let last = null;
  for (const k of [...days.keys()].sort()) {
    const t = Date.parse(k + 'T12:00:00Z');
    run = last !== null && Math.round((t - last) / DAY) === 1 ? run + 1 : 1;
    streak = Math.max(streak, run);
    last = t;
  }
  const b = top(binges, 1)[0];
  const binge = b ? { day: b[0].split('\u0000')[0], show: b[0].split('\u0000')[1], count: b[1] } : null;
  const topShows = top(shows, 5);
  const weekend = items.length ? (weekdays[0] + weekdays[6]) / items.length : 0;
  const s = {
    total: items.length,
    episodes,
    movies: movieCount,
    showCount: shows.size,
    titleCount: titles.size,
    hours: minutes / 60,
    timed,
    first: items[0] || null,
    last: items[items.length - 1] || null,
    activeDays: days.size,
    streak,
    binge,
    topShows,
    topMovies: top(movies, 5),
    months,
    weekdays,
    hoursOfDay: timed ? hours : null,
    weekend,
    busiestDay: top(days, 1)[0] || null,
  };
  s.type = viewerType(s);
  return s;
}

/** One label for the card, from the strongest habit in the data. */
export function viewerType(s) {
  if (!s.total) return null;
  const pct = (x) => Math.round(x * 100);
  const loyal = s.topShows[0] && s.episodes >= 10 ? s.topShows[0][1] / s.episodes : 0;
  if (s.binge && s.binge.count >= 8) return { id: 'binger', icon: '🍿', title: 'The Binger', line: `${s.binge.count} episodes of ${s.binge.show} in one day` };
  if (loyal >= 0.4) return { id: 'loyal', icon: '💍', title: 'The Loyal Fan', line: `${pct(loyal)}% of your episodes were ${s.topShows[0][0]}` };
  if (s.movies >= 10 && s.movies / s.total >= 0.4) return { id: 'movies', icon: '🎬', title: 'The Movie Buff', line: `${s.movies} movies` };
  if (s.total >= 20 && s.weekend >= 0.5) return { id: 'weekend', icon: '🛋️', title: 'The Weekend Watcher', line: `${pct(s.weekend)}% of your watching on Saturdays and Sundays` };
  if (s.titleCount >= 40) return { id: 'explorer', icon: '🧭', title: 'The Explorer', line: `${s.titleCount} different shows and movies` };
  if (s.binge && s.binge.count >= 5) return { id: 'binger', icon: '🍿', title: 'The Binger', line: `${s.binge.count} episodes of ${s.binge.show} in one day` };
  return { id: 'casual', icon: '📺', title: 'The Casual Viewer', line: 'a little bit of everything' };
}

// ---------------------------------------------------------------- sample for the "Try a sample" button
/** A made-up history (invented titles) in the quick-download format, built the same way every time. */
export function sampleHistory() {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const SHOWS = [['Midnight Bakery', 4, 10], ['Orbit Lawyers', 3, 10], ['The Quiet Detective', 2, 8], ['Snack Wars', 4, 12], ['Desert Kings', 2, 8], ['Ocean Minds', 1, 6], ['Harbor Lights', 4, 10], ['Moon Garden Mysteries', 2, 10], ['Tiny Kitchen', 2, 10], ['Northern Shift', 2, 8], ['Pixel Street', 1, 9], ['Galaxy Gardeners', 1, 10]];
  const MOVIES = ['The Long Weekend', 'Red Comet', 'Fourteen Summers', 'Paper Lanterns', 'Last Stop: Harbor', 'Glass Garden', 'Night Market', 'The Second Envoy', 'Blue Hour', 'Tiny Giants'];
  // shows one after another, two at a time
  const eps = SHOWS.map(([name, seasons, n]) => Array.from({ length: seasons * n }, (_, i) => `${name}: Season ${Math.floor(i / n) + 1}: Episode ${(i % n) + 1}`));
  let next = 2;
  const on = [0, 1];
  const out = [];
  let mi = 0;
  for (let t = new Date(2025, 11, 1, 12); t < new Date(2026, 11, 19); t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1, 12)) {
    const weekend = t.getDay() === 0 || t.getDay() === 6;
    if (rnd() > (weekend ? 0.7 : 0.33)) continue;
    if (rnd() < 0.1 && mi < MOVIES.length) { out.push([MOVIES[mi++], t]); continue; }
    const k = on[Math.floor(rnd() * on.length)];
    if (k == null) continue;
    for (let n = 1 + Math.floor(rnd() * (weekend ? 3 : 2)); n > 0 && eps[k].length; n--) out.push([eps[k].shift(), t]);
    if (!eps[k].length) on.splice(on.indexOf(k), 1, ...(next < SHOWS.length ? [next++] : []));
  }
  // one big binge
  for (let e = 1; e <= 9; e++) out.push([`Pixel Street: Season 2: Episode ${e}`, new Date(2026, 6, 11, 12)]);
  out.sort((a, b) => b[1] - a[1]);
  const f = (d) => `${d.getMonth() + 1}/${d.getDate()}/${String(d.getFullYear()).slice(2)}`;
  return 'Title,Date\n' + out.map(([title, d]) => `"${title.replace(/"/g, '""')}","${f(d)}"`).join('\n') + '\n';
}
