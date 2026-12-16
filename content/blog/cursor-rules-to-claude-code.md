---
title: "Moving From Cursor to Claude Code? Bring Your Rules With You"
description: "Your .cursor/rules and .cursorrules don't work in Claude Code as-is. Here's where each kind of Cursor rule goes in Claude Code, with before and after files."
date: 2026-12-14
tool: /tools/cursor-rules-converter/
emoji: 🔁
tldr: "Always-on Cursor rules go in `CLAUDE.md`. | Rules with `globs` become `.claude/rules/*.md` files with a `paths` list. They load only when Claude touches a matching file. | "Apply intelligently" rules become skills. Claude reads each skill's description and loads it when it fits. | Using both tools? Put the shared rules in `AGENTS.md` and make `CLAUDE.md` the single line `@AGENTS.md`."
---

You've spent months teaching Cursor how your project works: the package manager, the folder you must never touch, how components are written. Then you open Claude Code and it knows none of it.

Claude Code doesn't read `.cursor/rules`. It has its own files for the same ideas, and they're named differently. This guide shows where each kind of rule goes, using a real example.

> **Short on time?** Drop your `.cursor/rules` folder into our [rules converter](/tools/cursor-rules-converter/) and pick Claude Code. You get the files below as a zip. It runs in your browser, so your rules go nowhere.

## The four kinds of Cursor rules

Every `.mdc` file in `.cursor/rules` starts with a few settings between `---` lines. Those settings decide when Cursor uses the rule:

| Settings at the top | What Cursor does | Where it goes in Claude Code |
|---|---|---|
| `alwaysApply: true` | Uses it on every request | `CLAUDE.md` |
| `globs: src/**/*.tsx` | Uses it when those files are involved | `.claude/rules/<name>.md` with `paths` |
| Only a `description` | The agent decides when it's relevant | A skill: `.claude/skills/<name>/SKILL.md` |
| Nothing | Only when you @-mention it | A skill you start with `/name` |

Your old `.cursorrules` file in the project root counts as an always-on rule. Cursor calls that file legacy, so it's worth moving either way.

## An example project

Here are three Cursor rules, one of each common kind.

`.cursor/rules/project.mdc` is always on:

```markdown
---
alwaysApply: true
---

# Project

- Next.js 15 app, TypeScript strict mode, pnpm.
- Run `pnpm test` before saying you're done.
- Never edit files in `src/generated/`.
```

`.cursor/rules/react-components.mdc` is only for component files:

```markdown
---
description: React component conventions
globs: src/components/**/*.tsx
alwaysApply: false
---

- Function components only, one per file.
- Props get an explicit `type Props`.
- Style with Tailwind classes, no inline styles.
```

`.cursor/rules/db-migrations.mdc` is used when the agent thinks it's relevant:

```markdown
---
description: How to write and run database migrations with Prisma
alwaysApply: false
---

- Create migrations with `pnpm prisma migrate dev --name <change>`.
- Never edit a migration that's already merged; add a new one.
```

## 1. Always-on rules → CLAUDE.md

Claude Code reads `CLAUDE.md` in your project's top folder at the start of every session. Move the always-on rules there, without the settings block:

```markdown
# Project

- Next.js 15 app, TypeScript strict mode, pnpm.
- Run `pnpm test` before saying you're done.
- Never edit files in `src/generated/`.
```

If you had several always-on rules, put them all in this one file, each under its own `##` heading.

Keep it short. Anthropic's docs suggest staying under 200 lines per `CLAUDE.md`, because longer files use more context and Claude follows them less reliably. Every line here is read on every task.

## 2. Rules for some files → .claude/rules with paths

This is Claude Code's version of `globs`. Create `.claude/rules/react-components.md`:

```markdown
---
paths:
  - "src/components/**/*.tsx"
---

- Function components only, one per file.
- Props get an explicit `type Props`.
- Style with Tailwind classes, no inline styles.
```

Two differences from Cursor:

- The setting is called `paths`, and it's a list, one pattern per line. Put each pattern in quotes, because a value starting with `*` can break the YAML.
- The rule loads when Claude reads, writes or edits a matching file, not at the start. So it costs nothing on tasks that don't touch components.

A file in `.claude/rules` *without* `paths` is loaded at launch, like `CLAUDE.md`. That's handy for splitting a long `CLAUDE.md` by topic.

## 3. "Apply intelligently" rules → skills

Claude Code has no rule that loads "when relevant". The closest thing is a **skill**: Claude sees each skill's name and description, and loads the full text only when the task fits.

Create `.claude/skills/db-migrations/SKILL.md`:

```markdown
---
name: db-migrations
description: How to write and run database migrations with Prisma
---

- Create migrations with `pnpm prisma migrate dev --name <change>`.
- Never edit a migration that's already merged; add a new one.
```

The `description` matters more here than it did in Cursor. It's the only thing Claude reads when deciding, so say *when* to use it: "Use when creating or changing database tables" works better than "Migrations".

Our [SKILL.md validator](/tools/skill-md-generator/) checks the name and description rules if you want to be sure.

## 4. Manual rules → skills you start yourself

A Cursor rule with no settings is only used when you @-mention it. In Claude Code, make it a skill and add one line, so Claude never loads it on its own:

```markdown
---
name: release-checklist
description: Steps for cutting a release
disable-model-invocation: true
---
```

Then type `/release-checklist` when you want it.

## Check that it worked

Open Claude Code in the project and type `/memory`. It lists the memory files Claude Code knows about, and you can open any of them from there.

Then ask it something a rule should answer, like "what package manager do we use?". If it says pnpm without reading `package.json`, `CLAUDE.md` is loaded.

Path rules don't show up until Claude opens a matching file. To test one, ask Claude to edit a component and see whether it follows the rule.

## Using both Cursor and Claude Code?

Don't keep two copies of the same rules. They'll drift apart within a week. Write them once:

1. Put the shared rules in **`AGENTS.md`**. Cursor reads it, and so do Codex, Copilot's coding agent, Windsurf and many others.
2. Make **`CLAUDE.md`** a single line: `@AGENTS.md`. Claude Code follows the import and reads the same rules.
3. Keep the tool-specific extras where they are: `.cursor/rules` with globs for Cursor, `.claude/rules` and skills for Claude Code.

Why the extra file? By default, Claude Code reads `AGENTS.md` only when there's no `CLAUDE.md` at all. The one-line import makes it read both. There's more on this in [AGENTS.md vs CLAUDE.md](/blog/agents-md-vs-claude-md/).

Pick **AGENTS.md** in the [converter](/tools/cursor-rules-converter/) and you get both files. The glob and "when relevant" rules become sections with a line saying when they apply, because `AGENTS.md` has no per-file settings.

## Going the other way

Moving from Claude Code to Cursor works the same, in reverse:

- `CLAUDE.md` → a rule with `alwaysApply: true`. Cursor also reads a root `CLAUDE.md` directly, so you can leave it.
- `.claude/rules` with `paths` → a rule with `globs`.
- Skills → rules with only a `description`.

The converter does this too: drop your `.claude` folder and pick Cursor.

## Sources

- [Claude Code: memory and rules](https://code.claude.com/docs/en/memory)
- [Claude Code: skills](https://code.claude.com/docs/en/skills)
- [Cursor: rules](https://docs.grok.com/build/agents-window/rules)
- [agents.md](https://agents.md/)

Checked December 2026.
