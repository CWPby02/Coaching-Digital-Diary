# Coaching Digital Diary

A mobile-first coaching administration app for a single coaching administrator.

## Planned modules
- Student registration and directory
- Student profiles and payment history
- Monthly, yearly, and course-based fee plans
- Due-date reminders and pending-fee reports
- PDF/CSV exports and backup tools

## Technology
- React + TypeScript + Vite
- Firebase (Cloud Firestore; authentication/security configuration to be finalized)
- Capacitor for Android packaging

## Development
```bash
npm install
cp .env.example .env
npm run dev
```

Set the Firebase values in `.env` before enabling cloud features. Never commit real credentials or private service-account keys.

## Android
```bash
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

Build and test the Android project before distributing an APK. Background reminders, offline behavior, and data security require device-level testing and Firebase rules review.

## Privacy
Student records can contain sensitive personal information. Collect only required fields, restrict database access, avoid storing Aadhaar unless there is a verified lawful need, and do not use public database rules.
