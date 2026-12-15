# PillPal — progress log

## Project
Medication reminder app for people 40+.
Stack: React Native + Expo, SQLite (offline), Django (Phase 2).
Target users: Adults 40–60, non-tech users. Max 3 taps to add a medication.

## Phase 1 status — COMPLETE ✅

### Core Database (src/db/)
- [x] database.ts — versioned migration system (PRAGMA user_version), currently at v3
  - v1: initial schema (medications, reminders, dose_logs)
  - v2: added timesPerDay
  - v3: added type, timeSlots, startDate, endDate, notes, doctorName
- [x] medications.ts — full CRUD incl. updateMedication, getLowStockMedications
- [x] reminders.ts — CRUD, toggle active
- [x] logs.ts — logDose, getTodaysLogs, getLogsByDateRange, getWeeklyAdherence, getStreakDays

### Types (src/types/index.ts)
- [x] Medication: id, name, dosage, foodTiming, timesPerDay, quantity, refillAt,
                  type, timeSlots, startDate, endDate, notes, doctorName, createdAt
- [x] Reminder, DoseLog, DoseStatus, FoodTiming, MedType, TimeSlot

### Navigation (src/navigation/AppNavigator.tsx)
- [x] Bottom tabs: Home / Add / History
- [x] Stack: ReminderSetup (receives medicationId, medicationName, timeSlots)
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
- [x] Local only (Expo Go SDK 53 limitation — no remote push)

### Other
- [x] App.tsx — DB init guard with loading state, SafeAreaProvider
- [x] package.json — main set to "node_modules/expo/AppEntry.js" (fixed — was "index.ts" causing ConfigError crash)

### UI Design System
- Background: #F8FAFC (cool off-white)
- Header: #0F172A (near-black navy)
- Accent: #2DD4BF (teal) for progress fills
- Cards: white, borderRadius 18–20, subtle shadow
- Success: #059669 green family
- Warning: #F59E0B amber
- Error/Low stock: #EF4444 red family
- Time slots: each has own warm color (amber/blue/purple/navy)

## Bugs fixed
- SafeAreaView deprecation → react-native-safe-area-context
- DB crash on first load → initDatabase() guarded with loading state in App.tsx
- expo-notifications remote push not in Expo Go SDK 53 → local only
- timesPerDay missing column → versioned migration system (PRAGMA user_version)
- Tab bar overlapping Android nav buttons → useSafeAreaInsets in AppNavigator
- **[Apr 2026] ConfigError on launch** → package.json `main` was `"index.ts"` (types file), fixed to `"node_modules/expo/AppEntry.js"`
- **[Apr 2026] Notifications ignoring repeatDays** → scheduler was using DAILY trigger (fires every day); fixed to WEEKLY trigger per selected day using Expo's weekday convention
- **[Apr 2026] Pull-to-refresh spinner not showing** → onRefresh was calling loadData directly (synchronous); fixed with dedicated handleRefresh that sets refreshing true/false

## Phase 2 (next)
- [ ] Django project setup
- [ ] Models: Users, Medications, Reminders, Logs, Inventory
- [ ] JWT auth (register / login)
- [ ] Supabase PostgreSQL (free tier)
- [ ] REST APIs
- [ ] SQLite → backend sync
- [ ] Render.com deployment

## Phase 3 (future)
- [ ] Edit / Delete medication (swipe or long press)
- [ ] Missed dose auto-detection
- [ ] Refill notification
- [ ] Export history (PDF / CSV)
- [ ] Caregiver mode
- [ ] Home screen widget
- [ ] WhatsApp reminder (India users)
- [ ] Multi-language (Hindi, Tamil, Telugu)
- [ ] FCM push (needs development build, not Expo Go)

## Decisions
- expo-sqlite v2 (openDatabaseSync) — sync API, simpler than async
- No Twilio — Gmail SMTP + FCM only (both free)
- Render.com for backend (free tier, spins down after 15 min idle)
- Upstash Redis for Celery (free: 10k req/day)
- Supabase PostgreSQL (free: 500MB)