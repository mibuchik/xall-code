<!--
  Built-in skill. Name and description are registered in code at
  packages/core/src/plugin/skill.ts.
-->

# Report a XaLL Code Issue

Collect standard diagnostics and clear reproduction steps when diagnosing a bug in XaLL Code.

## Standard Diagnostics

- `xall` version: run `xall --version`
- Operating system: run `uname -a`
- Terminal: inspect `$TERM`, `$TERM_PROGRAM`, `$COLORTERM`
- Shell: inspect `$SHELL`
- Active config: inspect `xall.json`, `xall.jsonc`, `.xall/xall.json`, `~/.config/xall/xall.json`, and `~/.config/xall/cli.json`
- Local runtime: check Ollama availability (`curl -fsS http://127.0.0.1:11434/api/tags`) and logs under `~/.local/share/xall/log/`

Redact API keys, authorization headers, and sensitive tokens before sharing diagnostics.
