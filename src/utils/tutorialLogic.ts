import type { SystemPermission } from '../types/portal';

export type TutorialRoleVariant = 'reader' | 'author' | 'doctor' | 'admin';

export interface TutorialCta {
  label: string;
  path: string;
}

export interface TutorialWalkthroughStep {
  step: string;
  title: string;
  desc: string;
  iconKey: 'explore' | 'pins' | 'qa' | 'rx' | 'edit' | 'upload' | 'seo' | 'review';
}

export interface TutorialRoleGuide {
  variant: TutorialRoleVariant;
  audienceBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  primaryCta: TutorialCta;
  secondaryCta: TutorialCta;
  compareTitle: string;
  compareSubtitle: string;
  showEditorCompareControls: boolean;
  actionSectionTitle: string;
  actionSectionSubtitle: string;
  walkthroughTitle: string;
  walkthroughSubtitle: string;
  walkthroughSteps: TutorialWalkthroughStep[];
}

export function resolveTutorialRoleVariant(
  roleId?: string | null,
  permissions: SystemPermission[] = []
): TutorialRoleVariant {
  if (roleId === 'normal-user') return 'reader';
  if (roleId === 'author') return 'author';
  if (roleId === 'special-author') return 'doctor';
  if (roleId === 'admin' || roleId === 'superadmin') return 'admin';

  const permSet = new Set(permissions);
  if (
    permSet.has('review_approve_article') ||
    permSet.has('manage_users') ||
    permSet.has('manage_roles')
  ) {
    return 'admin';
  }
  if (
    permSet.has('manage_prescriptions') ||
    permSet.has('manage_patients') ||
    permSet.has('publish_article')
  ) {
    return 'doctor';
  }
  if (permSet.has('create_article') || permSet.has('edit_own_article')) {
    return 'author';
  }
  return 'reader';
}

