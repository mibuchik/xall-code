# XaLL Code

Local-first coding agent CLI and terminal UI built by XaLL AI for local Ollama models (`xallmi-lem`, `xallbi-ion`) and configured OpenAI-compatible providers.

## Configuration Paths

- Global agent/provider config: `~/.config/xall/xall.json` (or `$XDG_CONFIG_HOME/xall/xall.json`)
- CLI/TUI UI settings & keybinds: `~/.config/xall/cli.json`
- Project-local overrides: `xall.json(c)` or `.xall/xall.json(c)`
- Custom commands / agents / skills:
  - `~/.config/xall/commands/*.md` or `.xall/commands/*.md`
  - `~/.config/xall/agents/*.md` or `.xall/agents/*.md`
  - `~/.config/xall/skills/<name>/SKILL.md` or `.xall/skills/<name>/SKILL.md`
- State, SQLite session DB (`xall.db`), and logs: `~/.local/share/xall/log/`

## Common Commands

```sh
xall                       # Launch interactive TUI in current directory
xall run "..."             # Execute a non-interactive coding turn
xall models                # List discovered & configured models
xall mcp list              # Inspect configured MCP servers
xall service status        # Inspect shared background service
```

Config changes reload automatically on save. Use `/reload` in the TUI to force a full refresh.
