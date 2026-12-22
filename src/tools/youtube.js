// YouTube Wrapped: read a Google Takeout YouTube watch history and work out the year's stats
// (bytebuddydev.com/tools/youtube-wrapped/). Pure functions, no DOM: tested with Node.
//
// Takeout gives watch-history.json (if "JSON" was picked under Multiple formats) or watch-history.html (the
// default). JSON: [{ header, title: "Watched <title>", titleUrl, subtitles: [{ name: channel, url }], time (ISO, UTC),
// details: [{ name: "From Google Ads" }] }]. HTML: one "outer-cell" per entry with the same facts as text, and the
// time written in the account's language. Ads, YouTube Music and removed videos are handled below.

const DAY = 86400000;

const WATCHED = /^Watched\s+/; // English exports; other languages keep their own word
const cleanTitle = (t) => String(t || '').replace(WATCHED, '').trim();
const isUrl = (t) => /^https?:\/\//.test(t);
const vid = (u) => (String(u || '').match(/[?&]v=([\w-]{6,})/) || String(u || '').match(/\/shorts\/([\w-]{6,})/) || [])[1] || '';
const decode = (s) => String(s)
  .replace(/<[^>]*>/g, '')
  .replace(/&nbsp;|\u202f|\u00a0/g, ' ')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .trim();

// ---------------------------------------------------------------- HTML dates
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** "Dec 21, 2026, 9:12:03 PM EST", "21 Dec 2026, 21:12:03 GMT", "21.12.2026, 21:12:03 MEZ", "2026/12/21 21:12:03" → wall-clock parts */
export function dateParts(s) {
  const str = String(s).replace(/[\u202f\u00a0]/g, ' ');
  const tm = str.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp]\.?\s?[Mm]\.?)?/);
  if (!tm) return null;
  let h = Number(tm[1]);
  const ap = tm[4] ? tm[4][0].toLowerCase() : '';
  if (ap === 'p' && h < 12) h += 12;
  if (ap === 'a' && h === 12) h = 0;
  const datePart = str.slice(0, tm.index);
  const w = datePart.toLowerCase().match(/[a-z]{3,}/g) || [];
  const m = w.map((x) => MON.indexOf(x.slice(0, 3))).find((i) => i >= 0);
  const n = (datePart.match(/\d+/g) || []).map(Number);
  const time = [h, Number(tm[2]), Number(tm[3] || 0)];
  if (m != null && m >= 0) {
    const y = n.find((x) => x > 31);
    const d = n.find((x) => x <= 31);
    return y && d ? { y, m: m + 1, d, time, order: 'named' } : null;
  }
  if (n.length < 3) return null;
  if (n[0] > 31) return { y: n[0], m: n[1], d: n[2], time, order: 'ymd' };
  return { a: n[0], b: n[1], y: n[2] < 100 ? 2000 + n[2] : n[2], time, order: 'ab' };
}

/** Parse a list of HTML time strings, working out D/M vs M/D once for the whole file. */
function parseHtmlTimes(list) {
  const parts = list.map(dateParts);
  let dmy = null;
  for (const p of parts) {
    if (!p || p.order !== 'ab') continue;
    if (p.a > 12) { dmy = true; break; }
    if (p.b > 12) { dmy = false; break; }
  }
  if (dmy == null) dmy = list.some((s) => /\d\.\d{1,2}\.\d/.test(s)); // 21.12.2026 is day-first; 12/21 defaults to US
  return parts.map((p) => {
    if (!p) return null;
    const [y, m, d] = p.order === 'ab' ? (dmy ? [p.y, p.b, p.a] : [p.y, p.a, p.b]) : [p.y, p.m, p.d];
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;
    const t = new Date(y, m - 1, d, ...p.time);
    return t.getMonth() === m - 1 ? t : null;
  });
}

// ---------------------------------------------------------------- parse
const item = (title, url, channel, channelUrl, date) => ({ title, url, id: vid(url), channel, channelUrl, date });

function fromJson(arr) {
  let ads = 0;
  let music = 0;
  const items = [];
  for (const e of arr) {
    if (!e || typeof e !== 'object' || !e.time) continue;
    if ((e.details || []).some((d) => /ads/i.test(d?.name || ''))) { ads++; continue; }
    if (/music/i.test(e.header || '') || String(e.titleUrl || '').includes('music.youtube.com')) { music++; continue; }
    const date = new Date(e.time);
    if (isNaN(date)) continue;
    const sub = (e.subtitles || [])[0] || {};
    items.push(item(cleanTitle(e.title), e.titleUrl || '', (sub.name || '').trim(), sub.url || '', date));
  }
  return { items, ads, music };
}

