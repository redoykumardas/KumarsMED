import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  Columns2,
  Compass,
  Eye,
  FileText,
  Image as ImageIcon,
  Layers,
  MapPin,
  MessageSquare,
  PenSquare,
  Plus,
  QrCode,
  Save,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  Upload,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useAuthNotifications } from '../context/AuthNotificationsContext';
import { usePortal } from '../context/PortalContext';
import type { ArticleBlock, ImageSplitLayout } from '../types/portal';
import {
  resolveTutorialRoleGuide,
  type TutorialRoleVariant,
  type TutorialWalkthroughStep,
} from '../utils/tutorialLogic';
import { BlockArticleRenderer } from '../components/BlockArticleRenderer';

const EXAMPLE_PIN_BLOCK: Extract<ArticleBlock, { type: 'pinned_diagram' }> = {
  id: 'tut-pin-demo',
  type: 'pinned_diagram',
  title: 'Interactive Airway & Inhaler View',
  imageUrl: '/src/assets/images/diagram_lungs_asthma_1796233439905.jpg',
  altText:
    'Cross-section of bronchial tubes showing tightened smooth muscle and mucus narrowing during an asthma flare',
  caption: 'Fig 1. Tap pin #1 or #2 to see how bronchodilator medicine opens the airway.',
  pins: [
    {
      number: 1,
      xPercent: 48,
      yPercent: 34,
      label: 'Tightened Smooth Muscle Ring',
      plainExplanation:
        'Bands of muscle wrap around the airway. During a flare they squeeze tight; a rescue inhaler relaxes them within minutes.',
      clinicalNote: 'Short-acting beta agonists relax bronchial smooth muscle in 5–15 minutes.',
    },
    {
      number: 2,
      xPercent: 60,
      yPercent: 58,
      label: 'Swollen Inner Airway Lining',
      plainExplanation:
        'Inflammation swells the inner wall and produces thick mucus, leaving less room for air to pass freely.',
      clinicalNote: 'Daily inhaled corticosteroids calm lining inflammation over time.',
    },
  ],
};

const EXAMPLE_RED_FLAG_BLOCK: Extract<ArticleBlock, { type: 'red_flag' }> = {
  id: 'tut-rf-demo',
  type: 'red_flag',
  title: 'When to See a Doctor Immediately',
  warnings: [
    'Difficulty speaking in full sentences or lips turning bluish.',
    'Rescue inhaler gives little relief after 15–20 minutes.',
  ],
};

const EXAMPLE_FAQ_BLOCK: Extract<ArticleBlock, { type: 'faq' }> = {
  id: 'tut-faq-demo',
  type: 'faq',
  title: 'Frequently Asked Questions',
  items: [
    {
      question: 'Why should I use a spacer with a metered-dose inhaler?',
      answer:
        'A spacer holds the fine mist for a moment so more medicine reaches deep airways instead of sticking to the back of your throat.',
    },
  ],
};

const WALKTHROUGH_ICONS: Record<
  TutorialWalkthroughStep['iconKey'],
  React.ComponentType<{ className?: string }>
> = {
  explore: Compass,
  pins: MapPin,
  qa: MessageSquare,
  rx: QrCode,
  edit: PenSquare,
  upload: Upload,
  seo: ShieldCheck,
  review: CheckCircle2,
};

