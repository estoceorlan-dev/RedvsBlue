# Red vs Blue Vote

A React and Firebase voting app for a simple dilemma: choose Red or Blue, then reveal the current result.

The app saves votes to Cloud Firestore and serves as a static Vite build on Firebase Hosting.

## Tech Stack

- React 19
- Vite 8
- Tailwind CSS 4
- Firebase Firestore
- Firebase Anonymous Auth
- Firebase Hosting

## Getting Started

Install dependencies:

```bash
npm install
```

Start the local dev server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Check linting:

```bash
npm run lint
```

## Firebase

The Firebase project is configured in `.firebaserc` as `redvsblue-9e069`.

Firestore uses the `votes` collection. Each vote document has:

- `choice`: either `Red` or `Blue`
- `createdAt`: a Firestore timestamp
- `voterId`: the anonymous Firebase Auth UID

Each vote document uses the anonymous Auth UID as the document ID, so the same browser/app identity can create only one vote. Enable **Anonymous** sign-in in Firebase Authentication before deploying this version.

The rules in `firestore.rules` allow anonymous authenticated reads and vote creation until **October 22, 2026**. Updates, deletes, duplicate votes from the same anonymous UID, and all other collections are denied.

Deploy the Firestore rules:

```bash
npx -y firebase-tools@latest deploy --only firestore:rules
```

Deploy the site:

```bash
npm run build
npx -y firebase-tools@latest deploy --only hosting
```

The default Hosting site is:

```txt
https://redvsblue-9e069.web.app
```
