import test from 'node:test';
import assert from 'node:assert/strict';
import { rxStore } from './rxStore.ts';

test('Zero-Leak public serializer withholds medicines and diagnosis while unpaid', () => {
  const unpaid = rxStore.getPublicPrescription('demo-unpaid-rx');
  assert.ok(unpaid);
  assert.equal(unpaid.paymentStatus, 'unpaid');
  assert.equal(unpaid.medicines, undefined);
  assert.equal(unpaid.diagnosis, undefined);
  assert.equal(unpaid.advice, undefined);
});

test('Zero-Leak public serializer includes full prescription once confirmed', () => {
  const confirmed = rxStore.getPublicPrescription('demo-unlocked-rx');
  assert.ok(confirmed);
  assert.equal(confirmed.paymentStatus, 'confirmed');
  assert.ok(Array.isArray(confirmed.medicines) && confirmed.medicines.length > 0);
  assert.ok(typeof confirmed.diagnosis === 'string' && confirmed.diagnosis.length > 0);
});

test('Duplicate TrxID Guard rejects a TrxID already used on another prescription', () => {
  const res = rxStore.submitPatientPayment('demo-unpaid-rx', {
    senderPhone: '01711223344',
    rawTrxInput: 'TrxID B9K4X2M8P1', // already used on demo-pending-rx
  });
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.status, 409);
  }
});

test('hideDoctorName redacts personal doctor name and portrait on public preview', () => {
  const created = rxStore.createPrescription({
    patientName: 'Privacy Check Patient',
    patientAge: '40 yrs',
    patientGender: 'Female',
    diagnosis: 'Migraine',
    medicines: [
      {
        id: 'med-priv-1',
        brand: 'Napa',
        strength: '500mg',
        form: 'Tablet',
        schedule: '1+0+1',
        timing: 'After Meal',
        duration: '5 Days',
      },
    ],
    advice: 'Rest in a dark room',
    followUpDate: 'After 7 days',
    feeBdt: 500,
    hideDoctorName: true,
    doctorEmail: 'dr.privacy@kumarsmed.com',
    doctorOverride: {
      name: 'Dr. Secret Auth Name',
    },
  });

  assert.equal(created.ok, true);
  if (!created.ok) return;

  assert.equal(created.prescription.doctor.name, 'Dr. Secret Auth Name');
  assert.equal(created.prescription.hideDoctorName, true);

  const publicPreview = rxStore.getPublicPrescription(created.prescription.token);
  assert.ok(publicPreview);
  assert.equal(publicPreview.hideDoctorName, true);
  assert.equal(publicPreview.doctor.name, 'Verified Clinic Physician');
  assert.equal(publicPreview.doctor.portraitUrl, undefined);
});

test('Doctor can edit prescription before confirmation and cannot edit after confirmation', () => {
  const created = rxStore.createPrescription({
    patientName: 'Editable Patient',
    patientAge: '29 yrs',
    patientGender: 'Male',
    diagnosis: 'Initial Fever',
    medicines: [
      {
        id: 'med-edit-1',
        brand: 'Napa',
        strength: '500mg',
        form: 'Tablet',
        schedule: '1+0+1',
        timing: 'After Meal',
        duration: '5 Days',
      },
    ],
    advice: 'Hydrate well',
    followUpDate: 'After 5 days',
    feeBdt: 400,
    doctorOverride: {
      name: 'Dr. Auth User',
    },
  });

  assert.equal(created.ok, true);
  if (!created.ok) return;

  const updated = rxStore.updatePrescription(
    created.prescription.token,
    {
      diagnosis: 'Updated Viral Fever',
      feeBdt: 600,
      hideDoctorName: true,
    },
    'Dr. Auth User'
  );
  assert.equal(updated.ok, true);
  if (!updated.ok) return;
  assert.equal(updated.prescription.diagnosis, 'Updated Viral Fever');
  assert.equal(updated.prescription.feeBdt, 600);
  assert.equal(updated.prescription.hideDoctorName, true);

  // Confirm via email action token
  const actionToken = updated.prescription.emailActionToken || '';
  assert.ok(actionToken.length >= 16);

  const badEmailConfirm = rxStore.confirmByEmailAction(updated.prescription.token, 'wrong-code');
  assert.equal(badEmailConfirm.ok, false);
  if (!badEmailConfirm.ok) {
    assert.equal(badEmailConfirm.status, 403);
  }

  const goodEmailConfirm = rxStore.confirmByEmailAction(updated.prescription.token, actionToken);
  assert.equal(goodEmailConfirm.ok, true);
  if (!goodEmailConfirm.ok) return;
  assert.equal(goodEmailConfirm.prescription.paymentStatus, 'confirmed');

  const editAfterConfirm = rxStore.updatePrescription(
    updated.prescription.token,
    { diagnosis: 'Should Fail' },
    'Dr. Auth User'
  );
  assert.equal(editAfterConfirm.ok, false);
  if (!editAfterConfirm.ok) {
    assert.equal(editAfterConfirm.status, 409);
  }
});

