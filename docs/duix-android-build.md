# Building the mobile app with the Duix avatar (Android)

The Talk screen renders a lip-synced avatar with [Duix-Mobile](https://github.com/duixcom/Duix-Mobile), an on-device avatar engine. Duix ships Java and C++ sources (no AAR or Maven package), so the avatar only works in a **development or release build** of the app. It does **not** work in Expo Go. In Expo Go the Talk screen shows "Run a development build; Expo Go has no avatar module."

Duix runs on **ARM devices only** (`arm64-v8a`, `armeabi-v7a`). Use a physical phone. x86 emulators cannot load the avatar.

## How it is wired

| Piece             | Path                                             | Role                                                                                                                                                                                                                                                                               |
| ----------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Expo local module | `apps/mobile/modules/duix-avatar/`               | Kotlin bridge (`DuixAvatarModule`, `DuixAvatarView`) and TS bindings (`src/duix-avatar.tsx`).                                                                                                                                                                                      |
| SDK fetch script  | `modules/duix-avatar/scripts/fetch-duix-sdk.mjs` | Sparse-clones `duix-sdk` from Duix-Mobile at a pinned commit (`690fe81`) into `modules/duix-avatar/android/duix-sdk/` (~280 MB, gitignored). Rewrites its Gradle file to use the app's `compileSdkVersion` and `ndkVersion`. Re-running it is a no-op once that commit is present. |
| Config plugin     | `modules/duix-avatar/plugin/with-duix-sdk.js`    | During prebuild, adds `include ':duix-sdk'` to `android/settings.gradle`. Registered in `app.json`.                                                                                                                                                                                |
| Talk screen       | `apps/mobile/src/app/talk/index.tsx`             | Device check, then resource download, then avatar, then "Play sample line" (`assets/audio/hello.wav`).                                                                                                                                                                             |

At runtime the app downloads the avatar resources from Duix's GitHub releases on first launch. That is about 170 MB: the shared base config `gj_dh_res.zip` (139 MB) and one avatar model, e.g. `Emma.zip` (~30 MB). Later launches skip the download.

## One-time setup

### 1. Android tooling (Windows)

1. Install [Android Studio](https://developer.android.com/studio) and run the **Standard** setup wizard. This installs the Android SDK to `%LOCALAPPDATA%\Android\Sdk` and a bundled JDK.
2. In Android Studio, open **More Actions → SDK Manager → SDK Tools**, tick **Show Package Details** and install these exact versions. The build prints them under `[ExpoRootProject] Using the following versions`.
   - **NDK (Side by side) `27.1.12297006`**. Other NDK versions can stay installed alongside it.
   - **Android SDK Build-Tools `37.0.0`**. Gradle does not download it automatically.
   - **CMake `4.x`** (tested with 4.1.2). It bundles ninja 1.12+, which can open long paths (see step 6).
   - **Android SDK Platform-Tools**
3. Set environment variables in PowerShell, then **open a new terminal**:

   ```powershell
   setx ANDROID_HOME "$env:LOCALAPPDATA\Android\Sdk"
   setx PATH "$env:PATH;$env:LOCALAPPDATA\Android\Sdk\platform-tools"
   ```

4. Verify:

   ```powershell
   adb --version
   Test-Path "$env:ANDROID_HOME\ndk"; Test-Path "$env:ANDROID_HOME\cmake"   # both True
   ```

5. **Keep the repo on a short path outside OneDrive**, e.g. `C:\dev\LangBloom`. OneDrive tries to sync tens of thousands of `node_modules` and build files, which causes file locks and slowdowns. React Native's C++ builds also create paths close to the Windows 260-character limit.

6. **Use CMake 4.x for all native modules.** AGP defaults to CMake 3.22.1, which ships ninja 1.10. That ninja cannot open paths longer than 260 characters. With pnpm's nested store, the `react-native-screens` and `react-native-worklets` builds reference paths like `...\arm64-v8a\..\prefab\...` of about 265 characters, so ninja loops until it fails with `manifest 'build.ninja' still dirty after 100 tries`. Point AGP at CMake 4.x in `apps/mobile/android/local.properties`. Use forward slashes, because backslashes are escape characters in this file:

   ```properties
   sdk.dir=C\:/Users/<you>/AppData/Local/Android/Sdk
   cmake.dir=C\:/Users/<you>/AppData/Local/Android/Sdk/cmake/4.1.2
   ```

   `android/` is a generated folder, so `expo prebuild --clean` deletes this file. Re-create it after every clean prebuild.

7. **Antivirus HTTPS scanning (e.g. Avast Web Shield).** If Gradle fails with `PKIX path building failed` / `unable to find valid certification path`, the antivirus is re-signing HTTPS traffic with its own root certificate, and Java does not trust that root. Build a truststore that adds the antivirus root to the JDK's CA list:

   ```powershell
   $jbr = "C:\Program Files\Android\Android Studio\jbr"
   $store = "$env:USERPROFILE\.gradle\cacerts-with-avast.jks"
   $cer = "$env:USERPROFILE\.gradle\avast-web-shield-root.cer"
   $c = Get-ChildItem Cert:\LocalMachine\Root, Cert:\CurrentUser\Root |
     Where-Object Subject -like "*Avast Web/Mail Shield Root*" | Select-Object -First 1
   [IO.File]::WriteAllBytes($cer, $c.Export("Cert"))
   Copy-Item "$jbr\lib\security\cacerts" $store -Force
   & "$jbr\bin\keytool.exe" -importcert -noprompt -alias avast-web-shield-root -file $cer -keystore $store -storepass changeit
   ```

   Then point Gradle at it in your **user** `~/.gradle/gradle.properties`:

   ```properties
   systemProp.javax.net.ssl.trustStore=C:/Users/<you>/.gradle/cacerts-with-avast.jks
   systemProp.javax.net.ssl.trustStorePassword=changeit
   ```

   Run `./gradlew --stop` so the Gradle daemon picks up the setting. `systemProp.javax.net.ssl.trustStoreType=Windows-ROOT` does **not** work here: Gradle's HTTP client reports `Windows-ROOT not found`.

### 2. Phone

1. **Enable developer options.** Go to Settings → About phone and tap **Build number** 7 times. On Xiaomi, tap "MIUI version". On Samsung, go to Software information → Build number.
2. **Enable USB debugging** in Settings → System → Developer options. On Xiaomi, also enable **Install via USB** and **USB debugging (Security settings)**.
3. Connect with a **data-capable** USB cable and set the USB mode to **File transfer**.
4. Accept the **"Allow USB debugging?"** prompt on the phone and tick "Always allow from this computer".
5. Verify:

   ```powershell
   adb devices        # the phone must be listed as "device"
   ```

   - `unauthorized`: re-plug the cable and accept the prompt on the phone.
   - Empty list: try another cable or USB port. Install the OEM USB driver (e.g. Samsung).
   - Wireless alternative (Android 11+): open Developer options → **Wireless debugging** → "Pair device with pairing code", then run `adb pair <ip>:<port>` and `adb connect <ip>:<port>`.

## Build and install the development app

From `apps/mobile`:

```bash
pnpm android --device
```

This runs `pnpm run duix:fetch` and then `expo run:android --device`. That command prebuilds `android/`, compiles Duix's C++ code with the NDK, and installs a **LangBloom** dev build on the phone. The first build takes 10–20 minutes. Later builds are incremental.

## Daily workflow

```bash
pnpm dev            # = expo start, from apps/mobile (or npm run dev)
```

Open the **LangBloom** app on the phone, not Expo Go. The app comes from `expo-dev-client` and connects to the dev server over Wi-Fi, so after the first install the phone does not need a cable. JS/TS changes hot-reload as usual.

**Rebuild** with `pnpm android --device` only when native code changes:

- a native package is added or updated (e.g. LiveKit, Duix)
- Kotlin code under `modules/duix-avatar/android/` changes
- config plugins or native settings in `app.json` change

## Testing the avatar

1. Open the **Talk** tab.
2. Wait for the download progress to finish. This happens on first launch only.
3. When the avatar appears, tap **Play sample line**. The avatar should speak with lip sync.
4. The badge in the top-right corner shows render **fps** and **ms per frame**. Use it to judge whether the device can handle the avatar.

## Troubleshooting

| Symptom                                                                   | Fix                                                                                                                                                    |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Cannot find native module 'DuixAvatar'` / "Expo Go has no avatar module" | You are in Expo Go. Install the dev build with `pnpm android --device`.                                                                                |
| `Failed to resolve the Android SDK path` / `'adb' is not recognized`      | Install the Android SDK and set `ANDROID_HOME` and `PATH` (setup step 1), then reopen the terminal.                                                    |
| `No Android connected device found`                                       | `adb devices` is empty. See phone setup step 2.                                                                                                        |
| `Failed to find Build Tools revision 37.0.0`                              | Install **Build-Tools 37.0.0** (setup step 1).                                                                                                         |
| CMake or NDK not found during `:duix-sdk` build                           | Install **NDK `27.1.12297006`** and **CMake** from SDK Manager.                                                                                        |
| `:duix-sdk` "contains custom BuildConfig fields, but the feature is disabled" | The fetch script's Gradle patch fixes this for AGP 9 by adding `buildFeatures.buildConfig true`. Run `pnpm run duix:fetch` to re-apply the patch. |
| `PKIX path building failed` while resolving dependencies                  | Antivirus HTTPS scanning. See setup step 7.                                                                                                            |
| `ninja: error: manifest 'build.ninja' still dirty after 100 tries`        | ninja 1.10 hits the Windows long-path limit. Set `cmake.dir` to CMake 4.x (setup step 6), delete the module's `android/.cxx` folder and rebuild.       |
| `:duix-sdk:configureCMake…` / C++ compile errors                          | Duix targets older tooling (AGP 8.1, compileSdk 33). Share the last 50 lines of the Gradle output. The fetch script's Gradle patch may need adjusting. |
| `duix-sdk` folder missing or corrupted                                    | Delete `modules/duix-avatar/android/duix-sdk/` and run `pnpm run duix:fetch`.                                                                          |
| Avatar stuck on "Downloading…" or a download error                        | Check the phone's internet access. The assets come from `github.com/duixcom/Duix-Mobile/releases`.                                                     |
| "The avatar is not available on this device"                              | `checkDuixSupport()` requires Android 10+, an ARM CPU and ≥ 6 GB RAM.                                                                                  |

## Release builds (Google Play)

Release builds use [EAS Build](https://docs.expo.dev/build/introduction/). The `eas-build-post-install` script in `apps/mobile/package.json` runs `duix:fetch` on the build server, so no extra step is needed there. Still open before the first release:

- set `android.package` in `app.json`. It cannot be changed after publishing.
- add `eas.json` with `development` and `production` profiles.
- move the avatar assets from Duix's GitHub releases to our own storage.
- show "Powered by Duix.com" in the UI. Above 1,000 monthly active users, a separate license from duix.com is required (DUIX.COM Community License).
