#!/usr/bin/env bash
# Builds release/Court-Diary-Pro-Setup-<version>.exe from release/win-unpacked using NSIS on Linux/macOS.
set -euo pipefail
cd "$(dirname "$0")"
VERSION=$(node -p "require('../package.json').version")
NSIS=$(ls -d "$HOME"/.cache/electron-builder/nsis/nsis-3* | head -1)
MAKENSIS="$NSIS/linux/makensis"; [ "$(uname)" = "Darwin" ] && MAKENSIS="$NSIS/mac/makensis"
chmod +x "$MAKENSIS"
NSISDIR="$NSIS" "$MAKENSIS" -V2 -DVERSION="$VERSION" -DSRCDIR=../release/win-unpacked \
  -DOUTFILE="../release/Court-Diary-Pro-Setup-$VERSION.exe" installer.nsi
echo "Built release/Court-Diary-Pro-Setup-$VERSION.exe"
