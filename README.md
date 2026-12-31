# MovingMate — Home Relocation Companion

> **Repository:** 25BCS076 · **Student:** Praneetha Yuvaraj (`25BCS076`)

---

## App Name

**MovingMate**

---

## Description

**MovingMate** is a calm, modern React Native (Expo) mobile application designed to make home relocation organized and stress-free. Built around a soothing eucalyptus-sage, warm-linen, and terracotta design system, MovingMate brings every moving-day responsibility into a single offline-friendly workspace—covering user authentication, moving-date countdowns, pre-move/moving-day/post-move timelines, room-by-room packing inventories, printable box labels, address change reminders, utility transfers, team sharing, local notifications, and a unified relocation summary report.

---

## 5 Key Features

1. **Secure Local Authentication & Persistent Sessions**
   - Full **Welcome → Register → Login → Authenticated Dashboard** flow backed by `AuthContext` and `AsyncStorage`.
   - Reusable validation for required fields, email format, phone numbers, password length, and confirmation matching—plus duplicate-email detection, incorrect-password handling, password visibility toggles, and automatic session restoration behind a branded loading screen.

2. **Smart Moving Timeline & Countdown Dashboard**
   - Personalized time-of-day greeting, live **moving-date countdown** powered by a cross-platform Expo date picker (`AppDatePicker`), and an overall readiness progress bar.
   - Full task management (`ADD_TASK`, `UPDATE_TASK`, `DELETE_TASK`, `TOGGLE_COMPLETE`) via `TasksContext` + `useReducer`, organized into **Pre-Move**, **Moving Day**, and **Post-Move** categories with priorities, due dates, filters, and per-user persistence.

3. **Packing Inventory & Printable Box Labels**
   - Track belongings by item name, quantity, room, box number, fragile status, and packed status in a grouped `SectionList` (**By Room** or **By Box**) backed by `PackingContext` + `useReducer`.
   - Manage unique sequential boxes (`BOX-101`, `BOX-102`, …) with origin/destination rooms, contents, fragile warning stripes, live search, completion tracking, and share/print-ready label previews (plus an HTML template for `expo-print`).

4. **Address Change Reminders, Utility Transfers & Team Sharing**
   - Track **Postal Services**, **Banks**, **Workplaces**, and **Subscriptions** address updates alongside old/new addresses, deadlines, reminder lead times, and tap-to-cycle statuses.
   - Manage **Electricity**, **Water**, **Gas**, **Internet**, and **Other** utility transfers with provider account details and completion tracking.
   - Add family members, friends, or movers in **Family & Helper Sharing**, assign moving-day tasks, track responsibility progress, and share individual task summaries.

5. **Local Notifications & Relocation Summary Report**
   - Request notification permissions safely, toggle alert categories, preview test alerts, and schedule upcoming deadline notifications with `expo-notifications` (automatically skipping past dates and avoiding duplicate IDs).
   - View a unified **Relocation Summary Report** with overall completion percentage, 2×2 KPI grid, module-by-module progress bars, live search/filters, empty states, and a shareable text summary.

---

## Sequence of Coding

The application was developed step-by-step in 25 structured milestones:

