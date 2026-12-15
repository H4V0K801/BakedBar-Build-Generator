#!/usr/bin/env bash
# Build BakedBar for Mac from the app in ../www: a .dmg and a .zip for Apple Silicon (arm64) and Intel (x64) in desktop/dist/.
#   cd desktop && npm ci && bash build-mac.sh
# Run it on a Mac (the GitHub Actions workflow uses a macos runner): the .dmg and the ad-hoc code signature need macOS tools.
set -euo pipefail
cd "$(dirname "$0")"
rm -rf dist
npx electron-builder --mac dmg zip --x64 --arm64 --publish never
ls -la dist/*.dmg dist/*.zip
