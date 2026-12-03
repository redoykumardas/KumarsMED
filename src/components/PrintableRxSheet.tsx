import React from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import type { PrescriptionPublicPreview } from '../types/rx';
import { BrandMarkIcon } from './BrandLogo';
import { QrCodeSvg } from './QrCodeSvg';

export function PrintableRxSheet({
  rx,
  verifyBaseUrl,
}: {
  rx: PrescriptionPublicPreview;
  verifyBaseUrl: string;
}) {
  const verifyUrl = `${verifyBaseUrl}/rx/${rx.token}`;
  const hideDoctor = Boolean(rx.hideDoctorName);
  const letterheadDoctorName = hideDoctor ? 'Kumars MED Medical Board' : rx.doctor.name;
  const letterheadDegrees = hideDoctor
    ? 'Verified Clinic Physician (Prescriber Name Hidden)'
    : rx.doctor.degrees;
  const letterheadBmdc = hideDoctor ? 'BMDC-VERIFIED' : rx.doctor.bmdcRegNo;
  const signatureName = hideDoctor ? 'Authorized Clinic Physician' : rx.doctor.name;
  const isFreeRx = Boolean(rx.isFree || rx.feeBdt === 0);
  const feeStatusLabel =
    isFreeRx
      ? 'Free Consultation'
      : rx.paymentStatus === 'confirmed'
        ? rx.autoUnlocked
          ? 'Auto-Unlocked (1h)'
          : 'Paid'
        : rx.paymentStatus === 'pending_verification'
          ? 'Pending Check'
          : rx.paymentStatus === 'rejected'
            ? 'Retry Payment'
            : 'Unpaid Preview';
  const issuedDate = new Date(rx.createdAtIso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const confirmedDate = rx.confirmedAtIso
    ? new Date(rx.confirmedAtIso).toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : issuedDate;

  return (
    <article
      data-testid="printable-rx-sheet"
      className="rx-print-sheet bg-white border border-stone-200 rounded-2xl p-6 sm:p-10 text-stone-900 shadow-xs"
    >
      {/* Letterhead Header */}
      <header className="pb-5 border-b-2 border-[#064E3B] flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <BrandMarkIcon className="w-10 h-10 shrink-0 mt-0.5" />
          <div>
            <div className="text-lg font-editorial font-semibold text-stone-900 leading-tight">
              Kumars <span className="font-sans font-bold text-[#064E3B]">MED</span>
            </div>
            <div className="text-xs text-stone-500">
              Verified Digital Prescription & Telemedicine Care
            </div>
            <div className="mt-1 text-xs font-mono text-stone-500 tabular-nums">
              Rx ID: {rx.rxCode} · Issued {issuedDate}
            </div>
          </div>
        </div>

        <div className="sm:text-right">
          <div className="text-base font-editorial font-semibold text-stone-900">
            {letterheadDoctorName}
          </div>
          <div className="text-xs text-stone-700 font-medium">{letterheadDegrees}</div>
          <div className="text-xs text-stone-500">{rx.doctor.specialty}</div>
          <div className="text-xs text-stone-500">{rx.doctor.affiliation}</div>
          <div className="mt-1 inline-flex items-center gap-1 text-xs font-mono font-medium text-[#064E3B]">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{letterheadBmdc}</span>
          </div>
        </div>
      </header>

      {/* Patient & Verification Strip */}
      <section className="py-4 border-b border-stone-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <div className="text-stone-500">Patient Name</div>
          <div className="font-semibold text-stone-900 text-sm mt-0.5">{rx.patientName}</div>
        </div>
        <div>
          <div className="text-stone-500">Age / Gender</div>
          <div className="font-medium text-stone-900 text-sm mt-0.5 tabular-nums">
            {rx.patientAge} · {rx.patientGender}
          </div>
        </div>
        <div>
          <div className="text-stone-500">Consultation Fee</div>
          <div className="font-mono font-medium text-stone-900 text-sm mt-0.5 tabular-nums">
            ৳{rx.feeBdt} ({feeStatusLabel})
          </div>
        </div>
        <div>
          <div className="text-stone-500">bKash Reference</div>
          <div className="font-mono font-medium text-[#064E3B] text-sm mt-0.5 tabular-nums">
            {rx.submittedTrxId || 'Verified'}
          </div>
        </div>
      </section>

      {/* Clinical Diagnosis */}
      {rx.diagnosis && (
        <section className="py-4 border-b border-stone-200">
          <div className="text-xs font-medium text-stone-500">Clinical Diagnosis / Impression</div>
          <div className="mt-1 text-sm font-semibold text-stone-900">{rx.diagnosis}</div>
        </section>
      )}

      {/* Rx Symbol & Structured Medicine Table */}
      <section className="py-5">
        <div className="flex items-baseline justify-between mb-3">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-editorial font-semibold text-[#064E3B]">℞</span>
            <h2 className="text-base font-semibold text-stone-900">Prescribed Medicines</h2>
          </div>
          <span className="text-xs text-stone-500 tabular-nums">
            {rx.medicines?.length ?? 0} item{(rx.medicines?.length ?? 0) === 1 ? '' : 's'}
          </span>
        </div>

        <div className="overflow-x-auto border border-stone-200 rounded-xl">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-[#F4FBF8] border-b border-stone-200 text-stone-600">
                <th className="py-2.5 px-3 font-semibold w-10">#</th>
                <th className="py-2.5 px-3 font-semibold">Medicine & Strength</th>
                <th className="py-2.5 px-3 font-semibold">Schedule</th>
                <th className="py-2.5 px-3 font-semibold">Timing</th>
                <th className="py-2.5 px-3 font-semibold text-right">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {(rx.medicines ?? []).map((med, idx) => (
                <tr key={med.id || `${med.brand}-${idx}`}>
                  <td className="py-3 px-3 font-mono text-stone-500 align-top tabular-nums">
                    {idx + 1}.
                  </td>
                  <td className="py-3 px-3 align-top">
                    <div className="font-semibold text-stone-900">
                      {med.form ? `${med.form} ` : ''}
                      {med.brand}{' '}
                      <span className="font-mono font-medium text-stone-700">{med.strength}</span>
                    </div>
                    {med.generic && (
                      <div className="text-[11px] text-stone-500 mt-0.5">{med.generic}</div>
                    )}
                    {med.instructions && (
                      <div className="text-[11px] text-[#064E3B] mt-0.5">{med.instructions}</div>
                    )}
                  </td>
                  <td className="py-3 px-3 font-mono font-semibold text-stone-900 align-top tabular-nums whitespace-nowrap">
                    {med.schedule}
                  </td>
                  <td className="py-3 px-3 text-stone-700 align-top">{med.timing}</td>
                  <td className="py-3 px-3 font-medium text-stone-900 align-top text-right whitespace-nowrap">
                    {med.duration}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Advice & Follow-Up */}
      <section className="py-4 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-[1.5fr_1fr] gap-4">
        <div>
          <div className="text-xs font-semibold text-stone-700">Clinical Advice / পরামর্শ</div>
          <p className="mt-1 text-xs sm:text-sm leading-relaxed text-stone-700 whitespace-pre-line">
            {rx.advice || 'Follow prescribed dosage schedule and complete the course.'}
          </p>
        </div>
        <div className="sm:border-l sm:border-stone-200 sm:pl-4">
          <div className="text-xs font-semibold text-stone-700">Follow-up / পরবর্তী সাক্ষাৎ</div>
          <p className="mt-1 text-sm font-medium text-stone-900">
            {rx.followUpDate || 'As advised'}
          </p>
        </div>
      </section>

      {/* Footer: Digital Signature & Pharmacy QR Verification Stamp */}
      <footer className="mt-4 pt-5 border-t border-stone-200 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="flex items-center gap-3.5">
          <QrCodeSvg
            value={verifyUrl}
            size={84}
            label={`Pharmacy verification QR for ${rx.rxCode}`}
          />
          <div className="text-[11px] text-stone-600 space-y-1 max-w-xs">
            <div className="inline-flex items-center gap-1 font-semibold text-[#064E3B]">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>BMDC Verified Authentic Rx</span>
            </div>
            <div>
              Pharmacies can scan this stamp or visit{' '}
              <span className="font-mono text-stone-800 break-all">
                kumarsmed.com/rx/{rx.token}
              </span>{' '}
              to verify authenticity.
            </div>
            <div className="font-mono text-stone-400 tabular-nums">
              Confirmed: {confirmedDate}
            </div>
          </div>
        </div>

        <div className="sm:text-right">
          {/* Vector Digital Signature */}
          <svg
            viewBox="0 0 180 44"
            className="w-36 h-10 sm:ml-auto text-[#064E3B]"
            aria-hidden="true"
          >
            <path
              d="M8 32 C22 10, 34 8, 38 28 C41 18, 52 14, 58 26 C64 34, 74 16, 86 22 C96 27, 108 12, 122 24 C132 32, 148 20, 170 22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </svg>
          <div className="border-t border-stone-300 pt-1.5 text-xs font-semibold text-stone-900">
            {signatureName}
          </div>
          <div className="text-[11px] text-stone-500">
            {letterheadDegrees} · {letterheadBmdc}
          </div>
        </div>
      </footer>
    </article>
  );
}
