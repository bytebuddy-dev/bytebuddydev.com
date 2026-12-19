---
title: "Pushed Your .env to GitHub? Do These 4 Things Now"
description: "Leaked an API key in a commit? Deleting the file doesn't fix it. Revoke the key, check for damage, untrack .env, then clean the history. Step by step."
date: 2026-11-30
tool: /tools/secret-leak-checker/
emoji: 🔑
tldr: "Revoke every key in the file and make new ones. Do it first: it's the only step that makes the leaked keys useless. | Deleting the file in a new commit doesn't remove it. It's still in your Git history. | Add `.env` to `.gitignore`, run `git rm --cached .env`, and commit a `.env.example` with names only. | Rewriting history is the last step, not the first, and it can't reach forks or other people's clones."
---

You ran `git add .`, pushed, and then saw it: `.env` is on GitHub. Your API keys, your database password, all of it.

Don't panic, but don't wait either. Bots read new public commits all day looking for exactly this. In a 2023 honeypot test by Orca Security, a key planted on GitHub was used **within 2 minutes**. Palo Alto's Unit 42 watched attackers find exposed AWS keys and start crypto-mining with them within five minutes.

Here's what to do, in this order.

> **Not sure what was in it?** Paste the file into our [secret leak checker](/tools/secret-leak-checker/). It lists every key and links to the page where you revoke it. It runs in your browser, so the keys go nowhere.

## 1. Revoke every key and make new ones

This is the step that matters. Once a key is revoked, it doesn't matter who copied it. Everything else on this page is cleanup.

Go through the file line by line. For each key, open the provider's dashboard, create a new key, put it in your local `.env`, then delete the old one:

| Key | Where to revoke it |
|---|---|
| OpenAI | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) |
| Anthropic | [platform.claude.com/settings/keys](https://platform.claude.com/settings/keys) |
| GitHub token | [github.com/settings/tokens](https://github.com/settings/tokens) |
| AWS | IAM → Users → your user → Security credentials → Access keys |
| Google Cloud | [console.cloud.google.com/apis/credentials](https://console.cloud.google.com/apis/credentials) |
| Stripe | [dashboard.stripe.com/apikeys](https://dashboard.stripe.com/apikeys) |
| Database password | Change the user's password at your database host |

Some providers act on their own when the repo is public. GitHub's secret scanning reports many key types to the company that issued them. GitHub revokes its own personal access tokens automatically. Anthropic deactivates the exposed key and emails you. AWS attaches a quarantine policy (`AWSCompromisedKeyQuarantineV3`) that blocks risky actions, but the key itself still works, so you must still deactivate and delete it yourself.

Don't count on any of that. Revoke everything yourself, including keys from providers you think are safe.

## 2. Check for damage

A revoked key can't be used again, but someone may have used it before you got there.

- **AI APIs:** open the usage page and look for spikes since the push.
- **AWS:** check billing, and look for EC2 instances you didn't start, in every region. CloudTrail shows what the key did.
- **GitHub:** check your account's security log and the repos the token could reach.
- **Database:** look for new users, dropped tables or unusual connections.

If you see charges you didn't make, contact the provider's support and tell them the key leaked. Report it quickly: some providers will review charges caused by a leaked key.

## 3. Stop tracking .env, and never commit it again

Deleting `.env` from GitHub in a new commit doesn't help: anyone can still open the old commit. Making the repo private doesn't help either: forks of a public repo stay public. First, make sure the file can't come back.

Add these lines to `.gitignore`:

```bash
# secrets never leave your machine
.env
.env.*
!.env.example
```

`.gitignore` only affects files Git isn't tracking yet. Because `.env` is already committed, tell Git to stop tracking it. Your local copy stays where it is:

```bash
git rm --cached .env
git commit -m "Stop tracking .env"
git push
```

Then commit a `.env.example` with the variable names and no values, so anyone who clones the repo knows what to set:

```bash
OPENAI_API_KEY=
DATABASE_URL=
PORT=3000
```

The [secret leak checker](/tools/secret-leak-checker/) writes this file for you: paste your `.env` and copy the example. Its **Check .gitignore** tab tells you if your `.gitignore` misses `.env.local`, private keys and the other usual suspects.

## 4. Clean the history (optional, after step 1)

Your new keys are safe and the old ones are dead, so the old commit is now harmless. If you still want it gone, for example because the repo is public, GitHub recommends [git-filter-repo](https://github.com/newren/git-filter-repo). Work in a fresh clone:

```bash
git clone https://github.com/YOUR-USERNAME/YOUR-REPOSITORY
cd YOUR-REPOSITORY
git-filter-repo --sensitive-data-removal --invert-paths --path .env
git push --force --mirror origin
```

Know the limits before you start:

- It rewrites every commit hash after the leak. Everyone else on the repo has to re-clone or rebase.
- Forks and other people's clones keep the old history. You can't reach those.
- GitHub keeps cached views of old commits and pull request refs. Removing those takes a request to GitHub Support.
- If branch protection blocks force-pushes, you have to turn it off for the push.

That's why rewriting history is step 4 and not step 1: it can't guarantee the key is gone. Revoking it can.

## How to catch it next time

- **Before you commit:** run the [secret leak checker](/tools/secret-leak-checker/) on your project folder. It reads your `.gitignore` files and shows which secrets *would be committed*, before they are.
- **When you push:** GitHub's push protection is on by default for your account when you push to public repos. It blocks many key types and tells you which line they're on. Don't click "bypass" unless you're sure it's a false alarm. If it blocks you, here's [how to fix GH013](/fix/gh013-push-cannot-contain-secrets/). Found a key deeper in old commits? See [secret found in git history](/fix/secret-in-git-history/).
- **With AI coding tools:** our [Claude Code hooks](/tools/claude-code-hooks-generator/?hooks=secrets,protect) can stop Claude from editing `.env` and block prompts that contain a key.
- **In frontend code:** variables starting with `VITE_`, `NEXT_PUBLIC_` or `REACT_APP_` are built into the page your visitors download. Never put a secret key in one.

*Sources: [GitHub: Removing sensitive data from a repository](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository), [GitHub: About secret scanning](https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning), [GitHub: About push protection](https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection), [GitHub: Token expiration and revocation](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/token-expiration-and-revocation), [Anthropic: API key best practices](https://support.claude.com/en/articles/9767949-api-key-best-practices-keeping-your-keys-safe-and-secure), [AWS: AWSCompromisedKeyQuarantineV3](https://docs.aws.amazon.com/aws-managed-policy/latest/reference/AWSCompromisedKeyQuarantineV3.html), [git rm](https://git-scm.com/docs/git-rm), [Orca Security: Honeypotting in the Cloud (2023)](https://orca.security/wp-content/uploads/2023/06/Orca-Security-2023-Honeypotting-in-the-Cloud-Report-Attacker-Tactics-and-Techniques-Revealed.pdf), [Unit 42: EleKtra-Leak](https://unit42.paloaltonetworks.com/malicious-operations-of-exposed-iam-keys-cryptojacking/). Checked November 2026.*
