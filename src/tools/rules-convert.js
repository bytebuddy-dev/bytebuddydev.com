// AI rules converter (bytebuddydev.com/tools/cursor-rules-converter/). Pure functions, tested with Node.
// Reads Cursor, Claude Code, AGENTS.md, Copilot and Windsurf rule files into one list of rules,
// then writes them out for another tool. Formats checked against each tool's docs in December 2026.
//
// A rule: { name, title, description, scope, globs, dir, body, from }
//   scope: 'always' (every session) · 'files' (when matching files are involved) ·
//          'agent' (the AI decides from the description) · 'manual' (only when you ask for it)
//   dir:   set when the rule came from a nested AGENTS.md / CLAUDE.md (applies to that folder)

export const CHECKED = 'December 2026';

export const TARGETS = [
  { id: 'claude', name: 'Claude Code', icon: '✳️' },
  { id: 'agents', name: 'AGENTS.md', icon: '🤖', sub: 'Codex, Cursor, Copilot, Jules…' },
  { id: 'cursor', name: 'Cursor', icon: '🖱️' },
  { id: 'copilot', name: 'GitHub Copilot', icon: '🐙' },
  { id: 'windsurf', name: 'Windsurf', icon: '🏄' },
];

export const FORMATS = {
  cursor: 'Cursor rule (.mdc)',
  cursorrules: 'Cursor legacy .cursorrules',
  claude: 'CLAUDE.md',
  'claude-rule': 'Claude Code rule (.claude/rules)',
  'claude-skill': 'Claude Code skill (SKILL.md)',
  agents: 'AGENTS.md',
  copilot: 'Copilot instructions',
  'copilot-path': 'Copilot path instructions',
  windsurf: 'Windsurf rule',
  windsurfrules: 'Windsurf legacy .windsurfrules',
  gemini: 'GEMINI.md',
  markdown: 'Plain Markdown',
};

// ---------------------------------------------------------------- frontmatter (the small YAML subset rule files use)
const unq = (v) => {
  v = v.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1);
  return v;
};
export const splitFrontmatter = (text) => {
  const src = String(text).replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const m = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(src);
  if (!m) return { fm: null, body: src };
  const fm = {};
  let key = null;
  for (const line of m[1].split('\n')) {
    const item = /^\s+-\s*(.*)$/.exec(line) || /^-\s+(.*)$/.exec(line);
    if (item && key) {
      if (!Array.isArray(fm[key])) fm[key] = fm[key] ? [fm[key]] : [];
      fm[key].push(unq(item[1]));
      continue;
    }
    const kv = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(line);
    if (!kv) continue;
    key = kv[1];
    let v = kv[2].trim();
    if (v.startsWith('[') && v.endsWith(']')) fm[key] = v.slice(1, -1).split(',').map(unq).filter(Boolean);
    else if (v === '' || v === '|' || v === '>') fm[key] = '';
    else fm[key] = unq(v);
  }
  return { fm, body: src.slice(m[0].length) };
};
const globList = (v) =>
  (Array.isArray(v) ? v : String(v || '').split(/,(?![^{]*\})/))
    .map((g) => g.trim())
    .filter(Boolean);
const truthy = (v) => v === true || /^(true|yes|on)$/i.test(String(v || ''));

