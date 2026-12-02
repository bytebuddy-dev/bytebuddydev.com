// A small .gitignore matcher (enough of git's rules for "would this file be committed?"). Pure, tested with Node.
// Follows https://git-scm.com/docs/gitignore: last matching pattern wins, "!" re-includes, a leading or middle "/"
// anchors the pattern to the .gitignore's folder, a trailing "/" matches folders only, and a file inside an
// ignored folder can't be re-included.

const globToRe = (g) => {
  let re = '';
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === '*') {
      if (g[i + 1] === '*') {
        // "**/" = any folders (or none), "/**" = everything inside, lone "**" = anything
        if (g[i + 2] === '/') {
          re += '(?:.*/)?';
          i += 2;
        } else {
          re += '.*';
          i += 1;
        }
      } else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else if (c === '[') {
      const j = g.indexOf(']', i + 1);
      if (j < 0) re += '\\[';
      else {
        re += '[' + g.slice(i + 1, j).replace(/^!/, '^').replace(/\\/g, '\\\\') + ']';
        i = j;
      }
    } else if (c === '\\' && i + 1 < g.length) re += '\\' + g[++i];
    else re += /[.+^${}()|]/.test(c) ? '\\' + c : c;
  }
  return re;
};

/** Parses one .gitignore. base is its folder relative to the repo root ('' for the root). */
export const parseGitignore = (text, base = '') =>
  String(text)
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((raw, i) => {
      let p = raw.replace(/(?<!\\)\s+$/, '');
      if (!p || p.startsWith('#')) return null;
      const neg = p.startsWith('!');
      if (neg) p = p.slice(1);
      if (p.startsWith('\\#') || p.startsWith('\\!')) p = p.slice(1);
      const dirOnly = p.endsWith('/');
      if (dirOnly) p = p.slice(0, -1);
      const anchored = p.includes('/');
      if (p.startsWith('/')) p = p.slice(1);
      if (!p) return null;
      const body = globToRe(p);
      const re = new RegExp('^' + (anchored ? '' : '(?:.*/)?') + body + '$');
      return { raw, line: i + 1, neg, dirOnly, re, base };
    })
    .filter(Boolean);

/**
 * rules: patterns from every .gitignore, outermost first (root, then sub-folders).
 * Returns { ignored, by } where by is the deciding pattern (or null).
 */
export const isIgnored = (path, rules) => {
  const parts = path.replace(/^\/+/, '').split('/');
  // a file in an ignored folder stays ignored, whatever comes later
  for (let d = 1; d < parts.length; d++) {
    const r = decide(parts.slice(0, d).join('/'), true, rules);
    if (r.ignored) return r;
  }
  return decide(parts.join('/'), false, rules);
};

const decide = (path, isDir, rules) => {
  let hit = null;
  for (const r of rules) {
    if (r.base && !path.startsWith(r.base + '/')) continue;
    if (r.dirOnly && !isDir) continue;
    const rel = r.base ? path.slice(r.base.length + 1) : path;
    if (r.re.test(rel)) hit = r;
  }
  return { ignored: !!hit && !hit.neg, by: hit };
};

/** What every repo should keep out of git. [pattern, sample path it must cover, why]. */
export const MUST_IGNORE = [
  ['.env', '.env', 'Your local secrets.'],
  ['.env.*', '.env.local', '.env.local, .env.production and friends.'],
  ['!.env.example', null, 'Keeps the example file (names only) in git, so others know which variables to set.'],
  ['*.pem', 'certs/server.pem', 'Certificates and private keys.'],
  ['*.key', 'certs/server.key', 'Private keys.'],
  ['id_rsa*', 'id_rsa', 'SSH keys (also id_ed25519 below).'],
  ['id_ed25519*', 'id_ed25519', 'SSH keys.'],
  ['*.p12', 'cert.p12', 'Certificate bundles with a private key.'],
  ['*.pfx', 'cert.pfx', 'Certificate bundles with a private key.'],
  ['.npmrc', '.npmrc', 'Often holds an npm publish token.'],
  ['.pypirc', '.pypirc', 'Holds PyPI tokens.'],
  ['credentials.json', 'credentials.json', 'Google OAuth / API credentials.'],
  ['service-account*.json', 'service-account.json', 'Google Cloud service account keys.'],
  ['*.tfstate', 'terraform.tfstate', 'Terraform state stores secrets in plain text.'],
  ['*.tfvars', 'prod.tfvars', 'Terraform variables, often passwords.'],
  ['.claude/settings.local.json', '.claude/settings.local.json', 'Your personal Claude Code settings.'],
];

/** Which MUST_IGNORE entries the given .gitignore misses. The .env.example entry checks the opposite way. */
export const checkGitignore = (text) => {
  const rules = parseGitignore(text);
  const res = [];
  for (const [pat, sample, why] of MUST_IGNORE) {
    if (pat === '!.env.example') {
      const ex = isIgnored('.env.example', rules);
      res.push({ pat, ok: !ex.ignored, why: ex.ignored ? `.env.example is ignored${ex.by ? ` (by "${ex.by.raw.trim()}", line ${ex.by.line})` : ''}, so nobody gets it. Add !.env.example after your .env lines.` : why });
      continue;
    }
    const r = isIgnored(sample, rules);
    res.push({ pat, ok: r.ignored, by: r.by, why });
  }
  return res;
};
