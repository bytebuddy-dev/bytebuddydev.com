---
title: "Fix Claude Code MCP "Connection timed out at startup""
description: "Your MCP server takes too long to start in Claude Code. Raise MCP_TIMEOUT (default 30s), and the other MCP limits: tool calls, idle calls, HTTP requests."
date: 2026-12-17
error: "Connection timed out at startup"
symptom: true
where: "Claude Code · stdio servers started with npx or uvx · slow HTTP servers"
tool: /tools/mcp-config-generator/
emoji: ⏱️
tldr: "Claude Code gives each MCP server **30 seconds** to start. A first `npx` run often needs longer, because it downloads the package. | Raise it for one run: `MCP_TIMEOUT=60000 claude` (milliseconds). PowerShell: `$env:MCP_TIMEOUT = "60000"; claude`. | Tool calls have separate limits: `MCP_TOOL_TIMEOUT` overall, a per-server `timeout`, and an idle limit of 30 min (stdio) or 5 min (HTTP). | Running an old version? Before 2.1.299 some HTTP servers timed out whatever you set. Update."
---

Claude Code starts every MCP server when a session begins and waits up to **30 seconds** for each one. A server that takes longer is marked as failed, and its tools are missing from the session. The Claude Code docs call this **"Connection timed out at startup"**.

The most common reason is harmless. The first time a server runs with `npx -y` or `uvx`, the package has to download, and that can take longer than 30 seconds on a slow connection. Later runs use the cached copy and start quickly.

## Quick fix: wait, then try again

Often the download finishes in the background. Run `claude mcp list` again after a minute, or start a new session. If the server now shows `✔ Connected`, you're done.

## Give servers more time to start

Set `MCP_TIMEOUT`, in milliseconds, when you start Claude Code. This gives every server 60 seconds:

```bash
MCP_TIMEOUT=60000 claude
```

In PowerShell, set it first on the same line:

```powershell
$env:MCP_TIMEOUT = "60000"; claude
```

To make it permanent, add it to your shell profile (`~/.zshrc` or `~/.bashrc`):

```bash
export MCP_TIMEOUT=60000
```

On Windows, add it as a user environment variable (Start → "Edit environment variables for your account"), then open a new terminal.

## Speed the server up instead

A longer timeout hides the problem; these fix it:

- **Pre-download the package.** Run the server's command once in a terminal, such as `npx -y @playwright/mcp@latest`, and stop it with Ctrl+C when it's waiting. The next start uses the cache.
- **Pin a version.** With `@latest`, npx asks the npm registry for the newest version on every start. A fixed version, like `@playwright/mcp@<version>`, can run from the cache.
- **Install it globally.** `npm install -g <package>` and use the installed command, so nothing downloads at startup.

## Other MCP time limits

Startup isn't the only clock. Once a server is running, its tool calls have their own limits:

| Limit | Default | How to change it |
|---|---|---|
| Server startup | 30 seconds | `MCP_TIMEOUT` (ms) |
| A whole tool call | about 28 hours | `MCP_TOOL_TIMEOUT` (ms), or a per-server `timeout` (ms, at least 1000) |
| A tool call with no response or progress | 30 min (stdio), 5 min (HTTP, SSE, WebSocket) | `CLAUDE_CODE_MCP_TOOL_IDLE_TIMEOUT` (ms, `0` = no limit) |
| Waiting for each HTTP response to start | 60 seconds | `MCP_TIMEOUT`, or the server's `timeout`, above `60000` |

A per-server `timeout` goes in that server's entry in `.mcp.json`, and overrides `MCP_TOOL_TIMEOUT` for that server only:

```json
{
  "mcpServers": {
    "slow-reports": {
      "command": "npx",
      "args": ["-y", "your-report-server"],
      "timeout": 600000
    }
  }
}
```

That's 10 minutes. Long tool calls don't block you: Claude Code moves calls that take over two minutes into a background task.

## Still timing out?

- **Update Claude Code.** Before version 2.1.299, some connections to HTTP servers that were up timed out at startup no matter what `MCP_TIMEOUT` said.
- **Check the server starts at all.** Run its command yourself. If it never gets to "waiting", it's broken, not slow. See [Fix "Failed to connect"](/fix/mcp-server-failed-to-connect/).
- **Read the debug log.** Start with `claude --debug=mcp`, then open `~/.claude/debug/<session-id>.txt`.

## FAQ

### What's the default MCP startup timeout in Claude Code?

30 seconds per server. Set `MCP_TIMEOUT` in milliseconds to change it, like `MCP_TIMEOUT=60000` for 60 seconds.

### Is MCP_TIMEOUT in seconds or milliseconds?

Milliseconds. `MCP_TIMEOUT=10000` is 10 seconds.

### Can I set the timeout for one server only?

For tool calls, yes: add `"timeout"` in milliseconds to that server's entry. The startup limit, `MCP_TIMEOUT`, applies to all servers.

### My tool returns a huge result. Is that a timeout too?

No, that's the output limit: Claude Code saves big results to a file instead of the conversation. See [MCP tool output too large](/fix/mcp-output-too-large/).

*Sources: [Claude Code docs: MCP quickstart (troubleshooting)](https://code.claude.com/docs/en/mcp-quickstart), [Claude Code docs: MCP](https://code.claude.com/docs/en/mcp), [Claude Code docs: debug your configuration](https://code.claude.com/docs/en/debug-your-config). Checked December 17, 2026.*
