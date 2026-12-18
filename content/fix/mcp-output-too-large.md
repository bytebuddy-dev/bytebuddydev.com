---
title: "Claude Code MCP Output Too Large? MAX_MCP_OUTPUT_TOKENS Explained"
description: "Why Claude Code saves big MCP tool results to a file, what the 10,000 and 25,000 token limits mean, and how to raise them with MAX_MCP_OUTPUT_TOKENS."
date: 2026-12-17
error: "Large MCP results saved to a file instead of the conversation"
symptom: true
where: "Claude Code · any MCP tool that returns a lot of text: database queries, logs, web pages, file dumps"
tool: /tools/mcp-config-generator/
emoji: 📦
tldr: "Claude Code warns when an MCP tool returns **over 10,000 tokens**, and by default caps a result at **25,000 tokens**. | A result over the cap isn't lost: it's **saved to a file** and Claude reads that file when it needs to. | Raise the cap with `export MAX_MCP_OUTPUT_TOKENS=50000` before starting `claude`. | Text over **50,000 characters** goes to a file too, and the variable doesn't change that. Server authors can raise it per tool with `anthropic/maxResultSizeChars`."
---

MCP tools can return a lot: a full database table, a long log, a whole web page. Every token of that lands in Claude's context window, where it costs money and crowds out your conversation. So Claude Code puts limits on MCP output. Here's what each one does and how to change it.

## The limits

| Limit | Default | What happens |
|---|---|---|
| Warning | 10,000 tokens | The transcript viewer shows a warning on that tool output. Nothing is cut. Fixed; can't be changed |
| Token cap | 25,000 tokens | A bigger result is saved to a file, and the conversation gets the file path instead |
| Text length | 50,000 characters | A longer text result is saved to a file too, whatever its token count |
| Error text | about 11,000 characters | A longer error keeps its first 5,000 and last 5,000 characters |
| HTTP/SSE response | 16 MiB | Claude Code stops reading and the request fails |

The token cap and text length apply to successful results without images. Saved files go in the session's `tool-results` folder under `~/.claude/projects/`.

## Is the output lost?

No. When a result goes over the cap, Claude Code writes it to a file and puts a short message with the file's path in the conversation. Claude then reads the file, or just the part it needs, like any other file. Usually that's what you want: Claude still has the data without filling its context with 40,000 tokens at once.

## Raise the token cap

If a tool's results are big and Claude really needs them in the conversation, raise the cap before starting Claude Code:

```bash
export MAX_MCP_OUTPUT_TOKENS=50000
claude
```

PowerShell:

```powershell
$env:MAX_MCP_OUTPUT_TOKENS = "50000"; claude
```

Two things the variable **doesn't** do:

- **It doesn't change the 50,000-character limit.** A long text result still goes to a file once it passes 50,000 characters.
- **It doesn't apply to tools that set their own limit.** Tools that declare `anthropic/maxResultSizeChars` use that for text. Results with images still count against `MAX_MCP_OUTPUT_TOKENS`.

Raising the cap makes every big result cost more and use more context. Often the better fix is a smaller result.

## Get smaller results instead

- **Ask for less.** "Show the 20 newest rows" beats "show the table". Many tools take a limit, filter or page argument.
- **Pick a narrower tool.** A search tool returns less than a "get everything" tool.
- **Check the server's options.** Some servers can return summaries or fewer fields.

## If you build MCP servers

You can let one tool return more than 50,000 characters by setting `anthropic/maxResultSizeChars` in that tool's `_meta`, in your `tools/list` response:

```json
{
  "name": "get_report",
  "description": "Full monthly report",
  "inputSchema": { "type": "object" },
  "_meta": {
    "anthropic/maxResultSizeChars": 200000
  }
}
```

Claude Code raises that tool's limit up to a ceiling of 500,000 characters, and users don't need to touch `MAX_MCP_OUTPUT_TOKENS`. For HTTP and SSE servers, keep each response under 16 MiB, for example by paginating.

## FAQ

### What is MAX_MCP_OUTPUT_TOKENS?

An environment variable that sets the most tokens one MCP tool result can put in the conversation. The default is 25,000. Bigger results are saved to a file instead.

### Can I turn off the 10,000-token warning?

No, it's a fixed threshold. It's only a warning in the transcript viewer and doesn't cut anything.

### Why did Claude read a file instead of the tool result?

The result was over the token cap or 50,000 characters, so Claude Code saved it to a file. Claude reading that file is the normal behavior.

### Does this cost money?

Every token in the conversation counts toward your usage or API bill, including tool results. That's the reason for the limits. Our [AI API cost calculator](/tools/ai-api-cost-calculator/) shows what tokens cost on each model.

*Source: [Claude Code docs: MCP output limits and warnings](https://code.claude.com/docs/en/mcp#mcp-output-limits-and-warnings). Checked December 17, 2026.*
