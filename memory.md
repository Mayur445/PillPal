# PillPal — progress log

## Project
Medication reminder app for people 40+.
Stack: React Native + Expo SDK 58 (React Native 0.88), SQLite (offline-first), Django REST backend on Render, Supabase PostgreSQL.
Target users: Adults 40–60, non-tech users. Max 3 taps to add a medication.
Runs on phone only (Expo Go). expo-sqlite does not work in the web build; ignore web errors.

## Phase 1 status — COMPLETE ✅

### Core Database (src/db/)
- [x] database.ts — versioned migration system (PRAGMA user_version), currently at v3
  - v1: initial schema (medications, reminders, dose_logs)
  - v2: added timesPerDay
  - v3: added type, timeSlots, startDate, endDate, notes, doctorName
- [x] medications.ts — CRUD functions incl. updateMedication, getLowStockMedications (no edit/delete UI yet)
- [x] reminders.ts — CRUD, toggle active
- [x] logs.ts — logDose, getTodaysLogs, getLogsByDateRange, getWeeklyAdherence, getStreakDays

### Types (src/types/index.ts)
- [x] Medication: id, name, dosage, foodTiming, timesPerDay, quantity, refillAt,
                  type, timeSlots, startDate, endDate, notes, doctorName, createdAt
- [x] Reminder, DoseLog, DoseStatus, FoodTiming, MedType, TimeSlot

### Navigation (src/navigation/AppNavigator.tsx)
- [x] Bottom tabs: Home / Add / History / Account
- [x] Native stack (@react-navigation/native-stack): ReminderSetup (receives medicationId, medicationName, timeSlots)
- [x] Safe area inset fix for Android nav buttons

### Screens

#### HomeScreen
- [x] Greeting (morning/afternoon/evening/night) + date pill
- [x] 🔥 Streak badge (consecutive days taken)
- [x] Progress card (taken count, %, remaining)
- [x] Medications grouped by time slot (Morning / Afternoon / Evening / Night)
- [x] Slot header shows emoji, time range, done/total count
- [x] Med card: type emoji, name, dosage, timesPerDay, food tag, notes preview, refill alert
- [x] Mark as Taken / Skip actions
- [x] Done badge + faded card when taken
- [x] Pull to refresh (handleRefresh with setRefreshing true/false — fixed), empty state

#### AddMedicationScreen
- [x] Medication type selector (Tablet / Capsule / Syrup / Drops / Injection)
- [x] Name + Dosage with inline validation (red border, no Alert popup)
- [x] Times per day (1×–4×) — auto-suggests time slots
- [x] Time slot selector (Morning / Afternoon / Evening / Night) with default times
- [x] Food timing 2-column grid (No preference / Before / After / With food)
- [x] Stock quantity + refill threshold (side by side)
- [x] Smart refill suggestion (auto-calculates threshold from quantity ÷ timesPerDay)
- [x] Course dates — start date + end date (optional, DateTimePicker)
- [x] Doctor name field
- [x] Notes / Instructions (multiline)
- [x] After save: prompt to set reminder or go home

#### ReminderSetupScreen
- [x] Mode toggle: "By Time of Day" vs "Exact Time"
- [x] Slot mode: one time picker per slot, tap to edit
- [x] Exact mode: large single time display
- [x] Day selector (Mon–Sun), weekends in purple, weekdays in dark
- [x] Select all / Deselect all toggle
- [x] Live summary card
- [x] Saves one reminder per slot (multiple reminders per medication supported)

#### HistoryScreen
- [x] Adherence ring (double-border visual)
- [x] Taken / Missed / Skipped stat rows
- [x] Motivation banner (changes by adherence %)
- [x] Filter chips: All / Taken / Missed / Skipped
- [x] Dose log with colored left border, icon dot, badge
- [x] Empty state per filter

### Notifications (src/notifications/scheduler.ts)
- [x] WEEKLY trigger per selected day (fixed — was incorrectly using DAILY, ignoring repeatDays)
- [x] DAY_MAP: sun=1, mon=2, tue=3, wed=4, thu=5, fri=6, sat=7 (Expo weekday convention)
- [x] scheduleReminderNotification returns comma-joined notification IDs (one per day)
- [x] cancelReminderNotification handles both single IDs and comma-joined IDs
- [x] Local only (no remote push in Expo Go)