// ---------------------------------------------------------------- names
export const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/\.(mdc|md|instructions)$/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'rule';
const titleOf = (name, body, description = '') => {
  const h = /^#{1,3}\s+(.+)$/m.exec(body);
  if (h) return h[1].replace(/[`*_]/g, '').trim();
  if (description && description.length <= 80) return description.replace(/\.$/, '');
  return name.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
};
const baseName = (p) => p.split('/').pop();
const dirOf = (p) => p.split('/').slice(0, -1).join('/');

// ---------------------------------------------------------------- detect + parse
export const detect = (path, text) => {
  const p = String(path || '').replace(/\\/g, '/');
  const b = baseName(p).toLowerCase();
  const { fm } = splitFrontmatter(text);
  if (b.endsWith('.mdc') || /(^|\/)\.cursor\/rules\//.test(p)) return 'cursor';
  if (b === '.cursorrules') return 'cursorrules';
  if (b === '.windsurfrules') return 'windsurfrules';
  if (/(^|\/)\.(windsurf|devin)\/rules\//.test(p)) return 'windsurf';
  if (b === 'skill.md') return 'claude-skill';
  if (/(^|\/)\.claude\/rules\//.test(p)) return 'claude-rule';
  if (b.endsWith('.instructions.md')) return 'copilot-path';
  if (b === 'copilot-instructions.md') return 'copilot';
  if (b === 'agents.md' || b === 'agents.local.md' || b === 'agents.override.md') return 'agents';
  if (b === 'claude.md' || b === 'claude.local.md') return 'claude';
  if (b === 'gemini.md') return 'gemini';
  // pasted text without a useful name: look at the frontmatter
  if (fm) {
    if ('alwaysApply' in fm || ('globs' in fm && !('trigger' in fm))) return 'cursor';
    if ('trigger' in fm) return 'windsurf';
    if ('applyTo' in fm) return 'copilot-path';
    if ('paths' in fm) return 'claude-rule';
    if ('name' in fm && 'description' in fm) return 'claude-skill';
    if ('description' in fm) return 'cursor';
  }
  if (/^\s*@[\w./-]+\s*$/m.test(text) || /\bclaude\b/i.test(text)) return 'claude';
  return 'markdown';
};

/** One file → rules. path is relative to the repo root (or just a file name). */
export const parseFile = (path, text, kind = detect(path, text)) => {
  const p = String(path || '').replace(/\\/g, '/').replace(/^\.\//, '');
  const { fm, body: raw } = splitFrontmatter(text);
  const body = raw.trim();
  const f = fm || {};
  let name = slugify(baseName(p) || 'rule');
  const r = { name, title: '', description: '', scope: 'always', globs: [], dir: '', body, from: kind, path: p };
  switch (kind) {
    case 'cursor': {
      const globs = globList(f.globs);
      r.description = String(f.description || '').trim();
      if (truthy(f.alwaysApply)) r.scope = 'always';
      else if (globs.length) Object.assign(r, { scope: 'files', globs });
      else if (r.description) r.scope = 'agent';
      else r.scope = 'manual';
      // nested .cursor/rules folders (e.g. packages/web/.cursor/rules) scope to that package
      const nest = /^(.*?)\/?\.cursor\/rules\//.exec(p);
      if (nest && nest[1] && r.scope === 'files') r.globs = r.globs.map((g) => `${nest[1]}/${g}`);
      break;
    }
    case 'claude-rule': {
      const globs = globList(f.paths);
      if (globs.length) Object.assign(r, { scope: 'files', globs });
      break;
    }
    case 'claude-skill': {
      r.name = slugify(f.name || baseName(dirOf(p)) || name);
      r.description = String(f.description || '').trim();
      r.scope = truthy(f['disable-model-invocation']) ? 'manual' : 'agent';
      const globs = globList(f.paths);
      if (globs.length && r.scope === 'agent') Object.assign(r, { scope: 'files', globs });
      break;
    }
    case 'copilot-path': {
      const globs = globList(f.applyTo);
      if (globs.length && !globs.every((g) => g === '**' || g === '**/*')) Object.assign(r, { scope: 'files', globs });
      r.name = slugify(baseName(p).replace(/\.instructions\.md$/i, '') || name);
      break;
    }
    case 'windsurf': {
      const t = String(f.trigger || 'always_on');
      r.description = String(f.description || '').trim();
      if (t === 'glob') Object.assign(r, { scope: 'files', globs: globList(f.globs) });
      else if (t === 'model_decision') r.scope = 'agent';
      else if (t === 'manual') r.scope = 'manual';
      break;
    }
    case 'agents':
    case 'claude':
    case 'gemini': {
      const d = dirOf(p).replace(/(^|\/)\.claude$/, '');
      if (d) r.dir = d;
      r.name = d ? slugify(d) : 'project';
      break;
    }
    default:
      r.name = kind === 'cursorrules' ? 'project-rules' : kind === 'windsurfrules' ? 'project-rules' : name;
  }
  r.title = r.dir ? `Rules for ${r.dir}/` : titleOf(r.name, body, r.description);
  return r;
};

/**
 * files: [{ path, text }] → { rules, notes }. Drops CLAUDE.md lines like "@AGENTS.md" when that file is also given,
 * so the same rules aren't converted twice.
 */
export const parseAll = (files) => {
  const notes = [];
  const given = new Set(files.map((f) => String(f.path || '').replace(/\\/g, '/').replace(/^\.\//, '')));
  const rules = [];
  for (const f of files) {
    if (!String(f.text || '').trim()) continue;
    const kind = f.kind || detect(f.path, f.text);
    const r = parseFile(f.path, f.text, kind);
    const imports = [...r.body.matchAll(/^\s*@([^\s`]+)\s*$/gm)];
    for (const m of imports) {
      const target = (r.dir ? r.dir + '/' : '') + m[1].replace(/^\.\//, '');
      if (given.has(target) || given.has(m[1])) r.body = r.body.replace(m[0], '').trim();
      else notes.push(`${f.path || 'The pasted file'} imports @${m[1]}. Only Claude Code and Gemini follow @imports: add that file here too to convert its rules.`);
    }
    if (!r.body) continue;
    rules.push(r);
  }
  // unique names
  const seen = new Map();
  for (const r of rules) {
    const n = seen.get(r.name) || 0;
    seen.set(r.name, n + 1);
    if (n) r.name = `${r.name}-${n + 1}`;
  }
  return { rules, notes };
};

