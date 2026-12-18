---
title: "Fix spawn npx ENOENT (MCP Server Won't Start)"
description: "Why MCP servers fail with spawn npx ENOENT in Claude Desktop, Claude Code, Cursor or VS Code, and the fix for Windows, macOS with nvm, and Linux."
date: 2026-12-17
error: "spawn npx ENOENT"
where: "Claude Desktop · Claude Code · Cursor · VS Code (Cline) · any app that starts MCP servers with npx"
tool: /tools/mcp-config-generator/
emoji: 🧯
tldr: "**ENOENT** means the app couldn't find the program it tried to start: here, `npx`. | **Windows:** `npx` is really `npx.cmd`, which Node can't start without a shell. Use `"command": "cmd"` with `"args": ["/c", "npx", ...]`. | **macOS/Linux with nvm:** apps opened from the Dock don't load your shell profile, so nvm's Node isn't on their PATH. Give the app the full path. | **Check it:** run the same command in a terminal first, then restart the app fully."
---

`ENOENT` is Node.js for "error: no such file or directory". When an app like Claude Desktop starts an MCP server, it runs the `command` from your config. If it can't find that program, the server never starts and you get:

```bash
spawn npx ENOENT
```

Claude Code shows the server as `✘ Failed to connect`, Claude Desktop logs the error in `mcp.log`, and other apps show something similar. The server itself is fine. The app just can't find `npx`.

There are two common causes, and which one you have depends on your computer.

## On Windows: npx is a .cmd file

On Windows, `npx` isn't a real program. It's `npx.cmd`, a small batch file. Node's documentation says `.bat` and `.cmd` files can't run on their own without a terminal, so an app that starts `npx` directly, without a shell, gets `ENOENT`.

We checked this on Windows 11 with Node 24. Starting `npx` straight from Node fails with exactly `spawn npx ENOENT`, while starting it through `cmd /c` works.

**The fix:** let `cmd` start it. Change this:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"]
    }
  }
}
```

to this:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "cmd",
      "args": ["/c", "npx", "-y", "@playwright/mcp@latest"]
    }
  }
}
```

Keep the rest of your `args` exactly as they were, after `"/c", "npx"`. Then quit the app completely and open it again.

**In Claude Code:** current versions start `npx` on Windows without help. Version 2.1.119 removed a warning that said Windows needs a `cmd /c` wrapper, calling it a false positive. If you still see `ENOENT` in Claude Code, update it first. If you add the wrapper anyway, check afterwards with `claude mcp get <name>` that `/c` was saved correctly.

### Windows: ${APPDATA} in the error

If the server's log mentions `${APPDATA}` in a path, the MCP docs suggest adding your real AppData folder to the server's `env`:

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem@2.4.1", "C:\\Users\\you\\Desktop"],
      "env": {
        "APPDATA": "C:\\Users\\you\\AppData\\Roaming"
      }
    }
  }
}
```

If `npx` still fails after that, the docs say npm may not be installed globally. The folder `%APPDATA%\npm` exists when it is. If it doesn't, run `npm install -g npm`.

## On macOS and Linux: the app can't see nvm

If you installed Node with **nvm** (or fnm, asdf, mise), `npx` lives in a folder that only your terminal knows about. nvm adds that folder to `PATH` from your shell profile (`~/.zshrc`, `~/.bashrc`). Apps you open from the Dock or the app menu never read that file, so their `PATH` doesn't include Node at all.

That's why the server starts fine when you type the command in a terminal, but not from Claude Desktop or Cursor.

**Fix 1: give the app your Node folder.** Find it in a terminal:

```bash
dirname "$(which node)"
```

You'll get something like `/Users/you/.nvm/versions/node/v24.11.0/bin`. Then start the server through `bash` with that folder put in front of `PATH`:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "/bin/bash",
      "args": ["-c", "export PATH=/Users/you/.nvm/versions/node/v24.11.0/bin:$PATH && npx -y @playwright/mcp@latest"]
    }
  }
}
```

Why not just put the full path to `npx` in `command`? Because `npx` itself starts with `#!/usr/bin/env node`, so it looks for `node` on `PATH` too. With nvm, that lookup fails the same way.

**Fix 2: install Node system-wide.** The installer from nodejs.org, or Homebrew's `brew install node`, puts Node in a standard folder. If you use nvm, remember the folder in Fix 1 changes when you switch or upgrade Node versions.

**Fix 3: remove old Node versions.** With several versions installed, an app can pick an old one that's missing the package or too old to run it. `nvm ls` lists them; `nvm uninstall <version>` removes one.

## Check that it's fixed

1. **Run the command yourself.** Paste the server's command into a terminal, for example `npx -y @playwright/mcp@latest`. If it starts and waits for input, the server works. If it errors, the message tells you what's missing.
2. **Restart the app fully.** Claude Desktop and Cursor only read their MCP config at startup. Quit from the menu, not just the window.
3. **Look at the status.**
   - Claude Code: `claude mcp list` should show `✔ Connected`.
   - Claude Desktop: the logs are in `~/Library/Logs/Claude` (macOS), `%APPDATA%\Claude\logs` (Windows) or `~/.config/Claude/logs` (Linux). `mcp.log` covers connections; `mcp-server-NAME.log` has that server's own output.

## Same error, different program

The same fix works for `spawn uvx ENOENT`, `spawn node ENOENT`, `spawn docker ENOENT` and `spawn claude ENOENT`. Each means the app couldn't find that program. Install it, or point `command` at its full path. On Windows, wrap `.cmd` programs with `cmd /c`.

## FAQ

### Why does it work in my terminal but not in the app?

Your terminal loads your shell profile, which sets up `PATH` for nvm and similar tools. Apps opened from the Dock, Start menu or app launcher don't, so they can't find the same programs.

### Do I need Node.js installed for MCP servers?

For servers started with `npx`, yes. Servers started with `uvx` need Python's uv instead, and `docker` ones need Docker. Remote servers (a `url` instead of a `command`) need nothing installed.

### Is cmd /c required in Claude Code on Windows?

Not on current versions. Claude Code 2.1.119 removed the warning that said it was, as a false positive. It's still the fix for apps that start `npx` directly, like Claude Desktop.

### I fixed the config but nothing changed.

The app is still running the old config. Quit it completely (on macOS, Cmd+Q; on Windows, quit from the tray icon) and open it again. In Claude Code, start a new session.

*Sources: [Node.js: spawning .bat and .cmd files on Windows](https://nodejs.org/api/child_process.html#spawning-bat-and-cmd-files-on-windows), [MCP docs: connect to local servers (troubleshooting)](https://modelcontextprotocol.io/docs/develop/connect-local-servers), [Claude Code docs: error reference](https://code.claude.com/docs/en/errors), [Claude Code changelog (2.1.119)](https://code.claude.com/docs/en/changelog), [modelcontextprotocol/servers issue #64 (nvm)](https://github.com/modelcontextprotocol/servers/issues/64), [issue #1332](https://github.com/modelcontextprotocol/servers/issues/1332). Checked December 17, 2026.*
