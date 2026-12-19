---
title: "Fix Claude Code "You've hit your session limit""
description: "Claude Code says you hit your session, weekly, Opus or Sonnet limit, or shows a 429 error? What each one means and what actually helps, per the official docs."
date: 2026-12-19
error: "You've hit your session limit"
where: "Claude Code on a Pro, Max or Team plan · Claude Code with an API key (429)"
tool: /tools/claude-code-statusline-generator/
emoji: 🚦
tldr: "**Session limit** = your rolling 5-hour allowance is used up. **Weekly limit** = the 7-day allowance. Both show the reset time. | Run `/usage` to see both limits and when they reset. | `/model` only helps for an **Opus or Sonnet limit**, not for session or weekly limits. | To keep going now: `/usage-credits` buys extra usage, `/upgrade` moves you to a bigger plan. | A **429** with an API key is a rate limit, not a plan limit: run `/status` to check which key you're using."
---

Claude Code on a subscription (Pro, Max, Team) has usage limits. When you run out, you see one of these:

```text
You've hit your session limit · resets 3:45pm
You've hit your weekly limit · resets Mon 12:00am
You've hit your Opus limit · resets 3:45pm
```

Before that, you usually get a warning like `You've used 85% of your session limit · resets 3:45pm`. If Claude was in the middle of a task, it may finish up with `Usage limit reached · wrapping up · limit resets 3:45pm`.

If you use an **API key** instead of a subscription, the message is different:

```text
API Error: Request rejected (429) · this may be a temporary capacity issue.
```

## Which limit did you hit?

| Message | What it means |
|---|---|
| Session limit | Your rolling **5-hour** allowance is used up. |
| Weekly limit | Your **7-day** allowance is used up. Usage counts toward both at once. |
| Opus limit / Sonnet limit | You've used up one model family's share. Other models may still work. |
| `429` with an API key | Your API account's rate limit or spending tier, not a plan limit. |
| `Server is temporarily limiting requests (not your usage limit)` | Anthropic's servers are busy. It's not your quota. Wait a minute and retry. |

## Fixes, in order

### 1. Check the real numbers

Type this in Claude Code:

```text
/usage
```

It shows your session and weekly limits and when each resets. If you're on a recent version, an interactive session can also wait for the reset and carry on by itself.

### 2. For an Opus or Sonnet limit: switch model

```text
/model
```

Pick a different model family and keep working. The docs are clear that **switching models does not help with a session or weekly limit**: those count all your usage.

### 3. Need to keep going now?

- `/usage-credits` buys extra usage on Pro, Max and Ultra, or asks your admin on Team and Enterprise. (Older guides call this `/extra-usage`. That command isn't in the current docs.)
- `/upgrade` opens the page to move to a bigger plan.
- `/rate-limit-options` shows all of these in one menu.

### 4. Getting 429 errors with an API key

A 429 means your API account is sending more than its rate limit allows. Two common causes:

- **A stray `ANTHROPIC_API_KEY`** in your environment. Claude Code then sends requests with that key, which may be on a low rate-limit tier. Run `/status` to see which login is active.
- **Many subagents at once.** Each one sends its own requests. Run fewer in parallel.

Anthropic's [rate limits page](https://platform.claude.com/docs/en/api/rate-limits) explains the tiers and how to move up.

## How to make your limit last longer

The docs don't promise that any command lowers usage, but every request sends the conversation so far, so a long conversation uses more each turn. These habits help:

- Start a fresh conversation (`/clear`) when you switch to an unrelated task.
- Point Claude at the right files instead of letting it read a whole folder.
- Use a smaller model for simple jobs.
- Keep an eye on usage as you work. Our [statusline generator](/tools/claude-code-statusline-generator/) puts context use and cost at the bottom of your terminal, so the limit doesn't surprise you.

## Check it worked

Run `/usage` again: it should show room in your limits. Then send a message. If it goes through, you're done.

## FAQ

### When does the Claude Code limit reset?

The message shows the exact time. The session limit is a rolling 5-hour window, and the weekly limit resets once a week at the time shown.

### Does /compact or /clear reset my usage limit?

No. They shrink the conversation, which makes each later message use less, but they don't give back usage you've already spent.

*Sources: [Claude Code docs: errors (usage limits)](https://code.claude.com/docs/en/errors), [Claude Code docs: commands](https://code.claude.com/docs/en/commands), [Claude Code docs: interactive mode](https://code.claude.com/docs/en/interactive-mode), [Claude API: rate limits](https://platform.claude.com/docs/en/api/rate-limits). Checked December 19, 2026.*