// ---------------------------------------------------------------- write
const yamlStr = (s) => (/^[\w./*{},\- ]+$/.test(s) && !/^[-?:,\[\]{}#&*!|>'"%@`]/.test(s) && !/: /.test(s) ? s : JSON.stringify(s));
const section = (r, extra = '') => {
  const hasH = /^#{1,3}\s/.test(r.body);
  return `${hasH ? '' : `## ${r.title}\n\n`}${extra ? extra + '\n\n' : ''}${r.body}`;
};
const join = (parts) => parts.filter(Boolean).join('\n\n') + '\n';
// "src/api/**" or "src/api/**/*.ts" → "src/api": a folder a nested AGENTS.md / CLAUDE.md can stand for
const folderOf = (globs) => {
  const dirs = globs.map((g) => /^([\w.-]+(?:\/[\w.-]+)*)\/\*\*(?:\/\*)?$/.exec(g)?.[1]);
  return dirs.length && dirs.every((d) => d && d === dirs[0]) ? dirs[0] : null;
};
const useWhen = (r) => (r.description && r.description.replace(/\.$/, '') !== r.title ? `*Use when: ${r.description.replace(/\.$/, '')}.*` : "*Use when it's relevant to the task.*");
const globText = (globs) => globs.map((g) => `\`${g}\``).join(', ');
const scopeLabel = { always: 'always on', files: 'for matching files', agent: 'when relevant', manual: 'on request' };

export const SCOPE_NAMES = scopeLabel;

/** rules → { files: [{ path, text, scope }], notes: [] } for one target tool. */
export const emit = (target, rules) => {
  const files = [];
  const notes = [];
  const add = (path, text, scope) => {
    const have = files.find((f) => f.path === path);
    if (have) have.text = have.text.replace(/\n$/, '') + '\n\n' + text;
    else files.push({ path, text, scope });
  };
  const always = rules.filter((r) => r.scope === 'always' && !r.dir);
  const nested = rules.filter((r) => r.dir);

  if (target === 'claude') {
    if (always.length) add('CLAUDE.md', join(always.map((r) => (always.length > 1 ? section(r) : r.body))), 'always');
    for (const r of nested) add(`${r.dir}/CLAUDE.md`, join([r.body]), 'folder');
    for (const r of rules.filter((x) => x.scope === 'files' && !x.dir)) {
      add(`.claude/rules/${r.name}.md`, `---\npaths:\n${r.globs.map((g) => `  - ${JSON.stringify(g)}`).join('\n')}\n---\n\n${r.body}\n`, 'files');
    }
    for (const r of rules.filter((x) => x.scope === 'agent' || x.scope === 'manual')) {
      const desc = (r.description || r.title).replace(/\s+/g, ' ').slice(0, 1024);
      add(`.claude/skills/${r.name.slice(0, 64)}/SKILL.md`, `---\nname: ${r.name.slice(0, 64)}\ndescription: ${yamlStr(desc)}${r.scope === 'manual' ? '\ndisable-model-invocation: true' : ''}\n---\n\n${r.body}\n`, r.scope);
    }
    if (rules.some((r) => r.scope === 'agent')) notes.push('Claude Code has no "apply intelligently" rule, so those became skills: Claude reads each description and loads the skill when it fits.');
    if (rules.some((r) => r.scope === 'manual')) notes.push('Manual rules became skills you start yourself: type /name in Claude Code (disable-model-invocation stops Claude using them on its own).');
    const lines = files.find((f) => f.path === 'CLAUDE.md')?.text.split('\n').length || 0;
    if (lines > 200) notes.push(`CLAUDE.md is ${lines} lines. Anthropic suggests under 200: move topic-specific parts into .claude/rules/ with paths.`);
  }

  if (target === 'agents') {
    const root = [];
    for (const r of always) root.push(always.length > 1 || rules.length > 1 ? section(r) : r.body);
    for (const r of nested) add(`${r.dir}/AGENTS.md`, join([r.body]), 'folder');
    for (const r of rules.filter((x) => x.scope === 'files' && !x.dir)) {
      const dir = folderOf(r.globs);
      if (dir) {
        add(`${dir}/AGENTS.md`, join([r.body]), 'folder');
        if (r.globs.some((g) => /\*\.\w+$/.test(g))) notes.push(`"${r.title}" was for ${globText(r.globs)} only. In ${dir}/AGENTS.md it applies to every file in that folder.`);
      } else root.push(section(r, `*Applies when working on ${globText(r.globs)}.*`));
    }
    for (const r of rules.filter((x) => x.scope === 'agent')) root.push(section(r, useWhen(r)));
    for (const r of rules.filter((x) => x.scope === 'manual')) root.push(section(r, '*Only when asked.*'));
    if (root.length) files.unshift({ path: 'AGENTS.md', text: join(root), scope: 'always' });
    if (files.length) files.push({ path: 'CLAUDE.md', text: '@AGENTS.md\n', scope: 'always', helper: true });
    if (rules.some((r) => r.scope !== 'always' && !folderOf(r.globs || []) && !r.dir)) notes.push('AGENTS.md has no per-file or "when relevant" rules: they are sections in the main file now, with a line saying when they apply. Agents read the whole file every time.');
    notes.push('The one-line CLAUDE.md makes Claude Code read AGENTS.md too, so one file serves every agent.');
  }

  if (target === 'cursor') {
    for (const r of rules) {
      const fm = [];
      if (r.dir) fm.push(`description: ${yamlStr(r.title)}`, `globs: ${r.dir}/**`, 'alwaysApply: false');
      else if (r.scope === 'always') fm.push('alwaysApply: true');
      else if (r.scope === 'files') fm.push(...(r.description ? [`description: ${yamlStr(r.description)}`] : []), `globs: ${r.globs.join(',')}`, 'alwaysApply: false');
      else if (r.scope === 'agent') fm.push(`description: ${yamlStr(r.description || r.title)}`, 'alwaysApply: false');
      else fm.push('alwaysApply: false');
      add(`.cursor/rules/${r.name}.mdc`, `---\n${fm.join('\n')}\n---\n\n${r.body}\n`, r.dir ? 'folder' : r.scope);
    }
    if (nested.length) notes.push('Cursor also reads AGENTS.md files in subfolders directly. Folder rules were turned into rules with globs for that folder.');
    for (const f of files) {
      const n = f.text.split('\n').length;
      if (n > 500) notes.push(`${f.path} is ${n} lines. Cursor suggests keeping each rule under 500: split it by topic.`);
    }
  }

  if (target === 'copilot') {
    const root = [];
    for (const r of always) root.push(always.length > 1 || rules.length > 1 ? section(r) : r.body);
    for (const r of rules.filter((x) => (x.scope === 'files' && !x.dir) || x.dir)) {
      const globs = r.dir ? [`${r.dir}/**`] : r.globs;
      add(`.github/instructions/${r.name}.instructions.md`, `---\napplyTo: ${JSON.stringify(globs.join(','))}\n---\n\n${r.body}\n`, 'files');
    }
    for (const r of rules.filter((x) => x.scope === 'agent')) root.push(section(r, useWhen(r)));
    for (const r of rules.filter((x) => x.scope === 'manual')) root.push(section(r, '*Only when asked.*'));
    if (root.length) files.unshift({ path: '.github/copilot-instructions.md', text: join(root), scope: 'always' });
    if (rules.some((r) => r.scope === 'agent' || r.scope === 'manual')) notes.push('Copilot has no "when relevant" or manual rules, so those are sections in copilot-instructions.md and always apply.');
    notes.push('Visual Studio and JetBrains chat read .github/instructions files; VS Code chat also reads AGENTS.md.');
  }

  if (target === 'windsurf') {
    for (const r of rules) {
      const base = `.windsurf/rules/${r.name}`;
      if (r.scope === 'files' || r.dir) {
        const globs = r.dir ? [`${r.dir}/**`] : r.globs;
        // Windsurf documents one glob per rule: one file each when there are several
        globs.forEach((g, i) => add(`${base}${globs.length > 1 ? '-' + (i + 1) : ''}.md`, `---\ntrigger: glob\nglobs: ${JSON.stringify(g)}\n---\n\n${r.body}\n`, 'files'));
        if (globs.length > 1) notes.push(`"${r.title}" had ${globs.length} globs. Windsurf documents one glob per rule, so it became ${globs.length} files.`);
      } else if (r.scope === 'agent') add(`${base}.md`, `---\ntrigger: model_decision\ndescription: ${yamlStr(r.description || r.title)}\n---\n\n${r.body}\n`, 'agent');
      else if (r.scope === 'manual') add(`${base}.md`, `---\ntrigger: manual\n---\n\n${r.body}\n`, 'manual');
      else add(`${base}.md`, `---\ntrigger: always_on\n---\n\n${r.body}\n`, 'always');
    }
    for (const f of files) if (f.text.length > 12000) notes.push(`${f.path} is ${f.text.length.toLocaleString('en')} characters. Windsurf limits each rule file to 12,000: split it.`);
    notes.push('Windsurf is now Devin Desktop: it reads .windsurf/rules and the newer .devin/rules. Rename the folder to .devin if you only use the new app.');
  }
  return { files, notes };
};

/** A ready-to-run example: three Cursor rules of different kinds. */
export const EXAMPLE = [
  {
    path: '.cursor/rules/project.mdc',
    text: `---
alwaysApply: true
---

# Project

- Next.js 15 app, TypeScript strict mode, pnpm.
- Run \`pnpm test\` before saying you're done.
- Never edit files in \`src/generated/\`.
`,
  },
  {
    path: '.cursor/rules/react-components.mdc',
    text: `---
description: React component conventions
globs: src/components/**/*.tsx
alwaysApply: false
---

- Function components only, one per file.
- Props get an explicit \`type Props\`.
- Style with Tailwind classes, no inline styles.
`,
  },
  {
    path: '.cursor/rules/db-migrations.mdc',
    text: `---
description: How to write and run database migrations with Prisma
alwaysApply: false
---

- Create migrations with \`pnpm prisma migrate dev --name <change>\`.
- Never edit a migration that's already merged; add a new one.
`,
  },
];
