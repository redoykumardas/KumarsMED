import type {
  DoctorRxProfile,
  MedicineDictionaryEntry,
  PrescriptionMedicine,
  PrescriptionTemplate,
  RxPaymentStatus,
} from '../types/rx';

export const MED_DICTIONARY_BD: MedicineDictionaryEntry[] = [
  {
    brand: 'Napa',
    generic: 'Paracetamol',
    strength: '500mg',
    form: 'Tablet',
    defaultSchedule: '1+0+1',
    defaultTiming: 'খাবারের পর / After Meal',
    defaultDuration: '5 Days',
  },
  {
    brand: 'Napa Extend',
    generic: 'Paracetamol ER',
    strength: '665mg',
    form: 'Tablet',
    defaultSchedule: '1+0+1',
    defaultTiming: 'খাবারের পর / After Meal',
    defaultDuration: '5 Days',
  },
  {
    brand: 'Napa Extra',
    generic: 'Paracetamol + Caffeine',
    strength: '500mg + 65mg',
    form: 'Tablet',
    defaultSchedule: '1+0+1',
    defaultTiming: 'খাবারের পর / After Meal',
    defaultDuration: '3 Days',
  },
  {
    brand: 'Napa Drop',
    generic: 'Paracetamol Paediatric',
    strength: '80mg/ml',
    form: 'Drop',
    defaultSchedule: '1+1+1',
    defaultTiming: 'খাবারের পর / After Meal',
    defaultDuration: '5 Days',
  },
  {
    brand: 'Seclo',
    generic: 'Omeprazole',
    strength: '20mg',
    form: 'Capsule',
    defaultSchedule: '1+0+1',
    defaultTiming: 'খাবারের আগে / Before Meal',
    defaultDuration: '14 Days',
  },
  {
    brand: 'Sergel',
    generic: 'Esomeprazole',
    strength: '20mg',
    form: 'Capsule',
    defaultSchedule: '1+0+1',
    defaultTiming: 'খাবারের আগে / Before Meal',
    defaultDuration: '14 Days',
  },
  {
    brand: 'Maxpro',
    generic: 'Esomeprazole',
    strength: '20mg',
    form: 'Tablet',
    defaultSchedule: '1+0+1',
    defaultTiming: 'খাবারের আগে / Before Meal',
    defaultDuration: '14 Days',
  },
  {
    brand: 'Pantonix',
    generic: 'Pantoprazole',
    strength: '20mg',
    form: 'Tablet',
    defaultSchedule: '1+0+0',
    defaultTiming: 'খাবারের আগে / Before Meal',
    defaultDuration: '14 Days',
  },
  {
    brand: 'Fexo',
    generic: 'Fexofenadine',
    strength: '120mg',
    form: 'Tablet',
    defaultSchedule: '0+0+1',
    defaultTiming: 'খাবারের পর / After Meal',
    defaultDuration: '7 Days',
  },
  {
    brand: 'Alatrol',
    generic: 'Cetirizine',
    strength: '10mg',
    form: 'Tablet',
    defaultSchedule: '0+0+1',
    defaultTiming: 'রাতে ঘুমানোর আগে / At Bedtime',
    defaultDuration: '7 Days',
  },
  {
    brand: 'Monas',
    generic: 'Montelukast',
    strength: '10mg',
    form: 'Tablet',
    defaultSchedule: '0+0+1',
    defaultTiming: 'রাতে ঘুমানোর আগে / At Bedtime',
    defaultDuration: '14 Days',
  },
  {
    brand: 'Azithrocin',
    generic: 'Azithromycin',
    strength: '500mg',
    form: 'Tablet',
    defaultSchedule: '1+0+0',
    defaultTiming: 'খাবারের পর / After Meal',
    defaultDuration: '5 Days',
  },
  {
    brand: 'Cef-3',
    generic: 'Cefixime',
    strength: '200mg',
    form: 'Capsule',
    defaultSchedule: '1+0+1',
    defaultTiming: 'খাবারের পর / After Meal',
    defaultDuration: '7 Days',
  },
  {
    brand: 'Tufnil',
    generic: 'Tolfenamic Acid',
    strength: '200mg',
    form: 'Tablet',
    defaultSchedule: 'SOS / প্রয়োজন হলে',
    defaultTiming: 'খাবারের পর / After Meal',
    defaultDuration: '5 Days',
  },
  {
    brand: 'Bizoran',
    generic: 'Amlodipine + Olmesartan',
    strength: '5mg/20mg',
    form: 'Tablet',
    defaultSchedule: '1+0+0',
    defaultTiming: 'খাবারের পর / After Meal',
    defaultDuration: 'Continue',
  },
  {
    brand: 'Osartil',
    generic: 'Losartan Potassium',
    strength: '50mg',
    form: 'Tablet',
    defaultSchedule: '1+0+0',
    defaultTiming: 'খাবারের পর / After Meal',
    defaultDuration: 'Continue',
  },
  {
    brand: 'Comet',
    generic: 'Metformin HCl',
    strength: '500mg',
    form: 'Tablet',
    defaultSchedule: '1+0+1',
    defaultTiming: 'খাবারের সাথে / With Meal',
    defaultDuration: 'Continue',
  },
  {
    brand: 'Tusca',
    generic: 'Dextromethorphan + Guaifenesin',
    strength: '100ml',
    form: 'Syrup',
    defaultSchedule: '1+1+1',
    defaultTiming: 'খাবারের পর / After Meal',
    defaultDuration: '5 Days',
  },
  {
    brand: 'Brodil',
    generic: 'Salbutamol',
    strength: '2mg/5ml',
    form: 'Syrup',
    defaultSchedule: '1+1+1',
    defaultTiming: 'খাবারের পর / After Meal',
    defaultDuration: '5 Days',
  },
  {
    brand: 'Orsaline-N',
    generic: 'Oral Rehydration Salts',
    strength: '10.25g',
    form: 'Sachet',
    defaultSchedule: 'SOS / প্রয়োজন হলে',
    defaultTiming: 'খাবারের পর / After Meal',
    defaultDuration: '3 Days',
  },
];