1. **Theme & Design Tokens** — Created `src/theme/theme.js` with MovingMate's calming palette, typography, spacing, borders, shadows, card/button/input styles, and reusable tokens.
2. **Welcome Screen** — Built `WelcomeScreen.js` with custom geometric branding, moving-home illustration, relocation tagline, and Login/Register actions connected to `App.js`.
3. **Login Screen** — Built `LoginScreen.js` with email/password inputs, Show/Hide password toggle, inline validation, keyboard-friendly layout, and Register link.
4. **Registration Screen & Shared UI** — Created reusable `AppInput.js` and `AppButton.js`, built `RegisterScreen.js` (name, email, phone, password, confirm password), and refactored `LoginScreen.js`.
5. **React Navigation Setup** — Configured `RootNavigator.js`, `AuthStack.js` (`Welcome`, `Login`, `Register`), and authenticated `AppStack.js`.
6. **Authentication Validation Utilities** — Built reusable validators in `src/utils/validation.js` with blur-time and submit-time inline errors.
7. **Local Authentication** — Upgraded `AuthContext.js` with `AsyncStorage`-backed `register`, `login`, and `logout`, handling duplicate emails and incorrect passwords.
8. **Persistent Login & Loading Screen** — Added `LoadingScreen.js` and hardened session verification/auto-routing on launch.
9. **Dashboard Screen** — Created reusable `DashboardCard.js` and `ProgressBar.js`, and built `DashboardScreen.js` with greeting, countdown, progress, quick actions, and logout confirmation.
10. **Moving Timeline Data Model** — Created `src/models/movingTask.js` with schema, helpers, and 12 sample Pre-Move, Moving-Day, and Post-Move tasks.
11. **Timeline Checklist UI** — Created `TaskItem.js` and `TimelineScreen.js` with organized `FlatList`, category filters, due-date status badges, and phase progress breakdown.
12. **Add / Edit Moving Tasks** — Built `AddTaskScreen.js` with title, description, category, due date, priority fields, required validation, and Save/Cancel/Delete actions.
13. **Cross-Platform Date Picker** — Created Expo-compatible `AppDatePicker.js` (`@react-native-community/datetimepicker`) with consistent Android dialog and iOS bottom-sheet modal UX.
14. **Task Management State** — Implemented `TasksContext.js` with `useReducer` (`ADD_TASK`, `UPDATE_TASK`, `DELETE_TASK`, `TOGGLE_COMPLETE`) wired across Dashboard, Timeline, and AddTask screens.
15. **Task Persistence Service** — Extracted `src/services/taskStorage.js` with user-specific keys, safe JSON sanitization, corruption recovery, and retry/dismiss banners.
16. **Packing Inventory** — Created `packingItem.js`, `packingStorage.js`, `PackingItemCard.js`, and `PackingScreen.js` grouped by room or box.
17. **Box Labels & Search** — Created `boxLabel.js`, `boxStorage.js`, and `BoxLabelsScreen.js` with sequential `BOX-XXX` IDs, live search, fragile labels, and printable label previews.
18. **Packing Management State** — Added `PackingContext.js` (`useReducer`) supporting add/edit/delete/mark-packed actions for both items and boxes with combined progress tracking.
19. **Address Change Reminders** — Created `addressChange.js`, `addressStorage.js`, and `AddressChangeScreen.js` covering postal services, banks, workplaces, and subscriptions.
20. **Utility Transfer Management** — Created `utilityTransfer.js`, `utilityStorage.js`, and `UtilitiesScreen.js` for electricity, water, gas, internet, and other services.
21. **Moving-Day Task List** — Created `movingDayTask.js`, `movingDayStorage.js`, and `MovingDayScreen.js` with priorities, time slots, assigned members, and completion progress.
22. **Family & Helper Sharing** — Created `householdMember.js`, `householdStorage.js`, and `HouseholdScreen.js` with member management, task assignment sync, progress tracking, and shareable summaries.
23. **Reminders & Local Notifications** — Created `notificationService.js` and `RemindersScreen.js` using `expo-notifications` with permission requests, category toggles, scheduling, and test alerts.
24. **Reports & Final UI Polish** — Created `EmptyState.js` and `ReportsScreen.js` with responsive KPI grid, module progress breakdown, unified search/filters, and report export.
25. **Testing & Bug Fixing** — Audited the full codebase, fixed validation, date, storage, search, and lifecycle bugs, and added Jest unit tests in `src/__tests__/`.

---

## Technical Aspects

- **Framework & Language:** React Native with **Expo**, JavaScript (ES6+)
- **Navigation:** `@react-navigation/native` & `@react-navigation/native-stack`
- **State Management:** React Context API + `useReducer` (`AuthContext`, `TasksContext`, `PackingContext`)
- **Local Persistence:** `@react-native-async-storage/async-storage` with isolated per-user keys:
  - `@movingmate/users` & `@movingmate/session`
  - `@movingmate/tasks/<userKey>` & `@movingmate/moveDate/<userKey>`
  - `@movingmate/packing/<userKey>` & `@movingmate/boxes/<userKey>`
  - `@movingmate/addressChanges/<userKey>`
  - `@movingmate/utilities/<userKey>`
  - `@movingmate/movingDay/<userKey>`
  - `@movingmate/household/<userKey>`
  - `@movingmate/scheduledReminders/<userKey>` & `@movingmate/reminderPrefs/<userKey>`
- **Native Modules:** `@react-native-community/datetimepicker`, `expo-notifications`, `react-native-safe-area-context`, `react-native-screens` *(optional: `expo-print` for direct PDF/AirPrint output)*
- **Validation & Safety:** Centralized validators (`src/utils/validation.js`), safe JSON parsing, corrupted-storage recovery, and defensive date clamping.
- **Testing:** Jest unit tests covering validation (`validation.test.js`), models & reducers (`modelsAndReducers.test.js`), and storage/date utilities (`storage.test.js`).

### Project Structure

