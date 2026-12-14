# Build BakedBar 420.69.50 (signed AAB)

Hand this file, `BakedBar-420.69.50-project.zip` and `BakedBar-upload-key.zip` to the build environment.

## Needs
- Node 20+ and npm
- JDK 21
- Android SDK with platform 36 and build-tools 36 (`ANDROID_HOME` set)
- bundletool 1.18.x jar (only for the optional universal APK)

## Steps
1. Unzip the project. Everything below runs inside `bakedbar/`.
2. Unzip `BakedBar-upload-key.zip` into a folder, e.g. `../keys`, so it holds `bakedbar-upload.jks` and `KEYSTORE_INFO.txt`.
3. `npm ci` (installs Capacitor 8).
4. Build:
   ```
   BAKEDBAR_KEYS_DIR=../keys BUNDLETOOL_JAR=/path/to/bundletool-all-1.18.3.jar bash scripts/build-release.sh
   ```
   The original GWBGE source isn't needed. The script says "GWBGE source not found; using the www/ folder in this project" and keeps going. `patch-www.js` then prints "www already patched for 420.69.41; nothing to do." and `patch-generator.js` prints "www already has the 420.69.42 generator; nothing to do." All three are expected: the `www/` in this zip is already fully patched. (The patch scripts name 420.69.42 because that is when they were written. The app itself says 420.69.50.)
5. Output in `release/`: `BakedBar-420.69.50.aab` (upload this to Play), the `mapping.txt` file and a universal APK.

If you have no bundletool, run only up to the AAB: after step 3, `node scripts/patch-www.js && node scripts/patch-generator.js && npx cap sync android`, then remove the Cordova `<access>` the same way build-release.sh does, then `cd android && ./gradlew bundleRelease` with the four `BAKEDBAR_*` signing variables set from KEYSTORE_INFO.txt.

## Checks before upload
- versionCode 4206950, versionName 420.69.50 (must be higher than any build already uploaded to Play)
- Merged manifest has exactly three permissions, all added by the Play Billing Library: `com.android.vending.BILLING`, `android.permission.INTERNET` and `android.permission.ACCESS_NETWORK_STATE` (plus AndroidX's signature-level `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`). Anything else is a mistake.
- `capacitor.plugins.json` doesn't need to list TipJar. It's a local plugin registered in `MainActivity`.

## What's new in 420.69.50 (web code only, no new native code or permissions)
- Skill locking works everywhere: double-click and right-click lock on the Team page, Build Cards and the larger card view (Build Cards ignored double-clicks before). Energy skills such as Energy Surge, Power Drain and Blood is Power, and Kurzick/Luxon skills, can be locked again (they were refused). A refused lock says why next to the skill.
- The skill info box stays open while the mouse moves onto it, so its Customize and Never use buttons can be clicked; the mouse wheel scrolls the page with the box still open. Phones and tablets keep the tap behavior they had.
- The hint says "Double-click or right-click" on a computer and "Double-tap" on a phone.
- Build Cards in 2 or 3 columns no longer slide a card's last skills under the next card (narrow cards show their skills 4 to a row).
- A Customize pick keeps its padlock when leftover skills are replaced.
- To confirm you have the newest zip, run these from `bakedbar/`. Each should print `1`:
  ```
  grep -c "versionCode 4206950" android/app/build.gradle
  grep -c "function wireTipBox" www/app.js
  grep -c "function lockRefused" www/app.js
  ```
- Tested on this exact code with a click-through of every page and button (mouse on a desktop window, touch on a phone and a tablet), generator checks and the smoke test. It has not been compiled into an AAB here, because the Android SDK isn't available where it was prepared.

## Also in this build from 420.69.49 (web code only)
- Skill info boxes stay on screen, a Customize button under every skill, card drag fixed, 🎲▶ re-rolls one member, Team Needs split into Members and Skills (Hexes and Self-Sufficient added, Team Combos removed), styles keep slots on Random, exact interrupt counts, a "How the team plays" summary, a Never Use list, Hard Mode, No repeated elites, Kurzick/Luxon choice and a hideable footer. Details in `CHANGES.md`.

## Also in this build from 420.69.48 (web code only)
- A tip popup opens at app start (Android app only) with a "Don't ask again." box.

## Also in this build from 420.69.47 (web code only)
- Builds spend all their attribute points (about 1 build in 4 left some unused before).

## Also in this build from 420.69.46 (web code only)
- Fixes the freeze when tapping a style (Discordway took 24 seconds on a phone-speed CPU, now under 0.2 seconds).

## Also in this build from 420.69.45 (web code only)
- Reset turns every Team Need off and every slot to Random. Compact 3/3 counts on the Team Needs rows. Minions, Spirits, Healer/Protector secondaries and the styles' flexible seats now vary between Generates. Details in `CHANGES.md`.

## Also in this build from 420.69.44 (web code only)
- Team Needs fixes and three new needs (Damage Protection, Healing Support, Team Combos). Settings save as you change them.

## Also in this build from 420.69.43 (web code only)
- The final build-idea library (2,867 ideas, all tested on the final engine) and engine fixes E1 to E44. Details in `CHANGES.md`.

## Also in this build from 420.69.42 (web code only, no new native code or permissions)
- New bar generator and scoring in `www/engine.js`, plus `www/data/tags.js` (synergy tags for all 1,320 skills) and `www/data/ideas.js` (the build-idea library). The sources live in `web-overlay/generator/` and `scripts/patch-generator.js` copies them in. `tools/ideas/` holds the library's spec, checks and the script that builds `ideas.js`; none of it ships in the app.
- Fixes for Ranger bars, minion masters in random parties, skills with nothing setting them up, scattered low bars, repeated bars (5 or more shared skills), attributes, synergy and the secondary attribute grip. Details and measured numbers are in `CHANGES.md`.
- Nothing to configure. If Generate shows an error in the app, send the exact text back to Claude.

## If the build fails
The only new native code is `android/app/src/main/java/com/bakedbar/buildgen/TipJarPlugin.java` (Play Billing Library 9.1.0, added in `android/app/build.gradle`). It has not been compiled yet. Fix only compile errors and keep the behavior the same. Or send the exact error text back to Claude.

## What this build does for tips (for reference, nothing to change)
1. Play Billing Library 9.1.0 is in `android/app/build.gradle`; the local `TipJar` plugin is registered in `MainActivity`.
2. About → Support BakedBar shows three tip buttons with drawn icons (Soda, Soda + Hotdog, Soda + Hotdog + Chips) plus a Custom button. The Tip Jar & Feedback button in the footer opens it.
3. It queries product details for `tip_small`, `tip_medium` and `tip_large` and launches the Google Play billing flow when a button is tapped.
4. Every completed purchase is consumed right away (and again at app start for anything left over), so people can tip as many times as they like.

## Play Console setup (done by the developer, not the build)
Monetize → Products → One-time products, all consumable:
- `tip_small`, "Soda", USD 1.00. Turn on multi-quantity so the Custom button works.
- `tip_medium`, "Soda + Hotdog", USD 3.00
- `tip_large`, "Soda + Hotdog + Chips", USD 5.00
Products only show in the app once this build (with the billing permission) is uploaded to a testing track. Test with a license tester account.
