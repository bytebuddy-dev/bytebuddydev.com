---
title: "How to Find and Remove Invisible Characters (Word, Excel, Docs, Code)"
description: "Zero-width spaces and no-break spaces break formulas, logins and code. How to find and remove them in Word, Excel, Google Sheets, VS Code and with one regex."
date: 2026-12-19
tool: /tools/invisible-character-detector/
emoji: 👻
tldr: "Invisible characters sneak in when you copy from websites, PDFs, chat apps and AI chatbots. The usual suspects: **zero-width space** (U+200B), **no-break space** (U+00A0) and **narrow no-break space** (U+202F). | Fastest fix anywhere: paste into our [invisible character detector](/tools/invisible-character-detector/), see them highlighted, copy the clean text. | In **Excel or Sheets**, `TRIM` doesn't remove them; use `SUBSTITUTE` with `UNICHAR(160)` and `UNICHAR(8203)`. | In **code**, one regex search finds them all (below)."
---

A formula that should match doesn't. A password that's definitely right gets rejected. Code fails with "invalid character" on a line that looks perfect. Nine times out of ten it's an **invisible character**: something you copied along with the text that takes up no space, or looks exactly like a normal space but isn't.

Here's how to find and remove them in the tools you actually use.

## The usual suspects

| Character | Code | Looks like | Where it comes from |
|---|---|---|---|
| Zero-width space | U+200B | Nothing | Websites, chat apps, social media |
| No-break space | U+00A0 | A normal space | Word, web pages, PDFs, `&nbsp;` |
| Narrow no-break space | U+202F | A slightly thin space | Some ChatGPT answers, French text, macOS time formats |
| Byte order mark | U+FEFF | Nothing | The start of files saved by Notepad and Excel |
| Word joiner | U+2060 | Nothing | Copied web text |
| Soft hyphen | U+00AD | Nothing (a hyphen only at a line break) | Web pages, PDFs |

There are more, including direction controls and hidden "tag" text that can carry whole sentences, but these six cause most everyday problems.

## The fastest way: paste and see

Paste your text into our [invisible character detector](/tools/invisible-character-detector/). Every hidden character shows up as a coloured label like `ZWSP` or `NBSP`, with a short explanation, and **Copy clean text** gives you a fixed version. It runs in your browser, so nothing you paste is uploaded. This works for text from anywhere, including Google Docs, which has no way to show these characters itself.

If you'd rather fix them where they are, read on.

## Microsoft Word

1. Press **Ctrl+Shift+8** (Cmd+8 on a Mac) to show formatting marks. A no-break space appears as a small raised circle (°) instead of a dot.
2. Open **Find and Replace** (Ctrl+H).
3. To find no-break spaces, type `^s` in **Find what** and a normal space in **Replace with**.
4. To find a zero-width space, type `^u8203` in **Find what** (Word uses the decimal code) and leave **Replace with** empty.
5. Click **Replace All**.

## Excel and Google Sheets

`TRIM` only removes normal spaces, and `CLEAN` only removes old control characters (codes 0 to 31). Neither touches no-break or zero-width spaces, which is why a lookup still fails after you "cleaned" the data.

Use this instead (it works in both Excel and Google Sheets):

```
=TRIM(SUBSTITUTE(SUBSTITUTE(A1, UNICHAR(160), " "), UNICHAR(8203), ""))
```

That turns no-break spaces into normal spaces, deletes zero-width spaces, then trims. To find which cells are affected, compare lengths: `=LEN(A1)` is bigger than the number of characters you can see.

## VS Code and other code editors

VS Code highlights invisible and confusable Unicode characters by default, with a box around them. To search the whole project:

1. Open search (Ctrl+Shift+F) and turn on regular expressions (Alt+R).
2. Search for:

```
[\u200B-\u200D\u2060\uFEFF\u00A0\u202F]
```

3. Replace with nothing (or a space, for the last two).

If a script fails with "invalid character" or "unexpected token" on a line that looks fine, this search finds the reason in seconds.

## In your own code

JavaScript:

```javascript
const clean = text
  .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')   // remove zero-width characters
  .replace(/[\u00A0\u202F\u2007\u2009]/g, ' '); // odd spaces → normal space
```

Python:

```python
import re
clean = re.sub(r'[\u200b-\u200d\u2060\ufeff]', '', text)
clean = re.sub(r'[\u00a0\u202f\u2007\u2009]', ' ', clean)
```

On Linux, find files that contain them with `grep` (needs a UTF-8 terminal, which is the default almost everywhere):

```bash
grep -rnP '[\x{200B}-\x{200D}\x{2060}\x{FEFF}\x{00A0}\x{202F}]' .
```

## Don't remove these

A few invisible characters are there on purpose:

- **Emoji joiners.** 👨‍👩‍👧 is three emoji glued together with zero-width joiners. Remove them and you get three separate faces. The same goes for skin tones and many flags.
- **Persian, Arabic and Indian scripts** use the zero-width non-joiner to control how letters connect. Removing it changes the spelling.
- **No-break spaces in documents** keep things like "10 kg" or "Mr. Smith" on one line. They only cause trouble when the text goes into code, data or a form.

Our [detector](/tools/invisible-character-detector/) knows these cases and leaves normal emoji and scripts alone.

## Does ChatGPT add invisible characters?

Sometimes. Some ChatGPT models have been seen putting narrow no-break spaces (U+202F) into longer answers. OpenAI hasn't said it's a watermark, and removing them won't make AI text undetectable: detectors and readers judge the wording, not the spaces. It's still worth cleaning them out if the text goes into code, a website or a spreadsheet, where they can break things.

## Quick reference

| Problem | Likely culprit | Fix |
|---|---|---|
| VLOOKUP or MATCH fails on identical text | No-break space | `SUBSTITUTE(A1, UNICHAR(160), " ")` |
| Password or username rejected after pasting | Zero-width space | Type it by hand or clean it first |
| "Invalid character" in code | No-break or zero-width space | Regex search above |
| First column name in a CSV doesn't match | Byte order mark | Save as "UTF-8" without BOM |
| Text looks fine but search can't find it | Any of the above, or lookalike letters | Paste into the [detector](/tools/invisible-character-detector/) |
