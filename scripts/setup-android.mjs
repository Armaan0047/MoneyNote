import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const rootDir = process.cwd();
const wwwDir = path.join(rootDir, 'www');
const androidDir = path.join(rootDir, 'android');
const nativeDir = path.join(rootDir, 'native-android');

const WEB_ASSETS = [
  'index.html',
  'style.css',
  'script.js',
  'manifest.json',
  'service-worker.js',
  'widget-template.json',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
];

function copyWebAssets() {
  fs.mkdirSync(wwwDir, { recursive: true });
  for (const file of WEB_ASSETS) {
    const src = path.join(rootDir, file);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(wwwDir, file));
    }
  }
  console.log('Copied web assets to www/');
}

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function patchAndroidManifest(manifestPath) {
  let xml = fs.readFileSync(manifestPath, 'utf8');

  const permissions = [
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.SCHEDULE_EXACT_ALARM',
    'android.permission.CAMERA',
  ];

  for (const perm of permissions) {
    if (!xml.includes(perm)) {
      xml = xml.replace(
        '<application',
        `<uses-permission android:name="${perm}" />\n\n    <application`
      );
    }
  }

  // Ensure MainActivity uses singleTask so notification/widget taps reuse it
  if (!xml.includes('android:launchMode="singleTask"') && xml.includes('android:name=".MainActivity"')) {
    xml = xml.replace(
      'android:name=".MainActivity"',
      'android:name=".MainActivity"\n            android:launchMode="singleTask"'
    );
  }

  const receiversBlock = `
        <receiver
            android:name=".MoneyNoteWidgetProvider"
            android:exported="true">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/moneynote_widget_info" />
        </receiver>

        <receiver
            android:name=".ReminderReceiver"
            android:exported="false" />

        <receiver
            android:name=".BootReceiver"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>`;

  if (!xml.includes('MoneyNoteWidgetProvider')) {
    xml = xml.replace('</application>', `${receiversBlock}\n    </application>`);
  }

  fs.writeFileSync(manifestPath, xml, 'utf8');
  console.log('Patched AndroidManifest.xml with Widget + Alarm receivers and permissions.');
}

copyWebAssets();

if (process.argv.includes('--copy-only')) {
  process.exit(0);
}

if (!fs.existsSync(androidDir)) {
  console.log('Adding Capacitor Android platform...');
  execSync('npx cap add android', { stdio: 'inherit', cwd: rootDir });
} else {
  console.log('Syncing Capacitor Android platform...');
  execSync('npx cap sync android', { stdio: 'inherit', cwd: rootDir });
}

const androidMainDir = path.join(androidDir, 'app', 'src', 'main');
copyDirRecursive(path.join(nativeDir, 'java'), path.join(androidMainDir, 'java'));
copyDirRecursive(path.join(nativeDir, 'res'), path.join(androidMainDir, 'res'));
console.log('Injected native Java classes and widget XML resources.');

patchAndroidManifest(path.join(androidMainDir, 'AndroidManifest.xml'));

execSync('npx cap sync android', { stdio: 'inherit', cwd: rootDir });
console.log('Android project ready! Open android/ in Android Studio or run gradlew assembleDebug.');
