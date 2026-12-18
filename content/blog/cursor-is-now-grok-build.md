---
title: "Cursor Is Now Grok Build: Where Your Rules and MCP Servers Go"
description: "Cursor became Grok Build on November 30. What changed, and the rules trap: the app reads .mdc files, the terminal tool only .md. One setup for both."
date: 2026-12-17
tool: /tools/cursor-rules-converter/
emoji: 🔀
tldr: "Cursor's desktop app is now **Grok Build**. Your `.cursor` folder still works: rules in `.cursor/rules`, MCP servers in `.cursor/mcp.json`. | **The trap:** the desktop app (Agents Window) reads only `.mdc` rules; the terminal tool (Terminal UI) reads only plain `.md` rules. Each ignores the other's. | **The fix:** put shared rules in `AGENTS.md`, which both read. Claude Code can use it too. | Also new: tag `@Build` instead of `@Cursor` in Slack, GitHub, Linear and Jira from December 7. OpenAI models aren't on the list."
---

On November 30, 2026, Cursor got a new name: **Grok Build**. SpaceX bought Cursor in August, and the coding app now sits under the Grok brand, next to the Grok chat assistant and the Grok API.

If you use it every day, most things carry on. Your project's `.cursor` folder still works. But there are now two Grok Build apps, and they read your rules differently. That's the part that can quietly break your setup.

## What changed

- **The Cursor desktop app is now the Grok Build desktop app.** Its docs call it the **Agents Window**. The main agent window was rewritten, and the new version is in open beta, with a wider rollout over the following weeks.
- **Grok Build's terminal tool** (the docs call it the **Terminal UI**, command `grok`) is now a companion product that runs Cursor's agent.
- **Tag `@Build`, not `@Cursor`.** From December 7, mentions in Slack, GitHub, Linear and Jira use `@Build`. Command-line and API automations keep working, according to SpaceXSI.
- **Models:** Anthropic and Google models stay. OpenAI's don't appear on the list: OpenAI said in August it would stop supplying Cursor on November 12, then extended access for a limited time without an end date.
- **Your files stay where they are.** The docs still use `.cursor/rules`, `.cursor/mcp.json` and `~/.cursor/mcp.json`.

## The rules trap: .mdc vs .md

The desktop app and the terminal tool both read rules from `.cursor/rules`, but **not the same files**:

| | Desktop app (Agents Window) | Terminal tool (Terminal UI) |
|---|---|---|
| `.mdc` files in `.cursor/rules` | ✅ Read | ❌ Not read |
| Plain `.md` files in `.cursor/rules` | ❌ Ignored | ✅ Read |
| `.md` files in `.grok/rules/` and `.claude/rules/` | Not mentioned in its docs | ✅ Read |
| `AGENTS.md` (root and subfolders) | ✅ Read | ✅ Read |
| `CLAUDE.md` | Not mentioned in its docs | ✅ Read |
| How rules apply | 4 types: always, by file pattern (`globs`), when relevant (`description`), or manual | Every rule, in full, every session. `globs` and `alwaysApply` are ignored |

Grok Build's docs say it directly: these are real differences between the two surfaces, not out-of-date documentation.

So if you built a rule set in Cursor, which means `.mdc` files, **the terminal tool sees none of it**. And a plain `.md` file you drop into `.cursor/rules` does nothing in the desktop app.

There's a second difference. In the terminal tool, every rule loads in every session, so a rule meant only for `*.sql` files is also sent while you edit CSS. Ten scoped rules become ten always-on rules, and you pay for those tokens on every request.

## One setup that works in both

**Put the rules that matter everywhere in `AGENTS.md`.** Both surfaces read it, in the project root and in subfolders. A subfolder's `AGENTS.md` applies to the files inside it, so a monorepo can keep frontend and backend rules apart:

```bash
project/
  AGENTS.md            # rules for the whole repo
  frontend/
    AGENTS.md          # "Use React. Prefer CSS modules."
  backend/
    AGENTS.md          # "Use Express. Follow REST conventions."
```

Then:

