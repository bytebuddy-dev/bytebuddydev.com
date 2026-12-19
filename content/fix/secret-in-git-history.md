---
title: "Secret Found in Git History: Find It and Remove It"
description: "GitHub secret scanning or a scanner found a key in your git history? Find every commit with git log -S, rotate the key, remove it with git-filter-repo or BFG."
date: 2026-12-19
error: "secret found in git history"
symptom: true
where: "GitHub secret scanning alerts · gitleaks, TruffleHog and other scanners · any git repo"
tool: /tools/secret-leak-checker/
emoji: 🧹
tldr: "**Rotate the key first.** A dead key in old commits is harmless; a live one is a problem even after you clean the history. | **Find it:** `git log -S'the-secret' --all` lists every commit that added or removed it. | **Remove it:** put the secret in a file and run `git-filter-repo --sensitive-data-removal --replace-text ../passwords.txt`, then force-push. | **Close the GitHub alert** by hand: it doesn't close on its own."
---

A scanner (GitHub secret scanning, gitleaks, TruffleHog) told you a key, token or password is in your repository's history. It's not in your current code, but it's in an old commit where anyone with the repo can find it.

## Step 1: rotate the secret

Make a new key at the provider and revoke the old one. GitHub's docs say to treat any committed secret as compromised. Once the old key is revoked, the copy in history can't be used, and for many teams that's enough. Clean the history (Step 3) when the data can't be rotated, like personal data, or when your policy requires it.

## Step 2: find every commit that has it

Search all branches for commits that added or removed the text:

```bash
git log -S'sk-live-1234abcd' --all
```

Add `-p` to see the changes, or search by pattern with `-G`:

```bash
git log -G'sk-live-[0-9a-z]+' -p --all
```

To see the history of one file:

```bash
git log -p --all -- config/settings.py
```

Note every file the secret appears in. You'll need the secret text itself (or a pattern) for the next step.

## Step 3: remove it from history

### With git-filter-repo (GitHub's recommended way)

Make a text file **outside the repo**, for example `../passwords.txt`, with one secret per line:

```text
sk-live-1234abcd
regex:ghp_[A-Za-z0-9]{36}
```

Each line is matched as plain text unless it starts with `regex:` or `glob:`. Matches are replaced with `***REMOVED***`, or with your own text if you end the line with `==>new text`.

Then, in a **fresh clone** (the command can discard local work that isn't pushed):

```bash
git-filter-repo --sensitive-data-removal --replace-text ../passwords.txt
```

This changes text files only. If the secret is a whole file, remove the file instead:

```bash
git-filter-repo --sensitive-data-removal --invert-paths --path path/to/secret-file
```

Check it's gone, then force-push every branch and tag:

```bash
git log -S'sk-live-1234abcd' --all     # should print nothing
git push --force --mirror origin
```

Errors about `refs/pull/` are expected. You need git-filter-repo 2.47 or later for `--sensitive-data-removal`.

### With BFG Repo-Cleaner

BFG is an older, Java-based alternative:

```bash
git clone --mirror https://github.com/you/your-repo.git
java -jar bfg.jar --replace-text passwords.txt your-repo.git
cd your-repo.git
git reflog expire --expire=now --all && git gc --prune=now --aggressive
git push
```

By default BFG **doesn't change your latest commit**, so remove the secret from your current code and commit that first.

## Step 4: tell everyone and tidy up

- **Collaborators must clone again.** An old clone can bring the secret back the moment someone pushes or merges. If they keep a clone, the filter-repo manual says to delete all tags and run `git fetch --prune --tags`, then rebase (not merge) old branches.
- **Forks and copies** keep the old history. You can't change them, which is why rotating comes first.
- **Commit IDs change**, so links to old commits break and signatures are removed. Merge or close open pull requests first.

## Step 5: close the GitHub alert

Secret scanning alerts **don't close by themselves** when the secret is removed. Go to the repository's **Security** tab (called **Security and quality** on some accounts) → **Secret scanning** → open the alert → **Close as** → pick the reason that fits (for a rotated key, revoked) → **Close alert**.

## Check it worked

- The old key fails at the provider.
- `git log -S'the-secret' --all` prints nothing.
- The alert shows as closed.

## FAQ

### Is it enough to delete the secret in a new commit?

No. The old commits still contain it. A new commit fixes your current code only.

### Do I have to rewrite history?

If the secret is revoked, usually not. A dead key in old commits can't be used. Rewrite when the data can't be changed or your company requires a clean history.

### How do I stop it happening again?

Keep secrets in a git-ignored `.env` (see [pushed your .env to GitHub?](/blog/pushed-env-to-github/)), turn on GitHub push protection ([what to do when it blocks you](/fix/gh013-push-cannot-contain-secrets/)), and check diffs with our [secret leak checker](/tools/secret-leak-checker/) before you commit.

*Sources: [GitHub Docs: removing sensitive data from a repository](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository), [GitHub Docs: resolving secret scanning alerts](https://docs.github.com/en/code-security/how-tos/manage-security-alerts/manage-secret-scanning-alerts/resolving-alerts), [GitHub REST API: secret scanning](https://docs.github.com/en/rest/secret-scanning/secret-scanning), [git docs: git log](https://git-scm.com/docs/git-log), [git-filter-repo manual](https://github.com/newren/git-filter-repo/blob/main/Documentation/git-filter-repo.txt), [BFG Repo-Cleaner](https://rtyley.github.io/bfg-repo-cleaner/). Checked December 19, 2026.*
