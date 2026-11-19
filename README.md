<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/xall-logo-lockup-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/brand/xall-logo-lockup-light.svg" />
    <img alt="XaLL AI" src="assets/brand/xall-logo-lockup-dark.svg" width="520" />
  </picture>
</p>

# XaLL Code

Local terminal coding agent (CLI and TUI) built by XaLL AI for `XaLLmi LeM` and `XaLLbi IoN`.

## Overview

XaLL Code connects to local inference backends (`xall-turbo`, `xall-api`, or Ollama) and ships with built-in model profiles, system prompts, and `<think>` block handling. It runs both as an interactive terminal UI (`xall`) and as a scriptable headless runner (`xall run`).

Compute budgets can be tuned per run via `--effort` (`ultra_low`, `low`, `advanced`, `high`, `mega`, `ultra`, `over_ultra`) and `--mega-think`. For Ollama backends, the client queries `/api/tags` and `/api/show` automatically to detect context limits, tool calling, thinking, and vision support.

The agent runtime includes file-safety and tool guardrails: it blocks edits to unread files (`read-before-edit`), normalizes tool argument aliases, recovers from empty `<think>` turns, and nudges verification through linters and tests after edits.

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
