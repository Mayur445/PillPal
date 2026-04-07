import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('pillpal.db');

export function initDatabase(): void {
  db.execSync(`PRAGMA journal_mode = WAL;`);

  const { user_version } = db.getFirstSync<{ user_version: number }>(
    'PRAGMA user_version'
  )!;

  if (user_version < 1) {
    db.execSync(`
      CREATE TABLE IF NOT EXISTS medications (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        name        TEXT NOT NULL,
        dosage      TEXT NOT NULL,
        foodTiming  TEXT DEFAULT 'none',
        timesPerDay INTEGER DEFAULT 1,
        quantity    INTEGER DEFAULT 0,
        refillAt    INTEGER DEFAULT 5,
        type        TEXT DEFAULT 'tablet',
        timeSlots   TEXT DEFAULT 'morning',
        startDate   TEXT DEFAULT NULL,
        endDate     TEXT DEFAULT NULL,
        notes       TEXT DEFAULT '',
        doctorName  TEXT DEFAULT '',
        createdAt   TEXT DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS reminders (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        medicationId INTEGER NOT NULL,
        time         TEXT NOT NULL,
        repeatDays   TEXT DEFAULT 'mon,tue,wed,thu,fri,sat,sun',
        isActive     INTEGER DEFAULT 1,
        FOREIGN KEY (medicationId) REFERENCES medications(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS dose_logs (
        id             INTEGER PRIMARY KEY AUTOINCREMENT,
        reminderId     INTEGER NOT NULL,
        medicationId   INTEGER NOT NULL,
        medicationName TEXT NOT NULL,
        status         TEXT NOT NULL,
        loggedAt       TEXT DEFAULT (datetime('now'))
      );

      PRAGMA user_version = 3;
    `);
    return;
  }

  if (user_version < 2) {
    db.execSync(`
      ALTER TABLE medications ADD COLUMN timesPerDay INTEGER DEFAULT 1;
      PRAGMA user_version = 2;
    `);
  }

  if (user_version < 3) {
    db.execSync(`
      ALTER TABLE medications ADD COLUMN type       TEXT DEFAULT 'tablet';
      ALTER TABLE medications ADD COLUMN timeSlots  TEXT DEFAULT 'morning';
      ALTER TABLE medications ADD COLUMN startDate  TEXT DEFAULT NULL;
      ALTER TABLE medications ADD COLUMN endDate    TEXT DEFAULT NULL;
      ALTER TABLE medications ADD COLUMN notes      TEXT DEFAULT '';
      ALTER TABLE medications ADD COLUMN doctorName TEXT DEFAULT '';
      PRAGMA user_version = 3;
    `);
  }
}

export default db;