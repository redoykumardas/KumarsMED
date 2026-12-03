import assert from 'node:assert/strict';
import test from 'node:test';
import type { PatientVisitEntry, PatientWithStats } from '../types/patient.ts';
import {
  buildPrefilledRxUrl,
  computePatientDirectoryStats,
  extractPatientMedicationHistory,
  filterPatients,
  findExactPatientByName,
  hasKnownAllergy,
  suggestMatchingPatients,
} from './patientLogic.ts';

const SAMPLE_PATIENTS: PatientWithStats[] = [
  {
    id: 'pat-1',
    mrn: 'KM-PT-1041',
    fullName: 'Kamrul Hasan',
    age: '52 yrs',
    gender: 'Male',
    phone: '01911667788',
    bloodGroup: 'B+',
    allergies: 'Penicillin',
    chronicConditions: 'Essential Hypertension, Type 2 Diabetes',
    lastVisitAt: '2026-12-01T10:00:00Z',
    createdAt: '2026-10-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    visitCount: 3,
    rxCount: 2,
    latestDiagnosis: 'Essential Hypertension',
    hasPendingPayment: false,
  },
  {
    id: 'pat-2',
    mrn: 'KM-PT-1042',
    fullName: 'Tariqul Islam',
    age: '34 yrs',
    gender: 'Male',
    phone: '01715889900',
    bloodGroup: 'O+',
    allergies: 'None known',
    chronicConditions: '',
    lastVisitAt: '2026-12-02T10:00:00Z',
    createdAt: '2026-11-15T10:00:00Z',
    updatedAt: '2026-12-02T10:00:00Z',
    visitCount: 2,
    rxCount: 1,
    latestDiagnosis: 'Acute Viral Febrile Illness',
    hasPendingPayment: true,
  },
];

test('hasKnownAllergy accurately distinguishes real allergies from None known', () => {
  assert.equal(hasKnownAllergy('Penicillin'), true);
  assert.equal(hasKnownAllergy('None known'), false);
  assert.equal(hasKnownAllergy(''), false);
});

test('filterPatients filters by search query and category cleanly', () => {
  assert.equal(filterPatients(SAMPLE_PATIENTS, 'KM-PT-1041', 'all').length, 1);
  assert.equal(filterPatients(SAMPLE_PATIENTS, '', 'chronic').length, 1);
  assert.equal(filterPatients(SAMPLE_PATIENTS, '', 'allergy').length, 1);
  assert.equal(filterPatients(SAMPLE_PATIENTS, '', 'pending_rx').length, 1);
});

test('computePatientDirectoryStats summarizes directory KPIs accurately', () => {
  const stats = computePatientDirectoryStats(SAMPLE_PATIENTS);
  assert.deepEqual(stats, {
    totalPatients: 2,
    totalVisits: 5,
    chronicCount: 1,
    allergyAlertCount: 1,
  });
});

test('buildPrefilledRxUrl generates URL with encoded patient demographics and patientId', () => {
  const url = buildPrefilledRxUrl(SAMPLE_PATIENTS[0]);
  assert.equal(
    url,
    '/studio/prescriptions?new=1&patientName=Kamrul+Hasan&patientAge=52+yrs&patientGender=Male&patientId=pat-1&patientWhatsapp=01911667788'
  );
});

test('suggestMatchingPatients and findExactPatientByName rank and match accurately', () => {
  const byName = suggestMatchingPatients(SAMPLE_PATIENTS, 'kam');
  assert.equal(byName.length, 1);
  assert.equal(byName[0].id, 'pat-1');

  const byPhone = suggestMatchingPatients(SAMPLE_PATIENTS, '01715');
  assert.equal(byPhone.length, 1);
  assert.equal(byPhone[0].id, 'pat-2');

  const exact = findExactPatientByName(SAMPLE_PATIENTS, '  kamrul hasan ');
  assert.equal(exact?.id, 'pat-1');
  assert.equal(findExactPatientByName(SAMPLE_PATIENTS, 'New Person'), undefined);
});

test('extractPatientMedicationHistory returns structured old medicines across visits', () => {
  const visits: PatientVisitEntry[] = [
    {
      id: 'v1',
      patientId: 'pat-1',
      visitType: 'prescription',
      title: 'Digital Rx KM-RX-26039',
      diagnosis: 'Essential Hypertension',
      doctorName: 'Dr. Ananya Patel',
      rxCode: 'KM-RX-26039',
      feeBdt: 500,
      recordedAt: '2026-12-01T10:00:00Z',
      medicines: [
        {
          id: 'm1',
          brand: 'Amlovas',
          generic: 'Amlodipine',
          strength: '5mg',
          form: 'Tablet',
          schedule: '1+0+0',
          timing: 'After Meal',
          duration: '1 Month',
        },
      ],
    },
  ];
  const history = extractPatientMedicationHistory(visits);
  assert.equal(history.length, 1);
  assert.equal(history[0].brand, 'Amlovas');
  assert.equal(history[0].rxCode, 'KM-RX-26039');
});
