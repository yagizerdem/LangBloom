// Fetches the Duix-Mobile Android SDK sources (Java + prebuilt native libs, ~280 MB) into
// android/duix-sdk and adapts its Gradle file to the app's SDK/NDK versions and AGP 9.
// Runs locally before `expo run:android` and on EAS via the eas-build-post-install hook.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = "https://github.com/duixcom/Duix-Mobile.git";
const COMMIT = "690fe81dd0bab842d6f7b033ebcefcf30e1b5111";
const SDK_PATH = "duix-android/dh_aigc_android/duix-sdk";
// Bump when patchGradle changes so existing checkouts are re-patched without re-downloading.
const PATCH_VERSION = 2;

const moduleDir = dirname(dirname(fileURLToPath(import.meta.url)));
const target = join(moduleDir, "android", "duix-sdk");
const stamp = join(target, ".duix-commit");
const gradleFile = join(target, "build.gradle");
const originalGradleFile = join(target, "build.gradle.orig");
const stampValue = `${COMMIT}+patch${PATCH_VERSION}`;

function patchGradle(gradle) {
  return (
    gradle
      .replace(
        "compileSdk 33",
        "compileSdk rootProject.ext.compileSdkVersion\n    ndkVersion rootProject.ext.ndkVersion",
      )
      .replace(/^\s*version "3\.18\.1"\s*$/m, "")
      // AGP 9 disables BuildConfig generation by default; the SDK declares buildConfigFields.
      .replace("android {", "android {\n    buildFeatures {\n        buildConfig true\n    }\n")
  );
}

function applyPatch() {
  writeFileSync(gradleFile, patchGradle(readFileSync(originalGradleFile, "utf8")));
  writeFileSync(stamp, `${stampValue}\n`);
}

const current = existsSync(stamp) ? readFileSync(stamp, "utf8").trim() : "";
if (current === stampValue) {
  console.log(`duix-sdk ${COMMIT.slice(0, 7)} already present`);
  process.exit(0);
}
if (current.startsWith(COMMIT) && existsSync(originalGradleFile)) {
  applyPatch();
  console.log(`duix-sdk ${COMMIT.slice(0, 7)} re-patched (patch ${PATCH_VERSION})`);
  process.exit(0);
}

const tmp = mkdtempSync(join(tmpdir(), "duix-mobile-"));
const git = (...args) => execFileSync("git", ["-C", tmp, ...args], { stdio: "inherit" });
try {
  git("init", "--quiet");
  git("config", "core.longpaths", "true");
  git("remote", "add", "origin", REPO);
  git("sparse-checkout", "set", SDK_PATH);
  git("fetch", "--depth", "1", "origin", COMMIT);
  git("checkout", "--quiet", "FETCH_HEAD");

  rmSync(target, { recursive: true, force: true });
  cpSync(join(tmp, SDK_PATH), target, { recursive: true });
  cpSync(gradleFile, originalGradleFile);
  applyPatch();
  console.log(`duix-sdk ${COMMIT.slice(0, 7)} fetched into ${target}`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
