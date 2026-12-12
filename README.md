# Basket

Basket is a shopping list app built for the supermarket: big text, big checkboxes, and it works with zero signal. Quick add understands things like "2 kg apples" or "milk x3", and it remembers prices so you get a rough total before you reach the cashier.

<p align="center">
  <img src="docs/screenshots/1-home.png" width="200" alt="Home" />
  <img src="docs/screenshots/2-list.png" width="200" alt="List" />
  <img src="docs/screenshots/3-shopping.png" width="200" alt="Shopping" />
  <img src="docs/screenshots/4-history.png" width="200" alt="History" />
</p>

## Features

- Multiple lists with icon and color
- Quick add that parses quantity and unit
- Remembers prices and categories of items you've bought before
- Suggestions ranked by how often you buy things
- Shopping mode with large rows, checked items move to the bottom
- Estimated total vs what's already in the basket
- History and "Shop again" to reuse an old list

It works fully offline. No account, no ads, no analytics, and nothing gets uploaded anywhere.

## Running it

You need Node 20+.

```bash
npm install
npx expo start
```

Then press `a` to open it on an Android emulator, or scan the QR code with Expo Go.

To run the tests:

```bash
npm test
npm run typecheck
```

For a release build: `npx expo prebuild` and then `npx expo run:android --variant release`, or use EAS Build.

## Built with

Expo + React Native, TypeScript, Expo Router, SQLite (expo-sqlite).

```
src/
  app/         screens (Expo Router)
  components/  UI components
  db/          SQLite schema and queries
  features/    business logic + tests
  lib/         helpers (money, dates, ...)
  data/        static JSON content
```

## A few notes

- Sorting by category follows a typical aisle order (produce first, frozen last) instead of alphabetical.

## Privacy

Privacy policy: https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.basket/
