#!/usr/bin/env bash
# Build BakedBar for Windows from the app in ../www: an installer and a portable exe in desktop/dist/.
#   cd desktop && npm ci && bash build-windows.sh
# Works on Windows (Git Bash), Linux and macOS. No Wine needed: the installer is plain NSIS (installer.nsi), compiled
# with the makensis that electron-builder downloads. On Windows you can also install NSIS and run makensis yourself.
set -euo pipefail
cd "$(dirname "$0")"
VERSION=$(node -p "require('./package.json').version")
rm -rf dist
npx electron-builder --win dir --x64 --publish never                                   # dist/win-unpacked (BakedBar.exe + app)
npx electron-builder --win portable --x64 --publish never --prepackaged dist/win-unpacked # dist/BakedBar-<v>-Portable.exe
MAKENSIS=$(command -v makensis || true)
if [ -z "$MAKENSIS" ]; then
  NSIS=$(ls -d "${ELECTRON_BUILDER_CACHE:-$HOME/.cache/electron-builder}"/nsis-3*/nsis-3* 2>/dev/null | head -1)
  case "$(uname -s)" in Linux) MAKENSIS="$NSIS/linux/makensis" ;; Darwin) MAKENSIS="$NSIS/mac/makensis" ;; *) MAKENSIS="$NSIS/makensis.exe" ;; esac
  chmod +x "$MAKENSIS" 2>/dev/null || true
  export NSISDIR="$NSIS"
fi
"$MAKENSIS" -V2 -DVERSION="$VERSION" installer.nsi                                        # dist/BakedBar-Setup-<v>.exe
ls -la dist/*.exe
