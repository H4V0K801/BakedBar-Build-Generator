# BakedBar: Build Generator

**Unofficial fan-made Android app** that generates complete party builds (skill bars, attributes, gear suggestions, and template codes) offline.

## Features
- Generates full parties (4/6/8 or custom) with skill bars, attributes, gear, and template codes.
- Team Needs: exact counts for healers, protectors, energy support, hex/condition removal, etc.
- Lock skills or builds, re-roll, customize any slot.
- Favorites and History stored on-device.
- Fully offline. No accounts, ads, analytics, or data collection.
- Export/Import Favorites; Save/Share .txt or .zip template files.

## How to Use
1. Pick party size and set professions (or Randomize All Professions).
2. Optionally set Team Needs (healers, protectors, etc.).
3. Press **Generate**.
4. Review results in Team, Build Cards, Skills, Favorites, or History tabs.
5. Copy template codes or Save builds to load in-game.
6. Favorite teams or clear History as needed.

Full in-app guide covers settings, skill locking, analysis, and more.

## Privacy Policy
The app collects no personal or usage data. Everything stays on your device.

**Privacy policy (required for Play Console):**  
https://h4v0k801.github.io/BakedBar-Build-Generator/privacy.html

Also available in-app and at [privacy-policy.html](privacy-policy.html).

## Disclaimer
BakedBar is an unofficial, fan-made tool. It is not affiliated with, endorsed, sponsored, or approved by ArenaNet, LLC or NCSOFT Corporation.

© ArenaNet LLC. All rights reserved. NCSOFT, ArenaNet, Guild Wars, Guild Wars 2, GW2, Heart of Thorns, Path of Fire, End of Dragons, Secrets of the Obscure, Janthir Wilds, Visions of Eternity, and all associated logos, designs, and composite marks are trademarks or registered trademarks of NCSOFT Corporation. All other trademarks are the property of their respective owners.

## Website and support
https://h4v0k801.github.io/BakedBar-Build-Generator/ (served from `docs/` by GitHub Pages). BakedBar is free; optional tips ($1/$3/$5) go through Google Play Billing in the app's tip jar and unlock nothing.

## Contact
alphametagamma420@gmail.com

## Building the app
This repository holds the full Android project (Capacitor 8). The web app is in `www/` and is already patched for the current version, so the original GWBGE source isn't needed.

- `BUILD-INSTRUCTIONS.md`: step-by-step signed AAB build (needs Node 20+, JDK 21, Android SDK 36 and the private upload key, which is never stored in this repository).
- `CHANGES.md`: what changed in each version.
- `scripts/build-release.sh`: prepare → patch → `cap sync` → signed `bundleRelease` → universal APK.
- `scripts/patch-generator.js` and `web-overlay/generator/`: the 420.69.42 bar generator, scoring and skill tags.
- `tests-smoke/smoke.js`: headless Chromium smoke test of `www/`.
- `desktop/`: BakedBar for Windows (Electron). The same `www/` app in a desktop window, with an installer and a portable exe: `cd desktop && npm ci && bash build-windows.sh` (output in `desktop/dist/`). See `desktop/README.md`.
