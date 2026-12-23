#!/usr/bin/env node
/**
 * Local Android APK build (no EAS account needed).
 * Needs: Node 20+, JDK 17, Android SDK (Android Studio) with ANDROID_HOME set.
 *
 * Usage:
 *   node scripts/build-apk-local.mjs customer
 *   node scripts/build-apk-local.mjs delivery
 *   EXPO_PUBLIC_API_URL=http://192.168.1.10:5000 node scripts/build-apk-local.mjs customer
 *
 * Output: release-apks/dukaango-<app>-v<version>.apk
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appKey = (process.argv[2] || 'customer').toLowerCase();
const APPS = {
  customer: { dir: 'apps/customer-mobile', name: 'dukaango-customer' },
  delivery: { dir: 'apps/delivery-mobile', name: 'dukaango-delivery' },
};
const app = APPS[appKey];
if (!app) {
  console.error('Usage: node scripts/build-apk-local.mjs [customer|delivery]');
  process.exit(1);
}
const appDir = path.join(root, app.dir);
const isWindows = process.platform === 'win32';

function run(cmd, args, cwd, extraEnv = {}) {
  console.log(`\n> ${cmd} ${args.join(' ')}`);
  const result = spawnSync(cmd, args, {
    cwd,
    stdio: 'inherit',
    shell: isWindows,
    env: { ...process.env, EXPO_NO_TELEMETRY: '1', ...extraEnv },
  });
  if (result.status !== 0) {
    console.error(`\nFAILED: ${cmd} ${args.join(' ')} (exit ${result.status})`);
    process.exit(result.status || 1);
  }
}

function check(cmd, args, hint) {
  const result = spawnSync(cmd, args, { stdio: 'pipe', shell: isWindows });
  if (result.status !== 0) {
    console.error(`\nMissing requirement: ${cmd}\n${hint}`);
    process.exit(1);
  }
  return String(result.stdout || result.stderr || '').trim().split('\n')[0];
}

console.log(`Building ${app.name} APK locally...`);
console.log('Node:', check('node', ['--version'], 'Install Node 20+: https://nodejs.org'));
console.log('Java:', check('java', ['-version'], 'Install JDK 17 (Temurin): https://adoptium.net'));
if (!process.env.ANDROID_HOME && !process.env.ANDROID_SDK_ROOT) {
  console.error(
    '\nANDROID_HOME is not set. Install Android Studio, open SDK Manager once,\n' +
      'then set ANDROID_HOME to your SDK path (Windows: %LOCALAPPDATA%\\Android\\Sdk).'
  );
  process.exit(1);
}

const apiUrl = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:5000';
console.log('EXPO_PUBLIC_API_URL =', apiUrl);
if (apiUrl.includes('localhost')) {
  console.warn('WARNING: localhost on a real phone = the phone itself. Use your PC LAN IP or a deployed HTTPS API.');
}

// 1. Dependencies (workspace root)
if (!fs.existsSync(path.join(root, 'node_modules'))) {
  run(isWindows ? 'npm.cmd' : 'npm', ['install'], root);
}

// 2. Generate native android/ project
run(isWindows ? 'npx.cmd' : 'npx', ['expo', 'prebuild', '--platform', 'android', '--no-install'], appDir, {
  EXPO_PUBLIC_API_URL: apiUrl,
});

// 3. Gradle release build (Expo template signs release with the debug keystore,
//    so the APK is directly installable for testing/internal distribution.
 //    For Play Store, use EAS production profile which manages real signing.)
const androidDir = path.join(appDir, 'android');
run(isWindows ? 'gradlew.bat' : './gradlew', ['assembleRelease', '--no-daemon'], androidDir, {
  EXPO_PUBLIC_API_URL: apiUrl,
});

// 4. Copy APK to release-apks/
const version = JSON.parse(fs.readFileSync(path.join(appDir, 'app.json'), 'utf8')).expo.version;
const src = path.join(androidDir, 'app/build/outputs/apk/release/app-release.apk');
const outDir = path.join(root, 'release-apks');
fs.mkdirSync(outDir, { recursive: true });
const dest = path.join(outDir, `${app.name}-v${version}.apk`);
fs.copyFileSync(src, dest);
console.log(`\nAPK ready: ${dest}`);
console.log('Phone par install karo: USB debugging se adb install, ya file WhatsApp/USB se bhej kar tap karo.');