export const RX_SCHEDULE_CHIPS = [
  '1+0+1',
  '1+1+1',
  '0+0+1',
  '1+0+0',
  '0+1+0',
  'SOS / প্রয়োজন হলে',
] as const;

export const RX_TIMING_CHIPS = [
  'খাবারের পর / After Meal',
  'খাবারের আগে / Before Meal',
  'খাবারের সাথে / With Meal',
  'রাতে ঘুমানোর আগে / At Bedtime',
] as const;

export const RX_DURATION_CHIPS = [
  '3 Days',
  '5 Days',
  '7 Days',
  '10 Days',
  '14 Days',
  '1 Month',
  'Continue',
] as const;

export const DEFAULT_DOCTOR_RX_PROFILE: DoctorRxProfile = {
  slug: 'dr-ananya-patel',
  name: 'Dr. Ananya Patel',
  degrees: 'MBBS (DMC), MD (Cardiology), FCPS',
  specialty: 'Internal Medicine & Cardiology',
  affiliation: 'Kumars MED Telemedicine & Dhaka Heart Care',
  bmdcRegNo: 'BMDC-A-48219',
  portraitUrl: '/src/assets/images/doctor_portrait_patel_1796233441147.jpg',
  email: 'doctor@kumarsmed.com',
  bkashNumber: '01711223344',
  bkashAccountType: 'Personal',
  defaultFeeBdt: 500,
  autoUnlockAfterOneHour: false,
};

