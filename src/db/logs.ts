import db from './database';
import { DoseLog, DoseStatus } from '../types';

export function logDose(
  reminderId:     number,
  medicationId:   number,
  medicationName: string,
  status:         DoseStatus
): void {
  db.runSync(
    `INSERT INTO dose_logs (reminderId, medicationId, medicationName, status)
     VALUES (?, ?, ?, ?)`,
    [reminderId, medicationId, medicationName, status]
  );
}

export function getTodaysLogs(): DoseLog[] {
  return db.getAllSync<DoseLog>(
    `SELECT * FROM dose_logs
     WHERE date(loggedAt) = date('now')
     ORDER BY loggedAt DESC`
  );
}

export function getLogsByDateRange(from: string, to: string): DoseLog[] {
  return db.getAllSync<DoseLog>(
    `SELECT * FROM dose_logs
     WHERE date(loggedAt) BETWEEN date(?) AND date(?)
     ORDER BY loggedAt DESC`,
    [from, to]
  );
}

export function getWeeklyAdherence(): { taken: number; missed: number; skipped: number } {
  const rows = db.getAllSync<{ status: string; count: number }>(
    `SELECT status, COUNT(*) as count FROM dose_logs
     WHERE date(loggedAt) >= date('now', '-7 days')
     GROUP BY status`
  );
  const result = { taken: 0, missed: 0, skipped: 0 };
  rows.forEach(r => {
    if (r.status === 'taken')   result.taken   = r.count;
    if (r.status === 'missed')  result.missed  = r.count;
    if (r.status === 'skipped') result.skipped = r.count;
  });
  return result;
}

/**
 * Returns how many consecutive days the user has taken at least one dose.
 * Counts backwards from today.
 */
export function getStreakDays(): number {
  const rows = db.getAllSync<{ day: string }>(
    `SELECT DISTINCT date(loggedAt) as day
     FROM dose_logs
     WHERE status = 'taken'
     ORDER BY day DESC`
  );

  if (rows.length === 0) return 0;

  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < rows.length; i++) {
    const expected = new Date(today);
    expected.setDate(today.getDate() - i);
    const expectedStr = expected.toISOString().split('T')[0];

    if (rows[i].day === expectedStr) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}