export function resolveTutorialRoleGuide(
  roleId?: string | null,
  permissions: SystemPermission[] = []
): TutorialRoleGuide {
  const variant = resolveTutorialRoleVariant(roleId, permissions);

  if (variant === 'reader') {
    return {
      variant: 'reader',
      audienceBadge: 'Patient & Reader Guide',
      heroTitle: 'How to Read Medical Guides, Ask Doctors & Unlock Prescriptions',
      heroSubtitle:
        'Explore visual anatomy diagrams step by step, save trusted health guides to your reading list, ask verified board doctors on any article, and unlock your digital prescription via bKash QR.',
      primaryCta: {
        label: 'Explore Visual Guides',
        path: '/explore',
      },
      secondaryCta: {
        label: 'My Saved Articles',
        path: '/profile',
      },
      compareTitle: '1. Interactive Guide Experience: Tap Anatomy Pins, Warnings & FAQs',
      compareSubtitle:
        'Try tapping numbered pins on any medical diagram below, inspect red-flag warning signs, and expand patient FAQs just like on every article page.',
      showEditorCompareControls: false,
      actionSectionTitle: '2. Reader Toolkit: Finding Answers & Managing Your Care',
      actionSectionSubtitle:
        'Everything patients and families need on Kumars MED—plain-language visuals, doctor Q&A, and instant prescription access.',
      walkthroughTitle: '3. Quick Start: Getting the Most From Kumars MED',
      walkthroughSubtitle:
        'Four simple steps to navigate health topics, check doctor replies, and unlock or print your digital prescription.',
      walkthroughSteps: [
        {
          step: 'Step 01',
          title: 'Browse Topics or Search Symptoms',
          desc: 'Open Explore Guides or use Search to jump straight to Cardiology, Pulmonology, Dermatology, Endocrinology, or Pediatrics.',
          iconKey: 'explore',
        },
        {
          step: 'Step 02',
          title: 'Tap Numbered Pins & Save Guides',
          desc: 'Tap numbered pins directly on anatomical diagrams for plain-language explanations, and click Bookmark to keep any guide in Saved Articles.',
          iconKey: 'pins',
        },
        {
          step: 'Step 03',
          title: 'Ask a Verified Doctor Under Any Guide',
          desc: 'Scroll to the Q&A section on any article to submit your question, or visit a physician profile to browse answered patient questions.',
          iconKey: 'qa',
        },
        {
          step: 'Step 04',
          title: 'Scan QR & Unlock Digital Prescriptions',
          desc: 'Open your private /rx link or scan your prescription QR card, send the consultation fee via bKash (or open free links instantly), and download/print your A4 prescription.',
          iconKey: 'rx',
        },
      ],
    };
  }

  if (variant === 'author') {
    return {
      variant: 'author',
      audienceBadge: 'Medical Author Guide',
      heroTitle: 'Author Guide: Building Visual Articles & Submitting for Review',
      heroSubtitle:
        'Compare what you compose in Studio on the left with the live patient view on the right, drop interactive diagram pins, and submit verified drafts for physician review.',
      primaryCta: {
        label: 'Open Image Example in Editor',
        path: '/studio/articles/new?example=asthma',
      },
      secondaryCta: {
        label: 'Start Blank Draft',
        path: '/studio/articles/new',
      },
      compareTitle: '1. Side-by-Side Compare: Editor vs. Public Reader View',
      compareSubtitle:
        'Inside the Article Editor, click Side-by-Side to edit blocks on the left while watching the live public article update on the right.',
      showEditorCompareControls: true,
      actionSectionTitle: '2. Author Button Guide: Media, Pins & Submitting Drafts',
      actionSectionSubtitle:
        'Every key action in your Author workspace mapped from first draft to Medical Review.',
      walkthroughTitle: '3. End-to-End Author Workflow Using a Diagram',
      walkthroughSubtitle:
        'Follow these steps to create a visual guide and send it to a Senior Physician or Admin for approval.',
      walkthroughSteps: [
        {
          step: 'Step 01',
          title: 'Set Headline, Specialty & Reviewer',
          desc: 'Open Studio → New Visual Guide. Enter a clear headline, pick a specialty and sub-topic, and choose a verified doctor as Medical Reviewer.',
          iconKey: 'edit',
        },
        {
          step: 'Step 02',
          title: 'Upload or Pick a Medical Diagram',
          desc: 'Click + Insert Block (/) → Image + Text Split or Interactive Pinned Diagram → Pick / Upload Image with descriptive Alt-Text and Caption.',
          iconKey: 'upload',
        },
        {
          step: 'Step 03',
          title: 'Place Responsive Numbered Pins',
          desc: 'Click anywhere on the diagram to drop Pin #1 and Pin #2, drag to align them, and write plain-language explanations for patients.',
          iconKey: 'pins',
        },
        {
          step: 'Step 04',
          title: 'Check SEO & Submit for Review',
          desc: 'Check Advanced Options for SEO slug/meta readiness, save your draft, and click Submit for Review so the reviewer can inspect and publish it.',
          iconKey: 'review',
        },
      ],
    };
  }

  if (variant === 'doctor') {
    return {
      variant: 'doctor',
      audienceBadge: 'Senior Medical Author & Physician Guide',
      heroTitle: 'Physician Guide: Direct Publishing, Doctor Q&A & Digital Prescriptions',
      heroSubtitle:
        'Publish clinical visual guides directly, answer reader questions assigned to your profile in My Doctor Q&A, and issue bKash-locked or free QR prescriptions with auto-saved medicines.',
      primaryCta: {
        label: 'Open Digital Rx Creator',
        path: '/studio/prescriptions',
      },
      secondaryCta: {
        label: 'Open My Doctor Q&A',
        path: '/studio/doctor-qa',
      },
      compareTitle: '1. Editorial & Clinical Preview: Diagram Blocks as Patients See Them',
      compareSubtitle:
        'Preview how your pinned diagrams, warning callouts, and FAQs render for patients before clicking Publish Directly.',
      showEditorCompareControls: true,
      actionSectionTitle: '2. Physician Controls: Direct Publish, Q&A Replies & Digital Rx',
      actionSectionSubtitle:
        'Key Studio controls across your three clinical modules—Article Editor, My Doctor Q&A, and Prescriptions.',
      walkthroughTitle: '3. Daily Physician Workflow in Studio',
      walkthroughSubtitle:
        'Four streamlined steps covering clinical content publishing, reader Q&A, and rapid Digital Rx delivery.',
      walkthroughSteps: [
        {
          step: 'Step 01',
          title: 'Author & Publish Visual Guides Directly',
          desc: 'Build visual articles with Side-by-Side preview and click Publish Directly to release clinical guides immediately with your reviewer seal.',
          iconKey: 'edit',
        },
        {
          step: 'Step 02',
          title: 'Answer Patients in My Doctor Q&A',
          desc: 'Open Studio → My Doctor Q&A to see all reader questions attached to your articles and post verified physician responses.',
          iconKey: 'qa',
        },
        {
          step: 'Step 03',
          title: 'Issue Rapid Rx With Auto-Saved Medicines',
          desc: 'Enter patient details and medicines once—any new brand/dose you prescribe is saved automatically for instant autocomplete next time.',
          iconKey: 'rx',
        },
        {
          step: 'Step 04',
          title: 'Share Branded QR Image & Verify bKash',
          desc: 'Share or download the branded QR card image (tagged Free Rx or bKash Unlock QR), confirm TrxIDs in Queue, or set clinic defaults under Advanced Options.',
          iconKey: 'review',
        },
      ],
    };
  }

  return {
    variant: 'admin',
    audienceBadge: 'Admin & Editorial Governance Guide',
    heroTitle: 'Admin Guide: Editorial Approvals, Clinic Rx Queue, Q&A & RBAC',
    heroSubtitle:
      'Review author drafts, govern doctor verification and reader Q&A moderation, oversee clinic-wide Digital Rx & bKash unlock defaults, and manage user roles across Studio.',
    primaryCta: {
      label: 'Open Review Queue',
      path: '/studio/articles',
    },
    secondaryCta: {
      label: 'Open Studio Dashboard',
      path: '/studio',
    },
    compareTitle: '1. Quality Inspection: Compare Author Blocks Against Public Reader View',
    compareSubtitle:
      'Inspect image splits, anatomy pins, emergency red-flag callouts, and schema readiness before approving any guide for public release.',
    showEditorCompareControls: true,
    actionSectionTitle: '2. Admin & Reviewer Controls Across Studio Modules',
    actionSectionSubtitle:
      'Keep day-to-day workflows clean upfront and reveal clinic defaults, permission matrices, and audit logs under Advanced Options.',
    walkthroughTitle: '3. Governance & Approval Checklist',
    walkthroughSubtitle:
      'Core administrative workflows for publishing accuracy, clinical operations, and team permissions.',
    walkthroughSteps: [
      {
        step: 'Step 01',
        title: 'Inspect Drafts in Medical Review',
        desc: 'Open Articles & Review → filter In Medical Review → check SEO & clinical accuracy, then click Approve & Publish or Request Changes.',
        iconKey: 'review',
      },
      {
        step: 'Step 02',
        title: 'Oversee Clinic Digital Rx & Global Defaults',
        desc: 'Open Digital Rx & bKash → confirm/reject TrxIDs or configure clinic-wide defaults (including global 1-hour auto-unlock) inside Advanced Options.',
        iconKey: 'rx',
      },
      {
        step: 'Step 03',
        title: 'Moderate Q&A & Verify Medical Board',
        desc: 'Approve reader questions, verify physician registrations in Q&A & Doctors, and monitor doctor reply queues across specialties.',
        iconKey: 'qa',
      },
      {
        step: 'Step 04',
        title: 'Govern Users, Topics & RBAC Matrix',
        desc: 'Assign roles in User Management and customize granular permissions under Roles & RBAC → Advanced Options.',
        iconKey: 'seo',
      },
    ],
  };
}
