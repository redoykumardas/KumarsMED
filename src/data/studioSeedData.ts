import type {
  AuditLogEntry,
  MediaAsset,
  StaffProfileSession,
  StudioRole,
} from '../types/portal';
import { SYSTEM_PERMISSIONS } from '../utils/studioLogic';

export const INITIAL_MEDIA_ASSETS: MediaAsset[] = [
  {
    id: 'media-heart-bp',
    title: 'Heart & Arterial Pressure Cross-Section',
    url: '/src/assets/images/diagram_heart_hypertension_1796233438400.jpg',
    altText:
      'Anatomical cross-section of the human heart showing the aortic arch, left ventricle wall, and systemic arteries',
    caption: 'Fig 1. Cross-section of the human heart showing arterial outflow pressure zones.',
    credit: 'Kumars MED Anatomical Studio · Dr. A. Patel (Reviewer)',
    ownerId: 'usr-admin',
    ownerName: 'Dr. Ananya Patel',
    format: 'webp',
    sizes: {
      thumb: 'diagram_heart_hypertension-400w.webp (38 KB)',
      medium: 'diagram_heart_hypertension-900w.webp (92 KB)',
      full: 'diagram_heart_hypertension-1600w.webp (178 KB)',
    },
    uploadedAt: 'Nov 18, 2026',
  },
  {
    id: 'media-skin-eczema',
    title: 'Epidermal Skin Barrier & Eczema Layers',
    url: '/src/assets/images/diagram_skin_eczema_1796233438978.jpg',
    altText:
      'Microscopic cross-section of epidermis and dermis illustrating moisture barrier loss and inflammatory flare zones',
    caption: 'Fig 2. Skin barrier micro-anatomy contrasting healthy lipid mortar with atopic flare zones.',
    credit: 'Kumars MED Anatomical Studio · Hannah Brooks, MS',
    ownerId: 'usr-author',
    ownerName: 'Hannah Brooks, MS',
    format: 'webp',
    sizes: {
      thumb: 'diagram_skin_eczema-400w.webp (34 KB)',
      medium: 'diagram_skin_eczema-900w.webp (86 KB)',
      full: 'diagram_skin_eczema-1600w.webp (164 KB)',
    },
    uploadedAt: 'Nov 14, 2026',
  },
  {
    id: 'media-lungs-asthma',
    title: 'Bronchial Airway & Smooth Muscle Contraction',
    url: '/src/assets/images/diagram_lungs_asthma_1796233439905.jpg',
    altText:
      'Diagram of bronchial tree comparing open healthy airway lumen against inflamed narrowed asthmatic airway',
    caption: 'Fig 3. Bronchial cross-section showing smooth muscle tightening and mucus narrowing.',
    credit: 'Kumars MED Anatomical Studio · Dr. Claire Dubois',
    ownerId: 'usr-special-author',
    ownerName: 'Dr. Claire Dubois',
    format: 'webp',
    sizes: {
      thumb: 'diagram_lungs_asthma-400w.webp (41 KB)',
      medium: 'diagram_lungs_asthma-900w.webp (96 KB)',
      full: 'diagram_lungs_asthma-1600w.webp (184 KB)',
    },
    uploadedAt: 'Nov 10, 2026',
  },
  {
    id: 'media-pancreas-diabetes',
    title: 'Pancreas Islets & Insulin Glucose Uptake',
    url: '/src/assets/images/diagram_pancreas_diabetes_1796233439766.jpg',
    altText:
      'Medical illustration of pancreatic beta cells releasing insulin to unlock skeletal muscle glucose channels',
    caption: 'Fig 4. Pancreatic insulin signaling and cellular GLUT4 glucose entry.',
    credit: 'Kumars MED Anatomical Studio · Dr. K. Tanaka (Reviewer)',
    ownerId: 'usr-admin',
    ownerName: 'Dr. Ananya Patel',
    format: 'webp',
    sizes: {
      thumb: 'diagram_pancreas_diabetes-400w.webp (39 KB)',
      medium: 'diagram_pancreas_diabetes-900w.webp (91 KB)',
      full: 'diagram_pancreas_diabetes-1600w.webp (170 KB)',
    },
    uploadedAt: 'Nov 08, 2026',
  },
  {
    id: 'media-patel-portrait',
    title: 'Dr. Ananya Patel — Cardiology Reviewer Portrait',
    url: '/src/assets/images/doctor_portrait_patel_1796233441147.jpg',
    altText: 'Portrait of Dr. Ananya Patel, MBBS, MD, FACC cardiologist',
    caption: 'Dr. Ananya Patel, Senior Cardiology Reviewer at Kumars MED.',
    credit: 'Kumars MED Editorial Photography',
    ownerId: 'usr-admin',
    ownerName: 'Dr. Ananya Patel',
    format: 'webp',
    sizes: {
      thumb: 'doctor_patel-300w.webp (22 KB)',
      medium: 'doctor_patel-600w.webp (48 KB)',
      full: 'doctor_patel-1000w.webp (95 KB)',
    },
    uploadedAt: 'Oct 29, 2026',
  },
  {
    id: 'media-tanaka-portrait',
    title: 'Dr. Kenji Tanaka — Endocrinology Reviewer Portrait',
    url: '/src/assets/images/doctor_portrait_chen_1796233440944.jpg',
    altText: 'Portrait of Dr. Kenji Tanaka, MD, FACP internal medicine and endocrinology specialist',
    caption: 'Dr. Kenji Tanaka, Metabolic & Endocrine Board Lead.',
    credit: 'Kumars MED Editorial Photography',
    ownerId: 'usr-superadmin',
    ownerName: 'Dr. Rajesh Kumar',
    format: 'webp',
    sizes: {
      thumb: 'doctor_tanaka-300w.webp (24 KB)',
      medium: 'doctor_tanaka-600w.webp (51 KB)',
      full: 'doctor_tanaka-1000w.webp (98 KB)',
    },
    uploadedAt: 'Oct 28, 2026',
  },
];

