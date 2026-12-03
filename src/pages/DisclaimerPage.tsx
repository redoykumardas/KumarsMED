import React from 'react';
import { ShieldAlert } from 'lucide-react';

const LEGAL_SECTIONS = [
  { id: 'medical-disclaimer', label: 'Medical Disclaimer' },
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms of Use' },
];

export function DisclaimerPage() {
  const jumpTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="max-w-3xl">
        <h1 className="text-3xl sm:text-4xl font-editorial font-medium text-stone-900">
          Legal & Medical Disclaimer
        </h1>
      </div>

      {/* Plain-Language Summary Box at Top */}
      <section className="mt-6 bg-[#ECFDF5] border border-stone-200 rounded-2xl p-6 sm:p-7">
        <div className="flex items-center gap-2 text-[#9A3412] mb-2">
          <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
          <h2 className="text-base font-semibold">Plain-Language Summary</h2>
        </div>
        <p className="text-sm sm:text-base text-stone-800 leading-relaxed">
          All articles, anatomical diagrams, and doctor Q&A replies on Kumars MED are
          provided strictly for general educational purposes. Nothing on this portal
          constitutes a personal medical diagnosis, treatment plan, or clinician-patient
          relationship. If you are experiencing a medical emergency or any red-flag
          symptoms, call your local emergency number or go to the nearest emergency room
          immediately.
        </p>
      </section>

      {/* Structured Legal Sections with Left Mini Jump-Menu */}
      <div className="mt-10 grid grid-cols-1 md:grid-cols-[200px_1fr] gap-8 items-start">
        <aside className="md:sticky md:top-24">
          <nav aria-label="Legal section navigation">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-3">
              Jump to section
            </p>
            <ul className="space-y-2 border-l border-stone-200 pl-3">
              {LEGAL_SECTIONS.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      jumpTo(sec.id);
                    }}
                    className="block text-sm text-stone-700 hover:text-[#064E3B] py-0.5 transition-colors"
                  >
                    {sec.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="space-y-10 max-w-2xl">
          <section id="medical-disclaimer" className="scroll-mt-24">
            <h2 className="text-2xl font-editorial font-medium text-stone-900 pb-2 border-b border-stone-200">
              1. Medical Disclaimer
            </h2>
            <div className="mt-4 space-y-4 text-sm sm:text-base text-stone-700 leading-[1.75]">
              <p>
                Kumars MED visual guides are written to help patients and families prepare
                for informed conversations with licensed healthcare professionals. Medical
                knowledge evolves continuously, and individual health circumstances vary
                widely based on age, medical history, allergies, and current medications.
              </p>
              <p>
                Never disregard professional medical advice or delay seeking in-person
                evaluation because of an explanation or diagram you read on this website.
                Always consult your physician or qualified provider before starting,
                changing, or stopping any medication or treatment routine.
              </p>
            </div>
          </section>

          <section id="privacy" className="scroll-mt-24">
            <h2 className="text-2xl font-editorial font-medium text-stone-900 pb-2 border-b border-stone-200">
              2. Privacy Policy
            </h2>
            <div className="mt-4 space-y-4 text-sm sm:text-base text-stone-700 leading-[1.75]">
              <p>
                Kumars MED is designed for private, distraction-free reading without account
                creation or invasive ad tracking. Helpful (“Like”) votes are stored
                anonymously in your browser so we can surface the clearest guides without
                collecting your personal identity.
              </p>
              <p>
                When you submit a question in the Safe Q&A section, our clinical
                moderation team reviews the submission before publishing to remove
                accidental personal health identifiers, phone numbers, or sensitive
                records. Feedback submitted on the About page is used solely to review
                editorial accuracy and respond to corrections.
              </p>
            </div>
          </section>

          <section id="terms" className="scroll-mt-24">
            <h2 className="text-2xl font-editorial font-medium text-stone-900 pb-2 border-b border-stone-200">
              3. Terms of Use
            </h2>
            <div className="mt-4 space-y-4 text-sm sm:text-base text-stone-700 leading-[1.75]">
              <p>
                You may read, print, and share links to Kumars MED visual guides for personal,
                family, or non-commercial patient education. Anatomical diagrams,
                editorial text, and clinical pin explanations may not be republished
                commercially or altered to remove medical review attributions without prior
                written permission.
              </p>
              <p>
                By using this portal, you acknowledge that educational health resources are
                provided “as is” without warranty and agree to use emergency medical
                services whenever urgent symptoms arise.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
