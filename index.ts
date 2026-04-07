export type FoodTiming = 'before' | 'after' | 'with' | 'none';
export type DoseStatus = 'taken' | 'skipped' | 'missed';
export type MedType    = 'tablet' | 'capsule' | 'syrup' | 'drops' | 'injection';
export type TimeSlot   = 'morning' | 'afternoon' | 'evening' | 'night';

export interface Medication {
  id:          number;
  name:        string;
  dosage:      string;
  foodTiming:  FoodTiming;
  timesPerDay: number;
  quantity:    number;
  refillAt:    number;
  type:        MedType;
  timeSlots:   string;
  startDate:   string | null;
  endDate:     string | null;
  notes:       string;
  doctorName:  string;
  createdAt:   string;
}

export interface Reminder {
  id:           number;
  medicationId: number;
  time:         string;
  repeatDays:   string;
  isActive:     number;
}

export interface DoseLog {
  id:             number;
  reminderId:     number;
  medicationId:   number;
  medicationName: string;
  status:         DoseStatus;
  loggedAt:       string;
}