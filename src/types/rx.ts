export type RxPaymentStatus = 'unpaid' | 'pending_verification' | 'confirmed' | 'rejected';

export type RxRejectionReason =
  | 'TrxID not found'
  | 'Partial amount sent'
  | 'Sender number mismatch';

export interface MedicineDictionaryEntry {
  brand: string;
  generic: string;
  strength: string;
  form: 'Tablet' | 'Capsule' | 'Syrup' | 'Drop' | 'Inhaler' | 'Sachet' | 'Cream';
  defaultSchedule: string;
  defaultTiming: string;
  defaultDuration: string;
}

export interface PrescriptionMedicine {
  id: string;
  brand: string;
  generic?: string;
  strength: string;
  form: string;
  schedule: string;
  timing: string;
  duration: string;
  instructions?: string;
}

export interface PrescriptionTemplate {
  id: string;
  name: string;
  category: string;
  diagnosis: string;
  advice: string;
  medicines: Omit<PrescriptionMedicine, 'id'>[];
  ownerUserId?: string;
}

export interface DoctorRxProfile {
  slug: string;
  name: string;
  degrees: string;
  specialty: string;
  affiliation: string;
  bmdcRegNo: string;
  portraitUrl?: string;
  email?: string;
  userId?: string;
  bkashNumber: string;
  bkashAccountType: 'Personal' | 'Merchant';
  defaultFeeBdt: number;
  autoUnlockAfterOneHour?: boolean;
}

export interface Prescription {
  token: string;
  rxCode: string;
  patientName: string;
  patientAge: string;
  patientGender: 'Male' | 'Female' | 'Other';
  patientWhatsapp?: string;
  diagnosis: string;
  medicines: PrescriptionMedicine[];
  advice: string;
  followUpDate: string;
  feeBdt: number;
  isFree?: boolean;
  bkashNumber: string;
  bkashAccountType: 'Personal' | 'Merchant';
  doctor: DoctorRxProfile;
  hideDoctorName?: boolean;
  doctorEmail?: string;
  doctorUserId?: string;
  emailActionToken?: string;
  paymentStatus: RxPaymentStatus;
  autoUnlockAfterOneHour?: boolean;
  autoUnlockAtIso?: string;
  autoUnlocked?: boolean;
  submittedSenderPhone?: string;
  submittedTrxId?: string;
  submittedAtIso?: string;
  rejectionReason?: string;
  confirmedAtIso?: string;
  createdAtIso: string;
  expiresAtIso: string;
  archived: boolean;
}

export interface PrescriptionPublicPreview {
  token: string;
  rxCode: string;
  patientName: string;
  patientAge: string;
  patientGender: 'Male' | 'Female' | 'Other';
  feeBdt: number;
  isFree?: boolean;
  medicineCount?: number;
  bkashNumber: string;
  bkashAccountType: 'Personal' | 'Merchant';
  doctor: Omit<DoctorRxProfile, 'bkashNumber' | 'bkashAccountType' | 'defaultFeeBdt' | 'email' | 'userId'>;
  hideDoctorName?: boolean;
  paymentStatus: RxPaymentStatus;
  autoUnlockAfterOneHour?: boolean;
  autoUnlockAtIso?: string;
  autoUnlocked?: boolean;
  submittedSenderPhone?: string;
  submittedTrxId?: string;
  rejectionReason?: string;
  confirmedAtIso?: string;
  createdAtIso: string;
  expiresAtIso: string;
  archived: boolean;
  // Strictly omitted by server while paymentStatus !== 'confirmed'
  diagnosis?: string;
  medicines?: PrescriptionMedicine[];
  advice?: string;
  followUpDate?: string;
}

export interface RxStatusPollResponse {
  token: string;
  paymentStatus: RxPaymentStatus;
  autoUnlockAfterOneHour?: boolean;
  autoUnlockAtIso?: string;
  autoUnlocked?: boolean;
  rejectionReason?: string;
  confirmedAtIso?: string;
  archived: boolean;
}

export interface RxAuditEntry {
  id: string;
  token: string;
  rxCode: string;
  actorName: string;
  action: string;
  details: string;
  timestampIso: string;
}

export interface DoctorEmailDispatchRecord {
  id: string;
  token: string;
  rxCode: string;
  toEmail: string;
  doctorName: string;
  doctorUserId?: string;
  patientName: string;
  feeBdt: number;
  submittedTrxId: string;
  submittedSenderPhone: string;
  subject: string;
  htmlBody: string;
  confirmUrl: string;
  patientViewUrl: string;
  status: 'sent' | 'outbox_preview' | 'failed';
  provider: 'resend' | 'local-outbox';
  error?: string;
  createdAtIso: string;
}

export interface EmailActionPreview {
  token: string;
  rxCode: string;
  patientName: string;
  patientAge: string;
  patientGender: 'Male' | 'Female' | 'Other';
  feeBdt: number;
  bkashNumber: string;
  bkashAccountType: 'Personal' | 'Merchant';
  doctorName: string;
  hideDoctorName?: boolean;
  submittedSenderPhone?: string;
  submittedTrxId?: string;
  submittedAtIso?: string;
  paymentStatus: RxPaymentStatus;
  rejectionReason?: string;
  confirmedAtIso?: string;
  archived: boolean;
}
