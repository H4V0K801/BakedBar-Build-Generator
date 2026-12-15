# BakedBar: Build Generator

**Unofficial fan-made app for Android, Windows and Mac** that generates complete party builds (skill bars, attributes, gear suggestions, and template codes) offline.

## Get it on Google Play (closed testing)
BakedBar is in closed testing on Google Play. Three steps, in this order:
1. **Join the tester group:** https://groups.google.com/g/bakedbar/ (use the same Google account as your phone's Play Store).
2. **Become a tester:** https://play.google.com/apps/testing/com.bakedbar.buildgen
3. **Download it on Google Play:** https://play.google.com/store/apps/details?id=com.bakedbar.buildgen

It can take a few minutes after step 2 before the Play Store page lets you install.

## Support BakedBar
BakedBar is free and always will be. If it helps you and you'd like to say thanks, you can leave a donation on PayPal:

**[Donate with PayPal](https://paypal.me/aarongee1)**

Donations are optional and unlock nothing. They go straight to the developer through PayPal, and BakedBar never sees your payment details.

## Downloads
All files are on the [latest release](https://github.com/H4V0K801/BakedBar-Build-Generator/releases/latest).

| Platform | File | Notes |
|---|---|---|
| Android | `BakedBar-<version>.apk` | Install directly (allow "Install unknown apps"). Google Play is the easier way and updates itself. |
| Windows | `BakedBar-<version>-Setup.exe` | Installer, no admin needed. SmartScreen: **More info > Run anyway**. |
| Windows | `BakedBar-<version>-Portable.exe` | One file, runs without installing. |
| Mac (Apple Silicon, M1 and later) | `BakedBar-<version>-Mac-arm64.dmg` | Open the .dmg and drag BakedBar to Applications. |
| Mac (Intel) | `BakedBar-<version>-Mac-x64.dmg` | Same as above. |

**First launch on a Mac:** the app isn't notarized by Apple, so macOS says it can't check it. Open **System Settings > Privacy & Security**, scroll down and click **Open Anyway** next to BakedBar (on older macOS, right-click the app and choose **Open**). If macOS says the app "is damaged", run `xattr -cr /Applications/BakedBar.app` in Terminal and open it again.

The Android APK from this page and the Google Play version are signed differently, so switching from one to the other needs an uninstall first (export your Favorites before you do).

## Features
- Generates full parties (4/6/8 or custom) with skill bars, attributes, gear, and template codes.
- Team Needs: exact counts for healers, protectors, energy support, hex/condition removal, etc.
- Lock skills or builds, re-roll, customize any slot.
- Favorites and History stored on-device.
- Party generation works offline. No accounts, ads, analytics, or data collection. Optional tips (Android only) are processed by Google Play.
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

A plain-file copy is also at
https://raw.githubusercontent.com/H4V0K801/BakedBar-Build-Generator/main/privacy-policy.html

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
- `desktop/`: BakedBar for Windows (Electron). The same `www/` app in a desktop window, with an installer and a portable exe: `cd desktop && npm ci && bash build-windows.sh` (output in `desktop/dist/`). For Mac, run `bash build-mac.sh` on a Mac (a .dmg and .zip for Apple Silicon and Intel). See `desktop/README.md`.
- `.github/workflows/build.yml`: GitHub Actions builds the unsigned Android APK/AAB and the Mac app on every pull request and push to `main`. The upload key never goes on GitHub, so the Android files are signed on the developer's machine before release.