export const DEFAULT_RX_TEMPLATES: PrescriptionTemplate[] = [
  {
    id: 'tpl-viral-fever',
    name: 'Viral Fever (ভাইরাল জ্বর)',
    category: 'General Medicine',
    diagnosis: 'Acute Viral Febrile Illness',
    advice:
      'পর্যাপ্ত পানি ও তরল খাবার পান করুন। জ্বর ১০২°F এর বেশি হলে মাথায় জলপট্টি দিন। ৫ দিনের মধ্যে জ্বর না কমলে পুনরায় যোগাযোগ করুন। (Drink plenty of fluids, rest well, and monitor temperature twice daily.)',
    medicines: [
      {
        brand: 'Napa',
        generic: 'Paracetamol',
        strength: '500mg',
        form: 'Tablet',
        schedule: '1+1+1',
        timing: 'খাবারের পর / After Meal',
        duration: '5 Days',
      },
      {
        brand: 'Fexo',
        generic: 'Fexofenadine',
        strength: '120mg',
        form: 'Tablet',
        schedule: '0+0+1',
        timing: 'খাবারের পর / After Meal',
        duration: '5 Days',
      },
      {
        brand: 'Seclo',
        generic: 'Omeprazole',
        strength: '20mg',
        form: 'Capsule',
        schedule: '1+0+1',
        timing: 'খাবারের আগে / Before Meal',
        duration: '7 Days',
      },
    ],
  },
  {
    id: 'tpl-gastritis',
    name: 'Gastritis / Acidity (গ্যাস্ট্রাইটিস)',
    category: 'Gastroenterology',
    diagnosis: 'Acute Dyspepsia / Acid Reflux (GERD)',
    advice:
      'অতিরিক্ত তেল-ঝাল ও ভাজাপোড়া খাবার পরিহার করুন। রাতের খাবার খাওয়ার অন্তত ২ ঘণ্টা পর ঘুমাতে যান। (Avoid spicy/oily foods and caffeine; stay upright 2 hours after dinner.)',
    medicines: [
      {
        brand: 'Sergel',
        generic: 'Esomeprazole',
        strength: '20mg',
        form: 'Capsule',
        schedule: '1+0+1',
        timing: 'খাবারের আগে / Before Meal',
        duration: '14 Days',
      },
      {
        brand: 'Orsaline-N',
        generic: 'Oral Rehydration Salts',
        strength: '10.25g',
        form: 'Sachet',
        schedule: 'SOS / প্রয়োজন হলে',
        timing: 'খাবারের পর / After Meal',
        duration: '3 Days',
      },
    ],
  },
  {
    id: 'tpl-pediatric-cold',
    name: 'Pediatric Cold (শিশুদের সর্দি-কাশি)',
    category: 'Pediatrics',
    diagnosis: 'Upper Respiratory Tract Infection (Mild)',
    advice:
      'শিশুকে কুসুম গরম পানি ও বুকের দুধ/পুষ্টিকর তরল দিন। শ্বাসকষ্ট বা দ্রুত শ্বাস নিলে দ্রুত হাসপাতালে যান। (Keep baby hydrated; seek urgent care if fast breathing or chest indrawing occurs.)',
    medicines: [
      {
        brand: 'Napa Drop',
        generic: 'Paracetamol Paediatric',
        strength: '80mg/ml',
        form: 'Drop',
        schedule: '1+1+1',
        timing: 'খাবারের পর / After Meal',
        duration: '5 Days',
        instructions: '1 ml if fever > 100°F',
      },
      {
        brand: 'Tusca',
        generic: 'Dextromethorphan + Guaifenesin',
        strength: '100ml',
        form: 'Syrup',
        schedule: '1+1+1',
        timing: 'খাবারের পর / After Meal',
        duration: '5 Days',
        instructions: '1/2 tsp three times daily',
      },
    ],
  },
  {
    id: 'tpl-hypertension',
    name: 'Hypertension Review (উচ্চ রক্তচাপ)',
    category: 'Cardiology',
    diagnosis: 'Essential Hypertension (Controlled Review)',
    advice:
      'প্রতিদিন খাবারে বাড়তি কাঁচা লবণ পরিহার করুন এবং অন্তত ৩০ মিনিট হাঁটুন। সপ্তাহে ২ দিন রক্তচাপ পরিমাপ করে লিখে রাখুন। (Limit dietary sodium, walk 30 mins daily, log seated BP twice weekly.)',
    medicines: [
      {
        brand: 'Bizoran',
        generic: 'Amlodipine + Olmesartan',
        strength: '5mg/20mg',
        form: 'Tablet',
        schedule: '1+0+0',
        timing: 'খাবারের পর / After Meal',
        duration: 'Continue',
      },
    ],
  },
];

const NON_TRX_WORDS = new Set([
  '1234567890',
  '0000000000',
  'CONSULTATI',
  'PERSONAL01',
]);

/**
 * Extracts a clean 10-character uppercase alphanumeric bKash TrxID
 * from either a direct TrxID input or an entire pasted bKash confirmation SMS.
 */
