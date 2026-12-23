// Visit counter for bytebuddydev.com, stored in Cloudflare D1 (binding DB).
//
// POST /hit   { k: 'view' | 'use' | 'read', p: '/tools/x/', r: 'google.com', l: 1 }  (sent by the site with sendBeacon)
//   Stored per event: time, kind, page path, the site the visitor came from (host only), country (from Cloudflare),
//   device type (mobile / tablet / desktop) and whether it was the first page of the visit.
//   Not stored: IP address, user agent, cookies or any id, so visits can't be linked to a person.
// GET  /stats?days=30&tz=300   Authorization: Bearer <ADMIN_KEY>   → totals for the private admin page.
// The Bugsy chat counts one 'chat' event per message (see index.js).

export const COUNT_ORIGINS = ['https://bytebuddydev.com', 'https://www.bytebuddydev.com']; // localhost visits don't count
const KINDS = ['view', 'use', 'read', 'chat'];
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|python|curl|wget|node-fetch|axios/i;
const KEEP_DAYS = 400;

export const deviceOf = (ua = '') => (/iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'mobile' : 'desktop');

export const cleanPath = (p) => {
  if (typeof p !== 'string') return null;
  const s = p.toLowerCase().slice(0, 120);
  return /^\/[a-z0-9\-_/.]*$/.test(s) ? s : null;
};
export const cleanRef = (r) => {
  if (typeof r !== 'string' || !r) return '';
  const s = r.toLowerCase().replace(/^www\./, '').slice(0, 80);
  return /^[a-z0-9.\-]+$/.test(s) ? s : '';
};

export const record = (env, kind, path, ref, land, request) => {
  if (!env.DB || !KINDS.includes(kind) || !path) return null;
  const ua = request.headers.get('User-Agent') || '';
  if (BOT.test(ua)) return null;
  const country = String(request.cf?.country || 'XX').slice(0, 2).toUpperCase();
  return env.DB.prepare('INSERT INTO ev (ts, kind, path, ref, country, device, land) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(Date.now(), kind, path, ref, country, deviceOf(ua), land ? 1 : 0)
    .run()
    .catch((e) => console.log('stats insert', e?.message));
};

// path of the page that sent the request, from its Referer header (the chat doesn't send it in the body)
export const refererPath = (request) => {
  try {
    return cleanPath(new URL(request.headers.get('Referer') || '').pathname);
  } catch {
    return null;
  }
};

const sameKey = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length || !b) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

export const handleHit = async (request, env, ctx) => {
  const origin = request.headers.get('Origin') || '';
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  if (!COUNT_ORIGINS.includes(origin)) return new Response(null, { status: 204 });
  if (env.HITS) {
    const ok = await env.HITS.limit({ key: request.headers.get('CF-Connecting-IP') || 'local' });
    if (!ok.success) return new Response(null, { status: 204 });
  }
  let b;
  try {
    b = JSON.parse((await request.text()).slice(0, 500));
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!['view', 'use', 'read'].includes(b?.k)) return new Response(null, { status: 400 });
  const job = record(env, b.k, cleanPath(b.p), cleanRef(b.r), b.l === 1, request);
  if (job) ctx?.waitUntil ? ctx.waitUntil(job) : await job;
  return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } });
};

export const handleStats = async (request, env, origin) => {
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': origin, Vary: 'Origin' };
  const key = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
  if (!sameKey(key, env.ADMIN_KEY)) return new Response(JSON.stringify({ error: 'wrong key' }), { status: 401, headers });
  if (!env.DB) return new Response(JSON.stringify({ error: 'no database' }), { status: 500, headers });
  const url = new URL(request.url);
  const days = Math.min(Math.max(parseInt(url.searchParams.get('days'), 10) || 30, 1), 365);
  const tz = Math.min(Math.max(parseInt(url.searchParams.get('tz'), 10) || 0, -840), 840); // minutes east of UTC
  const now = Date.now();
  // midnight (in the admin's time zone) days-1 days ago
  const shifted = now + tz * 60_000;
  const since = shifted - (shifted % 86_400_000) - (days - 1) * 86_400_000 - tz * 60_000;
  const day = `date(ts / 1000 + ${tz * 60}, 'unixepoch')`;
  const q = (sql, ...a) => env.DB.prepare(sql).bind(since, ...a).all().then((r) => r.results || []);
  const [daily, pages, refs, countries, devices, live] = await Promise.all([
    q(`SELECT ${day} AS day, SUM(land) AS visits, SUM(kind = 'view') AS views, SUM(kind = 'use') AS uses, SUM(kind = 'read') AS reads, SUM(kind = 'chat') AS chats FROM ev WHERE ts >= ? GROUP BY day ORDER BY day`),
    q(`SELECT path, SUM(kind = 'view') AS views, SUM(kind = 'use') AS uses, SUM(kind = 'read') AS reads, SUM(kind = 'chat') AS chats FROM ev WHERE ts >= ? GROUP BY path ORDER BY views DESC, uses DESC LIMIT 60`),
    q(`SELECT ref, COUNT(*) AS visits FROM ev WHERE ts >= ? AND land = 1 GROUP BY ref ORDER BY visits DESC LIMIT 30`),
    q(`SELECT country, COUNT(*) AS visits FROM ev WHERE ts >= ? AND land = 1 GROUP BY country ORDER BY visits DESC LIMIT 40`),
    q(`SELECT device, COUNT(*) AS visits FROM ev WHERE ts >= ? AND land = 1 GROUP BY device ORDER BY visits DESC`),
    env.DB.prepare(`SELECT COUNT(*) AS views FROM ev WHERE ts >= ? AND kind = 'view'`).bind(now - 30 * 60_000).all().then((r) => r.results?.[0]?.views || 0),
  ]);
  // keep the table small: drop events older than KEEP_DAYS (cheap, runs when you open the admin page)
  await env.DB.prepare('DELETE FROM ev WHERE ts < ?').bind(now - KEEP_DAYS * 86_400_000).run();
  return new Response(JSON.stringify({ days, tz, since, daily, pages, refs, countries, devices, live }), { status: 200, headers });
};
