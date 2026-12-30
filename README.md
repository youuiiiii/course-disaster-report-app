# SIGAP: community disaster reporting

[![CI](https://github.com/youuiiiii/course-disaster-report-app/actions/workflows/ci.yml/badge.svg)](https://github.com/youuiiiii/course-disaster-report-app/actions/workflows/ci.yml)

SIGAP is a mobile app where people report floods, fires, accidents and other incidents around them, and where others nearby confirm or dispute those reports. It also shows live earthquake data from BMKG, Indonesia's meteorology agency.

I built it with Expo and React Native for my mobile programming course at Universitas Multimedia Nusantara.

## What it does

- **Report** an incident with photos, a map pin and a short set of impact questions that sets its urgency.
- **Check** other people's reports: vote on accuracy when you are nearby, add a photo verification, or post how the situation is changing.
- **Close** a report when it is over. A moderator can do it, or three different people who say it is safe.
- **Moderate**: reports voted down by a majority of at least five go to a moderator, who restores or hides them.
- **Earthquakes** from BMKG, with a check for quakes near you in the last hour. The app does not send alerts.
- **Emergency button** that opens the dialer with 112. It does not tell anyone else.
- English and Indonesian.

## How trust is enforced

The app talks to Firestore directly, so nothing the client says can be trusted by itself. `firestore.rules` is the real backend:

- A vote, reply or verification can only move the counters on a report by what it is worth, in the same transaction that saves it.
- "Safe now" only counts once per person, and saying "still happening" takes your name off again.
- Moderator and admin roles come from custom claims or `user_roles/{uid}`, never from an email address.
- Reports, replies and verifications never contain an email address.

`tests/firestore.rules.test.ts` runs these rules in the Firestore emulator.

**Known limit:** being "near the incident" is checked on the phone. A modified app could fake its location.

## Run it

You need Node 22, a Firebase project (Authentication and Firestore) and a Cloudinary account for photos.

```bash
npm install
cp .env.example .env      # fill in your Firebase and Cloudinary values
npx firebase-tools deploy --only firestore
npm start
```

Maps and Google sign-in need a [development build](https://docs.expo.dev/develop/development-builds/introduction/), not Expo Go.

**First admin:** in the Firebase console, create a document `user_roles/{your uid}` with `role: "admin"` and `isModerator: true`.

**Cloudinary:** the app uses an unsigned upload preset. Limit it to images, a maximum file size and the folders `incident-images`, `resolution-images` and `profile-images`.

## Checks

```bash
npm run lint
npm run typecheck
npm test              # community rules
npm run test:rules    # security rules, needs Java 21
```

## Project layout

```text
app/                 routes (Expo Router)
src/features/        one folder per screen, with its hooks and components
src/services/        Firestore, Cloudinary and BMKG
src/utils/           pure logic, such as trust scores and community rules
firestore.rules      who may change what
tests/               rules and logic tests
```

## Built with

Expo, React Native, TypeScript, Firebase Authentication, Firestore, React Native Maps, Cloudinary and the BMKG open data feed.

[meyalf](https://github.com/meyalf) added the first earthquake alert, the category filter, the missing person and lost item reports, and incident sharing.
