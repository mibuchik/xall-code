<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/xall-logo-lockup-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/brand/xall-logo-lockup-light.svg" />
    <img alt="XaLL AI" src="assets/brand/xall-logo-lockup-dark.svg" width="520" />
  </picture>
</p>

# XaLL Code

Local terminal coding agent (CLI and TUI) built by XaLL AI for the four-model local lineup — [`XaLLmi LeM`](https://huggingface.co/Xall-AI/XaLLmi-LeM-9B-GGUF), [`XaLLmi HoM`](https://huggingface.co/Xall-AI/XaLLmi-HoM-9B-GGUF), [`XaLLbi IoN`](https://huggingface.co/Xall-AI/XaLLbi-IoN-GGUF), and [`XaLLbi CoM`](https://huggingface.co/Xall-AI/XaLLbi-CoM-GGUF).

## Overview

XaLL Code connects to local inference backends (`xall-turbo`, `xall-api`, or Ollama) and ships with built-in model profiles, system prompts, and `<think>` block handling. It runs both as an interactive terminal UI (`xall`) and as a scriptable headless runner (`xall run`).

Compute budgets can be tuned per run via `--effort` (`ultra_low`, `low`, `advanced`, `high`, `mega`, `ultra`, `over_ultra`) and `--mega-think`. For Ollama backends, the client queries `/api/tags` and `/api/show` automatically to detect context limits, tool calling, thinking, and vision support.

The agent runtime includes file-safety and tool guardrails: it blocks edits to unread files (`read-before-edit`), normalizes tool argument aliases, recovers from empty `<think>` turns, and nudges verification through linters and tests after edits.

## Install (Linux & Windows)

Prebuilt standalone binaries (`xall` for Linux x64, `xall.exe` for Windows x64) with `SHA256SUMS.txt` are published on [GitHub Releases](https://github.com/mibuchik/xall-code/releases).

### Via npm (Linux x64 & Windows x64)

```bash
npm install -g xall-code
xall

# or run without installing globally:
npx xall-code --help
```

### One-line installers

```bash
# Linux x86_64 (installs SHA-256-verified binary -> ~/.local/bin/xall)
curl -fsSL https://github.com/mibuchik/xall-code/releases/latest/download/install.sh | bash
```

```powershell
# Windows x64 PowerShell (installs SHA-256-verified xall.exe and adds to User PATH)
irm https://github.com/mibuchik/xall-code/releases/latest/download/install.ps1 | iex
```

## Usage

```bash
# Interactive TUI
xall

# Headless single-task run
xall --standalone run --auto --effort high "Fix the failing unit test in parser.py"

# List models and inspect session stats
xall models
xall stats
```

## Build from source

```bash
bun install
bun run dev -- --help
bun run --cwd packages/cli script/build.ts --single --skip-install --skip-web-ui
```

## License & Attribution

`xall-code` (as a combined work and all XaLL AI modifications) is licensed under the **GNU Affero General Public License v3.0 or later** ([`LICENSE`](LICENSE)).

- Upstream portions derived from `opencode` remain attributed under their original MIT License copyright notice, preserved verbatim in [`NOTICE.md`](NOTICE.md).
- Open-weight XaLL AI GGUF models on [Hugging Face (`Xall-AI`)](https://huggingface.co/Xall-AI) are licensed separately under **Apache License 2.0**.
- See [`SECURITY.md`](SECURITY.md) for vulnerability reporting instructions.
