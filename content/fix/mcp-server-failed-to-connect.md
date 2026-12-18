---
title: "Claude Code MCP Server "Failed to connect": How to Fix It"
description: "Your MCP server shows ✘ Failed to connect in claude mcp list or /mcp. Find the cause in 2 minutes: the status detail, a manual run, and the 6 usual mistakes."
date: 2026-12-17
error: "✘ Failed to connect"
where: "Claude Code (terminal and VS Code) · claude mcp list · the /mcp panel"
tool: /tools/mcp-config-generator/
emoji: 🔌
tldr: "**Read the detail first:** `claude mcp list` and `claude mcp get <name>` show why it failed (Claude Code 2.1.219 and later). | **Run the command yourself.** If it errors in your terminal, it fails in Claude Code too. | **The usual causes:** a missing `--` in `claude mcp add`, a relative path, the wrong config file, a slow first `npx` download, a missing API key. | **Edited .mcp.json?** Claude Code only reads it when a session starts. Restart."
---

When Claude Code can't start an MCP server, or the server's URL doesn't answer, `claude mcp list` shows `✘ Failed to connect` (or `✘ Connection error`) next to it:

```bash
claude mcp list
```

In a session, `/mcp` shows the same, and the VS Code extension marks it **Failed**. Older Windows consoles, like the default one on Windows 10, show `×` in place of `✘`. Here's how to find the cause, quickest checks first.

## 1. Read the failure detail

Since version 2.1.219, Claude Code adds the reason to the status: the error code, the HTTP status, or the server's own error text. It often names the problem outright, like a missing header or a rejected token.

```bash
claude mcp get playwright
```

Older versions show only the bare status, so update Claude Code if you see no detail. The status `Connection error` never has a detail on any version; skip to step 2.

Also look for warnings in the `claude mcp list` output. Claude Code flags config values with hidden spaces at the start or end, a common problem after pasting a token.

## 2. Run the server command yourself

For a local (stdio) server, copy the command from `claude mcp get <name>` and run it in your terminal:

```bash
npx -y @playwright/mcp@latest
```

- **It starts and waits:** the server works. The problem is how it was added (step 3).
- **It errors:** the message names what's missing, like Node.js, Python, a browser, or an API key. Fix that first.
- **`command not found` or `ENOENT`:** the program isn't installed or isn't on your `PATH`. See [Fix spawn npx ENOENT](/fix/spawn-npx-enoent/).

For a remote (HTTP) server, check the URL answers:

```bash
curl -I https://mcp.sentry.dev/mcp
```

In PowerShell, type `curl.exe` so you get real curl. A `404` or `405` is fine: many MCP endpoints only answer POST, so the server is up. A `401` or `403` means it's up and wants you to sign in: run `/mcp`, pick the server and choose **Authenticate**. No response means a wrong URL or a network problem.

## 3. Check the six usual mistakes

### You left out the `--`

Everything after `--` is the server's command. Without it, Claude Code reads the server's flags as its own and saves the wrong command.

```bash
# wrong
claude mcp add playwright npx -y @playwright/mcp@latest
# right
claude mcp add playwright -- npx -y @playwright/mcp@latest
```

If `claude mcp get` shows a different command from the one you meant, remove the server (`claude mcp remove playwright`) and add it again with `--`.

### A relative path

Paths like `./server.js` in `command` or `args` are resolved from the folder you started Claude Code in, not the folder `.mcp.json` is in. So the server works from one folder and fails from another. Use absolute paths for local scripts. Programs on your `PATH`, like `npx` and `uvx`, are fine as they are.

### The config is in the wrong file

Claude Code reads MCP servers from two places only:

| Scope | File |
|---|---|
| You, in every project (user) or this project only (local) | `~/.claude.json` |
| Everyone on the project | `.mcp.json` at the project root |

It does **not** read `~/.claude/mcp.json`, `~/.claude/.mcp.json`, `settings.json` or Claude Desktop's config. Servers go under an `mcpServers` key. The safest way is to let `claude mcp add` write the file for you.

### The first run timed out

The first time, `npx` has to download the package, which can take longer than the 30-second startup limit. Try again; it's cached after that. Or give it more time:

```bash
MCP_TIMEOUT=60000 claude
```

More in [Fix MCP "Connection timed out at startup"](/fix/claude-code-mcp-timeout/).

### A missing API key

Many servers need a key in an environment variable. Some fail without it; others connect but show no tools. Pass it when you add the server:

```bash
claude mcp add github --env GITHUB_TOKEN=your-token -- npx -y your-github-server
```

or in the server's `env` field in `.mcp.json`. The server's README lists the variables it needs.

### You turned it down earlier

Project servers in `.mcp.json` ask for your approval once. If you said no, Claude Code skips them. Reset your answers and restart:

```bash
claude mcp reset-project-choices
```

## 4. Still failing? Read the debug log

Start Claude Code with MCP debug logging:

```bash
claude --debug=mcp
```

The log goes to `~/.claude/debug/<session-id>.txt` and includes each server's error output. If a server shows as connected but lists zero tools, try **Reconnect** in `/mcp` first, then read this log.

## Changes not showing up?

Claude Code reads `.mcp.json` when a session starts. After editing it, exit and start a new session. If a server still doesn't appear, run `claude mcp list` and look for a parse warning: Claude Code skips a broken entry and names the field that's wrong.

## FAQ

### What's the difference between "Failed to connect" and "Connection error"?

Both mean the server didn't start or its URL didn't respond. `Failed to connect` carries a detail on Claude Code 2.1.219 and later; `Connection error` never does, so go straight to running the command yourself.

### Where does Claude Code store MCP servers?

`~/.claude.json` for user and local scope, and `.mcp.json` in the project root for project scope.

### It says "Needs authentication" instead.

That's not a failure. The server is up and wants you to sign in. Run `/mcp`, select the server and choose **Authenticate**. If the browser doesn't open, copy the URL from the terminal.

### Can I generate the config instead of writing it?

Yes. Our free [MCP config generator](/tools/mcp-config-generator/) writes the exact `claude mcp add` command or `.mcp.json` for popular servers, for Claude Code and 9 other apps.

*Sources: [Claude Code docs: MCP quickstart (troubleshooting)](https://code.claude.com/docs/en/mcp-quickstart), [Claude Code docs: debug your configuration](https://code.claude.com/docs/en/debug-your-config), [Claude Code docs: MCP](https://code.claude.com/docs/en/mcp). Checked December 17, 2026.*
