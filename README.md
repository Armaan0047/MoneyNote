# MoneyNote — Budget Planner & Paper Hisab OCR App

A clean, low-scroll personal finance & budget tracking app available as a **Progressive Web App (PWA)** and a **Native Android App (Capacitor + Home Screen Widget + Scheduled Alarms)**.

**Live Web App:** [https://budgetbyarmaan.netlify.app](https://budgetbyarmaan.netlify.app)

---

## Key Features

- **Low-Scroll Single-Viewport SaaS Dashboard**
  - Unified Budget Overview Card (`Monthly Budget`, `Spent`, `Remaining`, and dynamic progress bar) with inline budget editing.
  - 2-tab layout (`Expenses` | `Summary & Charts`) so daily tracking happens without endless scrolling.
  - Mobile-first responsive rows (zero horizontal table scrolling on phones).
- **Camera / Paper Hisab OCR Scanner (Review & Edit Workflow)**
  - Snap a photo of handwritten or printed paper *hisab* / receipts or upload from gallery (`Ctrl+V` paste supported on desktop).
  - Runs **free client-side OCR (Tesseract.js)** with Canvas grayscale/contrast preprocessing and a Hinglish/English line parser out of the box.
  - Optional **Gemini Vision API** mode (BYOK in Settings) for messy handwritten or Hindi notes.
  - Interactive **Review & Edit** modal with zoomable photo preview, auto-guessed categories, editable rows, `+ Add Missed Row`, and optional budget detection before saving.
- **Smart Analytics & Exports**
  - Category Doughnut Chart & Daily Spending Trend Bar Chart via **Chart.js**.
  - Instant search, month filter, **CSV** export, and formatted **PDF** report export (**jsPDF + AutoTable**).
- **Native Android App Capabilities (Capacitor Bridge)**
  - **Resizable Android Home Screen Widget** (`MoneyNoteWidgetProvider`) displaying live Remaining Balance, Spent/Budget progress, entry count, and direct `+ Add` / `Scan Hisab` launch buttons, plus an in-app pin/visibility toggle.
  - **10:00 PM Daily Check-in & 6-Hour Background Reminders** powered by Android `AlarmManager` + `BootReceiver` + rich action-button notifications (works even when the app is closed or after reboot).
  - **PWA Extras:** Install prompt, Home Screen long-press App Shortcuts (`?action=add`, `?action=scan`, `?action=summary`), offline caching Service Worker, and Windows/Edge Adaptive Card Widget template.

---

## Tech Stack

- **Frontend:** Vanilla HTML5, CSS3 (Ice Latte `#E4DDD3` & Mint `#00A19B` design system), Modular ES6 JavaScript
- **OCR & Visualization:** Tesseract.js v5, Optional Gemini 2.5 Flash Vision API, Chart.js, jsPDF + AutoTable
- **Mobile / Native Android:** Capacitor 6, Java (`AppWidgetProvider`, `AlarmManager`, `NotificationCompat`, `BridgeActivity`), XML RemoteViews
- **CI/CD & Hosting:** Netlify (Static Web/PWA), GitHub Actions (Automated Android `.apk` build)

---

## Project Structure

```text
├── index.html                  # App shell, tabs, modals & rich reminder card
├── style.css                   # Responsive SaaS theme & mobile card rows
├── script.js                   # Budget/expense state, OCR parser & Capacitor bridge
├── manifest.json               # PWA manifest, home shortcuts & adaptive widget config
├── service-worker.js           # Network-first offline cache & notification actions
├── widget-template.json        # Adaptive Card 1.5 PWA widget template
├── netlify.toml                # Static publish config for Netlify
├── package.json                # Capacitor scripts
├── capacitor.config.json       # Capacitor appId (com.armaan.moneynote)
├── scripts/
│   └── setup-android.mjs       # Generates android/ & injects native Java/XML files
├── native-android/
│   ├── java/com/armaan/moneynote/
│   │   ├── MainActivity.java
│   │   ├── MoneyNotePlugin.java
│   │   ├── MoneyNoteWidgetProvider.java
│   │   ├── ReminderReceiver.java
│   │   ├── ReminderScheduler.java
│   │   └── BootReceiver.java
│   └── res/                    # Resizable widget layout, drawables & widget metadata
└── .github/workflows/
    └── build-apk.yml           # Builds MoneyNote-Android-APK on every push
```

---

## Build Android APK Automatically (GitHub Actions)

1. Push this repository to GitHub (`main` or `master` branch).
2. Open the **Actions** tab → **Build MoneyNote Android APK**.
3. Download the **`MoneyNote-Android-APK`** (`app-debug.apk`) artifact and install it on your Android phone.

### Or Build Locally

```bash
npm install
npm run android:prepare
cd android
./gradlew assembleDebug
```

The debug APK will be generated at `android/app/build/outputs/apk/debug/app-debug.apk`.