interface ActionCardItem {
  badge: string;
  badgeStyle: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface ActionColumn {
  heading: string;
  items: ActionCardItem[];
}

const ROLE_ACTION_COLUMNS: Record<TutorialRoleVariant, ActionColumn[]> = {
  reader: [
    {
      heading: 'Finding & Saving Health Guides',
      items: [
        {
          badge: 'Explore Articles',
          badgeStyle: 'bg-[#064E3B] text-white',
          icon: Compass,
          desc: 'Browse all doctor-reviewed visual guides by specialty such as Cardiology, Pulmonology, Endocrinology, or Pediatrics.',
        },
        {
          badge: 'Search Symptoms',
          badgeStyle: 'bg-[#F4FBF8] border border-stone-300 text-stone-800',
          icon: Search,
          desc: 'Use the top search bar to jump straight to any condition, symptom, or medical reviewer.',
        },
        {
          badge: 'Save to Reading List',
          badgeStyle: 'bg-white border border-stone-300 text-stone-800',
          icon: Bookmark,
          desc: 'Bookmark trusted guides so you can revisit instructions and warning signs anytime.',
        },
      ],
    },
    {
      heading: 'Reading Visual Diagrams Safely',
      items: [
        {
          badge: 'Tap Numbered Pins',
          badgeStyle: 'bg-[#ECFDF5] text-[#065F46]',
          icon: MapPin,
          desc: 'Tap numbered pins on anatomical illustrations for plain-language explanations of each structure.',
        },
        {
          badge: 'Red Flag Box',
          badgeStyle: 'bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]',
          icon: AlertTriangle,
          desc: 'Check highlighted warning callouts at the bottom of guides to know when urgent hospital care is needed.',
        },
        {
          badge: 'Expand Patient FAQs',
          badgeStyle: 'bg-white border border-stone-300 text-stone-800',
          icon: BookOpen,
          desc: 'Read concise answers to common follow-up questions checked by our Medical Board.',
        },
      ],
    },
    {
      heading: 'Doctor Q&A & Digital Prescriptions',
      items: [
        {
          badge: 'Ask a Doctor',
          badgeStyle: 'bg-[#064E3B]/10 border border-[#064E3B]/30 text-[#064E3B]',
          icon: MessageSquare,
          desc: 'Submit your own question beneath any guide to receive a verified response on the doctor’s Q&A desk.',
        },
        {
          badge: 'Scan Prescription QR',
          badgeStyle: 'bg-[#ECFDF5] text-[#064E3B]',
          icon: QrCode,
          desc: 'Scan your clinic QR card to open your private prescription link immediately (Free or bKash unlock).',
        },
        {
          badge: 'Print / Download A4 Rx',
          badgeStyle: 'bg-white border border-stone-300 text-stone-800',
          icon: FileText,
          desc: 'Once unlocked, view full medicine schedules, clinical advice, and print or save your prescription.',
        },
      ],
    },
  ],
  author: [
    {
      heading: 'Adding Media & Visual Blocks',
      items: [
        {
          badge: 'Insert Block ( / )',
          badgeStyle: 'bg-white border border-stone-300 text-stone-700',
          icon: Plus,
          desc: 'Click between any two blocks—or type / on a new line—to insert Rich Text, Image + Text Split, Pinned Diagram, Steps, Red Flag, or FAQ.',
        },
        {
          badge: 'Pick / Upload Image',
          badgeStyle: 'bg-[#F4FBF8] border border-stone-300 text-stone-800',
          icon: ImageIcon,
          desc: 'Browse the Media Library or upload PNG/JPG diagrams with descriptive Alt-Text and Caption.',
        },
        {
          badge: 'Image Left / Right / Full-Width',
          badgeStyle: 'bg-[#F4FBF8] border border-stone-300 text-stone-800',
          icon: Layers,
          desc: 'Controls how an image sits beside text on desktop screens inside an Image + Text Split block.',
        },
      ],
    },
    {
      heading: 'Live Compare, Preview & SEO',
      items: [
        {
          badge: 'Side-by-Side',
          badgeStyle: 'bg-[#064E3B] text-white',
          icon: Columns2,
          desc: 'Splits the screen: edit text, layouts, and diagram pins on the left while inspecting Public Reader View live on the right.',
        },
        {
          badge: 'Reader View',
          badgeStyle: 'bg-white border border-stone-300 text-stone-800',
          icon: Eye,
          desc: 'Full-width public preview with Desktop vs Mobile toggles to verify clarity on phones.',
        },
        {
          badge: 'Advanced Options (SEO & Slug)',
          badgeStyle: 'bg-[#ECFDF5] text-[#065F46]',
          icon: SlidersHorizontal,
          desc: 'Open Advanced Options in the SEO sidebar to fine-tune the URL slug, SEO title (<60 chars), meta summary, and JSON-LD schema.',
        },
      ],
    },
    {
      heading: 'Drafting & Review Submission',
      items: [
        {
          badge: 'Save Draft',
          badgeStyle: 'bg-white border border-stone-300 text-stone-800',
          icon: Save,
          desc: 'Saves privately in your personal Author workspace (auto-save also runs every 5s) before submission.',
        },
        {
          badge: 'Submit for Review',
          badgeStyle: 'bg-[#064E3B]/10 border border-[#064E3B]/30 text-[#064E3B]',
          icon: Send,
          desc: 'Sends your completed visual guide to the assigned Medical Board physician and Admin queue.',
        },
        {
          badge: 'Respond to Revision Notes',
          badgeStyle: 'bg-[#FEF2F2] border border-[#FECACA] text-[#9A3412]',
          icon: PenSquare,
          desc: 'Check Changes Requested in Articles & Review to address reviewer notes and resubmit.',
        },
      ],
    },
  ],
  doctor: [
    {
      heading: 'Direct Clinical Publishing',
      items: [
        {
          badge: 'Publish Directly',
          badgeStyle: 'bg-[#064E3B] text-white',
          icon: CheckCircle2,
          desc: 'Senior Medical Authors can release reviewed visual guides immediately to Home, Explore, and Search.',
        },
        {
          badge: 'Interactive Diagram Pins',
          badgeStyle: 'bg-[#F4FBF8] border border-stone-300 text-stone-800',
          icon: MapPin,
          desc: 'Drop numbered anatomy pins directly onto clinical images so patients understand every landmark.',
        },
        {
          badge: 'Side-by-Side',
          badgeStyle: 'bg-white border border-stone-300 text-stone-800',
          icon: Columns2,
          desc: 'Compare block edits on the left against the live patient-facing layout on the right.',
        },
      ],
    },
    {
      heading: 'My Doctor Q&A Desk',
      items: [
        {
          badge: 'Open My Doctor Q&A',
          badgeStyle: 'bg-[#ECFDF5] text-[#065F46]',
          icon: Stethoscope,
          desc: 'View every reader question posted on articles you authored or reviewed in one dedicated workspace.',
        },
        {
          badge: 'Post Verified Doctor Reply',
          badgeStyle: 'bg-[#064E3B] text-white',
          icon: MessageSquare,
          desc: 'Write clear clinical answers stamped with your Verified MD seal and specialty.',
        },
        {
          badge: 'Advanced Options (Share Q&A URL)',
          badgeStyle: 'bg-white border border-stone-300 text-stone-800',
          icon: SlidersHorizontal,
          desc: 'Expand Advanced Options in Doctor Q&A to copy your public Q&A page link and inspect response metrics.',
        },
      ],
    },
    {
      heading: 'Digital Rx & Branded QR Sharing',
      items: [
        {
          badge: 'Auto-Saved Medicines',
          badgeStyle: 'bg-[#ECFDF5] text-[#065F46]',
          icon: Sparkles,
          desc: 'Any medicine brand, generic, and strength you prescribe saves automatically for fast autocomplete on future Rx.',
        },
        {
          badge: 'Share QR Image',
          badgeStyle: 'bg-[#064E3B] text-white',
          icon: QrCode,
          desc: 'Send or download a labeled QR card image (FREE PRESCRIPTION QR or bKash UNLOCK QR) directly to patients.',
        },
        {
          badge: 'Advanced Options (1h Default)',
          badgeStyle: 'bg-white border border-stone-300 text-stone-800',
          icon: SlidersHorizontal,
          desc: 'Enable clinic-wide 1-hour auto-unlock or toggle privacy mode cleanly inside Prescriptions → Advanced Options.',
        },
      ],
    },
  ],
  admin: [
    {
      heading: 'Editorial Review & Freshness',
      items: [
        {
          badge: 'Approve & Publish',
          badgeStyle: 'bg-[#064E3B] text-white',
          icon: CheckCircle2,
          desc: 'Review author submissions under In Medical Review and publish verified guides across the portal.',
        },
        {
          badge: 'Request Changes',
          badgeStyle: 'bg-[#FEF2F2] border border-[#FECACA] text-[#9A3412]',
          icon: XCircle,
          desc: 'Return drafts with clear clinical revision notes and track revision snapshots under Advanced Options.',
        },
        {
          badge: 'Re-Verify Today (>12 mos)',
          badgeStyle: 'bg-[#FEF3C7] text-[#92400E]',
          icon: Check,
          desc: 'Filter annual freshness reviews in Articles → Advanced Options and re-verify clinical accuracy.',
        },
      ],
    },
    {
      heading: 'Clinic Rx, Q&A & Medical Board',
      items: [
        {
          badge: 'Confirm bKash TrxID',
          badgeStyle: 'bg-[#064E3B] text-white',
          icon: QrCode,
          desc: 'Verify submitted bKash payment references in Studio Dashboard or Prescriptions Queue to unlock patient Rx.',
        },
        {
          badge: 'Clinic 1h Auto-Unlock Policy',
          badgeStyle: 'bg-[#ECFDF5] text-[#065F46]',
          icon: SlidersHorizontal,
          desc: 'Configure the global default 1-hour auto-unlock setting for everyone inside Prescriptions → Advanced Options.',
        },
        {
          badge: 'Verify Medical Board',
          badgeStyle: 'bg-white border border-stone-300 text-stone-800',
          icon: UserCheck,
          desc: 'Approve reader Q&A comments and manage physician credentials in Q&A & Doctors.',
        },
      ],
    },
    {
      heading: 'Governance, Topics & RBAC',
      items: [
        {
          badge: 'Topic Tree → Advanced Options',
          badgeStyle: 'bg-white border border-stone-300 text-stone-800',
          icon: Layers,
          desc: 'Keep the specialty grid clean upfront and reveal creation forms for new medical topics under Advanced Options.',
        },
        {
          badge: 'User Management',
          badgeStyle: 'bg-[#F4FBF8] border border-stone-300 text-stone-800',
          icon: ShieldCheck,
          desc: 'Promote or assign accounts across Reader, Author, Senior Medical Author, Admin, and Superadmin roles.',
        },
        {
          badge: 'Roles & RBAC → Advanced Options',
          badgeStyle: 'bg-[#ECFDF5] text-[#065F46]',
          icon: SlidersHorizontal,
          desc: 'Review module accessibility upfront or expand Advanced Options to create custom roles and toggle granular permissions.',
        },
      ],
    },
  ],
};

export function TutorialPage() {
  const { session, activeRolePermissions, navigate } = usePortal();
  const { authUser } = useAuthNotifications();

  const activeRoleId = authUser?.roleId || session.roleId;
  const guide = useMemo(
    () => resolveTutorialRoleGuide(activeRoleId, activeRolePermissions),
    [activeRoleId, activeRolePermissions]
  );

  const [compareTab, setCompareTab] = useState<'image_split' | 'pins' | 'callout_faq'>(
    guide.showEditorCompareControls ? 'image_split' : 'pins'
  );
  const [demoLayout, setDemoLayout] = useState<ImageSplitLayout>('image_left');

  const activeTab =
    !guide.showEditorCompareControls && compareTab === 'image_split' ? 'pins' : compareTab;

  const demoSplitBlock: Extract<ArticleBlock, { type: 'image_split' }> = {
    id: 'tut-split-demo',
    type: 'image_split',
    layout: demoLayout,
    imageUrl: '/src/assets/images/diagram_lungs_asthma_1796233439905.jpg',
    altText:
      'Diagram comparing open healthy bronchial tube versus inflamed narrowed asthma airway',
    caption: 'Fig 1. Open airway vs narrowed asthmatic bronchiole.',
    heading: 'How Rescue Inhalers Relax Tightened Airways',
    body: 'When allergens or cold air irritate the lungs, bands of smooth muscle tighten around your breathing tubes. Fine inhaler mist relaxes those muscles so oxygen flows comfortably again.',
  };

  const actionColumns = ROLE_ACTION_COLUMNS[guide.variant];

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 space-y-14">
      {/* Role-Specific Hero Banner */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#064E3B]">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>{guide.audienceBadge}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-editorial font-medium text-stone-900 leading-tight text-balance">
            {guide.heroTitle}
          </h1>
          <p className="text-base text-stone-600 leading-relaxed">{guide.heroSubtitle}</p>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate(guide.primaryCta.path)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-xl transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{guide.primaryCta.label}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(guide.secondaryCta.path)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-stone-800 bg-[#F4FBF8] border border-stone-300 rounded-xl hover:border-[#064E3B] whitespace-nowrap"
          >
            <span>{guide.secondaryCta.label}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* SECTION 1: Role-Tailored Interactive Showcase */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-editorial font-medium text-stone-900">
              {guide.compareTitle}
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-stone-600">
              {guide.compareSubtitle}
            </p>
          </div>

          <div
            className="inline-flex p-1 bg-[#ECFDF5] rounded-xl self-start shrink-0 max-w-full overflow-x-auto"
            role="tablist"
            aria-label="Interactive guide showcase"
          >
            {guide.showEditorCompareControls && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'image_split'}
                onClick={() => setCompareTab('image_split')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === 'image_split'
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-600'
                }`}
              >
                Image + Text Split
              </button>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'pins'}
              onClick={() => setCompareTab('pins')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'pins'
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-600'
              }`}
            >
              Interactive Pins
            </button>
            {!guide.showEditorCompareControls && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'image_split'}
                onClick={() => setCompareTab('image_split')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  compareTab === 'image_split'
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-600'
                }`}
              >
                Illustrated Guide
              </button>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'callout_faq'}
              onClick={() => setCompareTab('callout_faq')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'callout_faq'
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-600'
              }`}
            >
              Warnings &amp; FAQ
            </button>
          </div>
        </div>

        {guide.showEditorCompareControls ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* LEFT: Studio Editor Controls */}
            <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 bg-[#ECFDF5] border-b border-stone-200 flex items-center justify-between">
                <span className="text-xs font-mono font-semibold uppercase tracking-wider text-stone-700">
                  Left Panel · What You Edit in Studio
                </span>
                <span className="text-[11px] text-stone-500">
                  {guide.variant === 'admin'
                    ? 'Reviewer Controls'
                    : guide.variant === 'doctor'
                      ? 'Physician Controls'
                      : 'Author Controls'}
                </span>
              </div>

              <div className="p-5 space-y-4">
                {activeTab === 'image_split' && (
                  <>
                    <div>
                      <div className="text-xs font-semibold text-stone-700 mb-2">
                        Step A: Click a Layout Switcher Button (Updates Public View Live)
                      </div>
                      <div className="inline-flex flex-wrap p-1 bg-[#ECFDF5] rounded-lg gap-1">
                        {(
                          [
                            { val: 'image_left', label: 'Image Left / Text Right' },
                            { val: 'image_right', label: 'Image Right / Text Left' },
                            { val: 'full_width', label: 'Full-Width Image' },
                          ] as { val: ImageSplitLayout; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() => setDemoLayout(opt.val)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                              demoLayout === opt.val
                                ? 'bg-[#064E3B] text-white'
                                : 'text-stone-700 hover:bg-white/70'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-stone-800">Selected Visual</span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-stone-300 rounded-md font-medium text-[#064E3B]">
                          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Pick / Upload Image</span>
                        </span>
                      </div>
                      <div>
                        <span className="text-stone-500 font-semibold">Alt-Text (SEO): </span>
                        <span className="text-stone-700">{demoSplitBlock.altText}</span>
                      </div>
                      <div>
                        <span className="text-stone-500 font-semibold">Caption: </span>
                        <span className="text-stone-700 italic">{demoSplitBlock.caption}</span>
                      </div>
                    </div>
                  </>
                )}

                {activeTab === 'pins' && (
                  <div className="space-y-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-2">
                      <div className="font-semibold text-[#9A3412] flex items-center gap-1.5">
                        <MapPin className="w-4 h-4" aria-hidden="true" />
                        <span>Click anywhere on the diagram canvas to drop Pin #1, #2...</span>
                      </div>
                      <p className="text-stone-600 leading-relaxed">
                        Drag any pin with your mouse/finger to move it. Positions save
                        automatically as responsive percentages (e.g.{' '}
                        <code className="font-mono bg-white px-1 py-0.5 rounded border border-stone-200">
                          48% × 34%
                        </code>
                        ) so pins stay aligned across desktop and mobile.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl border border-stone-200 space-y-2">
                      <div className="font-mono text-[11px] font-semibold text-[#9A3412]">
                        PIN #1 CONTENT
                      </div>
                      <div className="px-3 py-1.5 bg-[#F4FBF8] border border-stone-200 rounded-md font-medium text-stone-900">
                        {EXAMPLE_PIN_BLOCK.pins[0].label}
                      </div>
                      <div className="px-3 py-1.5 bg-[#F4FBF8] border border-stone-200 rounded-md text-stone-700">
                        {EXAMPLE_PIN_BLOCK.pins[0].plainExplanation}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'callout_faq' && (
                  <div className="space-y-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-1.5">
                      <div className="font-semibold text-[#991B1B]">
                        Red Flag Warning Box Block
                      </div>
                      <p className="text-[#7F1D1D]">
                        Add urgent symptoms one line at a time using{' '}
                        <strong>+ Add Warning Sign</strong>.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-1.5">
                      <div className="font-semibold text-stone-900">
                        FAQ Accordion Block (Rich Schema)
                      </div>
                      <p className="text-stone-600">
                        Every Question &amp; Answer pair automatically generates Google{' '}
                        <code className="font-mono bg-white px-1 rounded">FAQPage</code>{' '}
                        JSON-LD structured data in the page head.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: Live Public Reader View Result */}
            <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 bg-[#ECFDF5] border-b border-[#A7F3D0] flex items-center justify-between">
                <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[#065F46]">
                  Right Panel · Exact Public Patient View
                </span>
                <span className="text-[11px] text-[#064E3B] font-medium">Live Preview</span>
              </div>

              <div className="p-5 bg-[#F4FBF8]">
                {activeTab === 'image_split' && (
                  <BlockArticleRenderer blocks={[demoSplitBlock]} />
                )}
                {activeTab === 'pins' && (
                  <BlockArticleRenderer blocks={[EXAMPLE_PIN_BLOCK]} />
                )}
                {activeTab === 'callout_faq' && (
                  <BlockArticleRenderer
                    blocks={[EXAMPLE_RED_FLAG_BLOCK, EXAMPLE_FAQ_BLOCK]}
                  />
                )}
              </div>
            </div>
          </div>
        ) : (
          /* READER MODE: Clean Patient-Only Interactive Guide Experience */
          <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-3 bg-[#ECFDF5] border-b border-[#A7F3D0] flex items-center justify-between">
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[#065F46]">
                Interactive Reader Sample · Tap Pins or Warnings Below
              </span>
              <span className="text-[11px] text-[#064E3B] font-medium">
                {compareTab === 'image_split'
                  ? 'Visual Guide'
                  : compareTab === 'callout_faq'
                    ? 'Warnings & FAQ'
                    : 'Interactive Diagram'}
              </span>
            </div>
            <div className="p-5 sm:p-6 bg-[#F4FBF8]">
              {compareTab === 'image_split' ? (
                <BlockArticleRenderer blocks={[demoSplitBlock]} />
              ) : compareTab === 'callout_faq' ? (
                <BlockArticleRenderer
                  blocks={[EXAMPLE_RED_FLAG_BLOCK, EXAMPLE_FAQ_BLOCK]}
                />
              ) : (
                <BlockArticleRenderer blocks={[EXAMPLE_PIN_BLOCK]} />
              )}
            </div>
          </div>
        )}
      </section>

      {/* SECTION 2: Role-Tailored Action & Feature Guide */}
      <section className="space-y-5">
        <div>
          <h2 className="text-2xl sm:text-3xl font-editorial font-medium text-stone-900">
            {guide.actionSectionTitle}
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-stone-600">
            {guide.actionSectionSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {actionColumns.map((col) => (
            <div
              key={col.heading}
              className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4"
            >
              <h3 className="text-base font-editorial font-medium text-stone-900 pb-2.5 border-b border-stone-100">
                {col.heading}
              </h3>
              <div className="space-y-3.5 text-xs">
                {col.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.badge} className="space-y-1.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium ${item.badgeStyle}`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{item.badge}</span>
                      </span>
                      <p className="text-stone-600 leading-relaxed">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: Role-Tailored Step-by-Step Walkthrough */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-stone-200">
          <div>
            <h2 className="text-2xl sm:text-3xl font-editorial font-medium text-stone-900">
              {guide.walkthroughTitle}
            </h2>
            <p className="mt-1.5 text-sm text-stone-600">{guide.walkthroughSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate(guide.primaryCta.path)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-xl shrink-0 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{guide.primaryCta.label}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {guide.walkthroughSteps.map((item) => {
            const Icon = WALKTHROUGH_ICONS[item.iconKey];
            return (
              <div
                key={item.step}
                className="p-5 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-2.5"
              >
                <div className="flex items-center justify-between text-[#064E3B]">
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider">
                    {item.step}
                  </span>
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <h3 className="text-base font-editorial font-medium text-stone-900">
                  {item.title}
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
