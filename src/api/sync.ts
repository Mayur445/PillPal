import db from '../db/database';
import { authFetch } from './client';

const toDate = (v: string | null) => (v ? String(v).slice(0, 10) : null);
const toIso = (v: string) => (v.includes('T') ? v : v.replace(' ', 'T') + 'Z');

export async function pushAll(): Promise<number> {
  const meds = db.getAllSync<any>('SELECT * FROM medications');
  const reminders = db.getAllSync<any>('SELECT * FROM reminders');
  const logs = db.getAllSync<any>('SELECT * FROM dose_logs');

  const payload = meds.map(m => ({
    client_id: m.id,
    name: m.name,
    dosage: m.dosage,
    food_timing: m.foodTiming,
    times_per_day: m.timesPerDay,
    quantity: m.quantity,
    refill_at: m.refillAt,
    type: m.type,
    time_slots: m.timeSlots,
    start_date: toDate(m.startDate),
    end_date: toDate(m.endDate),
    notes: m.notes ?? '',
    doctor_name: m.doctorName ?? '',
    reminders: reminders
      .filter(r => r.medicationId === m.id)
      .map(r => ({
        client_id: r.id,
        time: r.time,
        repeat_days: r.repeatDays,
        is_active: !!r.isActive,
      })),
    logs: logs
      .filter(l => l.medicationId === m.id)
      .map(l => ({
        client_id: l.id,
        reminder_client_id: l.reminderId,
        status: l.status,
        logged_at: toIso(l.loggedAt),
      })),
  }));

  const res = await authFetch('/api/sync/push/', {
    method: 'POST',
    body: JSON.stringify({ medications: payload }),
  });
  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  return data.synced;
}