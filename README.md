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
