# SIGAP: community disaster reporting

[![CI](https://github.com/youuiiiii/course-disaster-report-app/actions/workflows/ci.yml/badge.svg)](https://github.com/youuiiiii/course-disaster-report-app/actions/workflows/ci.yml)

SIGAP is a mobile app where people report floods, fires, accidents and other incidents around them, and where others nearby confirm or dispute those reports. It also shows recent earthquakes from BMKG, Indonesia's meteorology agency.

I built it with Expo and React Native for my mobile programming course at Universitas Multimedia Nusantara.

| Home | A disputed report | Emergency call | Offline, in Indonesian |
| --- | --- | --- | --- |
| ![Home screen with recent incidents](docs/home.png) | ![Report with a warning that people nearby dispute it](docs/disputed-report.png) | ![Emergency call screen with the number 112](docs/emergency-call.png) | ![Incident list with an offline warning](docs/offline-indonesian.png) |

These are from the web preview, with invented reports.

## What it does

- **Report** an incident with photos, a place and a few questions that set its urgency. A report is public right away. Nobody checks it first.
- **Check** other people's reports when you are within 500 m: say if a report is accurate, or add a photo.
- **Say how it is now**: still happening, getting worse, improving, safe now, or nothing here. When three different people say it is over, the report closes. A moderator can also close or reopen it.
- **Disputed reports stay visible, with a warning.** This happens when at least five people voted and most say the report is not accurate. Later votes can take the warning off. Only a moderator can hide a report.
- **Earthquakes** from BMKG, with a check for quakes near you in the last hour.
- **Emergency button** that opens the dialer with 112. It does not tell anyone else and does not send your location.
- English and Indonesian.

SIGAP sends no alerts. It also says so when it is offline, because an empty list does not mean an area is safe.

## How trust is enforced

The app talks to Firestore directly, so nothing the app says can be trusted by itself. `firestore.rules` is the real backend:

- A vote, reply or photo check can only move the counters on a report by what it is worth, in the same transaction that saves it.
- "Safe now" only counts once per person, and saying "still happening" takes your name off again.
- Votes, photo checks and condition updates need a confirmed email address. Reports and plain comments do not.
- Moderator and admin roles come from custom claims or `user_roles/{uid}`, never from an email address.

`tests/firestore.rules.test.ts` runs these rules in the Firestore emulator, through the same functions the app uses.

**Known limits**

- Being near an incident is checked on the phone. A modified app could fake its location.
- One person with several email addresses can vote several times.
- The app loads the 200 newest reports. Older ones do not show up in the list or on the map.

## Your data

- Reports are visible to every signed-in user, with the name you chose. They hold no email address.
- Your own position is not stored. A report only keeps how far away you were.
- Photos are saved again before upload, which removes the GPS position inside them.
- You can delete your own reports, and your account.

**What stays behind:** deleting a report leaves its replies, votes and photo checks in the database, where the app no longer shows them. Deleting your account removes your login and your reports. Your comments, votes and photo checks on other people's reports stay, with the name you used. Uploaded photos stay on Cloudinary, because the app has no right to delete them there.

## Run it

You need Node 22, a Firebase project (Authentication and Firestore) and a Cloudinary account for photos.

```bash
npm install
cp .env.example .env      # fill in your Firebase and Cloudinary values
npx firebase-tools deploy --only firestore
npm start
```

Maps and Google sign-in need a [development build](https://docs.expo.dev/develop/development-builds/introduction/), not Expo Go.

**Web preview:** `npm run web` shows the app in a browser. The map and the map pin do not work there, so you can only report from where you are.

**Without Firebase:** put any values in `.env`, add `EXPO_PUBLIC_FIREBASE_EMULATOR_HOST=127.0.0.1`, and start the emulators (needs Java 21):

```bash
npx firebase-tools emulators:start --project demo-disaster-report
```

`EXPO_PUBLIC_FIREBASE_PROJECT_ID` has to be `demo-disaster-report` too. Uploading photos still needs Cloudinary.

**First admin:** in the Firebase console, create a document `user_roles/{your uid}` with `role: "admin"` and `isModerator: true`.

**Cloudinary:** the app uses an unsigned upload preset. Limit it to images, a maximum file size and the folders `incident-images`, `resolution-images` and `profile-images`.

## Checks

```bash
npm run lint
npm run typecheck
npm test              # logic, without a network
npm run test:rules    # security rules, needs Java 21
```

## Project layout

```text
app/                 routes (Expo Router)
src/features/        one folder per screen, with its hooks and components
src/services/        Firestore, Cloudinary and BMKG
src/contexts/        login and the shared list of incidents
src/i18n/            English and Indonesian texts
src/utils/           small helpers, such as distances and community rules
firestore.rules      who may change what
tests/               rules and logic tests
```

## Built with

Expo, React Native, TypeScript, Firebase Authentication, Firestore, React Native Maps, OpenStreetMap, Cloudinary and the BMKG open data feed.

[meyalf](https://github.com/meyalf) added the first earthquake alert, the category filter, the missing person and lost item reports, and incident sharing.
