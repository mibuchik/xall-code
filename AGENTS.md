# XaLL Code Development Guide

- Monorepo powered by `bun` (`1.4.4`) and TypeScript (`@xall-ai/*` workspace packages).
- Main packages: `packages/cli` (CLI & native compiler build), `packages/core` (agent runtime, tools, providers, plugins), `packages/tui` (OpenTUI SolidJS interface), `packages/ai` (protocol routing).
- After edits, run `bun run --cwd packages/cli typecheck:tsc`, relevant `bun test` suites, and rebuild with `bun run --cwd packages/cli script/build.ts --single --skip-install --skip-web-ui`.
- Keep user-facing UI, CLI output, prompts, and docs strictly branded as **XaLL Code / XaLL AI**.
