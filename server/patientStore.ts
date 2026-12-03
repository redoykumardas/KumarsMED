import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type {
  PatientDetailPayload,
  PatientGender,
  PatientVisitEntry,
  PatientVisitType,
  PatientWithStats,
} from '../src/types/patient.ts';
import type { Prescription, PrescriptionMedicine } from '../src/types/rx.ts';
import { normalizeBdPhone } from '../src/utils/rxLogic.ts';
import { rxStore } from './rxStore.ts';
import { sqliteDb } from './sqliteDb.ts';

export interface PatientViewerScope {
  viewerUserId?: string;
  viewerName?: string;
  isPrivileged?: boolean;
}

interface PatientRow {
  id: string;
  mrn: string;
  owner_user_id: string | null;
  owner_name: string | null;
  full_name: string;
  age: string;
  gender: PatientGender;
  phone: string | null;
  blood_group: string;
  allergies: string;
  chronic_conditions: string;
  last_visit_at: string;
  created_at: string;
  updated_at: string;
}

interface PatientSummaryRow extends PatientRow {
  visit_count: number;
  rx_count: number;
  latest_diagnosis: string | null;
  pending_rx_count: number;
}

interface VisitRow {
  id: string;
  patient_id: string;
  visit_type: PatientVisitType;
  title: string;
  diagnosis: string | null;
  notes: string | null;
  vitals: string | null;
  medicines_json: string | null;
  advice: string | null;
  follow_up_date: string | null;
  doctor_name: string;
  rx_token: string | null;
  rx_code: string | null;
  fee_bdt: number;
  payment_status: string | null;
  recorded_at: string;
}

function parseMedicinesJson(raw: string | null | undefined): PrescriptionMedicine[] | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as PrescriptionMedicine[]) : undefined;
  } catch {
    return undefined;
  }
}

function rowToPatientWithStats(row: PatientSummaryRow): PatientWithStats {
  return {
    id: row.id,
    mrn: row.mrn,
    ownerUserId: row.owner_user_id || undefined,
    ownerName: row.owner_name || undefined,
    fullName: row.full_name,
    age: row.age,
    gender: row.gender,
    phone: row.phone || undefined,
    bloodGroup: row.blood_group,
    allergies: row.allergies,
    chronicConditions: row.chronic_conditions,
    lastVisitAt: row.last_visit_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    visitCount: Number(row.visit_count || 0),
    rxCount: Number(row.rx_count || 0),
    latestDiagnosis: row.latest_diagnosis || undefined,
    hasPendingPayment: Number(row.pending_rx_count || 0) > 0,
  };
}

function rowToVisit(row: VisitRow): PatientVisitEntry {
  return {
    id: row.id,
    patientId: row.patient_id,
    visitType: row.visit_type,
    title: row.title,
    diagnosis: row.diagnosis || undefined,
    notes: row.notes || undefined,
    vitals: row.vitals || undefined,
    medicines: parseMedicinesJson(row.medicines_json),
    advice: row.advice || undefined,
    followUpDate: row.follow_up_date || undefined,
    doctorName: row.doctor_name,
    rxToken: row.rx_token || undefined,
    rxCode: row.rx_code || undefined,
    feeBdt: Number(row.fee_bdt || 0),
    paymentStatus: row.payment_status || undefined,
    recordedAt: row.recorded_at,
  };
}

function canScopeAccessPatient(
  patient: { owner_user_id: string | null; owner_name?: string | null },
  scope?: PatientViewerScope
): boolean {
  if (!scope || scope.isPrivileged) return true;
  if (!scope.viewerUserId) return false;
  if (patient.owner_user_id) {
    return patient.owner_user_id === scope.viewerUserId;
  }
  return false;
}

