import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  DoctorRxProfile,
  EmailActionPreview,
  MedicineDictionaryEntry,
  Prescription,
  PrescriptionMedicine,
  PrescriptionPublicPreview,
  PrescriptionTemplate,
  RxAuditEntry,
  RxStatusPollResponse,
} from '../src/types/rx.ts';
import {
  computeAutoUnlockAtIso,
  DEFAULT_DOCTOR_RX_PROFILE,
  DEFAULT_RX_TEMPLATES,
  extractBkashTrxId,
  isAutoUnlockDue,
  isUnpaidPrescriptionExpired,
  isValidBdPhone,
  mergeSavedMedicines,
  normalizeBdPhone,
} from '../src/utils/rxLogic.ts';

export interface RxViewerScope {
  viewerUserId?: string;
  viewerName?: string;
  isPrivileged?: boolean;
}

interface RxStoreData {
  prescriptions: Prescription[];
  templates: PrescriptionTemplate[];
  auditLogs: RxAuditEntry[];
  doctorProfile: DoctorRxProfile;
  doctorProfilesByUserId: Record<string, DoctorRxProfile>;
  savedMedicines: MedicineDictionaryEntry[];
  globalAutoUnlockAfterOneHour: boolean;
}

const LOCAL_STORE_FILE = path.resolve(process.cwd(), '.rx-store.json');
const SERVERLESS_RUNTIME = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

// On Vercel the project filesystem is read-only, so fall back to /tmp
// (seeded from the bundled snapshot on each cold start).
const STORE_FILE =
  process.env.RX_STORE_FILE?.trim() ||
  (SERVERLESS_RUNTIME ? path.join('/tmp', '.rx-store.json') : LOCAL_STORE_FILE);

function seedServerlessStore() {
  if (STORE_FILE === LOCAL_STORE_FILE) return;
  if (fs.existsSync(STORE_FILE) || !fs.existsSync(LOCAL_STORE_FILE)) return;
  try {
    fs.copyFileSync(LOCAL_STORE_FILE, STORE_FILE);
  } catch {
    // Fall back to in-memory seed data if the copy fails.
  }
}

function generateActionToken(): string {
  return crypto.randomBytes(18).toString('base64url');
}

