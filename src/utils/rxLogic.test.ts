import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppShareUrl,
  computeAutoUnlockAtIso,
  extractBkashTrxId,
  filterMedicineDictionary,
  formatCountdownRemaining,
  getPollingIntervalMs,
  isAutoUnlockDue,
  isUnpaidPrescriptionExpired,
  isValidBdPhone,
  mergeSavedMedicines,
  normalizeBdPhone,
} from './rxLogic';

test('extractBkashTrxId extracts 10-char TrxID from full bKash confirmation SMS', () => {
  const sms =
    'You have received Tk 500.00 from 01712345678. Ref: Consultation. Fee Tk 0.00. Balance Tk 12,450.00. TrxID B9K4X2M8P1 at 02/12/2026 14:22';
  assert.equal(extractBkashTrxId(sms), 'B9K4X2M8P1');
});

test('extractBkashTrxId normalizes lowercase and spaces in direct TrxID input', () => {
  assert.equal(extractBkashTrxId('  b9k4 x2m8 p1  '), 'B9K4X2M8P1');
  assert.equal(extractBkashTrxId('TrxID: c4m9p7k2q8'), 'C4M9P7K2Q8');
});

test('extractBkashTrxId returns null when no valid 10-char TrxID exists', () => {
  assert.equal(extractBkashTrxId(''), null);
  assert.equal(extractBkashTrxId('ABC123'), null);
  assert.equal(extractBkashTrxId('Paid 500 taka via bKash'), null);
});

test('normalizeBdPhone and isValidBdPhone handle +880, 880, and local formats', () => {
  assert.equal(normalizeBdPhone('+880 1711-223344'), '01711223344');
  assert.equal(normalizeBdPhone('8801819001122'), '01819001122');
  assert.equal(isValidBdPhone('+8801711223344'), true);
  assert.equal(isValidBdPhone('01912345678'), true);
  assert.equal(isValidBdPhone('01112345678'), false);
  assert.equal(isValidBdPhone('12345'), false);
});

test('getPollingIntervalMs uses 5s for first 3 minutes and 15s backoff thereafter', () => {
  assert.equal(getPollingIntervalMs(0), 5000);
  assert.equal(getPollingIntervalMs(179_999), 5000);
  assert.equal(getPollingIntervalMs(180_000), 15000);
  assert.equal(getPollingIntervalMs(600_000), 15000);
});

test('isUnpaidPrescriptionExpired archives unpaid links older than 7 days but never confirmed ones', () => {
  const now = new Date('2026-12-10T12:00:00Z').getTime();
  assert.equal(
    isUnpaidPrescriptionExpired(
      { paymentStatus: 'unpaid', createdAtIso: '2026-12-01T12:00:00Z' },
      now
    ),
    true
  );
  assert.equal(
    isUnpaidPrescriptionExpired(
      { paymentStatus: 'unpaid', createdAtIso: '2026-12-06T12:00:00Z' },
      now
    ),
    false
  );
  assert.equal(
    isUnpaidPrescriptionExpired(
      { paymentStatus: 'confirmed', createdAtIso: '2026-10-01T12:00:00Z' },
      now
    ),
    false
  );
});

test('filterMedicineDictionary returns Napa 500mg first when searching Napa', () => {
  const results = filterMedicineDictionary('Napa');
  assert.ok(results.length >= 3);
  assert.equal(results[0].brand, 'Napa');
  assert.equal(results[0].strength, '500mg');
});

test('mergeSavedMedicines persists custom medicines and surfaces them first in autocomplete', () => {
  const saved = mergeSavedMedicines([], [
    {
      brand: 'Zentamax',
      generic: 'Cefuroxime',
      strength: '500mg',
      form: 'Tablet',
      schedule: '1+0+1',
      timing: 'খাবারের পর / After Meal',
      duration: '7 Days',
    },
  ]);

  assert.equal(saved.length, 1);
  assert.equal(saved[0].brand, 'Zentamax');

  // Re-prescribing with updated duration keeps latest dose & avoids duplicate
  const updated = mergeSavedMedicines(saved, [
    {
      brand: 'zentamax',
      generic: 'Cefuroxime',
      strength: '500mg',
      form: 'Tablet',
      schedule: '1+0+1',
      timing: 'খাবারের পর / After Meal',
      duration: '10 Days',
    },
  ]);
  assert.equal(updated.length, 1);
  assert.equal(updated[0].defaultDuration, '10 Days');

  const matches = filterMedicineDictionary('Zenta', 6, updated);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].isSaved, true);
  assert.equal(matches[0].defaultDuration, '10 Days');
});

test('buildWhatsAppShareUrl encodes recipient 88 prefix and bilingual fee message', () => {
  const url = buildWhatsAppShareUrl({
    whatsappPhone: '01711223344',
    patientName: 'Tariqul Islam',
    doctorName: 'Dr. Ananya Patel',
    feeBdt: 500,
    bkashNumber: '01711223344',
    unlockUrl: 'https://kumarsmed.com/rx/abc123',
  });
  assert.ok(url.startsWith('https://wa.me/8801711223344?text='));
  assert.ok(decodeURIComponent(url).includes('৳500'));
  assert.ok(decodeURIComponent(url).includes('https://kumarsmed.com/rx/abc123'));
});

test('isAutoUnlockDue triggers only when pending_verification, enabled, and 1 hour has elapsed', () => {
  const submittedAt = new Date('2026-12-03T10:00:00Z');
  const autoUnlockAtIso = computeAutoUnlockAtIso(submittedAt.getTime());

  assert.equal(
    isAutoUnlockDue(
      {
        paymentStatus: 'pending_verification',
        autoUnlockAfterOneHour: true,
        autoUnlockAtIso,
      },
      submittedAt.getTime() + 59 * 60_000
    ),
    false
  );

  assert.equal(
    isAutoUnlockDue(
      {
        paymentStatus: 'pending_verification',
        autoUnlockAfterOneHour: true,
        autoUnlockAtIso,
      },
      submittedAt.getTime() + 60 * 60_000
    ),
    true
  );

  assert.equal(
    isAutoUnlockDue(
      {
        paymentStatus: 'pending_verification',
        autoUnlockAfterOneHour: false,
        autoUnlockAtIso,
      },
      submittedAt.getTime() + 120 * 60_000
    ),
    false
  );
});

test('formatCountdownRemaining formats remaining minutes and seconds cleanly', () => {
  const now = new Date('2026-12-03T10:00:00Z').getTime();
  const target = new Date(now + 125_000).toISOString();
  assert.equal(formatCountdownRemaining(target, now), '02m 05s');
  assert.equal(formatCountdownRemaining(target, now + 200_000), '00m 00s');
});
