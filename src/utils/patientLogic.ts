import type {
  PatientMedicineHistoryItem,
  PatientVisitEntry,
  PatientWithStats,
} from '../types/patient';

export type PatientFilterKind = 'all' | 'chronic' | 'allergy' | 'pending_rx';

export function hasKnownAllergy(allergies: string): boolean {
  const clean = allergies.trim().toLowerCase();
  return Boolean(clean && clean !== 'none' && clean !== 'none known' && clean !== 'nil');
}

export function filterPatients(
  patients: PatientWithStats[],
  query: string,
  filter: PatientFilterKind = 'all'
): PatientWithStats[] {
  const q = query.trim().toLowerCase();
  return patients.filter((p) => {
    if (filter === 'chronic' && !p.chronicConditions.trim()) return false;
    if (filter === 'allergy' && !hasKnownAllergy(p.allergies)) return false;
    if (filter === 'pending_rx' && !p.hasPendingPayment) return false;

    if (!q) return true;
    return (
      p.fullName.toLowerCase().includes(q) ||
      p.mrn.toLowerCase().includes(q) ||
      (p.phone || '').toLowerCase().includes(q) ||
      p.chronicConditions.toLowerCase().includes(q) ||
      (p.latestDiagnosis || '').toLowerCase().includes(q)
    );
  });
}

export function suggestMatchingPatients(
  patients: PatientWithStats[],
  query: string,
  limit = 6
): PatientWithStats[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return patients.slice(0, limit);
  }

  const scored: Array<{ patient: PatientWithStats; rank: number }> = [];
  for (const p of patients) {
    const nameLower = p.fullName.toLowerCase();
    const mrnLower = p.mrn.toLowerCase();
    const phoneLower = (p.phone || '').toLowerCase();

    if (nameLower === q) {
      scored.push({ patient: p, rank: 0 });
    } else if (nameLower.startsWith(q)) {
      scored.push({ patient: p, rank: 1 });
    } else if (phoneLower.includes(q) || mrnLower.includes(q)) {
      scored.push({ patient: p, rank: 2 });
    } else if (nameLower.includes(q)) {
      scored.push({ patient: p, rank: 3 });
    }
  }

  scored.sort((a, b) => a.rank - b.rank || b.patient.lastVisitAt.localeCompare(a.patient.lastVisitAt));
  return scored.slice(0, limit).map((item) => item.patient);
}

export function findExactPatientByName(
  patients: PatientWithStats[],
  name: string
): PatientWithStats | undefined {
  const target = name.trim().toLowerCase();
  if (!target) return undefined;
  return patients.find((p) => p.fullName.trim().toLowerCase() === target);
}

export function extractPatientMedicationHistory(
  visits: PatientVisitEntry[]
): PatientMedicineHistoryItem[] {
  const items: PatientMedicineHistoryItem[] = [];

  for (const visit of visits) {
    if (visit.medicines && visit.medicines.length > 0) {
      visit.medicines.forEach((med, idx) => {
        items.push({
          key: `${visit.id}-${med.id || idx}`,
          brand: med.brand,
          generic: med.generic,
          strength: med.strength,
          form: med.form || 'Tablet',
          schedule: med.schedule,
          timing: med.timing,
          duration: med.duration,
          rxCode: visit.rxCode,
          rxToken: visit.rxToken,
          recordedAt: visit.recordedAt,
          doctorName: visit.doctorName,
          diagnosis: visit.diagnosis,
        });
      });
    }
  }

  return items;
}

export function computePatientDirectoryStats(patients: PatientWithStats[]): {
  totalPatients: number;
  totalVisits: number;
  chronicCount: number;
  allergyAlertCount: number;
} {
  let totalVisits = 0;
  let chronicCount = 0;
  let allergyAlertCount = 0;

  for (const p of patients) {
    totalVisits += p.visitCount;
    if (p.chronicConditions.trim()) chronicCount += 1;
    if (hasKnownAllergy(p.allergies)) allergyAlertCount += 1;
  }

  return {
    totalPatients: patients.length,
    totalVisits,
    chronicCount,
    allergyAlertCount,
  };
}

export function buildPrefilledRxUrl(patient: {
  id?: string;
  fullName: string;
  age: string;
  gender: string;
  phone?: string;
}): string {
  const params = new URLSearchParams({
    new: '1',
    patientName: patient.fullName,
    patientAge: patient.age,
    patientGender: patient.gender,
  });
  if (patient.id) {
    params.set('patientId', patient.id);
  }
  if (patient.phone) {
    params.set('patientWhatsapp', patient.phone);
  }
  return `/studio/prescriptions?${params.toString()}`;
}

export function formatClinicalTimestamp(isoDate: string): string {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return isoDate;
  return new Date(parsed).toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}