function buildSeedData(): RxStoreData {
  const now = new Date();
  const isoNow = now.toISOString();
  const sevenDaysLater = new Date(now.getTime() + 7 * 86400_000).toISOString();
  const twoHoursAgo = new Date(now.getTime() - 2 * 3600_000).toISOString();
  const yesterday = new Date(now.getTime() - 24 * 3600_000).toISOString();
  const nineDaysAgo = new Date(now.getTime() - 9 * 24 * 3600_000).toISOString();

  const adminDoctor: DoctorRxProfile = {
    ...DEFAULT_DOCTOR_RX_PROFILE,
    userId: 'usr-admin',
    email: DEFAULT_DOCTOR_RX_PROFILE.email || 'admin@kumarsmed.com',
  };

  const specialAuthorDoctor: DoctorRxProfile = {
    ...DEFAULT_DOCTOR_RX_PROFILE,
    userId: 'usr-special-author',
    slug: 'dr-claire-dubois',
    name: 'Dr. Claire Dubois',
    degrees: 'MD, Pulmonology & Allergy Care',
    specialty: 'Respiratory & Allergy Medicine',
    affiliation: 'Kumars MED Clinical Board',
    bmdcRegNo: 'BMDC Reg: A-61904',
    email: 'claire.dubois@kumarsmed.com',
  };

  const seededPrescriptions: Prescription[] = [
    {
      token: 'demo-pending-rx',
      rxCode: 'KM-RX-26041',
      patientName: 'Tariqul Islam',
      patientAge: '34 yrs',
      patientGender: 'Male',
      patientWhatsapp: '01715889900',
      diagnosis: 'Acute Viral Febrile Illness with Mild Rhinitis',
      medicines: [
        {
          id: 'm-1',
          brand: 'Napa',
          generic: 'Paracetamol',
          strength: '500mg',
          form: 'Tablet',
          schedule: '1+1+1',
          timing: 'খাবারের পর / After Meal',
          duration: '5 Days',
        },
        {
          id: 'm-2',
          brand: 'Fexo',
          generic: 'Fexofenadine',
          strength: '120mg',
          form: 'Tablet',
          schedule: '0+0+1',
          timing: 'খাবারের পর / After Meal',
          duration: '5 Days',
        },
        {
          id: 'm-3',
          brand: 'Seclo',
          generic: 'Omeprazole',
          strength: '20mg',
          form: 'Capsule',
          schedule: '1+0+1',
          timing: 'খাবারের আগে / Before Meal',
          duration: '7 Days',
        },
      ],
      advice:
        'পর্যাপ্ত পানি ও ওরস্যালাইন পান করুন। ৫ দিনের মধ্যে জ্বর না কমলে পুনরায় যোগাযোগ করুন। (Stay hydrated, rest, and monitor temperature.)',
      followUpDate: 'After 5 days if fever persists',
      feeBdt: 500,
      bkashNumber: adminDoctor.bkashNumber,
      bkashAccountType: adminDoctor.bkashAccountType,
      doctor: adminDoctor,
      doctorUserId: 'usr-admin',
      doctorEmail: adminDoctor.email,
      paymentStatus: 'pending_verification',
      submittedSenderPhone: '01715889900',
      submittedTrxId: 'B9K4X2M8P1',
      submittedAtIso: twoHoursAgo,
      createdAtIso: twoHoursAgo,
      expiresAtIso: sevenDaysLater,
      archived: false,
    },
    {
      token: 'demo-unpaid-rx',
      rxCode: 'KM-RX-26042',
      patientName: 'Nusrat Jahan',
      patientAge: '28 yrs',
      patientGender: 'Female',
      patientWhatsapp: '01819334455',
      diagnosis: 'Acute Gastritis & Acid Reflux (GERD)',
      medicines: [
        {
          id: 'm-4',
          brand: 'Sergel',
          generic: 'Esomeprazole',
          strength: '20mg',
          form: 'Capsule',
          schedule: '1+0+1',
          timing: 'খাবারের আগে / Before Meal',
          duration: '14 Days',
        },
        {
          id: 'm-5',
          brand: 'Napa',
          generic: 'Paracetamol',
          strength: '500mg',
          form: 'Tablet',
          schedule: 'SOS / প্রয়োজন হলে',
          timing: 'খাবারের পর / After Meal',
          duration: '5 Days',
        },
      ],
      advice:
        'অতিরিক্ত তেল-ঝাল খাবার এড়িয়ে চলুন এবং খাওয়ার পর অন্তত ২ ঘণ্টা শুয়ে থাকবেন না। (Avoid spicy meals; avoid lying down within 2h after eating.)',
      followUpDate: 'After 14 days',
      feeBdt: 500,
      bkashNumber: adminDoctor.bkashNumber,
      bkashAccountType: adminDoctor.bkashAccountType,
      doctor: adminDoctor,
      doctorUserId: 'usr-admin',
      doctorEmail: adminDoctor.email,
      paymentStatus: 'unpaid',
      createdAtIso: isoNow,
      expiresAtIso: sevenDaysLater,
      archived: false,
    },
    {
      token: 'demo-unlocked-rx',
      rxCode: 'KM-RX-26039',
      patientName: 'Kamrul Hasan',
      patientAge: '52 yrs',
      patientGender: 'Male',
      patientWhatsapp: '01911667788',
      diagnosis: 'Essential Hypertension (Controlled Follow-Up)',
      medicines: [
        {
          id: 'm-6',
          brand: 'Bizoran',
          generic: 'Amlodipine + Olmesartan',
          strength: '5mg/20mg',
          form: 'Tablet',
          schedule: '1+0+0',
          timing: 'খাবারের পর / After Meal',
          duration: 'Continue',
        },
        {
          id: 'm-7',
          brand: 'Comet',
          generic: 'Metformin HCl',
          strength: '500mg',
          form: 'Tablet',
          schedule: '1+0+1',
          timing: 'খাবারের সাথে / With Meal',
          duration: 'Continue',
        },
      ],
      advice:
        'প্রতিদিন কাঁচা লবণ পরিহার করুন এবং ৩০ মিনিট হাঁটুন। সপ্তাহে ২ দিন রক্তচাপ পরিমাপ করুন। (Avoid added salt; walk 30 mins daily; log BP twice weekly.)',
      followUpDate: 'After 1 month',
      feeBdt: 500,
      bkashNumber: adminDoctor.bkashNumber,
      bkashAccountType: adminDoctor.bkashAccountType,
      doctor: adminDoctor,
      doctorUserId: 'usr-admin',
      doctorEmail: adminDoctor.email,
      paymentStatus: 'confirmed',
      submittedSenderPhone: '01911667788',
      submittedTrxId: 'C4M9P7K2Q8',
      submittedAtIso: yesterday,
      confirmedAtIso: yesterday,
      createdAtIso: yesterday,
      expiresAtIso: sevenDaysLater,
      archived: false,
    },
    {
      token: 'demo-expired-rx',
      rxCode: 'KM-RX-26018',
      patientName: 'Farhana Akter',
      patientAge: '31 yrs',
      patientGender: 'Female',
      diagnosis: 'Seasonal Allergic Rhinitis',
      medicines: [
        {
          id: 'm-8',
          brand: 'Alatrol',
          generic: 'Cetirizine',
          strength: '10mg',
          form: 'Tablet',
          schedule: '0+0+1',
          timing: 'রাতে ঘুমানোর আগে / At Bedtime',
          duration: '7 Days',
        },
      ],
      advice: 'ধূলাবালি এড়িয়ে চলুন। (Avoid dust exposure.)',
      followUpDate: 'As needed',
      feeBdt: 500,
      bkashNumber: specialAuthorDoctor.bkashNumber,
      bkashAccountType: specialAuthorDoctor.bkashAccountType,
      doctor: specialAuthorDoctor,
      doctorUserId: 'usr-special-author',
      doctorEmail: specialAuthorDoctor.email,
      paymentStatus: 'unpaid',
      createdAtIso: nineDaysAgo,
      expiresAtIso: yesterday,
      archived: true,
    },
  ];

  const seededLogs: RxAuditEntry[] = [
    {
      id: 'rxlog-1',
      token: 'demo-unlocked-rx',
      rxCode: 'KM-RX-26039',
      actorName: adminDoctor.name,
      action: 'Confirmed bKash payment & unlocked Rx',
      details: 'TrxID C4M9P7K2Q8 · ৳500 from 01911667788',
      timestampIso: yesterday,
    },
    {
      id: 'rxlog-2',
      token: 'demo-pending-rx',
      rxCode: 'KM-RX-26041',
      actorName: 'Patient Portal',
      action: 'Submitted bKash TrxID for verification',
      details: 'TrxID B9K4X2M8P1 · Sender 01715889900',
      timestampIso: twoHoursAgo,
    },
  ];

  return {
    prescriptions: seededPrescriptions,
    templates: [...DEFAULT_RX_TEMPLATES],
    auditLogs: seededLogs,
    doctorProfile: adminDoctor,
    doctorProfilesByUserId: {
      'usr-admin': adminDoctor,
      'usr-special-author': specialAuthorDoctor,
    },
    savedMedicines: [],
    globalAutoUnlockAfterOneHour: Boolean(adminDoctor.autoUnlockAfterOneHour),
  };
}

class RxStore {
  private data: RxStoreData;

  constructor() {
    this.data = this.load();
    this.sweepExpiredUnpaid();
  }

