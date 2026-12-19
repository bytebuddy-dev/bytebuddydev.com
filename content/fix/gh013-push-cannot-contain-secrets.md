---
title: "Fix GH013 "Push cannot contain secrets" (GitHub Push Protection)"
description: "git push blocked with GH013 Repository rule violations or Push cannot contain secrets? Remove the secret from your commits, or allow it if it is safe."
date: 2026-12-19
error: "GH013: Repository rule violations found"
where: "git push to GitHub · any repo with push protection turned on"
tool: /tools/secret-leak-checker/
emoji: 🛑
tldr: "GitHub found something that looks like a **real key or token** in your commits and blocked the push. Nothing was uploaded. | **In your last commit:** delete the secret, `git commit --amend --all`, push again. | **In an older commit:** `git rebase -i <commit>~1`, mark it `edit`, remove the secret, amend, `git rebase --continue`. | **A false positive or a test key?** Open the link in the error, pick a reason and push again within 3 hours. | If the key is real, **rotate it** anyway."
---

GitHub's **push protection** checks your commits for API keys, tokens and passwords before it accepts them. When it finds one, the push is rejected. The output looks roughly like this (the exact header varies):

```text
remote: error: GH013: Repository rule violations found for refs/heads/main.
remote: - GITHUB PUSH PROTECTION
remote:   Resolve the following violations before pushing again
remote:   - Push cannot contain secrets
remote:
remote:   —— GitHub Personal Access Token ——————————————————————
remote:    locations:
remote:      - commit: 8728dbe67
remote:        path: README.md:4
```

Some repos show an older form, `GH009: Secrets detected! This push failed.` Both mean the same thing.

**The good news:** the secret was not uploaded. You only need to get it out of your commits before you push again. The `locations` part tells you which commit and which file and line.

## Fix 1: the secret is in your latest commit

1. Delete the secret from the file. Put it in an environment variable or a git-ignored `.env` file instead.
2. Amend the commit and push:

```bash
git commit --amend --all
git push
```

## Fix 2: the secret is in an older commit

Removing it in a new commit isn't enough: the old commit still contains it, and GitHub checks every commit you push. You have to edit the commit where it first appeared.

1. Find the **earliest** commit listed in the error:

```bash
git log
```

2. Start an interactive rebase from just before it (replace the ID with yours):

```bash
git rebase -i 8728dbe67~1
```

3. In the editor, change `pick` to `edit` on that commit's line. Save and close.
4. Remove the secret from the file, then:

```bash
git add .
git commit --amend
git rebase --continue
```

5. Push again:

```bash
git push
```

The command line shows at most five secrets at a time, so if there are more, repeat until the push goes through.

## Fix 3: it's not a real secret

If it's a test key, an example value or a false positive, you can let it through:

1. Open the URL in the error message, signed in as **the same GitHub user who pushed**. Anyone else gets a 404.
2. Pick a reason: **It's used in tests**, **It's a false positive** or **I'll fix it later**.
3. Click **Allow me to push this secret**.
4. Push again **within three hours**, or you'll have to do it again.

If there's no option to allow it, your organization doesn't let you bypass. Remove the secret, or ask an admin for bypass rights.

## If the key is real: rotate it

Even though the push was blocked, the key is now in your local history, in your editor, maybe in a backup. If it's a real key, create a new one at the provider and revoke the old one. GitHub's docs recommend rotating real secrets. Choose "I'll fix it later" only if you actually will.

## How to avoid it next time

- Keep keys in `.env` files and add `.env` to `.gitignore` **before** your first commit.
- Paste a file or diff into our [secret leak checker](/tools/secret-leak-checker/) before you commit. It runs in your browser.
- Already committed a `.env`? See [pushed your .env to GitHub?](/blog/pushed-env-to-github/).

## Check it worked

`git push` goes through with no `GH013` or `GH009` message.

## FAQ

### Why is my push blocked when I already deleted the key?

You deleted it in a new commit, but the older commit still has it, and GitHub checks every commit in the push. Use Fix 2 to edit the old commit.

### The secret is already on GitHub from before.

Push protection doesn't block secrets that already have an alert in the repo. Rotate the key, then follow [secret found in git history](/fix/secret-in-git-history/).

*Sources: [GitHub Docs: working with push protection from the command line](https://docs.github.com/en/code-security/how-tos/secure-your-secrets/work-with-leak-prevention/push-protection-on-the-command-line), [GitHub Docs: about push protection on the command line](https://docs.github.com/en/code-security/concepts/secret-security/command-line-push-protection). Checked December 19, 2026.*
