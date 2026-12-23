// The private stats page. The Worker serves it only at the secret address in env.ADMIN_PATH (a Worker secret),
// so the address isn't in this public repo. The page still needs the admin key to show anything.
const SITE = 'https://bytebuddydev.com';

export const adminHtml = (origin, stamp = Date.now()) => `<!doctype html>
<html lang="en" data-stats-url="${origin}/hit">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Stats · Byte Buddy</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Inter:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="${SITE}/assets/site.css?v=${stamp}">
<script type="module" src="${SITE}/assets/admin.js?v=${stamp}"></script>
</head>
<body>
<main id="main">
<div class="wrap page-hero ad-hero"><span class="eyebrow">🔒 Private</span><h1>Site <span class="hl">stats</span></h1><p class="lead">Visits, where people come from and which tools they use. No IPs or cookies are stored.</p></div>
<div class="wrap ad-wrap">
<form class="panel ad-login" id="ad-login" hidden><label for="ad-key">Admin key</label><div class="ad-row"><input id="ad-key" type="password" autocomplete="current-password" required><button class="btn btn-primary" type="submit">Show stats</button></div></form>
<p class="ad-note" id="ad-note" role="status"></p>
<div id="ad-out" hidden>
  <div class="ad-top"><div class="ad-range" id="ad-range" role="group" aria-label="Time range"><button type="button" data-days="1">Today</button><button type="button" data-days="7">7 days</button><button type="button" data-days="30">30 days</button><button type="button" data-days="90">90 days</button></div><span class="ad-updated" id="ad-updated"></span><button type="button" class="link-btn" id="ad-refresh">Refresh</button><button type="button" class="link-btn" id="ad-logout">Sign out</button></div>
  <p class="ad-hint ad-self">Your own visits count too. To stop that, open <a href="https://bytebuddydev.com/?bb-exclude=on" target="_blank" rel="noopener">bytebuddydev.com/?bb-exclude=on</a> once in each browser you use (phone too). <a href="https://bytebuddydev.com/?bb-exclude=off" target="_blank" rel="noopener">Undo</a>.</p>
  <div class="ad-kpis" id="ad-kpis"></div>
  <section class="ad-card"><h2>Visits per day</h2><div class="ad-chart" id="ad-chart"></div><details class="ad-details"><summary>Show as a table</summary><div class="ad-table" id="ad-daytable"></div></details></section>
  <div class="ad-grid">
    <section class="ad-card"><h2>Where visitors come from</h2><div id="ad-refs"></div></section>
    <section class="ad-card"><h2>Countries</h2><div id="ad-countries"></div></section>
    <section class="ad-card"><h2>Devices</h2><div id="ad-devices"></div></section>
  </div>
  <section class="ad-card"><h2>Pages</h2><p class="ad-hint">Uses = someone clicked, typed or dropped a file in the tool. Reads = scrolled through 70% of a post.</p><div class="ad-table" id="ad-pages"></div></section>
</div>
</div>
</main>
</body>
</html>`;

export const ADMIN_HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': [
    "default-src 'none'",
    `script-src ${SITE}`,
    `style-src ${SITE} https://fonts.googleapis.com 'unsafe-inline'`,
    'font-src https://fonts.gstatic.com',
    "connect-src 'self'",
    "img-src 'self' data:",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; '),
};
