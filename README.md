<div align="center">

<img src="docs/icon.png" alt="Basket icon" width="120" height="120" />

# 🛒 Basket

**Shopping lists with quick add, a large-text shopping mode and running totals.**

![Expo](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white) ![React Native](https://img.shields.io/badge/React_Native-0.88.1-61DAFB?logo=react&logoColor=black) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-on--device-003B57?logo=sqlite&logoColor=white) ![Offline](https://img.shields.io/badge/100%25-offline-2ea44f) ![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS-lightgrey)

</div>

---

Basket makes shopping trips faster and calmer. Add items in a second, check them off in a distraction-free shopping mode and always know roughly what the trip will cost. Every change is saved instantly on your phone, with no account and no internet connection, so it works even in a supermarket with no signal.

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/1-home.png" alt="Home" width="220"/><br/><sub><b>Home</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/2-list.png" alt="List" width="220"/><br/><sub><b>List</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/3-shopping.png" alt="Shopping" width="220"/><br/><sub><b>Shopping</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/4-history.png" alt="History" width="220"/><br/><sub><b>History</b></sub></td>
  </tr>
</table>

## ✨ Highlights

- Home screen with items left across your active lists, the estimated spend and search across all lists
- Create lists with a name, icon and color, with quick picks like Supermarket, Groceries, Electronics and Home
- Quick add that understands what you type: "2 kg apples", "milk x3" or "3 eggs" fills in the quantity and unit for you
- Remembered prices and categories for items you have bought before
- Suggestions from your previous lists, ranked by how often you buy them
- Sort by category in aisle order, or by the order you added items
- Shopping mode with large checkboxes and large text: tap anywhere on a row to check it off, and purchased items move to their own section
- Enter the actual price paid for any item

## 🔒 Privacy first

- **No account, no sign-up.** Open the app and start.
- **No internet required.** Everything is stored and computed on the device.
- **No ads, no trackers, no analytics.**
- Privacy policy: <https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.basket/>

## Screens

1. **Home:** items left across active lists, estimated spend, search across all lists, active and recently finished lists.
2. **My lists:** all active lists with progress and estimated total.
3. **Create list:** name (quick picks: Supermarket, Groceries, Electronics, Home), icon and color. Rename later from the list menu.
4. **List details:**
   - Totals card: estimated total, cost of what's in the basket, items left and their estimate, items without a price.
   - **Quick add:** type `2 kg apples`, `apples 1.5kg`, `milk x3` or `3 eggs`; quantity, unit and aisle are filled in, and remembered prices and categories are reused.
   - **Suggestions** from your previous lists, ranked by how often you buy them.
   - **Sort by category** (aisle order) or by order added.
   - **Shopping mode:** large checkboxes and large text, tap anywhere on a row to check it, purchased items move to a separate section, and an actual price can be entered per item.
   - Menu: rename or recolor, duplicate, finish shopping, remove purchased items, delete.
5. **Add / edit item:** name, quantity with quick chips, unit, estimated unit price with line estimate, category, notes, purchased state and actual price paid.
6. **Shopping history:** finished lists with what you spent. Open one to **Shop again** (duplicates it with nothing checked) or reopen it.
7. **Settings:** currency, group by category, theme, example lists, delete all.

## Calculations

- Line estimate = estimated unit price × quantity (rounded to the minor unit).
- Estimated total = sum of line estimates.
- Purchased cost = for checked items, the actual price if entered, otherwise the estimate.
- Category guess: remembered category for that name → keyword match on the last word (the noun, so "tomato sauce" goes to Pantry) → keyword match on the whole name → Other. Keywords live in `src/data/catalog.json`.

## Data model (SQLite)

| Table | Columns |
| --- | --- |
| `shopping_lists` | id, name, icon, color, created_at, completed_at (null while active) |
| `shopping_items` | id, list_id, name, quantity, unit, estimated_price (per unit), actual_price (line), category, notes, is_purchased, created_at |

## Tests

`src/features/__tests__/shopping.test.ts` covers quick-add parsing (both orders, units, decimals with comma, `x3`), category guessing (head noun first, remembered history), line and list totals with actual vs estimated prices, suggestion ranking and exclusion, quantity formatting and category ordering.

## Native permissions

None. There is no online collaboration or syncing; lists exist only on this device.

## Getting started

Requirements: Node.js 20+ and npm. For a phone, install **Expo Go** or build a development client (see below).

```bash
npm install
npm start            # starts the Expo dev server; press a (Android) or i (iOS)
```

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm start` | Start the Metro dev server |
| `npm run android` / `npm run ios` | Start and open on a device or emulator |
| `npm run typecheck` | `tsc --noEmit` with strict mode |
| `npm test` | Run the Jest unit tests |

### Production builds

The project uses Continuous Native Generation (no committed `ios/` or `android/` folders).

```bash
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
# or build locally (requires Android Studio / Xcode):
npx expo run:android --variant release
npx expo run:ios --configuration Release
```

Run `npx eas-cli@latest build:configure` once to create `eas.json`. The bundle identifiers in `app.json` (`com.offline.*`) are placeholders, so change them to your own before publishing.

## Offline guarantee

- No backend, no accounts, no analytics, no network requests anywhere in the code.
- All data lives on the device (SQLite and/or AsyncStorage). Static content ships as JSON in `src/data/`.
- Exports go through the operating system's share sheet; the app itself never uploads anything.
- The test for this: put the device in airplane mode and use the app normally.

## Architecture

```
src/
  app/            Expo Router screens (file-based routes). Only UI + wiring.
  components/
    ui/           Design-system kit: Text, Card, Button, fields, pickers, charts, onboarding…
    AppProviders  Safe area, theme, navigation theme, status bar
  hooks/          React hooks (data loading on focus, persisted preferences, settings)
  services/       Side-effects: notifications, sharing/export, domain services
  db/             SQLite schema, versioned migrations (PRAGMA user_version) and repositories
  features/       Pure business logic (no React, no I/O) + unit tests
  lib/            Pure utilities: money (integer minor units), dates (timezone-safe day keys), CSV, ids, validation
  types/          Domain models
  constants/      App identity, icon sets and other constants
  data/           Static JSON content
  theme/          Design tokens (colors for light/dark, spacing, radius, typography) and ThemeProvider
```

Principles:

- **Business logic is pure and tested.** Screens call repositories/services; calculations live in `src/features` and `src/lib`.
- **Money is stored as integers** in minor units (cents) and formatted only for display.
- **Dates are local calendar days** (`YYYY-MM-DD`). Day arithmetic happens in UTC on those keys, so daylight-saving changes and time zones never shift a day.
- **Light and dark mode** follow the system by default and can be overridden in Settings.
- **Accessibility:** every interactive element has a role and label; touch targets are at least 44pt; charts carry text descriptions.

## Shared dependencies

| Package | Why |
| --- | --- |
| `expo`, `react`, `react-native` | Runtime |
| `expo-router`, `react-native-screens`, `react-native-safe-area-context`, `react-native-gesture-handler` | Navigation |
| `expo-sqlite` | Structured local database |
| `@react-native-async-storage/async-storage` | Small preferences (theme, currency, onboarding flag) |
| `expo-notifications` | Local (on-device) scheduled notifications. No push service is used |
| `expo-file-system`, `expo-sharing` | Writing export files and opening the share sheet |
| `react-native-svg` | Charts and rings |
| `@expo/vector-icons` | Icons |
| `expo-haptics` | Subtle tap feedback |
| `expo-clipboard` | Copy to clipboard |
| `expo-status-bar`, `expo-constants`, `expo-linking`, `expo-font`, `expo-splash-screen` | Standard Expo app plumbing |
| `jest`, `babel-jest`, `@types/jest` (dev) | Unit tests |

Packages an app doesn't use have been removed from its `package.json`.

## Verification performed

- `npm run typecheck`: passes with `strict` and `noUncheckedIndexedAccess`
- `npm test`: all suites pass
- `npx expo export --platform android`: bundles successfully with networking disabled (`EXPO_OFFLINE=1`)
- Screens were rendered and exercised in a headless browser (light and dark) to check for runtime errors.

---

<div align="center">

**Basket** v1.0.0 · `com.mostafasultan.basket` · Built with Expo + React Native + TypeScript

Made by [Mostafa Sultan](https://github.com/mostafa-sultan7)

</div>