### Other
- [x] App.tsx — DB init guard with loading state, SafeAreaProvider
- [x] package.json — main set to "node_modules/expo/AppEntry.js"

## Phase 2 status — MOSTLY DONE (Dec 2026)

### Backend (backend/, Django)
- [x] Django project + apps: accounts, medications
- [x] Models: Medication, Reminder, DoseLog (per user; client_id = phone's SQLite id; soft delete on medications)
- [x] JWT auth via SimpleJWT: /api/auth/register/, /login/, /refresh/ (access 1h, refresh 30d)
- [x] REST APIs: /api/medications/, /api/logs/
- [x] Sync: POST /api/sync/push/ (upsert by user + client_id, last write wins), GET /api/sync/pull/
- [x] Supabase PostgreSQL via DATABASE_URL (Session pooler string; .env is git-ignored)
- [x] Deployed on Render free tier (Singapore, service pillpal-api, https://pillpal-api-lpkv.onrender.com)
  - Build: pip install + collectstatic + migrate; start: gunicorn core.wsgi:application
  - Free tier sleeps when idle; first request can take ~50s

### App side
- [x] src/api/client.ts — BASE_URL, register/login/logout, tokens in expo-secure-store, authFetch with auto token refresh
- [x] src/api/sync.ts — pushAll(): uploads local medications, reminders and dose logs
- [x] AccountScreen (Account tab) — optional login/register, "Back up now", sign out. App works without an account.
- [x] Upgraded Expo SDK 54 → 58 (phone's Expo Go is SDK 58); switched to native-stack navigator
- [ ] Merge sdk-58-upgrade branch into main
- [ ] Restore / pull data on a new phone (GET /api/sync/pull/)
- [ ] Automatic background sync
- [ ] Sync deletions (needs edit/delete first)
- [ ] Delete test accounts and test data from live database

## Phase 3 (next)
- [ ] Edit / Delete medication (swipe or long press) — NEXT, biggest gap
- [ ] Missed dose auto-detection
- [ ] Refill notification
- [ ] Export history (PDF / CSV)
- [ ] Caregiver mode
- [ ] Home screen widget
- [ ] WhatsApp reminder (India users)
- [ ] Multi-language (Hindi, Tamil, Telugu)
- [ ] FCM push (needs development build, not Expo Go)

## Bugs fixed
- SafeAreaView deprecation → react-native-safe-area-context
- DB crash on first load → initDatabase() guarded with loading state in App.tsx
- expo-notifications remote push not in Expo Go → local only
- timesPerDay missing column → versioned migration system (PRAGMA user_version)
- Tab bar overlapping Android nav buttons → useSafeAreaInsets in AppNavigator
- [Apr 2026] ConfigError on launch → package.json `main` was "index.ts", fixed to "node_modules/expo/AppEntry.js"
- [Apr 2026] Notifications ignoring repeatDays → DAILY trigger replaced with WEEKLY trigger per selected day
- [Apr 2026] Pull-to-refresh spinner not showing → dedicated handleRefresh sets refreshing true/false
- [Dec 2026] tsc scanned backend/venv → added "exclude": ["backend", "node_modules"] to tsconfig.json
- [Dec 2026] Supabase connection failed → placeholder "xxxx" left in DATABASE_URL; password with "@" breaks the URL (use letters and numbers only)
- [Dec 2026] Expo Go SDK 58 vs project SDK 54 → upgraded project to SDK 58
- [Dec 2026] Bundling failed (react-native-gesture-handler) → npx expo install react-native-gesture-handler
- [Dec 2026] "InteractionManager has been removed" crash → replaced @react-navigation/stack with @react-navigation/native-stack
- [Dec 2026] Phone could not reach PC on different network → npx expo login, then npx expo start --tunnel

## Decisions
- expo-sqlite v2 (openDatabaseSync) — sync API, simpler than async
- Offline-first: login is optional, SQLite stays the source of truth on the phone
- No Twilio — Gmail SMTP + FCM only (both free)
- Render.com for backend (free tier, spins down after 15 min idle)
- Upstash Redis for Celery (free: 10k req/day) — not set up yet
- Supabase PostgreSQL (free: 500MB), Session pooler connection (works on IPv4 networks)
- Sync matches rows by (user, client_id); last write wins
- Never commit .env; never share DB passwords or tokens in chats
- Node 23 shows engine warnings with SDK 58; works, but Node 24 LTS is the safer version if issues appear