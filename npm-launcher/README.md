# `xall-code`

One-command cross-platform CLI & TUI installer/launcher for **[XaLL Code](https://github.com/mibuchik/xall-code)** (Linux x64 & Windows x64).

```bash
npm install -g xall-code
xall

# or run directly without global install:
npx xall-code --help
```

On first run, downloads the official standalone binary for your OS from GitHub Releases, verifies its **SHA-256** checksum against `SHA256SUMS.txt`, caches it locally, and executes `xall`.

Licensed under **GNU AGPL-3.0-or-later** (upstream `opencode` MIT notice preserved in `NOTICE.md`).
