---
title: "Fix Claude Code "Prompt is too long" (Context Limit Reached)"
description: "Claude Code says Prompt is too long or Context limit reached? See what is filling the context window and clear it with /compact, /context and /mcp."
date: 2026-12-19
error: "Prompt is too long"
where: "Claude Code (terminal, IDE, -p mode) · Claude API (400 invalid_request_error)"
tool: /tools/ai-token-counter/
emoji: 📏
tldr: "The conversation is bigger than the model's **context window**: the most it can read at once. | First try `/compact`. If it says there's nothing to compact, use `/clear` and resend with less pasted text. | `/context` shows what's filling the space: often MCP tools, a huge CLAUDE.md or one giant paste. | `/mcp disable <name>` drops tools you aren't using. | If it keeps happening, check auto-compact is on in `/config`."
---

Every AI model has a **context window**: the most text it can read at once, measured in tokens. Claude Code sends the whole conversation each time, plus its instructions, your CLAUDE.md files and the descriptions of every MCP tool. When all that is bigger than the window, you see:

```text
Prompt is too long
```

In an interactive session it usually looks like this:

```text
Context limit reached · /compact or /clear to continue
```

Other versions of the same problem:

- `Prompt is too long · automatic compaction failed: ...`
- `Prompt is too long · this conversation is a single exchange and cannot be compacted`: one message is too big by itself.
- On Amazon Bedrock: `Input is too long for requested model.`
- On the Claude API directly: a `400 invalid_request_error` saying the prompt is too long.

## Fixes, in order

### 1. Compact the conversation

```text
/compact
```

This replaces earlier turns with a summary and keeps going. You can tell it what to keep: `/compact keep the database schema and the failing test`.

If it answers `Not enough messages to compact.`, the problem is one huge message. Run `/clear` and send it again with less pasted text, a smaller file or a smaller image.

### 2. See what's using the space

```text
/context
```

This shows how much of the window each part takes. If it's over the limit, it says by how much, for example `Context exceeds the 200k-token limit by 94k tokens`. Look for:

- **MCP tools.** Every connected MCP server adds its tool descriptions to every request. Turn off the ones you're not using with `/mcp disable <name>`.
- **A big CLAUDE.md.** Trim it, or move instructions that only matter for some folders into path-scoped rules.
- **A giant paste or file.** Logs, data files and minified code are full of tokens.

Want to know how big something is before you paste it? Our [token counter](/tools/ai-token-counter/) shows the count in your browser.

### 3. Turn auto-compact back on

Claude Code normally compacts by itself before the window fills. If you see `auto-compact is off` in the message, turn it on in `/config`, or remove `DISABLE_AUTO_COMPACT` from your environment. `/autocompact` sets when it kicks in.

### 4. Go back before the big message

Press **Esc twice** with an empty input (or run `/rewind`) to go back to an earlier point in the conversation, before the paste that filled it up.

### 5. Read big files in pieces

Ask Claude to read a large file in line ranges, or hand the job to a subagent: a subagent reads the file in its own context and reports back only what matters.

### 6. Large output from an MCP tool

Claude Code limits MCP tool output to 25,000 tokens by default. You can raise it for one session:

```bash
export MAX_MCP_OUTPUT_TOKENS=50000
claude
```

Raising it means each big result takes more of your window, so only do this if you need the full output. More in [MCP output too large](/fix/mcp-output-too-large/).

## Check it worked

Run `/context`: the "exceeds" warning should be gone. Send your next message. If it goes through, you're set.

## FAQ

### What's Claude Code's context window?

It depends on the model and your plan. `/context` shows the limit for your current session. Some models have 1M-token versions, but on some plans they need usage credits.

### Does /compact lose my work?

Your files are untouched. Only the conversation history is summarized, so small details from early on may be dropped. Tell `/compact` what to keep.

### What's the difference between /compact and /clear?

`/compact` keeps a summary and carries on. `/clear` starts an empty conversation in the same project.

*Sources: [Claude Code docs: errors (prompt is too long)](https://code.claude.com/docs/en/errors), [Claude Code docs: commands](https://code.claude.com/docs/en/commands), [Claude Code docs: MCP](https://code.claude.com/docs/en/mcp), [Claude Code docs: troubleshooting](https://code.claude.com/docs/en/troubleshooting), [Claude API: context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows). Checked December 19, 2026.*
