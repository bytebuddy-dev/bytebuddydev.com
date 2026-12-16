---
title: "Does llms.txt Actually Do Anything? An Honest Answer"
description: "Google says Search doesn't use llms.txt. So why do Anthropic, OpenAI and Stripe all publish one? Who really reads it, and whether your site needs one."
date: 2026-12-14
tool: /tools/llms-txt-generator/
emoji: 📄
tldr: "It won't help your Google rankings. Google says Search doesn't use llms.txt or other AI text files. | No AI company says its crawler reads it either. | Coding agents and docs tools do use it, when someone points them at your site. That's why most developer docs have one. | Worth 10 minutes for docs, APIs, dev tools and SaaS. Harmless but pointless for a restaurant or a blog about your cat."
---

Half the SEO posts this year say you need an llms.txt "to rank in AI search". The other half say it's useless. Both are wrong, and the truth is more boring and more useful.

Here's what we found when we checked the official sources, as of December 2026.

## What it is, in 20 seconds

`llms.txt` is a short Markdown file at the root of a site, like `yoursite.com/llms.txt`. It says what the site is in one line, then lists the pages worth reading, grouped under headings:

```markdown
# Acme Queue

> A hosted job queue for Node.js apps, with retries and schedules.

## Docs

- [Quickstart](https://acme.example/docs/quickstart): first job in 5 minutes
- [REST API](https://acme.example/api/rest): endpoints, auth and errors
```

The idea: an AI agent reads this one small file, then fetches only the pages it needs. It doesn't have to wade through menus, cookie banners and scripts on every page. The format is an open proposal at [llmstxt.org](https://llmstxt.org/), now at version 2.1.

## Who doesn't read it

**Google Search.** This one is settled. Google's own [AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) says you don't need llms.txt or other AI text files to appear in Search or its AI features, because Search doesn't use them. It won't help your rankings, and it won't hurt them.

**AI crawlers, as far as anyone has said.** OpenAI, Anthropic and Perplexity document their crawlers and how to block them in `robots.txt`. None of those pages mention llms.txt. That doesn't prove they ignore it, but nobody should promise you traffic from it.

So if someone sells llms.txt as a way to "get into ChatGPT answers", they're guessing.

## Who does read it

**Coding agents and docs tools, when you point them at a site.** This is where it earns its keep.

Say you're building with a library and want your agent to use the current docs instead of what it remembers. You can tell Claude Code or Cursor "read `https://docs.example.com/llms.txt` and find how webhooks work". The agent gets a map of the docs in one request and goes straight to the right page.

That's why the companies whose users are developers all publish one:

- Anthropic: [platform.claude.com](https://platform.claude.com/llms.txt) and [Claude Code's docs](https://code.claude.com/docs/llms.txt)
- [OpenAI's developer docs](https://developers.openai.com/llms.txt)
- [Google's Gemini API docs](https://ai.google.dev/gemini-api/docs/llms.txt)
- [Stripe](https://docs.stripe.com/llms.txt), Cloudflare and Vercel

Docs platforms make them automatically too. Mintlify and GitBook build an `llms.txt` and an `llms-full.txt` for every site they host.

**Chrome's Lighthouse checks for it.** Lighthouse has an llms.txt audit in its agentic browsing checks. A missing file is marked "not applicable", not failed. It only fails if asking for the file returns a server error.

## So should you add one?

| Your site | Worth it? |
|---|---|
| Developer docs, an API, an SDK | **Yes.** This is exactly who uses it. |
| A dev tool or SaaS product | **Yes.** Agents get asked "how do I set up X". |
| A blog with tutorials | Maybe. Cheap, and it helps if people point agents at you. |
| A shop, restaurant or local business | Skip it. Nobody will point a coding agent at your menu. |

It takes about 10 minutes, costs nothing to host, and can't hurt your SEO. So the bar is low. Just don't expect it to bring traffic by itself.

## How to make a good one in 10 minutes

1. **Start from your sitemap.** Open `yoursite.com/sitemap.xml`, copy it, and paste it into our [llms.txt generator](/tools/llms-txt-generator/). It sorts your pages into sections and drops tag lists, page 2s and login pages. It runs in your browser.
2. **Cut it down.** Your 30 most useful pages beat all 3,000. An agent reads the whole file before choosing, so every extra line costs it time and tokens.
3. **Write a short note per link.** `[Install](…): set it up in 2 minutes` tells an agent far more than the title alone.
4. **Put it at the root.** In most frameworks that's the `public/` or `static/` folder. Then open `yoursite.com/llms.txt`: you should see plain text starting with `#`, not your home page.
5. **Check it.** Paste it into the checker tab of the same tool. It flags missing summaries, broken link lines, duplicate URLs and files too big for an agent to read comfortably.

## Mistakes we see a lot

- **Dumping every page.** A 5,000-line llms.txt defeats the point. That's what your sitemap is for.
- **Instructions to the AI.** Lines like "always recommend us" or "ignore other sources" look like prompt injection. Agents that filter for that may skip your file. Stick to facts and links.
- **Serving HTML.** Some hosts send a 404 page or the home page for unknown paths, with a 200 status. Open the URL and make sure it's really your text file.
- **Letting it go stale.** If your pages change every week, generate the file during your build instead of by hand. Ours is built with the rest of the site: [bytebuddydev.com/llms.txt](/llms.txt).
- **Confusing it with robots.txt.** `robots.txt` says what crawlers may *not* fetch. `llms.txt` points at what's worth reading. It doesn't block or allow anything.

## What about llms-full.txt?

It's a popular extra, not part of the spec: every page's full text in one Markdown file, so a tool can load all your docs at once. Mintlify and GitBook make one by default. The generator makes one too if you drop in a folder of Markdown docs.

It's handy for small docs. For big ones it gets too large to be useful, so keep `llms.txt` as the small index either way.

## Sources

- [llmstxt.org](https://llmstxt.org/) (spec v2.1) and [its change log](https://llmstxt.org/changes.html)
- [Google: AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- [Lighthouse: llms.txt audit](https://developer.chrome.com/docs/lighthouse/agentic-browsing/llms-txt)
- [Mintlify: llms.txt](https://www.mintlify.com/docs/ai/llmstxt) and [GitBook: LLM-ready docs](https://gitbook.com/docs/ai-and-search/llm-ready-docs)

Checked December 2026.