export function createPatientStore(db: DatabaseSync, initialPrescriptions: Prescription[] = []) {
  const countPatientsStmt = db.prepare('SELECT COUNT(*) AS cnt FROM patients');
  const findByIdStmt = db.prepare('SELECT * FROM patients WHERE id = ?');
  const findByPhoneStmt = db.prepare('SELECT * FROM patients WHERE phone = ? LIMIT 1');
  const findByPhoneOwnedStmt = db.prepare(
    'SELECT * FROM patients WHERE phone = ? AND owner_user_id = ? LIMIT 1'
  );
  const findByNameStmt = db.prepare(
    'SELECT * FROM patients WHERE LOWER(full_name) = LOWER(?) LIMIT 1'
  );
  const findByNameOwnedStmt = db.prepare(
    'SELECT * FROM patients WHERE LOWER(full_name) = LOWER(?) AND owner_user_id = ? LIMIT 1'
  );

  const listSummaryStmt = db.prepare(`
    SELECT
      p.*,
      (SELECT COUNT(*) FROM patient_visits v WHERE v.patient_id = p.id) AS visit_count,
      (SELECT COUNT(*) FROM patient_visits v WHERE v.patient_id = p.id AND v.rx_token IS NOT NULL) AS rx_count,
      (
        SELECT v.diagnosis
        FROM patient_visits v
        WHERE v.patient_id = p.id AND v.diagnosis IS NOT NULL AND v.diagnosis != ''
        ORDER BY v.recorded_at DESC, v.rowid DESC
        LIMIT 1
      ) AS latest_diagnosis,
      (
        SELECT COUNT(*)
        FROM patient_visits v
        WHERE v.patient_id = p.id AND v.payment_status = 'pending_verification'
      ) AS pending_rx_count
    FROM patients p
    ORDER BY p.last_visit_at DESC, p.rowid DESC
  `);

  const listSummaryOwnedStmt = db.prepare(`
    SELECT
      p.*,
      (SELECT COUNT(*) FROM patient_visits v WHERE v.patient_id = p.id) AS visit_count,
      (SELECT COUNT(*) FROM patient_visits v WHERE v.patient_id = p.id AND v.rx_token IS NOT NULL) AS rx_count,
      (
        SELECT v.diagnosis
        FROM patient_visits v
        WHERE v.patient_id = p.id AND v.diagnosis IS NOT NULL AND v.diagnosis != ''
        ORDER BY v.recorded_at DESC, v.rowid DESC
        LIMIT 1
      ) AS latest_diagnosis,
      (
        SELECT COUNT(*)
        FROM patient_visits v
        WHERE v.patient_id = p.id AND v.payment_status = 'pending_verification'
      ) AS pending_rx_count
    FROM patients p
    WHERE p.owner_user_id = ?
    ORDER BY p.last_visit_at DESC, p.rowid DESC
  `);

  const getSummaryByIdStmt = db.prepare(`
    SELECT
      p.*,
      (SELECT COUNT(*) FROM patient_visits v WHERE v.patient_id = p.id) AS visit_count,
      (SELECT COUNT(*) FROM patient_visits v WHERE v.patient_id = p.id AND v.rx_token IS NOT NULL) AS rx_count,
      (
        SELECT v.diagnosis
        FROM patient_visits v
        WHERE v.patient_id = p.id AND v.diagnosis IS NOT NULL AND v.diagnosis != ''
        ORDER BY v.recorded_at DESC, v.rowid DESC
        LIMIT 1
      ) AS latest_diagnosis,
      (
        SELECT COUNT(*)
        FROM patient_visits v
        WHERE v.patient_id = p.id AND v.payment_status = 'pending_verification'
      ) AS pending_rx_count
    FROM patients p
    WHERE p.id = ?
  `);

  const listVisitsForPatientStmt = db.prepare(`
    SELECT * FROM patient_visits
    WHERE patient_id = ?
    ORDER BY recorded_at DESC, rowid DESC
  `);

  const findVisitByRxTokenStmt = db.prepare(
    'SELECT * FROM patient_visits WHERE rx_token = ? LIMIT 1'
  );

  const insertPatientStmt = db.prepare(`
    INSERT INTO patients (
      id, mrn, owner_user_id, owner_name, full_name, age, gender, phone, blood_group, allergies,
      chronic_conditions, last_visit_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const updatePatientProfileStmt = db.prepare(`
    UPDATE patients
    SET full_name = ?, age = ?, gender = ?, phone = ?, blood_group = ?,
        allergies = ?, chronic_conditions = ?, updated_at = ?
    WHERE id = ?
  `);

  const updateLastVisitStmt = db.prepare(`
    UPDATE patients SET last_visit_at = ?, updated_at = ? WHERE id = ?
  `);

  const insertVisitStmt = db.prepare(`
    INSERT INTO patient_visits (
      id, patient_id, visit_type, title, diagnosis, notes, vitals,
      medicines_json, advice, follow_up_date,
      doctor_name, rx_token, rx_code, fee_bdt, payment_status, recorded_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const updateVisitFromRxStmt = db.prepare(`
    UPDATE patient_visits
    SET payment_status = ?, diagnosis = ?, fee_bdt = ?, title = ?,
        medicines_json = ?, advice = ?, follow_up_date = ?, notes = ?, doctor_name = ?
    WHERE rx_token = ?
  `);

  const updateVisitPaymentStatusStmt = db.prepare(`
    UPDATE patient_visits
    SET payment_status = ?
    WHERE rx_token = ?
  `);

  // Backfill ownership on pre-existing seeded patient rows if null
  db.exec(`
    UPDATE patients
    SET owner_user_id = 'usr-special-author', owner_name = 'Dr. Claire Dubois'
    WHERE id = 'pat-seed-farhana' AND (owner_user_id IS NULL OR owner_user_id = '');

    UPDATE patients
    SET owner_user_id = 'usr-admin', owner_name = 'Dr. Ananya Patel'
    WHERE id != 'pat-seed-farhana' AND (owner_user_id IS NULL OR owner_user_id = '');
  `);

  function generateMrn(): string {
    const row = countPatientsStmt.get() as { cnt: number };
    const seq = 1041 + Number(row.cnt) + Math.floor(Math.random() * 9);
    return `KM-PT-${seq}`;
  }

  function syncFromPrescription(
    rx: Prescription,
    options?: {
      patientId?: string;
      ownerUserId?: string;
      ownerName?: string;
      bloodGroup?: string;
      allergies?: string;
      chronicConditions?: string;
    }
  ): PatientWithStats {
    const cleanPhone = rx.patientWhatsapp ? normalizeBdPhone(rx.patientWhatsapp) : null;
    const ownerUserId =
      rx.doctorUserId?.trim() || options?.ownerUserId?.trim() || rx.doctor.userId?.trim() || null;
    const ownerName =
      options?.ownerName?.trim() || rx.doctor.name?.trim() || 'Clinician';
    let existing: PatientRow | undefined;

    if (options?.patientId) {
      const candidate = findByIdStmt.get(options.patientId) as unknown as PatientRow | undefined;
      if (candidate && (!ownerUserId || !candidate.owner_user_id || candidate.owner_user_id === ownerUserId)) {
        existing = candidate;
      }
    }
    if (!existing && cleanPhone) {
      existing = ownerUserId
        ? (findByPhoneOwnedStmt.get(cleanPhone, ownerUserId) as unknown as PatientRow | undefined)
        : (findByPhoneStmt.get(cleanPhone) as unknown as PatientRow | undefined);
    }
    if (!existing) {
      existing = ownerUserId
        ? (findByNameOwnedStmt.get(rx.patientName.trim(), ownerUserId) as unknown as PatientRow | undefined)
        : (findByNameStmt.get(rx.patientName.trim()) as unknown as PatientRow | undefined);
    }

    let patientId: string;
    if (!existing) {
      patientId = `pat-${crypto.randomUUID()}`;
      const mrn = generateMrn();
      insertPatientStmt.run(
        patientId,
        mrn,
        ownerUserId,
        ownerName,
        rx.patientName.trim(),
        rx.patientAge.trim() || 'Adult',
        rx.patientGender,
        cleanPhone,
        options?.bloodGroup?.trim() || 'Unknown',
        options?.allergies?.trim() || 'None known',
        options?.chronicConditions?.trim() || '',
        rx.createdAtIso,
        rx.createdAtIso,
        rx.createdAtIso
      );
    } else {
      patientId = existing.id;
      const latestAt =
        rx.createdAtIso > existing.last_visit_at ? rx.createdAtIso : existing.last_visit_at;
      updateLastVisitStmt.run(latestAt, new Date().toISOString(), patientId);
    }

    const existingVisit = findVisitByRxTokenStmt.get(rx.token) as unknown as VisitRow | undefined;
    const medSummary = rx.medicines
      .map((m) => `${m.brand} ${m.strength} (${m.schedule})`)
      .join(', ');
    const title = `Digital Rx ${rx.rxCode} (${rx.medicines.length} ${
      rx.medicines.length === 1 ? 'medicine' : 'medicines'
    })`;
    const medicinesJson = JSON.stringify(rx.medicines || []);
    const notesText = medSummary ? `Rx: ${medSummary}. ${rx.advice}`.trim() : rx.advice;

    if (existingVisit) {
      updateVisitFromRxStmt.run(
        rx.paymentStatus,
        rx.diagnosis,
        rx.feeBdt,
        title,
        medicinesJson,
        rx.advice || null,
        rx.followUpDate || null,
        notesText || null,
        rx.doctor.name,
        rx.token
      );
    } else {
      insertVisitStmt.run(
        `vis-${crypto.randomUUID()}`,
        patientId,
        'prescription',
        title,
        rx.diagnosis,
        notesText || null,
        null,
        medicinesJson,
        rx.advice || null,
        rx.followUpDate || null,
        rx.doctor.name,
        rx.token,
        rx.rxCode,
        rx.feeBdt,
        rx.paymentStatus,
        rx.createdAtIso
      );
    }

    const summary = getSummaryByIdStmt.get(patientId) as unknown as PatientSummaryRow;
    return rowToPatientWithStats(summary);
  }

  // Seed historical clinical records & link existing Rx records on first boot
  const countRow = countPatientsStmt.get() as { cnt: number };
  if (countRow.cnt === 0) {
    const now = Date.now();
    const daysAgo = (d: number) => new Date(now - d * 86400_000).toISOString();

    const seedProfiles: Array<{
      id: string;
      mrn: string;
      ownerUserId: string;
      ownerName: string;
      fullName: string;
      age: string;
      gender: PatientGender;
      phone?: string;
      bloodGroup: string;
      allergies: string;
      chronicConditions: string;
      lastVisitAt: string;
      priorVisits: Array<{
        visitType: PatientVisitType;
        title: string;
        diagnosis: string;
        notes: string;
        vitals?: string;
        doctorName: string;
        recordedAt: string;
      }>;
    }> = [
      {
        id: 'pat-seed-kamrul',
        mrn: 'KM-PT-1041',
        ownerUserId: 'usr-admin',
        ownerName: 'Dr. Ananya Patel',
        fullName: 'Kamrul Hasan',
        age: '52 yrs',
        gender: 'Male',
        phone: '01911667788',
        bloodGroup: 'B+',
        allergies: 'Penicillin',
        chronicConditions: 'Essential Hypertension, Type 2 Diabetes',
        lastVisitAt: daysAgo(1),
        priorVisits: [
          {
            visitType: 'lab_review',
            title: 'HbA1c & Lipid Profile Review',
            diagnosis: 'Type 2 Diabetes (Improving Glycemic Control)',
            notes: 'HbA1c reduced from 7.8% to 7.1%. Continue Metformin 500mg BD and low-salt DASH diet.',
            vitals: 'BP 132/84 mmHg · Fasting Glucose 6.4 mmol/L · Weight 74 kg',
            doctorName: 'Dr. Ananya Patel',
            recordedAt: daysAgo(32),
          },
          {
            visitType: 'consultation',
            title: 'Cardiology Follow-Up Consultation',
            diagnosis: 'Essential Hypertension (Stage 1)',
            notes: 'Initiated morning Amlodipine + Olmesartan combination. Home BP log advised twice weekly.',
            vitals: 'BP 146/92 mmHg · HR 78 bpm · SpO2 99%',
            doctorName: 'Dr. Ananya Patel',
            recordedAt: daysAgo(74),
          },
        ],
      },
      {
        id: 'pat-seed-tariqul',
        mrn: 'KM-PT-1042',
        ownerUserId: 'usr-admin',
        ownerName: 'Dr. Ananya Patel',
        fullName: 'Tariqul Islam',
        age: '34 yrs',
        gender: 'Male',
        phone: '01715889900',
        bloodGroup: 'O+',
        allergies: 'None known',
        chronicConditions: '',
        lastVisitAt: new Date(now - 2 * 3600_000).toISOString(),
        priorVisits: [
          {
            visitType: 'consultation',
            title: 'Baseline General Health Check',
            diagnosis: 'Routine Preventive Screening (Normal)',
            notes: 'CBC and liver function markers within reference limits. Advised hydration and ergonomic posture.',
            vitals: 'BP 118/76 mmHg · Temp 98.4°F · HR 72 bpm',
            doctorName: 'Dr. Ananya Patel',
            recordedAt: daysAgo(110),
          },
        ],
      },
      {
        id: 'pat-seed-nusrat',
        mrn: 'KM-PT-1043',
        ownerUserId: 'usr-admin',
        ownerName: 'Dr. Ananya Patel',
        fullName: 'Nusrat Jahan',
        age: '28 yrs',
        gender: 'Female',
        phone: '01819334455',
        bloodGroup: 'A+',
        allergies: 'NSAIDs (Gastric sensitivity)',
        chronicConditions: 'Recurrent GERD / Acid Reflux',
        lastVisitAt: new Date(now).toISOString(),
        priorVisits: [
          {
            visitType: 'follow_up',
            title: 'Dyspepsia & Meal Timing Counseling',
            diagnosis: 'Mild Antral Gastritis',
            notes: 'H. pylori stool antigen negative. Counseled on early dinner and elevating head of bed.',
            vitals: 'BP 112/72 mmHg · Temp 98.6°F · BMI 22.1',
            doctorName: 'Dr. Ananya Patel',
            recordedAt: daysAgo(45),
          },
        ],
      },
      {
        id: 'pat-seed-farhana',
        mrn: 'KM-PT-1044',
        ownerUserId: 'usr-special-author',
        ownerName: 'Dr. Claire Dubois',
        fullName: 'Farhana Akter',
        age: '31 yrs',
        gender: 'Female',
        bloodGroup: 'AB+',
        allergies: 'Dust mites, Cetirizine sensitivity noted mildly',
        chronicConditions: 'Seasonal Allergic Rhinitis',
        lastVisitAt: daysAgo(9),
        priorVisits: [
          {
            visitType: 'consultation',
            title: 'Allergy Trigger Assessment',
            diagnosis: 'Intermittent Allergic Rhinitis',
            notes: 'Recommended saline nasal irrigation and dust-proof pillow covers before monsoon season.',
            vitals: 'BP 116/74 mmHg · SpO2 99%',
            doctorName: 'Dr. Claire Dubois',
            recordedAt: daysAgo(90),
          },
        ],
      },
    ];

    for (const p of seedProfiles) {
      insertPatientStmt.run(
        p.id,
        p.mrn,
        p.ownerUserId,
        p.ownerName,
        p.fullName,
        p.age,
        p.gender,
        p.phone || null,
        p.bloodGroup,
        p.allergies,
        p.chronicConditions,
        p.lastVisitAt,
        daysAgo(120),
        p.lastVisitAt
      );

      for (const v of p.priorVisits) {
        insertVisitStmt.run(
          `vis-${crypto.randomUUID()}`,
          p.id,
          v.visitType,
          v.title,
          v.diagnosis,
          v.notes,
          v.vitals || null,
          null,
          null,
          null,
          v.doctorName,
          null,
          null,
          0,
          null,
          v.recordedAt
        );
      }
    }
  }

  // Always ensure existing Digital Rx records are synced & structured medicines backfilled
  for (const rx of initialPrescriptions) {
    syncFromPrescription(rx);
  }

  return {
    listPatients(scope?: PatientViewerScope): PatientWithStats[] {
      if (scope && !scope.isPrivileged) {
        const ownerKey = scope.viewerUserId || '__none__';
        const rows = listSummaryOwnedStmt.all(ownerKey) as unknown as PatientSummaryRow[];
        return rows.map(rowToPatientWithStats);
      }
      const rows = listSummaryStmt.all() as unknown as PatientSummaryRow[];
      return rows.map(rowToPatientWithStats);
    },

    getPatientDetail(id: string): PatientDetailPayload | null {
      const summaryRow = getSummaryByIdStmt.get(id) as unknown as PatientSummaryRow | undefined;
      if (!summaryRow) return null;
      const visitRows = listVisitsForPatientStmt.all(id) as unknown as VisitRow[];
      return {
        patient: rowToPatientWithStats(summaryRow),
        visits: visitRows.map(rowToVisit),
      };
    },

    getPatientDetailForScope(
      id: string,
      scope?: PatientViewerScope
    ):
      | { ok: true; detail: PatientDetailPayload }
      | { ok: false; status: number; error: string } {
      const summaryRow = getSummaryByIdStmt.get(id) as unknown as PatientSummaryRow | undefined;
      if (!summaryRow) {
        return { ok: false, status: 404, error: 'Patient chart not found.' };
      }
      if (!canScopeAccessPatient(summaryRow, scope)) {
        return {
          ok: false,
          status: 403,
          error: 'You can only view your own patient charts.',
        };
      }
      const visitRows = listVisitsForPatientStmt.all(id) as unknown as VisitRow[];
      return {
        ok: true,
        detail: {
          patient: rowToPatientWithStats(summaryRow),
          visits: visitRows.map(rowToVisit),
        },
      };
    },

    createPatient(
      input: {
        fullName: string;
        age: string;
        gender?: PatientGender;
        phone?: string;
        bloodGroup?: string;
        allergies?: string;
        chronicConditions?: string;
        initialDiagnosis?: string;
        initialNotes?: string;
        initialVitals?: string;
        doctorName?: string;
        ownerUserId?: string;
        ownerName?: string;
      },
      scope?: PatientViewerScope
    ): { ok: true; detail: PatientDetailPayload } | { ok: false; status?: number; error: string } {
      const fullName = String(input.fullName || '').trim();
      if (fullName.length < 2) {
        return { ok: false, status: 400, error: 'Patient full name is required.' };
      }
      const age = String(input.age || '').trim() || 'Adult';
      const gender: PatientGender =
        input.gender === 'Female' || input.gender === 'Other' ? input.gender : 'Male';
      const cleanPhone = input.phone?.trim() ? normalizeBdPhone(input.phone) : null;
      const bloodGroup = String(input.bloodGroup || 'Unknown').trim() || 'Unknown';
      const allergies = String(input.allergies || '').trim() || 'None known';
      const chronicConditions = String(input.chronicConditions || '').trim();
      const ownerUserId =
        input.ownerUserId?.trim() || scope?.viewerUserId?.trim() || null;
      const ownerName =
        input.ownerName?.trim() ||
        scope?.viewerName?.trim() ||
        input.doctorName?.trim() ||
        'Dr. Ananya Patel';

      const id = `pat-${crypto.randomUUID()}`;
      const mrn = generateMrn();
      const nowIso = new Date().toISOString();

      insertPatientStmt.run(
        id,
        mrn,
        ownerUserId,
        ownerName,
        fullName,
        age,
        gender,
        cleanPhone,
        bloodGroup,
        allergies,
        chronicConditions,
        nowIso,
        nowIso,
        nowIso
      );

      if (input.initialDiagnosis?.trim() || input.initialNotes?.trim() || input.initialVitals?.trim()) {
        insertVisitStmt.run(
          `vis-${crypto.randomUUID()}`,
          id,
          'consultation',
          'Initial Patient Intake & Consultation',
          input.initialDiagnosis?.trim() || null,
          input.initialNotes?.trim() || null,
          input.initialVitals?.trim() || null,
          null,
          null,
          null,
          String(input.doctorName || ownerName).trim(),
          null,
          null,
          0,
          null,
          nowIso
        );
      }

      const detail = this.getPatientDetail(id);
      if (!detail) return { ok: false, status: 500, error: 'Could not load created patient.' };
      return { ok: true, detail };
    },

    updatePatient(
      id: string,
      patch: {
        fullName?: string;
        age?: string;
        gender?: PatientGender;
        phone?: string;
        bloodGroup?: string;
        allergies?: string;
        chronicConditions?: string;
      },
      scope?: PatientViewerScope
    ): { ok: true; detail: PatientDetailPayload } | { ok: false; status?: number; error: string } {
      const existing = findByIdStmt.get(id) as unknown as PatientRow | undefined;
      if (!existing) {
        return { ok: false, status: 404, error: 'Patient record not found.' };
      }
      if (!canScopeAccessPatient(existing, scope)) {
        return {
          ok: false,
          status: 403,
          error: 'You can only update your own patient charts.',
        };
      }

      const fullName = String(patch.fullName ?? existing.full_name).trim() || existing.full_name;
      const age = String(patch.age ?? existing.age).trim() || existing.age;
      const gender: PatientGender =
        patch.gender === 'Male' || patch.gender === 'Female' || patch.gender === 'Other'
          ? patch.gender
          : existing.gender;
      const phone =
        patch.phone !== undefined
          ? patch.phone.trim()
            ? normalizeBdPhone(patch.phone)
            : null
          : existing.phone;
      const bloodGroup =
        String(patch.bloodGroup ?? existing.blood_group).trim() || existing.blood_group;
      const allergies = String(patch.allergies ?? existing.allergies).trim() || 'None known';
      const chronicConditions = String(
        patch.chronicConditions ?? existing.chronic_conditions
      ).trim();

      updatePatientProfileStmt.run(
        fullName,
        age,
        gender,
        phone,
        bloodGroup,
        allergies,
        chronicConditions,
        new Date().toISOString(),
        id
      );

      const detail = this.getPatientDetail(id)!;
      return { ok: true, detail };
    },

    addVisit(
      patientId: string,
      input: {
        visitType?: PatientVisitType;
        title: string;
        diagnosis?: string;
        notes?: string;
        vitals?: string;
        doctorName?: string;
      },
      scope?: PatientViewerScope
    ): { ok: true; detail: PatientDetailPayload } | { ok: false; status?: number; error: string } {
      const existing = findByIdStmt.get(patientId) as unknown as PatientRow | undefined;
      if (!existing) {
        return { ok: false, status: 404, error: 'Patient record not found.' };
      }
      if (!canScopeAccessPatient(existing, scope)) {
        return {
          ok: false,
          status: 403,
          error: 'You can only add visits to your own patient charts.',
        };
      }

      const title = String(input.title || '').trim();
      if (!title) {
        return { ok: false, status: 400, error: 'Visit title is required.' };
      }

      const visitType: PatientVisitType =
        input.visitType === 'follow_up' ||
        input.visitType === 'lab_review' ||
        input.visitType === 'prescription'
          ? input.visitType
          : 'consultation';

      const nowIso = new Date().toISOString();
      insertVisitStmt.run(
        `vis-${crypto.randomUUID()}`,
        patientId,
        visitType,
        title,
        input.diagnosis?.trim() || null,
        input.notes?.trim() || null,
        input.vitals?.trim() || null,
        null,
        null,
        null,
        String(input.doctorName || scope?.viewerName || 'Dr. Ananya Patel').trim(),
        null,
        null,
        0,
        null,
        nowIso
      );

      updateLastVisitStmt.run(nowIso, nowIso, patientId);
      const detail = this.getPatientDetail(patientId)!;
      return { ok: true, detail };
    },

    syncFromPrescription,

    updateVisitPaymentStatusByRxToken(rxToken: string, paymentStatus: string): void {
      updateVisitPaymentStatusStmt.run(paymentStatus, rxToken);
    },
  };
}

export const patientStore = createPatientStore(
  sqliteDb,
  rxStore.listStudioPrescriptions().prescriptions
);
