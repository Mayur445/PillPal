import db from './database';
import { Reminder } from '../types';

export function addReminder(
  medicationId: number,
  time: string,
  repeatDays: string = 'mon,tue,wed,thu,fri,sat,sun'
): number {
  const result = db.runSync(
    `INSERT INTO reminders (medicationId, time, repeatDays) VALUES (?, ?, ?)`,
    [medicationId, time, repeatDays]
  );
  return result.lastInsertRowId;
}

export function getRemindersByMedication(medicationId: number): Reminder[] {
  return db.getAllSync<Reminder>(
    `SELECT * FROM reminders WHERE medicationId = ? AND isActive = 1`,
    [medicationId]
  );
}

export function getAllActiveReminders(): Reminder[] {
  return db.getAllSync<Reminder>(`SELECT * FROM reminders WHERE isActive = 1`);
}

export function toggleReminder(id: number, isActive: boolean): void {
  db.runSync(`UPDATE reminders SET isActive = ? WHERE id = ?`, [isActive ? 1 : 0, id]);
}

export function deleteReminder(id: number): void {
  db.runSync(`DELETE FROM reminders WHERE id = ?`, [id]);
}

export function getReminderIdsForMedication(medicationId: number): number[] {
  return db
    .getAllSync<{ id: number }>(`SELECT id FROM reminders WHERE medicationId = ?`, [medicationId])
    .map(r => r.id);
}

export function deleteRemindersByMedication(medicationId: number): void {
  db.runSync(`DELETE FROM reminders WHERE medicationId = ?`, [medicationId]);
}