1. **Keep `.mdc` rules only for things the desktop app should scope**, like a rule that applies only to `**/*.sql`. The terminal tool won't see them, and that's fine.
2. **If you live in the terminal tool**, copy scoped rules into `.grok/rules/` as `.md` files. Remember each one loads every session, so keep them short.
3. **Using Claude Code too?** It reads `CLAUDE.md`, not `AGENTS.md`, if both exist. Put one line in your `CLAUDE.md`:

```markdown
@AGENTS.md
```

That imports the shared rules, so you write them once. Our [Cursor rules ↔ CLAUDE.md converter](/tools/cursor-rules-converter/) turns a folder of `.mdc` rules into an `AGENTS.md` and Claude Code rules, with `globs` carried over where the target supports them.

## MCP servers: mostly fine

MCP is simpler, because the terminal tool reads the desktop app's file:

| Where | Desktop app | Terminal tool |
|---|---|---|
| `.cursor/mcp.json` (this project) | ✅ | ✅ for compatibility |
| `~/.cursor/mcp.json` (all projects) | ✅ | ✅ |
| `~/.grok/config.toml` and `.grok/config.toml` | No | ✅ its own format, written by `grok mcp add` |
| `~/.claude.json` and `.mcp.json` (Claude Code's files) | No | ✅ |

So servers you set up in Cursor keep working in both. The terminal tool also picks up your Claude Code servers. If that's more than you want, turn it off in its config with `[compat.claude] mcps = false`, and run `grok inspect` to see every loaded server and where it came from.

Hosted cloud agents are the exception: they don't read `~/.cursor/mcp.json`. They use the servers you set up in the Grok Build web app.

If a server won't start, the terminal tool has `grok mcp doctor`, and slow first `npx` starts may need a higher `startup_timeout_sec`. Our [MCP config generator](/tools/mcp-config-generator/) writes the `mcp.json` for popular servers.

## Should you stay?

That's your call, and it depends on what you used Cursor for. Two practical points:

- **If you relied on OpenAI models in Cursor,** check the model list in Grok Build before your next billing cycle.
- **Keeping your rules in `AGENTS.md` keeps you free to switch.** Claude Code, Grok Build, OpenAI's Codex and most other agents read it, so moving tools stops meaning rewriting your setup. Our guide [Moving from Cursor to Claude Code](/blog/cursor-rules-to-claude-code/) covers the full move if you decide to go.

## FAQ

### Do my .cursor/rules still work in Grok Build?

In the desktop app, yes: it still reads `.mdc` files from `.cursor/rules`. The terminal tool doesn't read `.mdc` files at all.

### Why doesn't the Grok Build terminal tool follow my rules?

It reads only plain `.md` files, from `.grok/rules/`, `.cursor/rules/` and `.claude/rules/`, plus `AGENTS.md` and `CLAUDE.md`. Rules saved as `.mdc` are skipped. Copy them to `.grok/rules/` as `.md`, or move them into `AGENTS.md`.

### Where does Grok Build store MCP servers?

The desktop app uses `.cursor/mcp.json` in a project and `~/.cursor/mcp.json` for all projects. The terminal tool reads those too, plus its own `config.toml` and Claude Code's `.mcp.json` and `~/.claude.json`.

### Do I need to change @Cursor mentions?

Yes. From December 7, tag `@Build` in Slack, GitHub, Linear and Jira. Command-line and API automations keep working.

*Sources: [Grok Build docs: Rules (Agents Window)](https://docs.grok.com/build/agents-window/rules), [Grok Build docs: AGENTS.md and rules in the Terminal UI](https://docs.grok.com/build/features/project-rules), [Grok Build docs: MCP](https://docs.grok.com/build/agents-window/mcp), [Grok Build docs: MCP servers in the Terminal UI](https://docs.grok.com/build/features/mcp-servers), [Cursor blog: Cursor is now a part of SpaceX](https://cursor.com/blog/joining-spacex), [The Next Web: SpaceX renames Cursor as Grok Build](https://thenextweb.com/news/grok-build-cursor-rename-spacexsi-agents-window) (December 1, 2026). Checked December 17, 2026.*
