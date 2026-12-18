---
title: "8 Claude Code Statusline Examples (Copy, Paste, Done)"
description: "Eight Claude Code status line setups, from a model name to a two-row dashboard with context, cost and usage limits. Each opens ready-made in our generator."
date: 2026-12-17
tool: /tools/claude-code-statusline-generator/
emoji: 📟
tldr: "The status line is a row under the Claude Code prompt that **your script draws**. Claude Code sends it the session as JSON; it prints one or more lines. | The most useful thing to show is **context used**, so you see `/compact` coming. Then cost, git branch and, on Pro/Max/Ultra, your **usage limits**. | Every example below opens in our [statusline generator](/tools/claude-code-statusline-generator/) with a tested script for **Bash, Node, Python or PowerShell**. | It runs on your computer and uses no tokens. Remove it any time with `/statusline delete`."
---

The **status line** is the row under the prompt in Claude Code that you design yourself. Claude Code runs a small script of yours after each reply, passes it the session's details as JSON, and shows whatever it prints.

Here are eight setups that people actually use. Each one shows what it looks like, and opens ready-made in our [statusline generator](/tools/claude-code-statusline-generator/), which gives you a tested script for macOS, Linux or Windows.

## 1. Just the model and folder

```text
🤖 Opus | 📁 my-app
```

The simplest useful line. Good if you switch models a lot, or have many terminals open in different projects.

**[Open this one →](/tools/claude-code-statusline-generator/?show=model,dir)**

If you have `jq`, you don't even need a script file. This one-liner is from the official docs and goes straight into `~/.claude/settings.json`:

```json
{
  "statusLine": {
    "type": "command",
    "command": "jq -r '\"[\\(.model.display_name)] \\(.context_window.used_percentage // 0)% context\"'"
  }
}
```

## 2. The context watcher

```text
🤖 Opus | 🧠 ▓▓▓▓▓░░░░░ 55%
```

If you add one thing, make it this. The bar shows how full the context window is, turning yellow at 70% and red at 90%, so a compaction never surprises you.

**[Open this one →](/tools/claude-code-statusline-generator/?show=model,ctx)**

Here's the whole thing in Node.js, 12 lines. Save it as `~/.claude/statusline.js`:

```javascript
#!/usr/bin/env node
// Model + context bar for the Claude Code status line
let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  const d = JSON.parse(input || '{}');
  const pct = Math.floor(d.context_window?.used_percentage || 0);
  const filled = Math.floor(Math.min(pct, 100) / 10);
  const bar = '▓'.repeat(filled) + '░'.repeat(10 - filled);
  const color = pct >= 90 ? 31 : pct >= 70 ? 33 : 32; // red, yellow, green
  console.log(`🤖 ${d.model?.display_name ?? 'Claude'} | \x1b[${color}m${bar} ${pct}%\x1b[0m`);
});
```

Then point your settings at it:

```json
{
  "statusLine": {
    "type": "command",
    "command": "node ~/.claude/statusline.js"
  }
}
```

`used_percentage` can be empty at the start of a session, which is why the script falls back to 0.

## 3. The cost tracker

```text
🤖 Opus | 💰 $1.84 | 🕒 26m 14s | 📝 +156 -23
```

What the session has cost, how long it has run, and how many lines changed. Handy on an API key, where every session is real money.

The cost is an **estimate** at list prices, worked out on your computer, so it can differ from your bill. It resets when `/clear` starts a new session.

**[Open this one →](/tools/claude-code-statusline-generator/?show=model,cost,time,lines)**

## 4. Git-aware

```text
🤖 Opus | 📁 my-app | 🌿 main
```

Your branch, so you never ask Claude to commit to `main` by accident. The branch part hides itself outside a git repo.

**[Open this one →](/tools/claude-code-statusline-generator/?show=model,dir,git)**

## 5. Plan limits

```text
🤖 Opus | 🧠 ▓▓▓▓▓░░░░░ 55% | ⏳ 5h 74% 7d 41%
```

On a **Pro, Max or Ultra** plan, this shows how much of your 5-hour and weekly limits you've used, colored like the context bar. No more hitting the limit mid-task.

The limit data only arrives after the first reply in a session, and never on an API key. The generator's scripts hide the segment when it's missing.

**[Open this one →](/tools/claude-code-statusline-generator/?show=model,ctx,limits)**

## 6. The two-row dashboard

```text
🤖 Opus | 📁 my-app | 🌿 main
🧠 ▓▓▓▓▓░░░░░ 55% | 💰 $1.84 | ⏳ 5h 74% 7d 41%
```

Everything, without one huge line. Every line your script prints becomes its own row: where you are on top, how the session is going below.

**[Open this one →](/tools/claude-code-statusline-generator/?show=model,dir,git,ctx,cost,limits&layout=two)**

## 7. For vim users

```text
🤖 Opus | 📁 my-app | 🌿 main | NORMAL
```

If you use vim mode, show the mode in your line, and add `"hideVimModeIndicator": true` to your `statusLine` setting so the built-in `-- INSERT --` text doesn't show it twice. The generator adds that setting for you.

**[Open this one →](/tools/claude-code-statusline-generator/?show=model,dir,git,vim)**

## 8. No emoji

```text
[Opus] | my-app | git:main | ctx ▓▓▓▓▓░░░░░ 55% | $1.84
```

For terminals and fonts that draw emoji badly, or if you just like it plain. Text labels instead of icons, same information.

**[Open this one →](/tools/claude-code-statusline-generator/?show=model,dir,git,ctx,cost&icons=0)**

## Tips before you build your own

- **Keep it narrow.** A line wider than the terminal is cut off with `…`. Claude Code gives your script the width in `COLUMNS`. Stay at least 4 columns under it, and count each emoji as 2.
- **Keep it fast.** The script runs after every reply. If a new update comes while it's still running, the old run is cancelled. A slow `git status` on a big repo makes the line lag.
- **Test it with fake input** before you switch it on. The generator gives you a ready test command, like this one for Node:

```bash
echo '{"model":{"display_name":"Opus"},"context_window":{"used_percentage":25}}' | node ~/.claude/statusline.js
```

- **Blank line?** The script must print to stdout and exit with code 0, and you must have accepted the folder's trust prompt. `claude --debug` shows its errors. The generator page has a full troubleshooting list.
- **On Windows,** use forward slashes in the `command` path. Claude Code runs it through Git Bash if installed, otherwise PowerShell.

## FAQ

### How do I add a status line to Claude Code?

Put a script in `~/.claude/` and add a `statusLine` entry pointing at it to `~/.claude/settings.json`. Or type `/statusline` followed by what you want, like `/statusline show model name and context percentage with a progress bar`, and Claude Code writes the script for you.

### Does the status line use tokens?

No. It runs locally and doesn't use API tokens.

### How do I remove it?

Type `/statusline delete`, or delete the `statusLine` entry from your settings.json.

### What can a status line show?

Anything in the JSON Claude Code sends: the model, folder, context used, session cost and time, lines changed, usage limits, effort level, vim mode, the open pull request, the Claude Code version and more. Your script can also run commands itself, like `git`.

*Sources: [Claude Code docs: Customize your status line](https://code.claude.com/docs/en/statusline). Checked December 17, 2026.*
