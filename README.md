# Court Diary Pro

Advocate case date management system for tracking cases, hearings, and stages, sending client notifications, and generating daily cause lists.

## Screenshot

![Court Diary Pro login screen](docs/screenshot-login.png)

## Features

- Case tracking with hearing dates, stages, and status
- Calendar view of upcoming hearings
- Daily diary and cause list generation (with print preview)
- CNR-based case lookup/fetch
- Client notifications and reminders
- Reports and dashboard overview
- Firebase-backed data storage and authentication

## Tech Stack

- React + TypeScript
- Vite
- Tailwind CSS
- Firebase (Auth, Firestore, Cloud Functions)
- Recharts

## Configuration

Copy `.env.example` to `.env.local` and fill in your own values:

- `GEMINI_API_KEY` — for Gemini AI API calls.
- `APP_URL` — the URL where this app is hosted.
- `VITE_FIREBASE_*` — your Firebase project's Web SDK config (from Firebase Console > Project Settings > General > Your apps).

None of these values are committed to this repository.

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Set up `.env.local` as described above.
3. Run the app:
   `npm run dev`

## Cloud Functions Secrets (server-side)

To provision `RESEND_API_KEY` for your own Firebase project:

```bash
firebase functions:secrets:set RESEND_API_KEY
```

Then enter your own [Resend](https://resend.com) API key when prompted. Deploy functions with `firebase deploy --only functions`.

## Build

`npm run build`

## Windows Desktop App (Windows 10 and later)

The same app is packaged as a native Windows program with Electron.

**What the desktop version adds**

- Runs as a normal Windows program with Start Menu and Desktop shortcuts
- Keeps running in the system tray when the window is closed (right-click the tray icon to quit)
- Windows pop-up reminders: a morning summary of today's hearings (plus cases whose date has passed without an update) and an evening preview of tomorrow's board — times are adjustable
- Optional "Start with Windows"
- Native "Save As" dialog for backups and Excel exports
- First-run screen to paste your Firebase config, so one build works with any Firebase project

**New features (web and desktop)**

- **Backup & Export** page: full JSON backup, restore from backup (adds/overwrites by case ID, never deletes), and Excel-ready CSV exports (all cases, active cases, tomorrow's board, cases needing a date update)
- **Ctrl + K quick search**: find any case by party name, case number, CNR, client name, mobile, court or judge
- **Offline cache**: Firestore data is cached on disk, so cases open without internet and sync when you reconnect

**Build the Windows installer**

- On Windows: `npm install` then `npm run dist:win`
- On Linux/macOS (no Wine needed): `npm install` then `npm run dist:win:linux`

Output in `release/`:

- `Court-Diary-Pro-Setup-<version>.exe` — installer (per-user, no admin rights needed)
- `Court-Diary-Pro-Portable-<version>.exe` — runs without installing

To bake your Firebase project into the build, create `.env.local` (see above) before building. Otherwise the app asks for the config on first launch.

**Run the desktop app in development:** `npm run desktop`
