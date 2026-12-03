import type { PrescriptionMedicine } from './rx';

export type PatientGender = 'Male' | 'Female' | 'Other';

export type PatientVisitType = 'consultation' | 'prescription' | 'follow_up' | 'lab_review';

export interface PatientRecord {
  id: string;
  mrn: string;
  fullName: string;
  age: string;
  gender: PatientGender;
  phone?: string;
  bloodGroup: string;
  allergies: string;
  chronicConditions: string;
  ownerUserId?: string;
  ownerName?: string;
  lastVisitAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface PatientWithStats extends PatientRecord {
  visitCount: number;
  rxCount: number;
  latestDiagnosis?: string;
  hasPendingPayment: boolean;
}

export interface PatientVisitEntry {
  id: string;
  patientId: string;
  visitType: PatientVisitType;
  title: string;
  diagnosis?: string;
  notes?: string;
  vitals?: string;
  medicines?: PrescriptionMedicine[];
  advice?: string;
  followUpDate?: string;
  doctorName: string;
  rxToken?: string;
  rxCode?: string;
  feeBdt: number;
  paymentStatus?: string;
  recordedAt: string;
}

export interface PatientMedicineHistoryItem {
  key: string;
  brand: string;
  generic?: string;
  strength: string;
  form: string;
  schedule: string;
  timing: string;
  duration: string;
  rxCode?: string;
  rxToken?: string;
  recordedAt: string;
  doctorName: string;
  diagnosis?: string;
}

export interface PatientDetailPayload {
  patient: PatientWithStats;
  visits: PatientVisitEntry[];
}