test('Doctor can send a free prescription, revert a paid prescription to unpaid, or waive a paid link to free', () => {
  const freeCreated = rxStore.createPrescription({
    patientName: 'Free Followup Patient',
    patientAge: '25 yrs',
    patientGender: 'Female',
    diagnosis: 'Follow-up Check',
    medicines: [
      {
        id: 'med-free-1',
        brand: 'Napa',
        strength: '500mg',
        form: 'Tablet',
        schedule: '1+0+1',
        timing: 'After Meal',
        duration: '3 Days',
      },
    ],
    advice: 'Rest well',
    followUpDate: 'As needed',
    feeBdt: 500,
    isFree: true,
  });

  assert.equal(freeCreated.ok, true);
  if (!freeCreated.ok) return;
  assert.equal(freeCreated.prescription.isFree, true);
  assert.equal(freeCreated.prescription.feeBdt, 0);
  assert.equal(freeCreated.prescription.paymentStatus, 'confirmed');

  // Doctor can revert a confirmed/free prescription back to unpaid (e.g. if sent/confirmed by mistake)
  const reverted = rxStore.markPrescriptionUnpaid(freeCreated.prescription.token, {
    feeBdt: 450,
    actorName: 'Dr. Ananya Patel',
  });
  assert.equal(reverted.ok, true);
  if (!reverted.ok) return;
  assert.equal(reverted.prescription.paymentStatus, 'unpaid');
  assert.equal(reverted.prescription.isFree, false);
  assert.equal(reverted.prescription.feeBdt, 450);

  const publicUnpaid = rxStore.getPublicPrescription(freeCreated.prescription.token);
  assert.ok(publicUnpaid);
  assert.equal(publicUnpaid.paymentStatus, 'unpaid');
  assert.equal(publicUnpaid.medicines, undefined);

  // Doctor can also convert a paid link back to free anytime
  const waived = rxStore.makePrescriptionFree(freeCreated.prescription.token, 'Dr. Ananya Patel');
  assert.equal(waived.ok, true);
  if (!waived.ok) return;
  assert.equal(waived.prescription.paymentStatus, 'confirmed');
  assert.equal(waived.prescription.isFree, true);
  assert.equal(waived.prescription.feeBdt, 0);
});

