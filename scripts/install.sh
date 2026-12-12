#!/usr/bin/env bash
set -euo pipefail

REPO="mibuchik/xall-code"
TAG="${1:-latest}"
BIN_DIR="${XDG_BIN_HOME:-$HOME/.local/bin}"

if [[ "$(uname -s)" != "Linux" || "$(uname -m)" != "x86_64" ]]; then
  echo "xall-code prebuilt installer supports Linux x86_64. Build from source: https://github.com/$REPO" >&2
  exit 1
fi

if [[ "$TAG" == "latest" ]]; then
  TAG="$(curl -fsSL "https://api.github.com/repos/$REPO/releases/latest" | sed -n 's/.*"tag_name"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n 1)"
fi
VER="${TAG#v}"
ASSET="xall-code-${VER}-linux-x64.tar.gz"
BASE="https://github.com/$REPO/releases/download/$TAG"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

echo "[xall-code] Downloading $ASSET ($TAG)..."
curl -fsSL "$BASE/SHA256SUMS.txt" -o "$TMP_DIR/SHA256SUMS.txt"
curl -fsSL "$BASE/$ASSET" -o "$TMP_DIR/$ASSET"

EXPECTED="$(grep " $ASSET\$" "$TMP_DIR/SHA256SUMS.txt" | awk '{print $1}')"
ACTUAL="$(sha256sum "$TMP_DIR/$ASSET" | awk '{print $1}')"
if [[ -z "$EXPECTED" || "$EXPECTED" != "$ACTUAL" ]]; then
  echo "SHA-256 verification failed! expected=$EXPECTED actual=$ACTUAL" >&2
  exit 1
fi

tar -xzf "$TMP_DIR/$ASSET" -C "$TMP_DIR"
mkdir -p "$BIN_DIR"
install -m 755 "$TMP_DIR/xall" "$BIN_DIR/xall"
echo "[xall-code] Installed $TAG (SHA-256 verified) -> $BIN_DIR/xall"