```text
Demoapp/
├── App.js
├── README.md
└── src/
    ├── __tests__/
    │   ├── modelsAndReducers.test.js
    │   ├── storage.test.js
    │   └── validation.test.js
    ├── components/
    │   ├── AppButton.js
    │   ├── AppDatePicker.js
    │   ├── AppInput.js
    │   ├── DashboardCard.js
    │   ├── EmptyState.js
    │   ├── PackingItemCard.js
    │   ├── ProgressBar.js
    │   └── TaskItem.js
    ├── context/
    │   ├── AuthContext.js
    │   ├── PackingContext.js
    │   └── TasksContext.js
    ├── models/
    │   ├── addressChange.js
    │   ├── boxLabel.js
    │   ├── householdMember.js
    │   ├── movingDayTask.js
    │   ├── movingTask.js
    │   ├── packingItem.js
    │   └── utilityTransfer.js
    ├── navigation/
    │   ├── AppStack.js
    │   ├── AuthStack.js
    │   └── RootNavigator.js
    ├── screens/
    │   ├── AddTaskScreen.js
    │   ├── AddressChangeScreen.js
    │   ├── BoxLabelsScreen.js
    │   ├── DashboardScreen.js
    │   ├── HomeScreen.js
    │   ├── HouseholdScreen.js
    │   ├── LoadingScreen.js
    │   ├── LoginScreen.js
    │   ├── MovingDayScreen.js
    │   ├── PackingScreen.js
    │   ├── ProfileScreen.js
    │   ├── RegisterScreen.js
    │   ├── RemindersScreen.js
    │   ├── ReportsScreen.js
    │   ├── TimelineScreen.js
    │   └── WelcomeScreen.js
    ├── services/
    │   ├── addressStorage.js
    │   ├── boxStorage.js
    │   ├── householdStorage.js
    │   ├── movingDayStorage.js
    │   ├── notificationService.js
    │   ├── packingStorage.js
    │   ├── taskStorage.js
    │   └── utilityStorage.js
    ├── theme/
    │   └── theme.js
    └── utils/
        └── validation.js
```

### Dependencies to Install

```bash
npx expo install @react-navigation/native @react-navigation/native-stack react-native-screens react-native-safe-area-context @react-native-async-storage/async-storage @react-native-community/datetimepicker expo-notifications
```

---

## Outcomes

- Delivers a complete, end-to-end **offline-first relocation planner** with 14+ cohesive, themed screens.
- Eliminates forgotten tasks, mislabeled boxes, missed utility switches, and unclear family responsibilities through live progress bars and centralized tracking.
- Keeps every user's data isolated, validated, and resilient across app restarts and malformed local storage states.
- Provides a maintainable, modular architecture separating theme tokens, reusable UI components, data models, storage services, context providers, and unit tests.

---

## How It Reaches End User

1. **Development & Testing Preview** — Developers run the app locally with `npx expo start` and preview it directly on iOS/Android via **Expo Go** or emulators.
2. **Android APK Distribution (Direct Install)** — Build a standalone Android `.apk` using **EAS Build** (`eas build -p android --profile preview`) or place the generated APK in the repository's `apk/` folder for direct download and testing by reviewers or users.
3. **Production App Stores** — Package release builds with EAS (`eas build --platform all`) and publish to **Google Play Store** (`.aab`) and **Apple App Store** (`.ipa`) via **EAS Submit**.
4. **Over-the-Air (OTA) Updates** — Ship JavaScript and UI updates seamlessly to installed users using **EAS Update** without waiting for full store re-reviews.

---

## Workflow

```mermaid
flowchart TD
    A["App Launch"] --> B["LoadingScreen (Restore Session)"]
    B -->|"No saved session"| C["Welcome Screen"]
    C --> D["Register / Login"]
    D -->|"Validated & Saved"| E["Dashboard Screen"]
    B -->|"Valid saved session"| E
    E --> F["Moving Timeline & Add/Edit Tasks"]
    E --> G["Packing Inventory & Box Labels"]
    E --> H["Address Changes & Utility Transfers"]
    E --> I["Moving-Day Checklist & Team Sharing"]
    E --> J["Reminders & Local Notifications"]
    E --> K["Relocation Summary Report"]
    E --> L["Profile & Logout Confirmation"]
    L -->|"Clears session"| C
```

1. **Launch & Session Check:** On startup, `RootNavigator` displays `LoadingScreen` while `AuthContext` checks `AsyncStorage` for a valid saved session.
2. **Onboarding & Authentication:** New users register or log in with real-time validation; sessions persist across restarts until logout.
3. **Planning Hub (Dashboard):** Users view their moving-date countdown, adjust their target move date via `AppDatePicker`, check off top tasks, and navigate into any module.
4. **Execution Across Modules:** Users organize timeline tasks, pack items into numbered boxes, generate printable labels, track address updates and utility transfers, assign moving-day tasks to helpers, and sync local notifications.
5. **Tracking & Export:** `ReportsScreen` aggregates live progress across all modules with search, filters, and one-tap summary export.

---

## Feature Enhancements

- **Cloud Backend & Real-Time Sync:** Replace local-only `AsyncStorage` accounts with Firebase / Supabase authentication (hashed credentials) and real-time multi-device sync for families.
- **QR Code Box Scanning:** Embed scannable QR codes on printable box labels (`expo-print` + `expo-camera`) so movers can scan a box to view its full contents immediately.
- **Moving Budget & Expense Tracker:** Add quote comparisons, deposit tracking, receipts, and budget vs. actual cost charts.
- **Interactive Maps & Route Planning:** Integrate old-to-new home distance, mover arrival ETAs, and nearby essentials discovery.
- **Photo Inventory & Damage Logs:** Attach room/furniture condition photos for security-deposit records and moving insurance claims.
- **Dark Mode & Multi-Language Support:** Extend `theme.js` with a soothing dark relocation theme and localization (i18n).
- **Calendar Export:** Sync key deadlines and moving-day time slots directly to Google Calendar / Apple Calendar.