export function extractBkashTrxId(rawInput: string): string | null {
  if (!rawInput || typeof rawInput !== 'string') return null;

  const upper = rawInput.toUpperCase();

  // First priority: explicit "TrxID <10-char>" label inside SMS text
  const labeledMatch = upper.match(/TRX\s*ID[:\s#-]*([A-Z0-9]{10})\b/);
  if (labeledMatch && !NON_TRX_WORDS.has(labeledMatch[1])) {
    return labeledMatch[1];
  }

  // Second priority: compact user input with accidental spaces/hyphens (e.g. "b9k4 x2m8 p1")
  const stripped = upper.replace(/[\s-]+/g, '');
  if (/^[A-Z0-9]{10}$/.test(stripped) && !NON_TRX_WORDS.has(stripped)) {
    return stripped;
  }

  // Third priority: scan all 10-char alphanumeric boundary tokens in pasted SMS
  const matches = upper.match(/\b[A-Z0-9]{10}\b/g);
  if (!matches) return null;

  // Prefer tokens containing both letters and digits (standard bKash TrxID pattern)
  const mixed = matches.find(
    (m) => /[A-Z]/.test(m) && /[0-9]/.test(m) && !NON_TRX_WORDS.has(m)
  );
  if (mixed) return mixed;

  const fallback = matches.find((m) => !NON_TRX_WORDS.has(m));
  return fallback ?? null;
}

/**
 * Normalizes Bangladeshi mobile numbers (+8801..., 8801..., spaces, dashes)
 * into 11-digit local 01XXXXXXXXX format.
 */
export function normalizeBdPhone(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.startsWith('8801') && digits.length === 13) {
    return digits.slice(2);
  }
  if (digits.startsWith('880') && digits.length === 14) {
    return digits.slice(3);
  }
  if (digits.length === 10 && digits.startsWith('1')) {
    return `0${digits}`;
  }
  return digits;
}

export function isValidBdPhone(raw: string): boolean {
  const normalized = normalizeBdPhone(raw);
  return /^01[3-9]\d{8}$/.test(normalized);
}

/**
 * Smart Polling Backoff:
 * Polls every 5 seconds for the first 3 minutes, then slows to 15 seconds.
 */
export function getPollingIntervalMs(elapsedMs: number): number {
  return elapsedMs < 180_000 ? 5_000 : 15_000;
}

export const AUTO_UNLOCK_DELAY_MS = 60 * 60 * 1000;

export function computeAutoUnlockAtIso(fromMs: number = Date.now()): string {
  return new Date(fromMs + AUTO_UNLOCK_DELAY_MS).toISOString();
}

export function isAutoUnlockDue(
  rx: {
    paymentStatus: RxPaymentStatus;
    archived?: boolean;
    autoUnlockAfterOneHour?: boolean;
    autoUnlockAtIso?: string;
    submittedAtIso?: string;
  },
  nowMs: number = Date.now()
): boolean {
  if (rx.archived) return false;
  if (rx.paymentStatus !== 'pending_verification') return false;
  if (!rx.autoUnlockAfterOneHour) return false;
  const targetMs = rx.autoUnlockAtIso
    ? new Date(rx.autoUnlockAtIso).getTime()
    : rx.submittedAtIso
      ? new Date(rx.submittedAtIso).getTime() + AUTO_UNLOCK_DELAY_MS
      : NaN;
  if (Number.isNaN(targetMs)) return false;
  return nowMs >= targetMs;
}

export function formatCountdownRemaining(targetIso?: string, nowMs: number = Date.now()): string | null {
  if (!targetIso) return null;
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) return null;
  const remainingSec = Math.max(0, Math.ceil((targetMs - nowMs) / 1000));
  if (remainingSec <= 0) return '00m 00s';
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

/**
 * Expiring Unpaid Links:
 * Auto-archives unpaid prescriptions older than 7 days while keeping
 * confirmed prescriptions permanently accessible.
 */
export function isUnpaidPrescriptionExpired(
  rx: { paymentStatus: RxPaymentStatus; createdAtIso: string },
  nowMs: number = Date.now()
): boolean {
  if (rx.paymentStatus === 'confirmed') return false;
  const createdMs = new Date(rx.createdAtIso).getTime();
  if (Number.isNaN(createdMs)) return false;
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  return nowMs - createdMs > sevenDaysMs;
}

export type MedicineSuggestionEntry = MedicineDictionaryEntry & {
  isSaved?: boolean;
};

const VALID_MED_FORMS: ReadonlySet<MedicineDictionaryEntry['form']> = new Set([
  'Tablet',
  'Capsule',
  'Syrup',
  'Drop',
  'Inhaler',
  'Sachet',
  'Cream',
]);

function normalizeMedForm(form: string): MedicineDictionaryEntry['form'] {
  const clean = (form || '').trim();
  for (const allowed of VALID_MED_FORMS) {
    if (allowed.toLowerCase() === clean.toLowerCase()) {
      return allowed;
    }
  }
  return 'Tablet';
}

export function mergeSavedMedicines(
  existing: MedicineDictionaryEntry[],
  incoming: Pick<
    PrescriptionMedicine,
    'brand' | 'generic' | 'strength' | 'form' | 'schedule' | 'timing' | 'duration'
  >[]
): MedicineDictionaryEntry[] {
  const map = new Map<string, MedicineDictionaryEntry>();

  const normalizedIncoming: MedicineDictionaryEntry[] = [];
  for (const med of incoming) {
    const brand = (med.brand || '').trim();
    if (!brand) continue;
    const strength = (med.strength || '').trim() || 'Standard';
    const key = `${brand.toLowerCase()}::${strength.toLowerCase()}`;
    map.set(key, {
      brand,
      generic: (med.generic || '').trim() || 'Prescriber Entry',
      strength,
      form: normalizeMedForm(med.form),
      defaultSchedule: (med.schedule || '').trim() || '1+0+1',
      defaultTiming: (med.timing || '').trim() || 'খাবারের পর / After Meal',
      defaultDuration: (med.duration || '').trim() || '5 Days',
    });
  }

  for (const [, val] of map) {
    normalizedIncoming.push(val);
  }

  for (const item of existing) {
    const brand = (item.brand || '').trim();
    if (!brand) continue;
    const strength = (item.strength || '').trim() || 'Standard';
    const key = `${brand.toLowerCase()}::${strength.toLowerCase()}`;
    if (!map.has(key)) {
      map.set(key, { ...item, brand, strength });
    }
  }

  // Keep most recently used/saved medicines first, capped cleanly
  const ordered: MedicineDictionaryEntry[] = [];
  const seen = new Set<string>();
  for (const item of normalizedIncoming) {
    const key = `${item.brand.toLowerCase()}::${item.strength.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      ordered.push(item);
    }
  }
  for (const item of existing) {
    const brand = (item.brand || '').trim();
    const strength = (item.strength || '').trim() || 'Standard';
    const key = `${brand.toLowerCase()}::${strength.toLowerCase()}`;
    if (brand && !seen.has(key)) {
      seen.add(key);
      ordered.push({ ...item, brand, strength });
    }
  }

  return ordered.slice(0, 250);
}

export function filterMedicineDictionary(
  query: string,
  limit = 6,
  savedMedicines: MedicineDictionaryEntry[] = []
): MedicineSuggestionEntry[] {
  const combined: MedicineSuggestionEntry[] = [];
  const seen = new Set<string>();

  for (const saved of savedMedicines) {
    const brand = (saved.brand || '').trim();
    if (!brand) continue;
    const strength = (saved.strength || '').trim() || 'Standard';
    const key = `${brand.toLowerCase()}::${strength.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push({ ...saved, brand, strength, isSaved: true });
  }

  for (const med of MED_DICTIONARY_BD) {
    const key = `${med.brand.toLowerCase()}::${med.strength.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push({ ...med, isSaved: false });
  }

  const q = query.trim().toLowerCase();
  if (!q) return combined.slice(0, limit);

  const prefixMatches: MedicineSuggestionEntry[] = [];
  const otherMatches: MedicineSuggestionEntry[] = [];

  for (const med of combined) {
    const brandLower = med.brand.toLowerCase();
    const genericLower = (med.generic || '').toLowerCase();
    if (brandLower.startsWith(q)) {
      prefixMatches.push(med);
    } else if (brandLower.includes(q) || genericLower.includes(q)) {
      otherMatches.push(med);
    }
  }

  return [...prefixMatches, ...otherMatches].slice(0, limit);
}

export function buildWhatsAppShareUrl(input: {
  whatsappPhone?: string;
  patientName: string;
  doctorName: string;
  hideDoctorName?: boolean;
  feeBdt: number;
  isFree?: boolean;
  bkashNumber: string;
  unlockUrl: string;
}): string {
  const normalized = input.whatsappPhone ? normalizeBdPhone(input.whatsappPhone) : '';
  const waRecipient = isValidBdPhone(normalized) ? `88${normalized}` : '';
  const prescriberLabel = input.hideDoctorName ? 'Kumars MED Physician' : input.doctorName;
  const isFreeRx = Boolean(input.isFree || input.feeBdt === 0);

  const message = [
    `আসসালামু আলাইকুম ${input.patientName},`,
    `${prescriberLabel} আপনার ডিজিটাল প্রেসক্রিপশন প্রস্তুত করেছেন।`,
    ``,
    isFreeRx
      ? `ফ্রি প্রেসক্রিপশন (৳0 — কোনো পেমেন্ট প্রয়োজন নেই)`
      : `কনসালটেশন ফি: ৳${input.feeBdt} (bKash Send Money: ${input.bkashNumber})`,
    isFreeRx
      ? `আপনার প্রেসক্রিপশন ও PDF দেখতে নিচের লিংকে ক্লিক করুন:`
      : `আপনার প্রেসক্রিপশন ও PDF আনলক করতে নিচের লিংকে ক্লিক করুন:`,
    input.unlockUrl,
    ``,
    `— Kumars MED Telemedicine`,
  ].join('\n');

  const encoded = encodeURIComponent(message);
  return waRecipient
    ? `https://wa.me/${waRecipient}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function createEmptyMedicineRow(): PrescriptionMedicine {
  return {
    id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    brand: '',
    generic: '',
    strength: '',
    form: 'Tablet',
    schedule: '1+0+1',
    timing: 'খাবারের পর / After Meal',
    duration: '5 Days',
  };
}