function fromHtml(html) {
  const cells = html.split(/<div class="outer-cell/).slice(1);
  if (!cells.length) return null;
  let ads = 0;
  let music = 0;
  const raw = [];
  for (const cell of cells) {
    const header = decode((cell.match(/<p class="mdl-typography--title">([\s\S]*?)<\/p>/) || [])[1] || '');
    const body = (cell.match(/<div class="content-cell[^"]*mdl-typography--body-1">([\s\S]*?)<\/div>/) || [])[1];
    if (!body) continue;
    if (/From Google Ads|Google Ads/.test(cell)) { ads++; continue; }
    if (/music/i.test(header) || body.includes('music.youtube.com')) { music++; continue; }
    const links = [...body.matchAll(/<a href="([^"]*)">([\s\S]*?)<\/a>/g)].map((x) => [decode(x[1]), decode(x[2])]);
    const lines = body.split(/<br\s*\/?>/).map(decode).filter(Boolean);
    const when = lines[lines.length - 1] || '';
    const video = links.find(([u]) => /watch\?v=|\/shorts\//.test(u));
    const chan = links.find(([u]) => /\/channel\/|\/@|\/user\/|\/c\//.test(u));
    raw.push({ title: video ? video[1] : cleanTitle(lines[0] || ''), url: video ? video[0] : '', channel: chan ? chan[1] : '', channelUrl: chan ? chan[0] : '', when });
  }
  const dates = parseHtmlTimes(raw.map((r) => r.when));
  const items = raw.map((r, i) => (dates[i] ? item(r.title, r.url, r.channel, r.channelUrl, dates[i]) : null)).filter(Boolean);
  return { items, ads, music };
}

/**
 * Read watch-history.json or watch-history.html.
 * Returns { items: [{ title, url, id, channel, channelUrl, date }] oldest first, ads, music } or null.
 */
export function parseHistory(raw) {
  const text = String(raw || '').replace(/^\uFEFF/, '').trim();
  let res = null;
  if (text.startsWith('[')) {
    try {
      const arr = JSON.parse(text);
      if (Array.isArray(arr)) res = fromJson(arr);
    } catch { return null; }
  } else if (/<html|outer-cell/i.test(text.slice(0, 5000)) || text.includes('outer-cell')) res = fromHtml(text);
  if (!res || !res.items.length) return null;
  res.items.sort((a, b) => a.date - b.date);
  return res;
}

// ---------------------------------------------------------------- stats
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const bump = (m, k, by = 1) => m.set(k, (m.get(k) || 0) + by);
const top = (m, n) => [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n);
const NIGHT = (h) => h < 5; // midnight to 4:59 am

/** Years in the file with at least 5 videos, newest first. */
export function years(items) {
  const c = new Map();
  for (const x of items) bump(c, x.date.getFullYear());
  return [...c].filter(([, n]) => n >= 5).map(([y]) => y).sort((a, b) => b - a);
}

/** Every stat the page and the card show. year = null for all time. */
export function analyze(all, { year = null } = {}) {
  const items = all.filter((x) => !year || x.date.getFullYear() === year);
  const channels = new Map();
  const videos = new Map(); // id → { title, channel, count }
  const days = new Map();
  const months = Array(12).fill(0);
  const weekdays = Array(7).fill(0);
  const hours = Array(24).fill(0);
  let removed = 0;
  for (const x of items) {
    if (x.channel) bump(channels, x.channel);
    else removed++;
    const key = x.id || (isUrl(x.title) ? '' : x.title);
    if (key && x.channel) {
      const v = videos.get(key);
      if (v) v.count++;
      else videos.set(key, { title: isUrl(x.title) ? 'a video' : x.title, channel: x.channel, count: 1 });
    }
    bump(days, dayKey(x.date));
    months[x.date.getMonth()]++;
    weekdays[x.date.getDay()]++;
    hours[x.date.getHours()]++;
  }
  let streak = 0;
  let run = 0;
  let last = null;
  for (const k of [...days.keys()].sort()) {
    const t = Date.parse(k + 'T12:00:00Z');
    run = last !== null && Math.round((t - last) / DAY) === 1 ? run + 1 : 1;
    streak = Math.max(streak, run);
    last = t;
  }
  const rewatched = [...videos.values()].filter((v) => v.count >= 2).sort((a, b) => b.count - a.count || (a.title < b.title ? -1 : 1));
  const night = hours.reduce((a, v, h) => a + (NIGHT(h) ? v : 0), 0);
  const total = items.length;
  const s = {
    total,
    channelCount: channels.size,
    topChannels: top(channels, 5),
    rewatched: rewatched.slice(0, 3),
    removed,
    activeDays: days.size,
    perDay: days.size ? total / days.size : 0,
    streak,
    busiestDay: top(days, 1)[0] || null,
    months,
    weekdays,
    hoursOfDay: hours,
    night: total ? night / total : 0,
    weekend: total ? (weekdays[0] + weekdays[6]) / total : 0,
    first: items.find((x) => x.channel) || items[0] || null,
    last: [...items].reverse().find((x) => x.channel) || items[items.length - 1] || null,
  };
  s.type = viewerType(s);
  return s;
}

/** One label for the card, from the strongest habit in the data. */
export function viewerType(s) {
  if (!s.total) return null;
  const pct = (x) => Math.round(x * 100);
  const fan = s.topChannels[0] && s.total >= 30 ? s.topChannels[0][1] / s.total : 0;
  const re = s.rewatched[0];
  if (fan >= 0.2) return { id: 'superfan', icon: '💛', title: 'The Superfan', line: `${pct(fan)}% of your videos were from ${s.topChannels[0][0]}` };
  if (s.total >= 30 && s.night >= 0.2) return { id: 'owl', icon: '🦉', title: 'The Night Owl', line: `${pct(s.night)}% of your videos after midnight` };
  if (re && re.count >= 8) return { id: 'rewatcher', icon: '🔁', title: 'The Rewatcher', line: `you watched "${re.title}" ${re.count} times` };
  if (s.busiestDay && s.busiestDay[1] >= 60) return { id: 'marathon', icon: '🏃', title: 'The Marathoner', line: `${s.busiestDay[1]} videos in one day` };
  if (s.streak >= 60) return { id: 'daily', icon: '📆', title: 'The Daily Regular', line: `${s.streak} days in a row on YouTube` };
  if (s.channelCount >= 150 || (s.total >= 50 && s.channelCount / s.total >= 0.6)) return { id: 'explorer', icon: '🧭', title: 'The Explorer', line: `${s.channelCount.toLocaleString('en-US')} different channels` };
  if (s.total >= 30 && s.weekend >= 0.5) return { id: 'weekend', icon: '🛋️', title: 'The Weekend Watcher', line: `${pct(s.weekend)}% of your videos on Saturdays and Sundays` };
  return { id: 'casual', icon: '📺', title: 'The Casual Viewer', line: 'a little bit of everything' };
}

// ---------------------------------------------------------------- sample for the "Try a sample" button
/** A made-up history (invented channels and titles) in the Takeout JSON format, built the same way every time. */
export function sampleHistory() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const CH = [
    ['Byte Sized Builds', 30, ['I built a game in 40 KB', 'Why your code is slow', 'The tiny bug that broke everything', 'Making a CPU from scratch', 'Fixing my worst code']],
    ['Kitchen Physics', 12, ['Why toast lands butter side down', 'The perfect boiled egg, tested', 'Is cast iron worth it?']],
    ['Lofi Desk Radio', 9, ['3 hours of rain and lofi beats', 'Late night coding mix']],
    ['Trail Cam Diaries', 8, ['A fox visits every night', 'What lives in my garden?']],
    ['Retro Game Lab', 10, ['How old games fit in 64 KB', 'Speedrun glitches explained', 'The cheat code nobody found']],
    ['Daily Space Brief', 7, ['A new moon found this week', 'How big is a black hole?']],
    ['Plant Rescue', 5, ['Saving a dying cactus', 'Repotting 40 plants']],
    ['Street Food Map', 6, ['Best noodles under $3', 'Night market tour']],
    ['Quick Maths Tricks', 4, ['Multiply anything in your head', 'Why 0.999… equals 1']],
    ['Tiny House Tours', 4, ['A home in a bus', 'A 9 m² flat that fits everything']],
  ];
  const weight = CH.reduce((a, c) => a + c[1], 0);
  const pick = () => { let r = rnd() * weight; for (const c of CH) if ((r -= c[1]) < 0) return c; return CH[0]; };
  const out = [];
  const seen = new Map();
  const add = ([name, , titles], t, title) => {
    const k = seen.get(name) || 0;
    const repeat = Boolean(title);
    if (!title) { seen.set(name, k + 1); title = titles[k % titles.length] + (k >= titles.length ? ` (part ${Math.floor(k / titles.length) + 1})` : ''); }
    const v = 's' + name.replace(/\W/g, '').slice(0, 8) + (repeat ? 'r' : k);
    out.push({ header: 'YouTube', title: 'Watched ' + title, titleUrl: 'https://www.youtube.com/watch?v=' + v, subtitles: [{ name, url: 'https://www.youtube.com/channel/sample-' + name.replace(/\W/g, '') }], time: t.toISOString(), products: ['YouTube'], activityControls: ['YouTube watch history'] });
  };
  for (let t = new Date(2025, 11, 1, 8); t < new Date(2026, 11, 20); t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1, 8)) {
    const weekend = t.getDay() === 0 || t.getDay() === 6;
    if (rnd() > (weekend ? 0.92 : 0.8)) continue;
    const n = 1 + Math.floor(rnd() * (weekend ? 7 : 4));
    for (let i = 0; i < n; i++) {
      const late = rnd() < 0.3;
      const h = late ? (22 + Math.floor(rnd() * 4)) % 24 : 12 + Math.floor(rnd() * 10);
      add(pick(), new Date(t.getFullYear(), t.getMonth(), t.getDate(), h % 24, Math.floor(rnd() * 60)));
    }
  }
  // the song on repeat, and an ad that gets left out
  for (let i = 0; i < 9; i++) add(CH[2], new Date(2026, 2 + i, 4, 23, 30), '3 hours of rain and lofi beats');
  out.push({ header: 'YouTube', title: 'Watched A sample ad', titleUrl: 'https://www.youtube.com/watch?v=ad', time: new Date(2026, 5, 1, 12).toISOString(), details: [{ name: 'From Google Ads' }] });
  out.sort((a, b) => (a.time < b.time ? 1 : -1));
  return JSON.stringify(out);
}
