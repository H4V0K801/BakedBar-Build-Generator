# BakedBar for Windows and Mac

The same app as Android and the web (`../www`), in an Electron window. Nothing here changes the app itself.

## Build
```
cd desktop
npm ci
bash build-windows.sh
```
Output in `desktop/dist/`:
- `BakedBar-Setup-<version>.exe`: the installer. Per-user (no administrator prompt), installs to `%LOCALAPPDATA%\Programs\BakedBar`, adds a Start Menu shortcut and an optional desktop shortcut, and shows up in Settings > Apps for uninstalling.
- `BakedBar-<version>-Portable.exe`: one file that runs without installing.
- `win-unpacked/`: the app folder both are made from.

It builds on Windows, Linux or macOS and needs no Wine: the installer is a plain NSIS script (`installer.nsi`) compiled with the makensis that electron-builder downloads. The exe files aren't code-signed, so Windows SmartScreen shows "Windows protected your PC" the first time; **More info > Run anyway** opens it. Signing needs a code-signing certificate (set `CSC_LINK` / `CSC_KEY_PASSWORD` for electron-builder, and sign the installer with signtool).

## What the window adds
- The app is served from `app://bakedbar/` (a private, secure origin), so its Content-Security-Policy, the Web Worker search, the clipboard and localStorage work as in a browser. Favorites, History and settings live in `%APPDATA%\BakedBar` and are shared by the installed and portable versions.
- **Save** on a build opens a Save dialog in `Documents\Guild Wars\Templates\Skills` when that folder exists, otherwise in Downloads.
- Web links and email (Give feedback) open in the default browser and mail app; the window never loads another site.
- Menu (Alt): File > Generate (Ctrl+G), Exit; Edit; View > Zoom (Ctrl + / - / 0), Full Screen (F11), Reload; Help > How to use (F1), About, Privacy Policy, Give feedback.
- The window remembers its size and position. Opening BakedBar again brings the open window to the front.
- No network calls (the spell checker, which would download dictionaries, is off). Google Play tips are Android-only, so the tip popup never shows here.

## Mac
```
cd desktop
npm ci
bash build-mac.sh
```
Run it on a Mac (or let the GitHub Actions workflow do it on a macOS runner). Output in `desktop/dist/`: `BakedBar-<version>-Mac-arm64.dmg` (Apple Silicon) and `BakedBar-<version>-Mac-x64.dmg` (Intel), plus a .zip of each. The app is ad-hoc signed but not notarized, so the first launch needs **System Settings > Privacy & Security > Open Anyway** (or right-click > Open on older macOS). Notarizing needs an Apple Developer account (set `CSC_LINK`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` for electron-builder).

On a Mac the menu bar has the usual BakedBar menu (About, Hide, Quit with Cmd+Q), Full Screen is Ctrl+Cmd+F, and Cmd replaces Ctrl in the other shortcuts. Favorites, History and settings live in `~/Library/Application Support/BakedBar`.

`npm start` runs it from the project, using `../www` directly.
