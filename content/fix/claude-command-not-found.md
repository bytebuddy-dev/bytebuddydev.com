---
title: "Fix "claude: command not found" (Claude Code on Mac, Linux, Windows)"
description: "Installed Claude Code but the terminal says claude: command not found or 'claude' is not recognized? Add ~/.local/bin to PATH on Mac, Linux and Windows."
date: 2026-12-19
error: "claude: command not found"
where: "macOS (zsh) · Linux (bash) · Windows (PowerShell, CMD) · terminals inside VS Code and other editors"
tool: /tools/claude-code-hooks-generator/
emoji: 🔎
tldr: "The installer puts `claude` in **~/.local/bin**, and that folder isn't on your PATH yet. | **Mac (zsh):** add `~/.local/bin` to PATH in `~/.zshrc` (one line, below), then open a new terminal. Linux: the same in `~/.bashrc`. | **Windows:** run the two PowerShell lines below to add it to your User PATH, then restart the terminal. | Opened the terminal or editor before installing? Close it and open a new one. | Check with `claude --version`."
---

You installed Claude Code, typed `claude`, and got one of these:

```text
zsh: command not found: claude
bash: claude: command not found
'claude' is not recognized as an internal or external command
claude : The term 'claude' is not recognized as the name of a cmdlet
```

The installer may also have warned you: `Native installation exists but ~/.local/bin is not in your PATH.`

Your terminal looks for programs in the folders listed in `PATH`. The native installer puts `claude` in **`~/.local/bin`** (on Windows, `%USERPROFILE%\.local\bin`). If that folder isn't in `PATH`, the terminal can't find it.

## Causes, most likely first

1. **`~/.local/bin` isn't on your PATH.**
2. **The terminal or editor was already open** when you installed, so it still has the old PATH.
3. **Claude Code isn't installed.** The VS Code extension on its own doesn't add a `claude` command to your terminal.
4. **On Windows, `claude.exe` went missing after an update.**
5. **There are two installs** (say npm and native), and the wrong one is found first.

## 1. Check it's installed

macOS or Linux:

```bash
ls -la ~/.local/bin/claude
```

Windows PowerShell:

```powershell
Test-Path "$env:USERPROFILE\.local\bin\claude.exe"
```

If it's not there, install it with the official installer:

```bash
# macOS, Linux, WSL
curl -fsSL https://claude.ai/install.sh | bash
```

```powershell
# Windows PowerShell
irm https://claude.ai/install.ps1 | iex
```

Homebrew (`brew install --cask claude-code`), WinGet (`winget install Anthropic.ClaudeCode`) and npm (`npm install -g @anthropic-ai/claude-code@latest`, Node 18 or later, never with `sudo`) work too.

## 2. Add the folder to your PATH

### macOS (zsh, the default)

```bash
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

### Linux (bash)

```bash
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

On a Mac that uses bash, use `~/.bash_profile` instead of `~/.bashrc`.

### Windows (PowerShell)

```powershell
$currentPath = [Environment]::GetEnvironmentVariable('PATH', 'User')
[Environment]::SetEnvironmentVariable('PATH', "$currentPath;$env:USERPROFILE\.local\bin", 'User')
```

Or by hand: Start → "Edit environment variables for your account" → **Path** → **New** → `%USERPROFILE%\.local\bin`.

## 3. Open a new terminal

PATH is read when a terminal starts. Close the terminal and open a new one. If you use the terminal inside VS Code, Cursor or another editor, **restart the editor**: its terminals keep the PATH it started with.

## 4. Still not found? Look for a second install

```bash
which -a claude      # macOS, Linux
```

```powershell
where.exe claude     # Windows
```

If you see more than one, keep the native one in `.local/bin` and remove the others, for example `npm uninstall -g @anthropic-ai/claude-code`.

**Windows, after an update:** if `claude.exe` is gone but a file like `claude.exe.old.1234` is in the same folder, rename the newest one back to `claude.exe`, or run the installer again.

**npm permission errors** (`EACCES`): don't use `sudo`. The docs recommend switching to the native installer instead.

## Check it worked

```bash
claude --version
```

It should print a version, like `2.1.211 (Claude Code)`. For a full health check, run `claude doctor`.

## FAQ

### Where is Claude Code installed?

With the native installer, `~/.local/bin/claude` on macOS and Linux (a link to the real files in `~/.local/share/claude/versions/`), and `%USERPROFILE%\.local\bin\claude.exe` on Windows.

### It works in one terminal but not another.

The other one was opened before the PATH change, or uses a different shell (bash vs zsh). Add the PATH line to that shell's file and open a new window.

### Next step after it works?

Set it up: our [hooks generator](/tools/claude-code-hooks-generator/) and [statusline generator](/tools/claude-code-statusline-generator/) build ready-to-paste settings.

*Sources: [Claude Code docs: troubleshoot installation](https://code.claude.com/docs/en/troubleshoot-install), [Claude Code docs: setup](https://code.claude.com/docs/en/setup), [Claude Code docs: troubleshooting](https://code.claude.com/docs/en/troubleshooting). Checked December 19, 2026.*