export const INITIAL_ROLES: StudioRole[] = [
  {
    id: 'superadmin',
    name: 'Superadmin',
    description:
      '1st Role — Full technical, RBAC permission matrix, user governance, clinical, and cross-user system control.',
    isPrimaryLocked: true,
    permissions: SYSTEM_PERMISSIONS.map((p) => p.key),
  },
  {
    id: 'admin',
    name: 'Admin',
    description:
      '2nd Role — Manages users and all users’ clinical/editorial data, reviews submitted articles, and accepts/publishes them.',
    isPrimaryLocked: true,
    permissions: [
      'view_dashboard',
      'manage_prescriptions',
      'manage_patients',
      'create_article',
      'edit_own_article',
      'edit_any_article',
      'submit_for_review',
      'review_approve_article',
      'publish_article',
      'manage_media',
      'manage_topics',
      'moderate_comments',
      'verify_doctors',
      'manage_users',
      'view_audit_logs',
    ],
  },
  {
    id: 'special-author',
    name: 'Senior Medical Author',
    description:
      '3rd Role (Special Author) — Trusted contributor who publishes articles directly without medical review and manages only their own workspace data.',
    isPrimaryLocked: true,
    permissions: [
      'view_dashboard',
      'manage_prescriptions',
      'manage_patients',
      'create_article',
      'edit_own_article',
      'publish_article',
      'manage_media',
      'view_audit_logs',
    ],
  },
  {
    id: 'author',
    name: 'Author',
    description:
      '4th Role — Submits drafts for Admin/Superadmin review permission before publishing and sees only their own workspace data.',
    isPrimaryLocked: true,
    permissions: [
      'view_dashboard',
      'manage_prescriptions',
      'manage_patients',
      'create_article',
      'edit_own_article',
      'submit_for_review',
      'manage_media',
      'view_audit_logs',
    ],
  },
  {
    id: 'normal-user',
    name: 'Reader',
    description:
      '5th Role — Public portal reader who can read all published articles, save guides, ask Q&A, and submit feedback.',
    isPrimaryLocked: true,
    permissions: [],
  },
];

export const DEMO_STAFF_SESSIONS: StaffProfileSession[] = [
  {
    userId: 'usr-superadmin',
    name: 'Dr. Rajesh Kumar',
    roleId: 'superadmin',
    roleName: 'Superadmin',
  },
  {
    userId: 'usr-admin',
    name: 'Dr. Ananya Patel',
    roleId: 'admin',
    roleName: 'Admin',
    doctorSlug: 'dr-ananya-patel',
  },
  {
    userId: 'usr-special-author',
    name: 'Dr. Claire Dubois',
    roleId: 'special-author',
    roleName: 'Senior Medical Author',
    doctorSlug: 'dr-claire-dubois',
  },
  {
    userId: 'usr-author',
    name: 'Hannah Brooks, MS',
    roleId: 'author',
    roleName: 'Author',
  },
  {
    userId: 'usr-reader',
    name: 'Public Reader',
    roleId: 'normal-user',
    roleName: 'Reader',
  },
  {
    userId: 'usr-dr-kenji-tanaka',
    name: 'Dr. Kenji Tanaka',
    roleId: 'special-author',
    roleName: 'Senior Medical Author',
    doctorSlug: 'dr-kenji-tanaka',
  },
  {
    userId: 'usr-dr-elena-rostova',
    name: 'Dr. Elena Rostova',
    roleId: 'special-author',
    roleName: 'Senior Medical Author',
    doctorSlug: 'dr-elena-rostova',
  },
  {
    userId: 'usr-dr-marcus-okafor',
    name: 'Dr. Marcus Okafor',
    roleId: 'special-author',
    roleName: 'Senior Medical Author',
    doctorSlug: 'dr-marcus-okafor',
  },
  {
    userId: 'usr-dr-samir-haddad',
    name: 'Dr. Samir Haddad',
    roleId: 'special-author',
    roleName: 'Senior Medical Author',
    doctorSlug: 'dr-samir-haddad',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'log-1',
    actorId: 'usr-admin',
    actorName: 'Dr. Ananya Patel',
    actorRole: 'Admin',
    action: 'Approved & published medical guide',
    target: 'How High Blood Pressure Strains Your Arteries and Heart',
    timestamp: 'Dec 02, 2026 · 09:15',
  },
  {
    id: 'log-2',
    actorId: 'usr-author',
    actorName: 'Hannah Brooks, MS',
    actorRole: 'Author',
    action: 'Updated 4 interactive diagram pins',
    target: 'Understanding Childhood Ear Infections Safely',
    timestamp: 'Dec 01, 2026 · 16:40',
  },
  {
    id: 'log-3',
    actorId: 'usr-special-author',
    actorName: 'Dr. Claire Dubois',
    actorRole: 'Senior Medical Author',
    action: 'Published airway guide directly (Senior Medical Author)',
    target: 'How Asthma Inflames & Narrows Breathing Airways',
    timestamp: 'Nov 30, 2026 · 14:12',
  },
  {
    id: 'log-4',
    actorId: 'usr-superadmin',
    actorName: 'Dr. Rajesh Kumar',
    actorRole: 'Superadmin',
    action: 'Verified medical board credentials',
    target: 'Dr. Samir Haddad (MD, PhD)',
    timestamp: 'Nov 28, 2026 · 11:05',
  },
];

export const EXTRA_WORKFLOW_DRAFT_NOTE =
  'Please clarify CPAP mask fit tips in Step 2 before final sign-off.';
