import db from './database';
import { Medication } from '../types';

export function addMedication(
  name:        string,
  dosage:      string,
  foodTiming:  string,
  timesPerDay: number,
  quantity:    number,
  refillAt:    number,
  type:        string = 'tablet',
  timeSlots:   string = 'morning',
  startDate:   string | null = null,
  endDate:     string | null = null,
  notes:       string = '',
  doctorName:  string = '',
): number {
  const result = db.runSync(
    `INSERT INTO medications
      (name, dosage, foodTiming, timesPerDay, quantity, refillAt,
       type, timeSlots, startDate, endDate, notes, doctorName)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, dosage, foodTiming, timesPerDay, quantity, refillAt,
     type, timeSlots, startDate, endDate, notes, doctorName],
  );
  return result.lastInsertRowId;
}

export function getAllMedications(): Medication[] {
  return db.getAllSync<Medication>(`SELECT * FROM medications ORDER BY name ASC`);
}

export function getMedicationById(id: number): Medication | null {
  return db.getFirstSync<Medication>(
    `SELECT * FROM medications WHERE id = ?`, [id]
  );
}

export function updateMedication(
  id:          number,
  name:        string,
  dosage:      string,
  foodTiming:  string,
  timesPerDay: number,
  quantity:    number,
  refillAt:    number,
  type:        string,
  timeSlots:   string,
  startDate:   string | null,
  endDate:     string | null,
  notes:       string,
  doctorName:  string,
): void {
  db.runSync(
    `UPDATE medications SET
      name=?, dosage=?, foodTiming=?, timesPerDay=?, quantity=?, refillAt=?,
      type=?, timeSlots=?, startDate=?, endDate=?, notes=?, doctorName=?
     WHERE id=?`,
    [name, dosage, foodTiming, timesPerDay, quantity, refillAt,
     type, timeSlots, startDate, endDate, notes, doctorName, id],
  );
}

export function updateMedicationQuantity(id: number, quantity: number): void {
  db.runSync(`UPDATE medications SET quantity = ? WHERE id = ?`, [quantity, id]);
}

export function deleteMedication(id: number): void {
  db.runSync(`DELETE FROM medications WHERE id = ?`, [id]);
}

export function getLowStockMedications(): Medication[] {
  return db.getAllSync<Medication>(
    `SELECT * FROM medications WHERE quantity > 0 AND quantity <= refillAt`
  );
}