test('1-hour auto-unlock unlocks pending payment after 1 hour when ON and stays pending when OFF', () => {
  const created = rxStore.createPrescription({
    patientName: 'Auto Unlock Patient',
    patientAge: '36 yrs',
    patientGender: 'Male',
    diagnosis: 'Gastritis',
    medicines: [
      {
        id: 'med-auto-1',
        brand: 'Seclo',
        strength: '20mg',
        form: 'Capsule',
        schedule: '1+0+1',
        timing: 'Before Meal',
        duration: '14 Days',
      },
    ],
    advice: 'Before breakfast and dinner',
    followUpDate: 'After 14 days',
    feeBdt: 500,
    autoUnlockAfterOneHour: true,
  });

  assert.equal(created.ok, true);
  if (!created.ok) return;

  const uniqueTrx = `T${Date.now().toString().slice(-9)}`;
  const submitted = rxStore.submitPatientPayment(created.prescription.token, {
    senderPhone: '01712345678',
    rawTrxInput: uniqueTrx,
  });
  assert.equal(submitted.ok, true);
  if (!submitted.ok) return;
  assert.equal(submitted.preview.paymentStatus, 'pending_verification');
  assert.equal(submitted.preview.autoUnlockAfterOneHour, true);
  assert.ok(submitted.preview.autoUnlockAtIso);

  // Turning OFF disables auto-unlock even after >1 hour passes
  const turnedOff = rxStore.setAutoUnlockOption(created.prescription.token, false, 'Dr. Test');
  assert.equal(turnedOff.ok, true);
  if (!turnedOff.ok) return;
  assert.equal(turnedOff.prescription.autoUnlockAfterOneHour, false);
  assert.equal(turnedOff.prescription.autoUnlockAtIso, undefined);

  const twoHoursLaterMs = Date.now() + 2 * 60 * 60 * 1000;
  const unlockedWhileOff = rxStore.sweepAutoUnlockPending(twoHoursLaterMs);
  assert.equal(
    unlockedWhileOff.some((p) => p.token === created.prescription.token),
    false
  );

  // Turning ON sets the 1-hour timer and unlocks automatically once 1 hour has elapsed
  const turnedOn = rxStore.setAutoUnlockOption(created.prescription.token, true, 'Dr. Test');
  assert.equal(turnedOn.ok, true);
  if (!turnedOn.ok) return;
  assert.equal(turnedOn.prescription.autoUnlockAfterOneHour, true);
  assert.ok(turnedOn.prescription.autoUnlockAtIso);

  const unlockedAfterOneHour = rxStore.sweepAutoUnlockPending(twoHoursLaterMs);
  assert.equal(
    unlockedAfterOneHour.some((p) => p.token === created.prescription.token),
    true
  );

  const checkRx = rxStore.getPublicPrescription(created.prescription.token);
  assert.ok(checkRx);
  assert.equal(checkRx.paymentStatus, 'confirmed');
  assert.equal(checkRx.autoUnlocked, true);
});

