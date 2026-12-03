import assert from 'node:assert/strict';
import test from 'node:test';
import { createPatientStore } from './patientStore.ts';
import { createSqliteDatabase } from './sqliteDb.ts';

test('SQLite patientStore seeds directory, creates patients, and appends clinical visit history', () => {
  const db = createSqliteDatabase(':memory:');
  const store = createPatientStore(db, []);

  const initial = store.listPatients();
  assert.equal(initial.length, 4);

  const kamrul = initial.find((p) => p.fullName === 'Kamrul Hasan');
  assert.ok(kamrul);
  assert.equal(kamrul.visitCount, 2);

  const created = store.createPatient({
    fullName: 'Mahmudul Haque',
    age: '41 yrs',
    gender: 'Male',
    phone: '+8801711223344',
    bloodGroup: 'A+',
    allergies: 'Sulfa drugs',
    chronicConditions: 'Asthma',
    initialDiagnosis: 'Mild Persistent Asthma',
    initialVitals: 'SpO2 98% · Peak Flow 420 L/min',
    doctorName: 'Dr. Claire Dubois',
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  assert.equal(created.detail.patient.phone, '01711223344');
  assert.equal(created.detail.visits.length, 1);

  const updated = store.addVisit(created.detail.patient.id, {
    visitType: 'follow_up',
    title: 'Inhaler Technique Follow-up',
    diagnosis: 'Asthma (Well-Controlled)',
    notes: 'Spacer use reviewed; nocturnal cough resolved.',
    vitals: 'SpO2 99%',
    doctorName: 'Dr. Claire Dubois',
  });
  assert.equal(updated.ok, true);
  if (!updated.ok) return;

  assert.equal(updated.detail.patient.visitCount, 2);
  assert.equal(updated.detail.visits[0].title, 'Inhaler Technique Follow-up');

  const synced = store.syncFromPrescription({
    token: 'rx-test-tok',
    rxCode: 'KM-RX-9901',
    createdAtIso: new Date().toISOString(),
    expiresAtIso: new Date(Date.now() + 86400_000).toISOString(),
    archived: false,
    doctor: {
      slug: 'dr-claire-dubois',
      name: 'Dr. Claire Dubois',
      degrees: 'MBBS',
      specialty: 'Medicine',
      affiliation: 'Kumars MED',
      bmdcRegNo: 'A-12345',
      defaultFeeBdt: 500,
      bkashNumber: '01711000000',
      bkashAccountType: 'Personal',
    },
    patientName: 'Mahmudul Haque',
    patientAge: '41 yrs',
    patientGender: 'Male',
    patientWhatsapp: '01711223344',
    diagnosis: 'Asthma Follow-up',
    medicines: [
      {
        id: 'm1',
        brand: 'Montair',
        generic: 'Montelukast',
        strength: '10mg',
        form: 'Tablet',
        schedule: '0+0+1',
        timing: 'After Meal',
        duration: '14 days',
      },
    ],
    advice: 'Avoid cold drinks',
    followUpDate: 'After 14 days',
    feeBdt: 500,
    bkashNumber: '01711000000',
    bkashAccountType: 'Personal',
    paymentStatus: 'unpaid',
  });
  assert.equal(synced.rxCount, 1);
  assert.equal(synced.hasPendingPayment, false);

  store.updateVisitPaymentStatusByRxToken('rx-test-tok', 'pending_verification');
  const afterSubmit = store.getPatientDetail(created.detail.patient.id);
  assert.equal(afterSubmit?.patient.hasPendingPayment, true);
  assert.equal(afterSubmit?.visits[0].paymentStatus, 'pending_verification');
  assert.equal(afterSubmit?.visits[0].medicines?.[0]?.brand, 'Montair');
  assert.equal(afterSubmit?.visits[0].followUpDate, 'After 14 days');
});

test('SQLite patientStore enforces strict per-user ownership and allows Admin/Superadmin global access', () => {
  const db = createSqliteDatabase(':memory:');
  const store = createPatientStore(db, []);

  const authorScope = { viewerUserId: 'usr-author', viewerName: 'Hannah Brooks, MS', isPrivileged: false };
  const specialScope = { viewerUserId: 'usr-special-author', viewerName: 'Dr. Claire Dubois', isPrivileged: false };
  const adminScope = { viewerUserId: 'usr-admin', viewerName: 'Dr. Ananya Patel', isPrivileged: true };

  // Author creates a patient
  const authorPat = store.createPatient(
    {
      fullName: 'Author Private Patient',
      age: '30 yrs',
      gender: 'Female',
      phone: '01755667788',
      initialDiagnosis: 'Tension Headache',
    },
    authorScope
  );
  assert.equal(authorPat.ok, true);
  if (!authorPat.ok) return;

  // Senior Author creates a separate chart with the same phone number (isolated by owner)
  const specialPat = store.createPatient(
    {
      fullName: 'Senior Author Patient',
      age: '30 yrs',
      gender: 'Female',
      phone: '01755667788',
      initialDiagnosis: 'Allergic Rhinitis',
    },
    specialScope
  );
  assert.equal(specialPat.ok, true);
  if (!specialPat.ok) return;
  assert.notEqual(authorPat.detail.patient.id, specialPat.detail.patient.id);

  // Author sees only their own patient, not Senior Author's seeded or created patients
  const authorList = store.listPatients(authorScope);
  assert.deepEqual(authorList.map((p) => p.id), [authorPat.detail.patient.id]);

  // Cross-user read/update/visit denied with 403
  const crossView = store.getPatientDetailForScope(specialPat.detail.patient.id, authorScope);
  assert.equal(crossView.ok, false);
  if (!crossView.ok) assert.equal(crossView.status, 403);

  const crossUpdate = store.updatePatient(
    specialPat.detail.patient.id,
    { age: '31 yrs' },
    authorScope
  );
  assert.equal(crossUpdate.ok, false);
  if (!crossUpdate.ok) assert.equal(crossUpdate.status, 403);

  const crossVisit = store.addVisit(
    specialPat.detail.patient.id,
    { title: 'Unauthorized note' },
    authorScope
  );
  assert.equal(crossVisit.ok, false);
  if (!crossVisit.ok) assert.equal(crossVisit.status, 403);

  // Privileged Admin sees every user's patient charts and can inspect/edit them
  const adminList = store.listPatients(adminScope);
  assert.ok(adminList.some((p) => p.id === authorPat.detail.patient.id));
  assert.ok(adminList.some((p) => p.id === specialPat.detail.patient.id));
  assert.equal(store.getPatientDetailForScope(authorPat.detail.patient.id, adminScope).ok, true);
});
