import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, FileText, MessageSquare, RefreshCw, ShieldCheck } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { getDoctorQaThreads } from '../utils/doctorQaLogic';
import { validateFeedbackInput } from '../utils/portalLogic';
import { DoctorAvatar } from '../components/MedicalVisuals';

export function AboutPage() {
  const { navigate, doctors, articles, submitFeedback } = usePortal();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateFeedbackInput(name, email, message);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    submitFeedback({ name, email, message });
    setSubmitted(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-14">
      {/* Intro */}
      <section className="max-w-3xl">
        <h1 className="text-3xl sm:text-4xl font-editorial font-medium text-stone-900 text-balance">
          How Kumars MED Creates Trustworthy Visual Guides
        </h1>
        <p className="mt-3 text-base sm:text-lg text-stone-600 leading-relaxed">
          We believe medical understanding belongs to everyone—explained calmly, grounded
          in peer-reviewed guidelines, and illuminated through clear anatomical visuals.
        </p>
      </section>

      {/* 3-Step Visual Process Strip */}
      <section aria-label="Editorial verification workflow">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-stone-200 rounded-xl p-6">
            <div className="flex items-center justify-between text-[#064E3B]">
              <span className="text-xs font-mono font-semibold uppercase tracking-wider">
                Step 01
              </span>
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-lg font-editorial font-medium text-stone-900">
              Written by Health Writers
            </h2>
            <p className="mt-2 text-sm text-stone-600 leading-relaxed">
              Experienced health educators translate clinical guidelines into clear,
              jargon-free prose paired with custom anatomical pin concepts.
            </p>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-6">
            <div className="flex items-center justify-between text-[#064E3B]">
              <span className="text-xs font-mono font-semibold uppercase tracking-wider">
                Step 02
              </span>
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-lg font-editorial font-medium text-stone-900">
              Reviewed by Licensed Doctors
            </h2>
            <p className="mt-2 text-sm text-stone-600 leading-relaxed">
              Every article and diagram pin is audited line by line by a board-certified
              physician in the matching specialty before publication.
            </p>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-6">
            <div className="flex items-center justify-between text-[#064E3B]">
              <span className="text-xs font-mono font-semibold uppercase tracking-wider">
                Step 03
              </span>
              <RefreshCw className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-lg font-editorial font-medium text-stone-900">
              Regularly Updated
            </h2>
            <p className="mt-2 text-sm text-stone-600 leading-relaxed">
              Guides carry visible review dates and are refreshed whenever major clinical
              societies publish updated care standards.
            </p>
          </div>
        </div>
      </section>

      {/* Editorial Standards Section */}
      <section
        id="editorial-policy"
        className="scroll-mt-24 bg-[#ECFDF5] border border-stone-200 rounded-2xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8"
      >
        <div>
          <h2 className="text-2xl font-editorial font-medium text-stone-900">
            Source Selection Standards
          </h2>
          <p className="mt-3 text-sm sm:text-base text-stone-700 leading-relaxed">
            Our writers cite primary clinical guidelines from organizations such as the
            World Health Organization (WHO), CDC, American Heart Association, American
            Academy of Pediatrics, and peer-reviewed journals including JAMA and NEJM.
            Every claim links cleanly to its source list at the bottom of the guide.
          </p>
        </div>
        <div>
          <h2 className="text-2xl font-editorial font-medium text-stone-900">
            Corrections & Transparency
          </h2>
          <p className="mt-3 text-sm sm:text-base text-stone-700 leading-relaxed">
            If a reader or clinician spots an unclear illustration or outdated threshold,
            our medical board investigates within 48 hours and logs substantive clinical
            revisions immediately on the guide’s review timestamp.
          </p>
        </div>
      </section>

      {/* Meet Our Medical Board Grid */}
      <section>
        <div className="flex items-baseline justify-between gap-4 mb-6">
          <h2 className="text-2xl font-editorial font-medium text-stone-900">
            Meet Our Medical Board
          </h2>
          <span className="text-xs text-stone-500">
            Click any physician to view reviewed guides
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {doctors.map((doc) => {
            const publicQaCount = getDoctorQaThreads(articles, doc, {
              includePending: false,
            }).length;
            return (
              <div
                key={doc.slug}
                className="bg-white border border-stone-200 rounded-xl p-5 hover:border-[#064E3B]/70 transition-colors flex flex-col justify-between"
              >
                <div>
                  <a
                    href={`/doctor/${doc.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/doctor/${doc.slug}`);
                    }}
                    className="group flex items-center gap-3.5"
                  >
                    <DoctorAvatar doctor={doc} sizeClass="w-14 h-14" />
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-stone-900 group-hover:text-[#064E3B] truncate">
                        {doc.name}
                      </h3>
                      <div className="text-xs font-mono text-stone-500">
                        {doc.credentials}
                      </div>
                    </div>
                  </a>
                  <div className="mt-3 text-xs font-medium text-[#064E3B]">
                    {doc.specialty}
                  </div>
                  <p className="mt-1 text-xs text-stone-600 line-clamp-2 leading-relaxed">
                    {doc.affiliation}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2 text-xs">
                  <a
                    href={`/doctor/${doc.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/doctor/${doc.slug}`);
                    }}
                    className="inline-flex items-center gap-1 text-stone-600 hover:text-[#064E3B] font-medium tabular-nums"
                  >
                    <span>{doc.reviewedCount} guides</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </a>
                  <a
                    href={`/doctor/${doc.slug}/qa`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/doctor/${doc.slug}/qa`);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#ECFDF5] text-[#064E3B] font-semibold hover:bg-[#D1FAE5] tabular-nums"
                  >
                    <MessageSquare className="w-3 h-3" aria-hidden="true" />
                    <span>Doctor Q&amp;A ({publicQaCount})</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Simple Contact Card */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div>
            <h2 className="text-2xl font-editorial font-medium text-stone-900">
              Reader Feedback & Medical Corrections
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-stone-600 leading-relaxed">
              Have a suggestion for a new anatomical diagram, or want to flag a medical
              detail for our editorial board? Send a note directly to our clinical team.
            </p>
            <p className="mt-4 text-xs text-stone-500">
              Editorial desk email:{' '}
              <a
                href="mailto:editorial@kumarsmed.health"
                className="text-[#064E3B] font-medium hover:underline"
              >
                editorial@kumarsmed.health
              </a>
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="contact-name"
                className="block text-xs font-semibold text-stone-700 mb-1"
              >
                Name
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full px-3.5 py-2.5 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:border-[#064E3B]"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-[#991B1B]" role="alert">
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="block text-xs font-semibold text-stone-700 mb-1"
              >
                Email
              </label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:border-[#064E3B]"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-[#991B1B]" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="block text-xs font-semibold text-stone-700 mb-1"
              >
                Feedback or Correction
              </label>
              <textarea
                id="contact-message"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your feedback or cite the article title..."
                className="w-full px-3.5 py-2.5 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:border-[#064E3B]"
              />
              {errors.message && (
                <p className="mt-1 text-xs text-[#991B1B]" role="alert">
                  {errors.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg transition-colors"
            >
              Send Feedback
            </button>

            {submitted && (
              <div
                role="status"
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#065F46]"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Thank you. Our editorial team has received your note.</span>
              </div>
            )}
          </form>
        </div>
      </section>
    </div>
  );
}
