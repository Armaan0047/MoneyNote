<div align="center">

<img src="icon-192.png" alt="MoneyNote Logo" width="84" height="84" />

# MoneyNote

**Personal Budget Planner & Paper *Hisab* OCR Tracker — Web PWA + Native Android App**

[![Live Web App](https://img.shields.io/badge/Live_Demo-budgetbyarmaan.netlify.app-00A19B?style=for-the-badge&logo=netlify&logoColor=white)](https://budgetbyarmaan.netlify.app)
[![Download Android APK](https://img.shields.io/badge/Download_APK-GitHub_Releases-2EA44F?style=for-the-badge&logo=android&logoColor=white)](https://github.com/Armaan0047/MoneyNote/releases/latest/download/MoneyNote.apk)
[![Build APK](https://img.shields.io/github/actions/workflow/status/Armaan0047/MoneyNote/build-apk.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=APK_Build)](https://github.com/Armaan0047/MoneyNote/actions/workflows/build-apk.yml)

<br />

<a href="https://budgetbyarmaan.netlify.app">Launch Web App</a> •
<a href="https://github.com/Armaan0047/MoneyNote/releases/latest">Latest Android Release</a> •
<a href="#features">Features</a> •
<a href="#local-development--build">Build Locally</a>

</div>

---

## Preview

<p align="center">
  <img src="assets/preview-dashboard.png" alt="MoneyNote Desktop Dashboard" width="820" />
</p>

<table align="center">
  <tr>
    <td align="center" width="66%">
      <img src="assets/preview-charts.png" alt="MoneyNote Analytics & Charts" />
      <br />
      <sub><b>Summary & Charts</b> — Category breakdown & daily spending trend</sub>
    </td>
    <td align="center" width="34%">
      <img src="assets/preview-mobile.png" alt="MoneyNote Mobile View" />
      <br />
      <sub><b>Mobile-First UI</b> — Zero horizontal scroll</sub>
    </td>
  </tr>
</table>

---

## Features

### 1. Low-Scroll Budget Dashboard
- **Unified Overview Card:** Displays Monthly Budget, Total Spent, Remaining Balance, and an animated progress bar with inline budget editing.
- **2-Tab Workspace:** Switch cleanly between **Expenses** and **Summary & Charts** without cluttered vertical scrolling.
- **Responsive Design:** Adapts from a clean desktop table to touch-friendly mobile cards (`< 768px`).

### 2. Camera & Paper *Hisab* OCR Scanner
- **Scan Handwritten or Printed Receipts:** Snap a photo, upload from gallery, or paste an image directly (`Ctrl+V` on desktop).
- **Free Client-Side OCR:** Powered by **Tesseract.js v5** with Canvas grayscale/contrast preprocessing and a custom Hinglish/English line parser.
- **Optional Gemini Vision Mode (BYOK):** Add your own Gemini API key in Settings for complex handwritten or Hindi *hisab* notes.
- **Interactive Review & Edit:** Inspect extracted items beside a zoomable photo preview, adjust auto-guessed categories, add missed rows, and apply detected budgets before saving.

### 3. Analytics & One-Tap Exports
- **Visual Insights:** Category Doughnut Chart and Daily Spending Trend Bar Chart via **Chart.js**.
- **Search & Month Filter:** Filter expenses by month or search across notes and categories in real time.
- **Portable Reports:** Export filtered records to **CSV** or formatted **PDF** reports (**jsPDF + AutoTable**).

### 4. Native Android App (Capacitor + Java)
- **Resizable Home Screen Widget (`MoneyNoteWidgetProvider`):** Shows live Remaining Balance, Spent vs. Budget progress, entry count, and direct **+ Add** / **Scan Hisab** shortcuts.
- **Reliable Background Alarms (`AlarmManager` + `BootReceiver`):** 10:00 PM daily check-in and 6-hour reminders with interactive notification actions—persists even when the app is closed or after reboot.
- **PWA Ready:** Offline caching Service Worker, Home Screen app shortcuts (`?action=add`, `?action=scan`, `?action=summary`), and Windows/Edge Adaptive Card Widget template.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Vanilla HTML5, CSS3 (`#E4DDD3` Ice Latte & `#00A19B` Mint theme), Modular ES6 JavaScript |
| **OCR & AI** | Tesseract.js v5 (client-side), Optional Gemini Vision API (BYOK) |
| **Charts & Exports** | Chart.js 4, jsPDF 2.5, jsPDF-AutoTable 3.8 |
| **Native Android** | Capacitor 6, Java (`AppWidgetProvider`, `AlarmManager`, `NotificationCompat`, `BridgeActivity`), XML RemoteViews |
| **CI/CD & Hosting** | Netlify (Static Web & PWA), GitHub Actions (Automated APK build & GitHub Releases) |

---

## Download & Install

### Option A: Android App (APK)
1. Go to the **[Releases](https://github.com/Armaan0047/MoneyNote/releases/latest)** tab (or download **[`MoneyNote.apk`](https://github.com/Armaan0047/MoneyNote/releases/latest/download/MoneyNote.apk)** directly).
2. Open the `.apk` file on your Android device and allow installation from unknown sources if prompted.

### Option B: Web App / PWA
- Visit **[https://budgetbyarmaan.netlify.app](https://budgetbyarmaan.netlify.app)** on desktop or mobile and click **Install** (or *Add to Home Screen*) for offline access.

---

## Local Development & Build

### Run the Web App Locally
Because `MoneyNote` is a zero-build static web app, serve the root directory with any static HTTP server:

```bash
npx serve .
```

### Build the Android APK Locally
Requires **Node.js 20+**, **Java 17**, and the **Android SDK**:

```bash
npm install
npm run android:prepare
cd android
./gradlew assembleDebug
```

The generated debug APK will be located at:
```text
android/app/build/outputs/apk/debug/app-debug.apk
```

---

## Project Structure

```text
├── index.html                  # App shell, 2-tab dashboard, modals & reminder UI
├── style.css                   # Responsive Ice Latte & Mint UI theme
├── script.js                   # State management, OCR parser, charts, exports & Capacitor bridge
├── manifest.json               # PWA manifest, shortcuts & widget config
├── service-worker.js           # Offline caching & notification action handling
├── widget-template.json        # Adaptive Card 1.5 PWA widget template
├── capacitor.config.json       # Capacitor config (appId: com.armaan.moneynote)
├── netlify.toml                # Netlify static publish configuration
├── package.json                # Capacitor dependencies & Android prep scripts
├── assets/                     # README UI previews
├── scripts/
│   └── setup-android.mjs       # Generates android/ & injects native Java/XML sources
├── native-android/
│   ├── java/com/armaan/moneynote/
│   │   ├── MainActivity.java
│   │   ├── MoneyNotePlugin.java
│   │   ├── MoneyNoteWidgetProvider.java
│   │   ├── ReminderReceiver.java
│   │   ├── ReminderScheduler.java
│   │   └── BootReceiver.java
│   └── res/                    # Resizable Android widget layouts, drawables & metadata
└── .github/workflows/
    └── build-apk.yml           # Builds & publishes MoneyNote.apk to GitHub Releases
```