test('rxStore enforces per-user Rx, audit log, and custom template isolation except for Admin/Superadmin', () => {
  const authorScope = { viewerUserId: 'usr-author', viewerName: 'Hannah Brooks, MS', isPrivileged: false };
  const specialScope = { viewerUserId: 'usr-special-author', viewerName: 'Dr. Claire Dubois', isPrivileged: false };
  const adminScope = { viewerUserId: 'usr-admin', viewerName: 'Dr. Ananya Patel', isPrivileged: true };

  const authorRx = rxStore.createPrescription({
    patientName: 'Author Rx Patient',
    patientAge: '26 yrs',
    patientGender: 'Male',
    diagnosis: 'Acute Rhinitis',
    medicines: [
      {
        id: 'med-iso-1',
        brand: 'Napa',
        strength: '500mg',
        form: 'Tablet',
        schedule: '1+0+1',
        timing: 'After Meal',
        duration: '3 Days',
      },
    ],
    advice: 'Rest',
    followUpDate: 'After 3 days',
    feeBdt: 300,
    doctorUserId: 'usr-author',
    doctorOverride: { name: 'Hannah Brooks, MS' },
  });
  assert.equal(authorRx.ok, true);
  if (!authorRx.ok) return;

  const tpl = rxStore.saveTemplate({
    name: 'Author Private Template',
    category: 'Custom',
    diagnosis: 'Acute Rhinitis',
    advice: 'Hydrate',
    medicines: [{ brand: 'Napa', strength: '500mg', form: 'Tablet', schedule: '1+0+1', timing: 'After Meal', duration: '3 Days' }],
    ownerUserId: 'usr-author',
  });
  assert.equal(tpl.ownerUserId, 'usr-author');

  const authorVisible = rxStore.listStudioPrescriptions(authorScope);
  assert.ok(authorVisible.prescriptions.some((p) => p.token === authorRx.prescription.token));
  assert.equal(authorVisible.prescriptions.some((p) => p.token === 'demo-pending-rx'), false);
  assert.ok(authorVisible.templates.some((t) => t.id === tpl.id));

  const specialVisible = rxStore.listStudioPrescriptions(specialScope);
  assert.equal(specialVisible.prescriptions.some((p) => p.token === authorRx.prescription.token), false);
  assert.equal(specialVisible.templates.some((t) => t.id === tpl.id), false);
  assert.ok(specialVisible.prescriptions.some((p) => p.token === 'demo-expired-rx'));

  // Cross-user mutation rejected with 403
  const crossEdit = rxStore.updatePrescription(
    authorRx.prescription.token,
    { diagnosis: 'Tampered' },
    'Dr. Claire Dubois',
    specialScope
  );
  assert.equal(crossEdit.ok, false);
  if (!crossEdit.ok) assert.equal(crossEdit.status, 403);

  const crossVerify = rxStore.verifyPrescriptionPayment(
    authorRx.prescription.token,
    'Dr. Claire Dubois',
    specialScope
  );
  assert.equal(crossVerify.ok, false);
  if (!crossVerify.ok) assert.equal(crossVerify.status, 403);

  // Admin can view and manage all users' Rx
  const adminVisible = rxStore.listStudioPrescriptions(adminScope);
  assert.ok(adminVisible.prescriptions.some((p) => p.token === authorRx.prescription.token));
  assert.ok(adminVisible.prescriptions.some((p) => p.token === 'demo-pending-rx'));
  assert.ok(adminVisible.prescriptions.some((p) => p.token === 'demo-expired-rx'));
});

test('rxStore auto-saves prescribed medicines and applies global 1-hour auto-unlock default for everyone', () => {
  const previousDefault = rxStore.getGlobalAutoUnlockDefault();
  try {
    const uniqueBrand = `KumaCillin${Date.now().toString().slice(-4)}`;
    rxStore.updateGlobalAutoUnlockDefault(true);

    assert.equal(rxStore.getDoctorRxProfile('usr-author').autoUnlockAfterOneHour, true);
    assert.equal(rxStore.getDoctorRxProfile('usr-special-author').autoUnlockAfterOneHour, true);

    const created = rxStore.createPrescription({
      patientName: 'Medicine Memory Patient',
      patientAge: '40 yrs',
      patientGender: 'Female',
      diagnosis: 'Respiratory Infection',
      medicines: [
        {
          id: 'med-save-1',
          brand: uniqueBrand,
          generic: 'Amoxicillin + Clavulanic Acid',
          strength: '625mg',
          form: 'Tablet',
          schedule: '1+0+1',
          timing: 'খাবারের পর / After Meal',
          duration: '7 Days',
        },
      ],
      advice: 'Complete full antibiotic course.',
      followUpDate: 'After 7 days',
      feeBdt: 500,
      doctorUserId: 'usr-special-author',
    });

    assert.equal(created.ok, true);
    if (!created.ok) return;
    assert.equal(created.prescription.autoUnlockAfterOneHour, true);

    const studioData = rxStore.listStudioPrescriptions({
      viewerUserId: 'usr-author',
      viewerName: 'Hannah Brooks, MS',
      isPrivileged: false,
    });
    assert.equal(studioData.globalAutoUnlockAfterOneHour, true);
    assert.ok(
      studioData.savedMedicines.some(
        (m) => m.brand === uniqueBrand && m.strength === '625mg' && m.defaultDuration === '7 Days'
      )
    );
  } finally {
    rxStore.updateGlobalAutoUnlockDefault(previousDefault);
  }
});
