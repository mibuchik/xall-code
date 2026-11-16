# XaLL Code

Автономный локальный ИИ-инженер в терминале (CLI + TUI) от **XaLL AI**, адаптированный под локальные модели (`XaLLmi LeM`, `XaLLbi IoN`) через Ollama.

## Возможности

- **Профили XaLL AI из коробки:** `lem-code` (дефолт), `lem-fast`, `lem-think`, `ion` с локальными системными промптами и поддержкой `<think>`.
- **Защита под RTX 3070 Ti 8 GB VRAM:** безопасный контекстный лимит (`32768`) и автоматическое обнаружение возможностей Ollama (`/api/tags`, `/api/show`, `tools`, `thinking`, `vision`).
- **Инженерные предохранители ядра:** `read-before-edit` (запрет слепого редактирования непрочитанного файла), нормализация алиасов/параметров инструментов, восстановление после пустых `<think>`-ходов и подсказки проверки линтером/тестами.
- **TUI + Headless CLI:** `xall` (интерактивный TUI), `xall run "<задача>"`, `xall models`, `xall stats`.

## Быстрый старт

```bash
bun install
bun run dev -- --help
bun run --cwd packages/cli script/build.ts --single --skip-install --skip-web-ui
```
