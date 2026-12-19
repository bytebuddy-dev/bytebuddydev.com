---
title: "How Many Tokens Is My Prompt? Real Counts, Rules of Thumb and Costs"
description: "How many tokens is 1,000 words, a page of JSON or an emoji? Real counts from GPT's tokenizer, how Claude and Gemini differ, and 6 ways to use fewer tokens."
date: 2026-12-19
tool: /tools/ai-token-counter/
emoji: 🔢
tldr: "Rule of thumb for English on GPT models: **1 token is about 4 characters or 3/4 of a word**, so 1,000 words is about 1,300 tokens. | Real text varies: the Gettysburg Address is about 270 words and **317 tokens**. The same data is **106 tokens as pretty JSON, 58 minified and 37 as CSV**. | Claude's current models use roughly **15 to 50% more tokens** for the same text, so compare costs, not prices per million. | For an exact count, paste your text into our [token counter](/tools/ai-token-counter/)."
---

AI models read and write **tokens**, not words. You pay per token, your context window is measured in tokens, and many usage limits count them too. So "how many tokens is this?" is really "how much will this cost, and will it fit?"

Here are real numbers, all counted with `o200k_base`, the tokenizer GPT-4o and later GPT models use. You can check any of them in our [AI token counter](/tools/ai-token-counter/).

## The quick answer

OpenAI's rule of thumb for English:

| Text | Tokens (about) |
|---|---|
| 1 token | 4 characters, or 3/4 of a word |
| 1 short sentence | 15 to 25 |
| 100 words | 130 |
| 1,000 words (2 pages) | 1,300 |
| A 300-page novel | 130,000 |

The rule is on the safe side for plain prose. The Gettysburg Address is about 270 words and comes to **317 tokens**, about 1.15 tokens per word, not 1.33. Short, common words are cheap. Code, data and numbers are where counts climb.

## Small things that surprised us

| Text | Tokens |
|---|---|
| `the`, ` the`, `The`, `THE` | 1 each |
| `Hello world!` | 3 |
| `ChatGPT` | 2 |
| `antidisestablishmentarianism` | 6 |
| `1234567890` | 4 |
| `3.14159265358979` | 7 |
| `2026-12-19` | 6 |
| A UUID (`550e8400-e29b-…`) | 18 |
| A full web address | 12 |
| `😀` | 1 |
| `👨‍👩‍👧‍👦` (family emoji) | 11 |

Two things to notice:

- **A space usually rides along with the next word.** ` the` with its space is still one token, so spaces between words are almost free.
- **IDs, hashes and numbers are expensive.** A UUID is 36 characters and 18 tokens. Logs full of IDs and timestamps fill a context window fast.

The family emoji is 11 tokens because it's really four people emoji glued together with invisible joiner characters. Our [invisible character detector](/tools/invisible-character-detector/) shows those hidden pieces.

## Same data, four formats

Two user records, the same information each time:

| Format | Tokens |
|---|---|
| JSON, indented with tabs | 121 |
| JSON, indented with 2 spaces | 106 |
| YAML | 69 |
| JSON, minified | 58 |
| CSV | 37 |

If you send a model lots of structured data, **the format alone can nearly triple the bill**. Minified JSON is a free win. CSV is cheapest for flat tables. YAML sits in the middle and is easier for people to read.

## Claude and Gemini count differently

Every company trains its own tokenizer, so the same text gives different counts:

- **Claude.** Anthropic changed its tokenizer with Claude Opus 4.7. It said the same text can take up to about 35% more tokens than before, and [OpenRouter measured](https://openrouter.ai/blog/insights/opus-47-tokenizer-analysis/) 32 to 45% more. Our estimate for Claude's current models is the GPT count times about 1.3.
- **Gemini.** [Google's docs](https://ai.google.dev/gemini-api/docs/tokens) say a token is about 4 characters, and 100 tokens is about 60 to 80 English words.

Neither publishes its tokenizer, so any website showing an "exact" Claude count without calling Anthropic's API is guessing. For exact numbers, both offer a free counting API: Anthropic's [count_tokens](https://platform.claude.com/docs/en/build-with-claude/token-counting) and Gemini's countTokens.

**Why it matters:** a model with a lower price per million tokens can still cost more if it needs more tokens for your text. Compare the cost of the same job. Our token counter shows that for every model side by side.

## What a prompt actually costs

Take a 1,000-word document, about 1,300 GPT tokens, sent once as input at December 2026 prices:

| Model | Cost to read it |
|---|---|
| GPT-6 Luna | $0.00013 |
| Claude Haiku 5.5 | about $0.00017 |
| GPT-6.2 Sol | $0.0026 |
| Claude Sonnet 5.5 | about $0.0034 |
| Claude Opus 5.5 | about $0.0068 |

Tiny for one request. But a chatbot that sends that document with every message, to 2,000 users a day, sends it 60,000 times a month or more. That's where caching and smaller models matter. Our [AI API cost calculator](/tools/ai-api-cost-calculator/) works out the monthly bill.

## 6 ways to use fewer tokens

1. **Send less history.** Every request includes the whole conversation. Start fresh when the topic changes.
2. **Send only what's needed.** One function, not the whole file. The relevant rows, not the whole table.
3. **Use compact formats.** Minified JSON or CSV for data. Strip log lines you don't need.
4. **Cache the parts that repeat.** System prompts and reference documents can be cached, and cached tokens cost about 90 to 95% less.
5. **Ask for shorter answers.** Output tokens cost about 5 times as much as input tokens on most models.
6. **Use small models for simple jobs.** Sorting, tagging and short summaries rarely need the top model.

## Count your own text

Paste anything into the [AI token counter](/tools/ai-token-counter/): a prompt, an article, a file. You get the exact GPT count, estimates for Claude and Gemini, the cost on every model, and a view that colors each token so you can see how the model splits your text. It runs in your browser, so nothing is uploaded.

*Sources: [OpenAI: what are tokens and how to count them](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them), [Google: understand and count tokens](https://ai.google.dev/gemini-api/docs/tokens), [OpenRouter: Opus 4.7 tokenizer analysis](https://openrouter.ai/blog/insights/opus-47-tokenizer-analysis/), [Simon Willison: Claude token counts](https://simonwillison.net/2026/Apr/20/claude-token-counts/), [Anthropic: token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting). Token counts measured with js-tiktoken (o200k_base) on December 19, 2026.*
