import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRxQrCardMetadata } from './rxQrCard';
import { DEFAULT_DOCTOR_RX_PROFILE } from './rxLogic';

test('buildRxQrCardMetadata identifies unpaid bKash payment QR vs free QR vs confirmed QR', () => {
  const unpaidMeta = buildRxQrCardMetadata(
    {
      token: 'tok-paid',
      rxCode: 'KM-RX-26042',
      patientName: 'Nusrat Jahan',
      patientAge: '32 yrs',
      patientGender: 'Female',
      feeBdt: 500,
      isFree: false,
      bkashNumber: '01711223344',
      bkashAccountType: 'Personal',
      paymentStatus: 'unpaid',
      hideDoctorName: false,
      doctor: DEFAULT_DOCTOR_RX_PROFILE,
    },
    'https://kumarsmed.com'
  );

  assert.equal(unpaidMeta.qrKindBadge, 'bKash UNLOCK QR');
  assert.equal(unpaidMeta.qrKindTone, 'payment');
  assert.ok(unpaidMeta.qrKindLabel.includes('FEE ৳500'));
  assert.ok(unpaidMeta.paymentLabel.includes('01711223344'));
  assert.ok(unpaidMeta.prescriberLabel.includes('Dr. Ananya Patel'));

  const freeMeta = buildRxQrCardMetadata(
    {
      token: 'tok-free',
      rxCode: 'KM-RX-26043',
      patientName: 'Tariqul Islam',
      patientAge: '28 yrs',
      patientGender: 'Male',
      feeBdt: 0,
      isFree: true,
      bkashNumber: '01711223344',
      bkashAccountType: 'Personal',
      paymentStatus: 'confirmed',
      hideDoctorName: false,
      doctor: DEFAULT_DOCTOR_RX_PROFILE,
    },
    'https://kumarsmed.com/'
  );

  assert.equal(freeMeta.qrKindBadge, 'FREE PRESCRIPTION QR');
  assert.equal(freeMeta.qrKindTone, 'free');
  assert.ok(freeMeta.qrKindLabel.includes('INSTANT UNLOCK'));
  assert.equal(freeMeta.scanUrl, 'https://kumarsmed.com/rx/tok-free');

  const confirmedMeta = buildRxQrCardMetadata(
    {
      token: 'tok-conf',
      rxCode: 'KM-RX-26044',
      patientName: 'Karim Uddin',
      patientAge: '45 yrs',
      patientGender: 'Male',
      feeBdt: 500,
      isFree: false,
      bkashNumber: '01711223344',
      bkashAccountType: 'Personal',
      paymentStatus: 'confirmed',
      autoUnlocked: true,
      hideDoctorName: false,
      doctor: DEFAULT_DOCTOR_RX_PROFILE,
    },
    'https://kumarsmed.com'
  );
  assert.equal(confirmedMeta.qrKindBadge, 'VERIFIED RX QR');
  assert.equal(confirmedMeta.qrKindTone, 'confirmed');
  assert.ok(confirmedMeta.qrKindLabel.includes('AUTO-UNLOCKED'));
});

test('buildRxQrCardMetadata hides personal doctor name when hideDoctorName is enabled', () => {
  const hiddenMeta = buildRxQrCardMetadata(
    {
      token: 'tok-hidden',
      rxCode: 'KM-RX-26099',
      patientName: 'Sadia Afrin',
      patientAge: '25 yrs',
      patientGender: 'Female',
      feeBdt: 500,
      isFree: false,
      bkashNumber: '01711223344',
      bkashAccountType: 'Personal',
      paymentStatus: 'unpaid',
      hideDoctorName: true,
      doctor: DEFAULT_DOCTOR_RX_PROFILE,
    },
    'https://kumarsmed.com'
  );

  assert.equal(hiddenMeta.prescriberLabel, 'Prescriber: Verified Clinic Physician');
  assert.equal(hiddenMeta.prescriberLabel.includes('Ananya'), false);
  assert.equal(hiddenMeta.shareText.includes('Ananya'), false);
});