  private load(): RxStoreData {
    seedServerlessStore();
    try {
      if (fs.existsSync(STORE_FILE)) {
        const raw = fs.readFileSync(STORE_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<RxStoreData>;
        if (Array.isArray(parsed.prescriptions) && parsed.prescriptions.length > 0) {
          let needsSave = false;
          const normalizedPrescriptions = parsed.prescriptions.map((rx) => {
            let nextRx = rx;
            if (!nextRx.emailActionToken) {
              needsSave = true;
              nextRx = { ...nextRx, emailActionToken: generateActionToken() };
            }
            if (!nextRx.doctorUserId) {
              needsSave = true;
              if (nextRx.token === 'demo-expired-rx') {
                nextRx = {
                  ...nextRx,
                  doctorUserId: 'usr-special-author',
                  doctorEmail: nextRx.doctorEmail || 'claire.dubois@kumarsmed.com',
                  doctor: {
                    ...nextRx.doctor,
                    userId: 'usr-special-author',
                    slug: 'dr-claire-dubois',
                    name: 'Dr. Claire Dubois',
                  },
                };
              } else {
                nextRx = {
                  ...nextRx,
                  doctorUserId: nextRx.doctor?.userId || 'usr-admin',
                };
              }
            }
            return nextRx;
          });
          const fallbackAutoUnlock = Boolean(
            parsed.globalAutoUnlockAfterOneHour ?? parsed.doctorProfile?.autoUnlockAfterOneHour ?? false
          );
          const data: RxStoreData = {
            prescriptions: normalizedPrescriptions,
            templates: parsed.templates ?? [...DEFAULT_RX_TEMPLATES],
            auditLogs: parsed.auditLogs ?? [],
            doctorProfile: {
              ...(parsed.doctorProfile ?? { ...DEFAULT_DOCTOR_RX_PROFILE }),
              autoUnlockAfterOneHour: fallbackAutoUnlock,
            },
            doctorProfilesByUserId: parsed.doctorProfilesByUserId ?? {},
            savedMedicines: Array.isArray(parsed.savedMedicines) ? parsed.savedMedicines : [],
            globalAutoUnlockAfterOneHour: fallbackAutoUnlock,
          };
          if (needsSave) {
            this.save(data);
          }
          return data;
        }
      }
    } catch {
      // fall back to fresh seed data
    }
    const seed = buildSeedData();
    seed.prescriptions = seed.prescriptions.map((rx) => ({
      ...rx,
      emailActionToken: rx.emailActionToken || generateActionToken(),
    }));
    this.save(seed);
    return seed;
  }

  private save(nextData?: RxStoreData) {
    const payload = nextData ?? this.data;
    try {
      fs.writeFileSync(STORE_FILE, JSON.stringify(payload, null, 2), 'utf-8');
    } catch {
      // ignore ephemeral disk write failures
    }
  }

  private sweepExpiredUnpaid() {
    const nowMs = Date.now();
    let changed = false;
    this.data.prescriptions = this.data.prescriptions.map((rx) => {
      const shouldArchive = isUnpaidPrescriptionExpired(rx, nowMs);
      if (shouldArchive && !rx.archived) {
        changed = true;
        return { ...rx, archived: true };
      }
      return rx;
    });
    if (changed) this.save();
  }

  sweepAutoUnlockPending(nowMs: number = Date.now()): Prescription[] {
    const unlocked: Prescription[] = [];
    const nowIso = new Date(nowMs).toISOString();
    for (const rx of this.data.prescriptions) {
      if (isAutoUnlockDue(rx, nowMs)) {
        rx.paymentStatus = 'confirmed';
        rx.confirmedAtIso = nowIso;
        rx.autoUnlocked = true;
        rx.rejectionReason = undefined;
        rx.archived = false;
        unlocked.push(rx);
        this.data.auditLogs.unshift({
          id: `rxlog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          token: rx.token,
          rxCode: rx.rxCode,
          actorName: 'Auto-Unlock Timer (1h)',
          action: 'Auto-unlocked Rx after 1 hour without doctor confirmation',
          details: `TrxID ${rx.submittedTrxId ?? 'Pending'} · ৳${rx.feeBdt} · Patient ${rx.patientName}`,
          timestampIso: nowIso,
        });
      }
    }
    if (unlocked.length > 0) {
      this.data.auditLogs = this.data.auditLogs.slice(0, 80);
      this.save();
    }
    return unlocked;
  }

  /**
   * Zero-Leak serializer:
   * Strictly omits medicines, diagnosis, advice, and follow-up date when paymentStatus !== 'confirmed'.
   * Also hides individual prescriber identity when hideDoctorName === true.
   */
  toPublicPreview(rx: Prescription): PrescriptionPublicPreview {
    const hideName = Boolean(rx.hideDoctorName);
    const base: PrescriptionPublicPreview = {
      token: rx.token,
      rxCode: rx.rxCode,
      patientName: rx.patientName,
      patientAge: rx.patientAge,
      patientGender: rx.patientGender,
      feeBdt: rx.feeBdt,
      isFree: Boolean(rx.isFree || rx.feeBdt === 0),
      medicineCount: rx.medicines.length,
      bkashNumber: rx.bkashNumber,
      bkashAccountType: rx.bkashAccountType,
      hideDoctorName: hideName,
      doctor: {
        slug: hideName ? 'kumarsmed-board' : rx.doctor.slug,
        name: hideName ? 'Verified Clinic Physician' : rx.doctor.name,
        degrees: hideName ? 'BMDC Registered Clinic Physician' : rx.doctor.degrees,
        specialty: rx.doctor.specialty,
        affiliation: rx.doctor.affiliation,
        bmdcRegNo: hideName ? 'BMDC-VERIFIED' : rx.doctor.bmdcRegNo,
        portraitUrl: hideName ? undefined : rx.doctor.portraitUrl,
      },
      paymentStatus: rx.paymentStatus,
      autoUnlockAfterOneHour: Boolean(rx.autoUnlockAfterOneHour),
      autoUnlockAtIso: rx.autoUnlockAtIso,
      autoUnlocked: Boolean(rx.autoUnlocked),
      submittedSenderPhone: rx.submittedSenderPhone,
      submittedTrxId: rx.submittedTrxId,
      rejectionReason: rx.rejectionReason,
      confirmedAtIso: rx.confirmedAtIso,
      createdAtIso: rx.createdAtIso,
      expiresAtIso: rx.expiresAtIso,
      archived: rx.archived,
    };

    if (rx.paymentStatus === 'confirmed') {
      return {
        ...base,
        diagnosis: rx.diagnosis,
        medicines: rx.medicines,
        advice: rx.advice,
        followUpDate: rx.followUpDate,
      };
    }

    return base;
  }

  getPublicPrescription(token: string): PrescriptionPublicPreview | null {
    this.sweepExpiredUnpaid();
    this.sweepAutoUnlockPending();
    const rx = this.data.prescriptions.find((p) => p.token === token);
    if (!rx) return null;
    return this.toPublicPrescriptionSafe(rx);
  }

  private toPublicPrescriptionSafe(rx: Prescription) {
    return this.toPublicPreview(rx);
  }

  getPrescriptionStatus(token: string): RxStatusPollResponse | null {
    this.sweepExpiredUnpaid();
    this.sweepAutoUnlockPending();
    const rx = this.data.prescriptions.find((p) => p.token === token);
    if (!rx) return null;
    return {
      token: rx.token,
      paymentStatus: rx.paymentStatus,
      autoUnlockAfterOneHour: Boolean(rx.autoUnlockAfterOneHour),
      autoUnlockAtIso: rx.autoUnlockAtIso,
      autoUnlocked: Boolean(rx.autoUnlocked),
      rejectionReason: rx.rejectionReason,
      confirmedAtIso: rx.confirmedAtIso,
      archived: rx.archived,
    };
  }

  submitPatientPayment(
    token: string,
    input: { rawTrxInput: string; senderPhone: string }
  ):
    | { ok: true; preview: PrescriptionPublicPreview }
    | { ok: false; status: number; error: string } {
    this.sweepExpiredUnpaid();
    const rx = this.data.prescriptions.find((p) => p.token === token);
    if (!rx) {
      return { ok: false, status: 404, error: 'Prescription link not found.' };
    }
    if (rx.archived && rx.paymentStatus !== 'confirmed') {
      return {
        ok: false,
        status: 410,
        error: 'This unpaid prescription link has expired after 7 days. Please contact your doctor.',
      };
    }
    if (rx.paymentStatus === 'confirmed') {
      return { ok: true, preview: this.toPublicPreview(rx) };
    }

    const cleanedPhone = normalizeBdPhone(input.senderPhone);
    if (!isValidBdPhone(cleanedPhone)) {
      return {
        ok: false,
        status: 400,
        error: 'Please enter a valid 11-digit Bangladeshi bKash number (e.g. 017XXXXXXXX).',
      };
    }

    const trxId = extractBkashTrxId(input.rawTrxInput);
    if (!trxId) {
      return {
        ok: false,
        status: 400,
        error: 'Could not detect a 10-character bKash TrxID. Paste the full bKash SMS or type the 10-character TrxID.',
      };
    }

    // Duplicate TrxID Guard across all other non-rejected prescriptions
    const duplicate = this.data.prescriptions.find(
      (other) =>
        other.token !== token &&
        other.paymentStatus !== 'rejected' &&
        other.submittedTrxId === trxId
    );
    if (duplicate) {
      return {
        ok: false,
        status: 409,
        error: `TrxID ${trxId} has already been used on another prescription (${duplicate.rxCode}). Please enter your own bKash TrxID.`,
      };
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    rx.paymentStatus = 'pending_verification';
    rx.submittedSenderPhone = cleanedPhone;
    rx.submittedTrxId = trxId;
    rx.submittedAtIso = nowIso;
    rx.rejectionReason = undefined;
    rx.autoUnlocked = false;
    rx.autoUnlockAtIso = rx.autoUnlockAfterOneHour
      ? computeAutoUnlockAtIso(nowMs)
      : undefined;

    this.data.auditLogs.unshift({
      id: `rxlog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      token: rx.token,
      rxCode: rx.rxCode,
      actorName: rx.patientName,
      action: 'Submitted bKash TrxID for verification',
      details: `TrxID ${trxId} · Sender ${cleanedPhone}${rx.autoUnlockAfterOneHour ? ' · 1h auto-unlock active' : ''}`,
      timestampIso: nowIso,
    });
    this.data.auditLogs = this.data.auditLogs.slice(0, 80);
    this.save();

    return { ok: true, preview: this.toPublicPreview(rx) };
  }

  private isRxOwnedByScope(rx: Prescription, scope?: RxViewerScope): boolean {
    if (!scope || scope.isPrivileged) return true;
    if (!scope.viewerUserId) return false;
    const ownerId = rx.doctorUserId || rx.doctor?.userId;
    if (ownerId) {
      return ownerId.trim() === scope.viewerUserId.trim();
    }
    if (scope.viewerName && rx.doctor?.name) {
      return rx.doctor.name.trim().toLowerCase() === scope.viewerName.trim().toLowerCase();
    }
    return false;
  }

  canAccessRxRecord(
    token: string,
    scope?: RxViewerScope
  ): { exists: boolean; allowed: boolean; rx: Prescription | null } {
    this.sweepExpiredUnpaid();
    this.sweepAutoUnlockPending();
    const rx = this.data.prescriptions.find((p) => p.token === token) ?? null;
    if (!rx) return { exists: false, allowed: false, rx: null };
    return {
      exists: true,
      allowed: this.isRxOwnedByScope(rx, scope),
      rx,
    };
  }

  getGlobalAutoUnlockDefault(): boolean {
    return Boolean(this.data.globalAutoUnlockAfterOneHour);
  }

  updateGlobalAutoUnlockDefault(enabled: boolean): boolean {
    const flag = Boolean(enabled);
    this.data.globalAutoUnlockAfterOneHour = flag;
    this.data.doctorProfile = {
      ...this.data.doctorProfile,
      autoUnlockAfterOneHour: flag,
    };
    if (this.data.doctorProfilesByUserId) {
      for (const uid of Object.keys(this.data.doctorProfilesByUserId)) {
        this.data.doctorProfilesByUserId[uid] = {
          ...this.data.doctorProfilesByUserId[uid],
          autoUnlockAfterOneHour: flag,
        };
      }
    }
    this.save();
    return flag;
  }

  getDoctorRxProfile(userId?: string): DoctorRxProfile {
    const base =
      userId && this.data.doctorProfilesByUserId?.[userId]
        ? this.data.doctorProfilesByUserId[userId]
        : this.data.doctorProfile;
    return {
      ...base,
      autoUnlockAfterOneHour: this.getGlobalAutoUnlockDefault(),
    };
  }

  listStudioPrescriptions(scope?: RxViewerScope): {
    prescriptions: Prescription[];
    templates: PrescriptionTemplate[];
    auditLogs: RxAuditEntry[];
    doctorProfile: DoctorRxProfile;
    savedMedicines: MedicineDictionaryEntry[];
    globalAutoUnlockAfterOneHour: boolean;
  } {
    this.sweepExpiredUnpaid();
    this.sweepAutoUnlockPending();

    const savedMedicines = this.data.savedMedicines ?? [];
    const globalAutoUnlockAfterOneHour = this.getGlobalAutoUnlockDefault();

    if (!scope || scope.isPrivileged) {
      return {
        prescriptions: this.data.prescriptions,
        templates: this.data.templates,
        auditLogs: this.data.auditLogs,
        doctorProfile: this.getDoctorRxProfile(scope?.viewerUserId),
        savedMedicines,
        globalAutoUnlockAfterOneHour,
      };
    }

    const visiblePrescriptions = this.data.prescriptions.filter((rx) =>
      this.isRxOwnedByScope(rx, scope)
    );
    const visibleTokens = new Set(visiblePrescriptions.map((p) => p.token));
    const visibleLogs = this.data.auditLogs.filter((l) => visibleTokens.has(l.token));
    const visibleTemplates = this.data.templates.filter(
      (t) => !t.ownerUserId || t.ownerUserId === scope.viewerUserId
    );

    return {
      prescriptions: visiblePrescriptions,
      templates: visibleTemplates,
      auditLogs: visibleLogs,
      doctorProfile: this.getDoctorRxProfile(scope.viewerUserId),
      savedMedicines,
      globalAutoUnlockAfterOneHour,
    };
  }

  updateDoctorRxProfile(patch: Partial<DoctorRxProfile>, userId?: string): DoctorRxProfile {
    if (typeof patch.autoUnlockAfterOneHour === 'boolean') {
      this.updateGlobalAutoUnlockDefault(patch.autoUnlockAfterOneHour);
    }

    const baseProfile = this.getDoctorRxProfile(userId);
    const cleanPhone = patch.bkashNumber
      ? normalizeBdPhone(patch.bkashNumber)
      : baseProfile.bkashNumber;
    const updatedProfile: DoctorRxProfile = {
      ...baseProfile,
      ...patch,
      userId: userId || patch.userId || baseProfile.userId,
      bkashNumber: isValidBdPhone(cleanPhone) ? cleanPhone : baseProfile.bkashNumber,
      defaultFeeBdt:
        typeof patch.defaultFeeBdt === 'number' && patch.defaultFeeBdt >= 0
          ? Math.round(patch.defaultFeeBdt)
          : baseProfile.defaultFeeBdt,
      autoUnlockAfterOneHour: this.getGlobalAutoUnlockDefault(),
    };

    if (userId) {
      if (!this.data.doctorProfilesByUserId) {
        this.data.doctorProfilesByUserId = {};
      }
      this.data.doctorProfilesByUserId[userId] = updatedProfile;
    } else {
      this.data.doctorProfile = updatedProfile;
    }
    this.save();
    return updatedProfile;
  }

  getPrescriptionByToken(token: string): Prescription | null {
    this.sweepExpiredUnpaid();
    this.sweepAutoUnlockPending();
    return this.data.prescriptions.find((p) => p.token === token) ?? null;
  }

  private validateEmailActionCode(rx: Prescription, code: string): boolean {
    const expected = rx.emailActionToken || '';
    const provided = String(code || '').trim();
    if (!expected || !provided) return false;
    const expectedBuf = Buffer.from(expected, 'utf8');
    const providedBuf = Buffer.from(provided, 'utf8');
    if (expectedBuf.length !== providedBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, providedBuf);
  }

  private toEmailActionPreview(rx: Prescription): EmailActionPreview {
    return {
      token: rx.token,
      rxCode: rx.rxCode,
      patientName: rx.patientName,
      patientAge: rx.patientAge,
      patientGender: rx.patientGender,
      feeBdt: rx.feeBdt,
      bkashNumber: rx.bkashNumber,
      bkashAccountType: rx.bkashAccountType,
      doctorName: rx.doctor.name,
      hideDoctorName: Boolean(rx.hideDoctorName),
      submittedSenderPhone: rx.submittedSenderPhone,
      submittedTrxId: rx.submittedTrxId,
      submittedAtIso: rx.submittedAtIso,
      paymentStatus: rx.paymentStatus,
      rejectionReason: rx.rejectionReason,
      confirmedAtIso: rx.confirmedAtIso,
      archived: rx.archived,
    };
  }

  getEmailActionPreview(
    token: string,
    code: string
  ):
    | { ok: true; preview: EmailActionPreview }
    | { ok: false; status: number; error: string } {
    this.sweepExpiredUnpaid();
    this.sweepAutoUnlockPending();
    const rx = this.data.prescriptions.find((p) => p.token === token);
    if (!rx) {
      return { ok: false, status: 404, error: 'Prescription link not found.' };
    }
    if (!this.validateEmailActionCode(rx, code)) {
      return { ok: false, status: 403, error: 'Invalid or expired email confirmation token.' };
    }
    return { ok: true, preview: this.toEmailActionPreview(rx) };
  }

  confirmByEmailAction(
    token: string,
    code: string
  ):
    | {
        ok: true;
        alreadyConfirmed: boolean;
        prescription: Prescription;
        preview: EmailActionPreview;
      }
    | { ok: false; status: number; error: string } {
    const rx = this.data.prescriptions.find((p) => p.token === token);
    if (!rx) {
      return { ok: false, status: 404, error: 'Prescription not found.' };
    }
    if (!this.validateEmailActionCode(rx, code)) {
      return { ok: false, status: 403, error: 'Invalid or expired email confirmation token.' };
    }
    if (rx.paymentStatus === 'confirmed') {
      return {
        ok: true,
        alreadyConfirmed: true,
        prescription: rx,
        preview: this.toEmailActionPreview(rx),
      };
    }

    const nowIso = new Date().toISOString();
    rx.paymentStatus = 'confirmed';
    rx.confirmedAtIso = nowIso;
    rx.rejectionReason = undefined;
    rx.archived = false;

    this.data.auditLogs.unshift({
      id: `rxlog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      token: rx.token,
      rxCode: rx.rxCode,
      actorName: `${rx.doctor.name} (Email Action)`,
      action: 'Confirmed bKash payment via email link & unlocked Rx',
      details: `TrxID ${rx.submittedTrxId ?? 'Manual'} · ৳${rx.feeBdt} · Patient ${rx.patientName}`,
      timestampIso: nowIso,
    });
    this.data.auditLogs = this.data.auditLogs.slice(0, 80);
    this.save();

    return {
      ok: true,
      alreadyConfirmed: false,
      prescription: rx,
      preview: this.toEmailActionPreview(rx),
    };
  }

  rejectByEmailAction(
    token: string,
    code: string,
    reason: string
  ):
    | { ok: true; prescription: Prescription; preview: EmailActionPreview }
    | { ok: false; status: number; error: string } {
    const rx = this.data.prescriptions.find((p) => p.token === token);
    if (!rx) {
      return { ok: false, status: 404, error: 'Prescription not found.' };
    }
    if (!this.validateEmailActionCode(rx, code)) {
      return { ok: false, status: 403, error: 'Invalid or expired email confirmation token.' };
    }
    if (rx.paymentStatus === 'confirmed') {
      return {
        ok: false,
        status: 409,
        error: 'This prescription is already confirmed and unlocked.',
      };
    }

    const cleanReason = reason.trim() || 'TrxID not found';
    const prevTrx = rx.submittedTrxId ?? 'Unknown';
    rx.paymentStatus = 'rejected';
    rx.rejectionReason = cleanReason;

    const nowIso = new Date().toISOString();
    this.data.auditLogs.unshift({
      id: `rxlog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      token: rx.token,
      rxCode: rx.rxCode,
      actorName: `${rx.doctor.name} (Email Action)`,
      action: 'Rejected bKash TrxID via email link',
      details: `TrxID ${prevTrx} · Reason: ${cleanReason}`,
      timestampIso: nowIso,
    });
    this.data.auditLogs = this.data.auditLogs.slice(0, 80);
    this.save();

    return {
      ok: true,
      prescription: rx,
      preview: this.toEmailActionPreview(rx),
    };
  }

  createPrescription(input: {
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
    autoUnlockAfterOneHour?: boolean;
    bkashNumber?: string;
    bkashAccountType?: 'Personal' | 'Merchant';
    hideDoctorName?: boolean;
    doctorEmail?: string;
    doctorUserId?: string;
    doctorOverride?: Partial<DoctorRxProfile>;
  }): { ok: true; prescription: Prescription } | { ok: false; error: string } {
    const patientName = (input.patientName || '').trim();
    if (!patientName) {
      return { ok: false, error: 'Patient name is required.' };
    }
    const cleanMeds = (input.medicines || []).filter((m) => m.brand.trim().length > 0);
    if (cleanMeds.length === 0) {
      return { ok: false, error: 'Add at least one medicine to the prescription.' };
    }

    const token = crypto.randomBytes(12).toString('base64url');
    const emailActionToken = generateActionToken();
    const now = new Date();
    const nowIso = now.toISOString();
    const expiresAtIso = new Date(now.getTime() + 7 * 86400_000).toISOString();
    const rxCode = `KM-RX-${Math.floor(26100 + Math.random() * 73000)}`;

    const doctorUserId =
      String(input.doctorUserId || input.doctorOverride?.userId || '').trim() || undefined;
    const baseDoctorProfile = this.getDoctorRxProfile(doctorUserId);

    const doctor: DoctorRxProfile = {
      ...baseDoctorProfile,
      ...input.doctorOverride,
      userId: doctorUserId || input.doctorOverride?.userId || baseDoctorProfile.userId,
      name:
        String(input.doctorOverride?.name || baseDoctorProfile.name).trim() ||
        baseDoctorProfile.name,
    };

    const doctorEmail =
      String(input.doctorEmail || input.doctorOverride?.email || baseDoctorProfile.email || '').trim() ||
      undefined;

    const bkashRaw = input.bkashNumber ? normalizeBdPhone(input.bkashNumber) : doctor.bkashNumber;
    const bkashNumber = isValidBdPhone(bkashRaw) ? bkashRaw : doctor.bkashNumber;
    const isFree = Boolean(input.isFree) || input.feeBdt === 0;
    const feeBdt = isFree
      ? 0
      : Number.isFinite(input.feeBdt) && input.feeBdt >= 0
        ? Math.round(input.feeBdt)
        : doctor.defaultFeeBdt;
    const finalIsFree = isFree || feeBdt === 0;
    const autoUnlockAfterOneHour = finalIsFree
      ? false
      : typeof input.autoUnlockAfterOneHour === 'boolean'
        ? input.autoUnlockAfterOneHour
        : this.getGlobalAutoUnlockDefault();

    const created: Prescription = {
      token,
      rxCode,
      patientName,
      patientAge: (input.patientAge || 'Adult').trim(),
      patientGender: input.patientGender || 'Male',
      patientWhatsapp: input.patientWhatsapp?.trim() || undefined,
      diagnosis: (input.diagnosis || 'Clinical Consultation').trim(),
      medicines: cleanMeds.map((m, idx) => ({
        ...m,
        id: m.id || `med-${Date.now()}-${idx}`,
        brand: m.brand.trim(),
        strength: m.strength.trim(),
      })),
      advice: (input.advice || '').trim(),
      followUpDate: (input.followUpDate || 'As advised').trim(),
      feeBdt,
      isFree: finalIsFree,
      bkashNumber,
      bkashAccountType: input.bkashAccountType ?? doctor.bkashAccountType,
      doctor,
      hideDoctorName: Boolean(input.hideDoctorName),
      doctorEmail,
      doctorUserId,
      emailActionToken,
      paymentStatus: finalIsFree ? 'confirmed' : 'unpaid',
      autoUnlockAfterOneHour,
      submittedTrxId: finalIsFree ? 'FREE-RX' : undefined,
      confirmedAtIso: finalIsFree ? nowIso : undefined,
      createdAtIso: nowIso,
      expiresAtIso,
      archived: false,
    };

    this.data.savedMedicines = mergeSavedMedicines(
      this.data.savedMedicines ?? [],
      created.medicines
    );
    this.data.prescriptions.unshift(created);
    this.data.auditLogs.unshift({
      id: `rxlog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      token: created.token,
      rxCode: created.rxCode,
      actorName: doctor.name,
      action: finalIsFree
        ? 'Created free digital prescription (instant unlock)'
        : 'Created digital prescription & payment link',
      details: `${created.patientName} · ${finalIsFree ? 'Free Rx (৳0)' : `Fee ৳${created.feeBdt}`} · ${created.medicines.length} medicines`,
      timestampIso: nowIso,
    });
    this.data.auditLogs = this.data.auditLogs.slice(0, 80);
    this.save();

    return { ok: true, prescription: created };
  }

  updatePrescription(
    token: string,
    input: {
      patientName?: string;
      patientAge?: string;
      patientGender?: 'Male' | 'Female' | 'Other';
      patientWhatsapp?: string;
      diagnosis?: string;
      medicines?: PrescriptionMedicine[];
      advice?: string;
      followUpDate?: string;
      feeBdt?: number;
      isFree?: boolean;
      autoUnlockAfterOneHour?: boolean;
      bkashNumber?: string;
      bkashAccountType?: 'Personal' | 'Merchant';
      hideDoctorName?: boolean;
      doctorEmail?: string;
      doctorUserId?: string;
      doctorOverride?: Partial<DoctorRxProfile>;
    },
    actorName?: string,
    scope?: RxViewerScope
  ): { ok: true; prescription: Prescription } | { ok: false; status: number; error: string } {
    const rx = this.data.prescriptions.find((p) => p.token === token);
    if (!rx) {
      return { ok: false, status: 404, error: 'Prescription not found.' };
    }
    if (!this.isRxOwnedByScope(rx, scope)) {
      return { ok: false, status: 403, error: 'You can only edit your own prescriptions.' };
    }
    if (rx.paymentStatus === 'confirmed') {
      return {
        ok: false,
        status: 409,
        error: 'Confirmed prescriptions cannot be edited after payment verification.',
      };
    }

    const nextPatientName = String(input.patientName ?? rx.patientName).trim();
    if (!nextPatientName) {
      return { ok: false, status: 400, error: 'Patient name is required.' };
    }

    const nextMedsSource = Array.isArray(input.medicines) ? input.medicines : rx.medicines;
    const cleanMeds = nextMedsSource.filter((m) => String(m.brand || '').trim().length > 0);
    if (cleanMeds.length === 0) {
      return { ok: false, status: 400, error: 'Add at least one medicine to the prescription.' };
    }

    const nextDoctor: DoctorRxProfile = {
      ...rx.doctor,
      ...input.doctorOverride,
      name:
        String(input.doctorOverride?.name ?? rx.doctor.name).trim() || rx.doctor.name,
    };

    const bkashRaw = input.bkashNumber ? normalizeBdPhone(input.bkashNumber) : rx.bkashNumber;
    const nextBkash = isValidBdPhone(bkashRaw) ? bkashRaw : rx.bkashNumber;
    const nextFee = input.isFree
      ? 0
      : typeof input.feeBdt === 'number' && Number.isFinite(input.feeBdt) && input.feeBdt >= 0
        ? Math.round(input.feeBdt)
        : rx.feeBdt;

    rx.patientName = nextPatientName;
    rx.patientAge = String(input.patientAge ?? rx.patientAge).trim() || 'Adult';
    rx.patientGender =
      input.patientGender === 'Male' ||
      input.patientGender === 'Female' ||
      input.patientGender === 'Other'
        ? input.patientGender
        : rx.patientGender;
    if (input.patientWhatsapp !== undefined) {
      rx.patientWhatsapp = input.patientWhatsapp.trim() || undefined;
    }
    rx.diagnosis = String(input.diagnosis ?? rx.diagnosis).trim() || 'Clinical Consultation';
    rx.medicines = cleanMeds.map((m, idx) => ({
      ...m,
      id: m.id || `med-${Date.now()}-${idx}`,
      brand: m.brand.trim(),
      strength: String(m.strength || '').trim(),
    }));
    rx.advice = String(input.advice ?? rx.advice).trim();
    rx.followUpDate = String(input.followUpDate ?? rx.followUpDate).trim() || 'As advised';
    rx.feeBdt = nextFee;
    rx.isFree = Boolean(input.isFree || nextFee === 0);
    rx.bkashNumber = nextBkash;
    rx.bkashAccountType = input.bkashAccountType ?? rx.bkashAccountType;
    rx.doctor = nextDoctor;

    if (typeof input.hideDoctorName === 'boolean') {
      rx.hideDoctorName = input.hideDoctorName;
    }
    if (input.doctorEmail !== undefined) {
      rx.doctorEmail = input.doctorEmail.trim() || undefined;
    }
    if (input.doctorUserId !== undefined) {
      rx.doctorUserId = input.doctorUserId.trim() || undefined;
    }
    if (typeof input.autoUnlockAfterOneHour === 'boolean') {
      rx.autoUnlockAfterOneHour = input.autoUnlockAfterOneHour;
      if (rx.paymentStatus === 'pending_verification') {
        const baseMs = rx.submittedAtIso ? new Date(rx.submittedAtIso).getTime() : Date.now();
        rx.autoUnlockAtIso = input.autoUnlockAfterOneHour
          ? computeAutoUnlockAtIso(Number.isNaN(baseMs) ? Date.now() : baseMs)
          : undefined;
      }
    }

    const nowIso = new Date().toISOString();
    if (nextFee === 0 || rx.isFree) {
      rx.paymentStatus = 'confirmed';
      rx.confirmedAtIso = nowIso;
      rx.submittedTrxId = rx.submittedTrxId || 'FREE-RX';
      rx.autoUnlockAtIso = undefined;
    }

    this.data.savedMedicines = mergeSavedMedicines(
      this.data.savedMedicines ?? [],
      rx.medicines
    );

    this.data.auditLogs.unshift({
      id: `rxlog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      token: rx.token,
      rxCode: rx.rxCode,
      actorName: actorName?.trim() || nextDoctor.name,
      action: 'Edited digital prescription before confirmation',
      details: `${rx.patientName} · Fee ৳${rx.feeBdt} · ${rx.medicines.length} medicines`,
      timestampIso: nowIso,
    });
    this.data.auditLogs = this.data.auditLogs.slice(0, 80);
    this.save();

    return { ok: true, prescription: rx };
  }

  verifyPrescriptionPayment(
    token: string,
    actorName: string,
    scope?: RxViewerScope
  ): { ok: true; prescription: Prescription } | { ok: false; status: number; error: string } {
    const rx = this.data.prescriptions.find((p) => p.token === token);
    if (!rx) return { ok: false, status: 404, error: 'Prescription not found.' };
    if (!this.isRxOwnedByScope(rx, scope)) {
      return { ok: false, status: 403, error: 'You can only verify payments on your own prescriptions.' };
    }

    const nowIso = new Date().toISOString();
    rx.paymentStatus = 'confirmed';
    rx.confirmedAtIso = nowIso;
    rx.rejectionReason = undefined;
    rx.archived = false;

    this.data.auditLogs.unshift({
      id: `rxlog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      token: rx.token,
      rxCode: rx.rxCode,
      actorName,
      action: 'Confirmed bKash payment & unlocked Rx',
      details: `TrxID ${rx.submittedTrxId ?? 'Manual'} · ৳${rx.feeBdt} · Patient ${rx.patientName}`,
      timestampIso: nowIso,
    });
    this.data.auditLogs = this.data.auditLogs.slice(0, 80);
    this.save();

    return { ok: true, prescription: rx };
  }

  rejectPrescriptionPayment(
    token: string,
    reason: string,
    actorName: string,
    scope?: RxViewerScope
  ): { ok: true; prescription: Prescription } | { ok: false; status: number; error: string } {
    const rx = this.data.prescriptions.find((p) => p.token === token);
    if (!rx) return { ok: false, status: 404, error: 'Prescription not found.' };
    if (!this.isRxOwnedByScope(rx, scope)) {
      return { ok: false, status: 403, error: 'You can only reject payments on your own prescriptions.' };
    }

    const cleanReason = reason.trim() || 'TrxID not found';
    const prevTrx = rx.submittedTrxId ?? 'Unknown';
    rx.paymentStatus = 'rejected';
    rx.rejectionReason = cleanReason;

    const nowIso = new Date().toISOString();
    this.data.auditLogs.unshift({
      id: `rxlog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      token: rx.token,
      rxCode: rx.rxCode,
      actorName,
      action: 'Rejected bKash TrxID & reset patient form',
      details: `TrxID ${prevTrx} · Reason: ${cleanReason}`,
      timestampIso: nowIso,
    });
    this.data.auditLogs = this.data.auditLogs.slice(0, 80);
    this.save();

    return { ok: true, prescription: rx };
  }

  markPrescriptionUnpaid(
    token: string,
    options: { feeBdt?: number; actorName: string },
    scope?: RxViewerScope
  ): { ok: true; prescription: Prescription } | { ok: false; status: number; error: string } {
    const rx = this.data.prescriptions.find((p) => p.token === token);
    if (!rx) return { ok: false, status: 404, error: 'Prescription not found.' };
    if (!this.isRxOwnedByScope(rx, scope)) {
      return { ok: false, status: 403, error: 'You can only update your own prescriptions.' };
    }

    const ownerProfile = this.getDoctorRxProfile(rx.doctorUserId);
    const defaultFee =
      ownerProfile.defaultFeeBdt > 0 ? ownerProfile.defaultFeeBdt : 500;
    const requestedFee =
      typeof options.feeBdt === 'number' && Number.isFinite(options.feeBdt) && options.feeBdt > 0
        ? Math.round(options.feeBdt)
        : rx.feeBdt > 0
          ? rx.feeBdt
          : defaultFee;

    const nowIso = new Date().toISOString();
    rx.feeBdt = requestedFee;
    rx.isFree = false;
    rx.paymentStatus = 'unpaid';
    rx.confirmedAtIso = undefined;
    rx.autoUnlocked = false;
    rx.autoUnlockAtIso = undefined;
    rx.submittedSenderPhone = undefined;
    rx.submittedTrxId = undefined;
    rx.submittedAtIso = undefined;
    rx.rejectionReason = undefined;
    rx.archived = false;
    rx.expiresAtIso = new Date(Date.now() + 7 * 86400_000).toISOString();

    this.data.auditLogs.unshift({
      id: `rxlog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      token: rx.token,
      rxCode: rx.rxCode,
      actorName: options.actorName,
      action: 'Marked prescription as unpaid (re-locked payment gate)',
      details: `Fee ৳${rx.feeBdt} · Patient ${rx.patientName}`,
      timestampIso: nowIso,
    });
    this.data.auditLogs = this.data.auditLogs.slice(0, 80);
    this.save();

    return { ok: true, prescription: rx };
  }

  makePrescriptionFree(
    token: string,
    actorName: string,
    scope?: RxViewerScope
  ): { ok: true; prescription: Prescription } | { ok: false; status: number; error: string } {
    const rx = this.data.prescriptions.find((p) => p.token === token);
    if (!rx) return { ok: false, status: 404, error: 'Prescription not found.' };
    if (!this.isRxOwnedByScope(rx, scope)) {
      return { ok: false, status: 403, error: 'You can only update your own prescriptions.' };
    }

    const nowIso = new Date().toISOString();
    rx.feeBdt = 0;
    rx.isFree = true;
    rx.paymentStatus = 'confirmed';
    rx.confirmedAtIso = nowIso;
    rx.submittedTrxId = 'FREE-RX';
    rx.rejectionReason = undefined;
    rx.archived = false;
    rx.autoUnlockAtIso = undefined;

    this.data.auditLogs.unshift({
      id: `rxlog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      token: rx.token,
      rxCode: rx.rxCode,
      actorName,
      action: 'Made prescription free & unlocked immediately',
      details: `Patient ${rx.patientName} · Free Consultation (৳0)`,
      timestampIso: nowIso,
    });
    this.data.auditLogs = this.data.auditLogs.slice(0, 80);
    this.save();

    return { ok: true, prescription: rx };
  }

  setAutoUnlockOption(
    token: string,
    enabled: boolean,
    actorName: string,
    scope?: RxViewerScope
  ): { ok: true; prescription: Prescription } | { ok: false; status: number; error: string } {
    const rx = this.data.prescriptions.find((p) => p.token === token);
    if (!rx) return { ok: false, status: 404, error: 'Prescription not found.' };
    if (!this.isRxOwnedByScope(rx, scope)) {
      return { ok: false, status: 403, error: 'You can only update your own prescriptions.' };
    }

    rx.autoUnlockAfterOneHour = enabled;
    if (enabled && rx.paymentStatus === 'pending_verification') {
      const baseMs = rx.submittedAtIso ? new Date(rx.submittedAtIso).getTime() : Date.now();
      rx.autoUnlockAtIso = computeAutoUnlockAtIso(Number.isNaN(baseMs) ? Date.now() : baseMs);
    } else if (!enabled) {
      rx.autoUnlockAtIso = undefined;
    }

    const nowIso = new Date().toISOString();
    this.data.auditLogs.unshift({
      id: `rxlog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      token: rx.token,
      rxCode: rx.rxCode,
      actorName,
      action: `Turned 1-hour auto-unlock ${enabled ? 'ON' : 'OFF'}`,
      details: `${rx.rxCode} · Patient ${rx.patientName}`,
      timestampIso: nowIso,
    });
    this.data.auditLogs = this.data.auditLogs.slice(0, 80);
    this.sweepAutoUnlockPending();
    this.save();

    return { ok: true, prescription: rx };
  }

  saveTemplate(input: {
    name: string;
    category: string;
    diagnosis: string;
    advice: string;
    medicines: Omit<PrescriptionMedicine, 'id'>[];
    ownerUserId?: string;
  }): PrescriptionTemplate {
    const tpl: PrescriptionTemplate = {
      id: `tpl-${Date.now()}`,
      name: input.name.trim(),
      category: input.category.trim() || 'Custom',
      diagnosis: input.diagnosis.trim(),
      advice: input.advice.trim(),
      medicines: input.medicines,
      ownerUserId: input.ownerUserId,
    };
    this.data.templates.unshift(tpl);
    this.save();
    return tpl;
  }
}

export const rxStore = new RxStore();
