import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { MEDICAL_ARTICLES, MEDICAL_DOCTORS, MEDICAL_TOPICS } from '../data/medicalData';
import {
  DEMO_STAFF_SESSIONS,
  EXTRA_WORKFLOW_DRAFT_NOTE,
  INITIAL_AUDIT_LOGS,
  INITIAL_MEDIA_ASSETS,
  INITIAL_ROLES,
} from '../data/studioSeedData';
import type {
  Article,
  AuditLogEntry,
  CommentThreadItem,
  Doctor,
  EditorialStatus,
  FeedbackSubmission,
  MediaAsset,
  StaffProfileSession,
  StudioRole,
  SubTopic,
  SystemPermission,
  Topic,
  TopicIconName,
} from '../types/portal';
import {
  computeTopicsWithLiveCounts,
  formatDisplayDate,
  formatIsoDate,
  getPublishedCommentCount,
  getVisiblePublicComments,
} from '../utils/portalLogic';
import {
  SYSTEM_PERMISSIONS,
  canEditArticleRecord,
  convertArticleToBlocks,
  createRevisionSnapshot,
  getDefaultUserIdForRole,
  getStudioActorId,
  isPrivilegedAdminRole,
  isRecordOwnedByViewer,
  slugifyTitle,
} from '../utils/studioLogic';

import { getDoctorForSession } from '../utils/doctorQaLogic';
import { getSafeBackAction } from '../utils/mobileAppLogic';

interface PortalContextValue {
  pathname: string;
  search: string;
  hash: string;
  navigate: (to: string) => void;
  goBack: (fallbackPath?: string) => void;
  isSearchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;

  // Dynamic Portal Entities
  articles: Article[];
  publishedArticles: Article[];
  topics: Topic[];
  doctors: Doctor[];
  mediaAssets: MediaAsset[];
  roles: StudioRole[];
  auditLogs: AuditLogEntry[];
  feedbackItems: FeedbackSubmission[];
  session: StaffProfileSession;

  // Reader Engagement
  likedSlugs: Record<string, boolean>;
  toggleLike: (slug: string) => void;
  getLikeCount: (slug: string, baseLikes: number) => number;
  bookmarkedSlugs: Record<string, boolean>;
  toggleBookmark: (slug: string) => void;
  bookmarkedArticles: Article[];
  getCommentsForArticle: (slug: string, baseComments?: CommentThreadItem[]) => CommentThreadItem[];
  addCommentToArticle: (slug: string, comment: CommentThreadItem) => void;
  getCommentCount: (slug: string, baseCount?: number) => number;
  submitFeedback: (input: {
    name: string;
    email: string;
    message: string;
    articleSlug?: string;
    articleTitle?: string;
  }) => FeedbackSubmission;
  resolveFeedback: (id: string) => void;

  // Studio Auth & RBAC
  switchSession: (next: StaffProfileSession) => void;
  hasPermission: (perm: SystemPermission) => boolean;
  activeRolePermissions: SystemPermission[];
  createCustomRole: (input: {
    name: string;
    description: string;
    permissions: SystemPermission[];
  }) => void;
  toggleRolePermission: (roleId: string, perm: SystemPermission) => void;
  deleteCustomRole: (roleId: string) => void;

  // Article Workflow & Block Editor
  saveArticle: (article: Article, revisionNote?: string) => Article;
  updateArticleStatus: (slug: string, status: EditorialStatus, reviewerNote?: string) => void;
  reverifyArticleFreshness: (slug: string) => void;
  deleteArticle: (slug: string) => void;

  // Media Library
  addMediaAsset: (asset: MediaAsset) => void;
  updateMediaAsset: (
    id: string,
    patch: Partial<Pick<MediaAsset, 'title' | 'altText' | 'caption' | 'credit'>>
  ) => void;
  deleteMediaAsset: (id: string) => void;

  // Dynamic Topic Tree
  addTopic: (topic: Omit<Topic, 'totalGuides'>) => void;
  updateTopic: (
    slug: string,
    patch: { name: string; description: string; icon: TopicIconName }
  ) => void;
  deleteTopic: (slug: string) => void;
  addSubTopic: (topicSlug: string, subTopic: SubTopic) => void;
  updateSubTopic: (
    topicSlug: string,
    subSlug: string,
    patch: { name: string; description: string }
  ) => void;
  deleteSubTopic: (topicSlug: string, subSlug: string) => void;

  // Q&A Moderation & Doctor Verification
  approveComment: (articleSlug: string, commentId: string) => void;
  rejectComment: (articleSlug: string, commentId: string) => void;
  addDoctorReply: (
    articleSlug: string,
    commentId: string,
    body: string,
    doctorSlugOverride?: string
  ) => void;
  toggleDoctorVerified: (doctorSlug: string, registrationId?: string) => void;
  addDoctor: (input: {
    name: string;
    credentials: string;
    specialty: string;
    affiliation: string;
    bio: string;
    registrationId?: string;
  }) => void;
  updateDoctor: (
    doctorSlug: string,
    patch: Partial<
      Pick<Doctor, 'name' | 'credentials' | 'specialty' | 'affiliation' | 'bio' | 'registrationId'>
    >
  ) => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

const STORAGE_KEYS = {
  likes: 'kumarsmed_likes_v2',
  bookmarks: 'kumarsmed_bookmarks_v2',
  articles: 'kumarsmed_articles_v2',
  topics: 'kumarsmed_topics_v2',
  doctors: 'kumarsmed_doctors_v2',
  media: 'kumarsmed_media_v2',
  roles: 'kumarsmed_roles_v4',
  legacyRolesV3: 'kumarsmed_roles_v3',
  legacyRolesV2: 'kumarsmed_roles_v2',
  logs: 'kumarsmed_logs_v2',
  feedback: 'kumarsmed_feedback_v2',
  session: 'kumarsmed_session_v2',
};

const INITIAL_FEEDBACK_ITEMS: FeedbackSubmission[] = [
  {
    id: 'fb-initial-1',
    name: 'Dr. Nina Alvarez, PharmD',
    email: 'nina.alvarez@clinicmail.org',
    message:
      'On the Blood Pressure guide, could we add a quick clinical note under Pin #3 reminding patients to rest 5 minutes seated before measuring?',
    articleSlug: 'understanding-hypertension',
    articleTitle: 'How High Blood Pressure Strains Your Arteries and Heart',
    createdAt: 'Dec 01, 2026',
    status: 'open',
  },
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function inferArticleOwnerId(article: Pick<Article, 'ownerId' | 'authorName'>): string {
  if (article.ownerId && article.ownerId.trim()) return article.ownerId.trim();
  const author = (article.authorName || '').toLowerCase();
  if (author.includes('hannah brooks')) return 'usr-author';
  if (author.includes('claire dubois') || author.includes('liam gallagher')) {
    return 'usr-special-author';
  }
  if (author.includes('rajesh kumar')) return 'usr-superadmin';
  return 'usr-admin';
}

function inferActorIdFromName(actorName: string): string {
  const clean = (actorName || '').toLowerCase();
  if (clean.includes('hannah brooks')) return 'usr-author';
  if (clean.includes('claire dubois') || clean.includes('liam gallagher')) {
    return 'usr-special-author';
  }
  if (clean.includes('rajesh kumar')) return 'usr-superadmin';
  if (clean.includes('reader') || clean.includes('guest')) return 'usr-reader';
  return 'usr-admin';
}

function loadInitialRoles(): StudioRole[] {
  const allPermKeys = SYSTEM_PERMISSIONS.map((p) => p.key);
  const canonicalIds = new Set(INITIAL_ROLES.map((r) => r.id));

  const v4Raw = readStorage<StudioRole[] | null>(STORAGE_KEYS.roles, null);
  if (Array.isArray(v4Raw) && v4Raw.length > 0) {
    const customRoles = v4Raw.filter((r) => !r.isPrimaryLocked && !canonicalIds.has(r.id));
    const primaryRoles = INITIAL_ROLES.map((base) => {
      const saved = v4Raw.find((r) => r.id === base.id);
      if (base.id === 'superadmin') return { ...base, permissions: allPermKeys };
      return saved ? { ...base, permissions: saved.permissions } : base;
    });
    return [...primaryRoles, ...customRoles];
  }

  const legacyRaw =
    readStorage<StudioRole[] | null>(STORAGE_KEYS.legacyRolesV3, null) ??
    readStorage<StudioRole[] | null>(STORAGE_KEYS.legacyRolesV2, null);
  if (Array.isArray(legacyRaw) && legacyRaw.length > 0) {
    const legacyRemovedIds = new Set(['moderator', 'senior-medical-reviewer']);
    const customRoles = legacyRaw.filter(
      (r) => !r.isPrimaryLocked && !canonicalIds.has(r.id) && !legacyRemovedIds.has(r.id)
    );
    const migrated = [...INITIAL_ROLES, ...customRoles];
    writeStorage(STORAGE_KEYS.roles, migrated);
    return migrated;
  }

  return INITIAL_ROLES;
}

function loadInitialSession(): StaffProfileSession {
  const saved = readStorage<StaffProfileSession | null>(STORAGE_KEYS.session, null);
  if (!saved) return DEMO_STAFF_SESSIONS[0];

  if (saved.roleId === 'moderator') {
    const mapped = DEMO_STAFF_SESSIONS.find((s) => s.roleId === 'author') ?? DEMO_STAFF_SESSIONS[3];
    writeStorage(STORAGE_KEYS.session, mapped);
    return mapped;
  }
  if (saved.roleId === 'senior-medical-reviewer') {
    const mapped = DEMO_STAFF_SESSIONS.find((s) => s.roleId === 'admin') ?? DEMO_STAFF_SESSIONS[1];
    writeStorage(STORAGE_KEYS.session, mapped);
    return mapped;
  }

  const matched = INITIAL_ROLES.find((r) => r.id === saved.roleId);
  const normalized: StaffProfileSession = {
    ...saved,
    userId: saved.userId || getDefaultUserIdForRole(saved.roleId),
    roleName: matched?.name ?? saved.roleName,
  };
  return normalized;
}

function buildInitialDoctors(): Doctor[] {
  return MEDICAL_DOCTORS.map((doc, idx) => ({
    ...doc,
    verified: true,
    registrationId: doc.registrationId ?? `NPI-${840120 + idx * 173}`,
  }));
}

function buildInitialArticles(): Article[] {
  const seeded = MEDICAL_ARTICLES.map((art, idx) => {
    const blocks = convertArticleToBlocks(art);
    const comments = [...art.comments];
    if (art.slug === 'understanding-hypertension') {
      comments.unshift({
        id: 'pending-demo-bp-1',
        authorName: 'David K.',
        question:
          'Does checking blood pressure right after climbing stairs give a falsely high reading?',
        createdAt: 'Dec 01, 2026',
        status: 'pending',
        replies: [],
      });
    } else if (art.slug === 'skin-barrier-eczema-guide') {
      comments.unshift({
        id: 'pending-demo-eczema-1',
        authorName: 'Meera P.',
        question:
          'Is lukewarm water better than cool water when bathing a toddler during an eczema flare?',
        createdAt: 'Dec 02, 2026',
        status: 'published',
        replies: [],
      });
    } else if (art.slug === 'asthma-airways-visual-guide') {
      comments.unshift(
        {
          id: 'pending-demo-asthma-1',
          authorName: 'Nadia S.',
          question:
            'How soon after using a steroid controller inhaler should I rinse my mouth?',
          createdAt: 'Dec 02, 2026',
          status: 'pending',
          replies: [],
        },
        {
          id: 'pub-demo-asthma-2',
          authorName: 'Carlos R.',
          question:
            'Does using a spacer really deliver more medicine into the lower bronchial airways?',
          createdAt: 'Nov 30, 2026',
          status: 'published',
          replies: [],
        }
      );
    } else if (art.slug === 'insulin-glucose-type-2-diabetes') {
      comments.unshift({
        id: 'pub-demo-diabetes-2',
        authorName: 'Farhana T.',
        question:
          'Does a 15-minute walk after dinner really flatten post-meal glucose spikes?',
        createdAt: 'Dec 01, 2026',
        status: 'published',
        replies: [],
      });
    } else if (art.slug === 'childhood-ear-infection-anatomy') {
      comments.unshift({
        id: 'pub-demo-ear-1',
        authorName: 'Samira A.',
        question:
          'When does a mild middle ear infection need antibiotics versus watchful waiting?',
        createdAt: 'Dec 01, 2026',
        status: 'published',
        replies: [],
      });
    } else if (art.slug === 'migraine-aura-brain-pathways') {
      comments.unshift({
        id: 'pub-demo-migraine-1',
        authorName: 'Daniel W.',
        question:
          'Can visual aura happen without a throbbing headache afterward?',
        createdAt: 'Nov 29, 2026',
        status: 'published',
        replies: [],
      });
    }
    const publishedCount = getPublishedCommentCount(comments);
    return {
      ...art,
      id: art.id ?? `art-${idx + 1}`,
      ownerId: inferArticleOwnerId(art),
      authorSlug: art.authorSlug ?? 'hannah-brooks',
      editorialStatus: 'published' as EditorialStatus,
      lastReviewedIso:
        art.slug === 'thyroid-tsh-hormone-loop' ? '2025-10-15' : art.updatedIso,
      updatedAt:
        art.slug === 'thyroid-tsh-hormone-loop' ? 'Oct 15, 2025' : art.updatedAt,
      updatedIso:
        art.slug === 'thyroid-tsh-hormone-loop' ? '2025-10-15' : art.updatedIso,
      views: 1850 + (12 - idx) * 640,
      metaTitle: art.metaTitle ?? art.title.slice(0, 58),
      metaDescription: art.metaDescription ?? art.summary.slice(0, 152),
      comments,
      commentCount: publishedCount,
      contentBlocks: blocks,
      revisions: art.revisions ?? [
        {
          id: `rev-init-${idx + 1}`,
          timestamp: art.updatedAt,
          actorName: art.reviewerName,
          status: 'published',
          summaryNote: 'Clinical board verification & publication',
          blockCount: blocks.length,
          pinCount: art.pins.length,
        },
      ],
    };
  });

  // Add 1 realistic article currently in Medical Review so reviewers see an active queue
  const reviewDraft: Article = {
    ...seeded[0],
    id: 'art-review-12',
    slug: 'sleep-apnea-upper-airway-guide',
    title: 'How Obstructive Sleep Apnea Narrows the Upper Airway',
    metaTitle: 'Obstructive Sleep Apnea & Airway Collapse Guide',
    metaDescription:
      'Visual guide explaining throat muscle relaxation during sleep, snoring vs apnea pauses, and how CPAP keeps airways open.',
    summary:
      'Explore how soft-tissue relaxation narrows the upper airway during deep sleep and how steady CPAP airflow prevents nighttime oxygen dips.',
    topicSlug: 'pulmonology',
    topicName: 'Pulmonology',
    subTopicSlug: 'sleep-apnea',
    subTopicName: 'Sleep Apnea',
    authorName: 'Hannah Brooks, MS',
    ownerId: 'usr-author',
    reviewerSlug: 'dr-claire-dubois',
    reviewerName: 'Dr. Claire Dubois',
    reviewerCredentials: 'MD, FCCP',
    updatedAt: 'Dec 01, 2026',
    updatedIso: '2026-12-01',
    lastReviewedIso: '2026-12-01',
    editorialStatus: 'in_review',
    reviewerNote: EXTRA_WORKFLOW_DRAFT_NOTE,
    readMinutes: 5,
    views: 0,
    featured: false,
    likes: 0,
    commentCount: 0,
    diagramImageUrl: '/src/assets/images/diagram_lungs_asthma_1796233439905.jpg',
    diagramSvgVariant: undefined,
    diagramCaption: 'Fig 1. Upper airway relaxation and gentle CPAP positive pressure stent.',
    pins: [
      {
        number: 1,
        xPercent: 48,
        yPercent: 34,
        label: 'Soft Palate & Pharyngeal Airway',
        plainExplanation:
          'When throat muscles relax deeply during sleep, the airway narrows and vibrates, causing snoring or brief airflow pauses.',
        clinicalNote: 'Overnight sleep studies track apnea-hypopnea events per hour.',
      },
    ],
    comments: [],
    contentBlocks: [
      {
        id: 'sa-kt',
        type: 'key_takeaways',
        title: 'Key Takeaways',
        items: [
          'Obstructive sleep apnea occurs when upper airway tissues repeatedly narrow during sleep.',
          'Morning headaches, unrefreshing sleep, and witnessed breathing pauses are common clues.',
        ],
      },
      {
        id: 'sa-h2',
        type: 'rich_text',
        headingLevel: 'h2',
        heading: 'Why the Airway Narrows During Sleep',
        body: 'During REM and deep sleep, muscles supporting the tongue and soft palate naturally relax. In narrowed airways, negative breathing suction pulls soft tissue inward.',
        bullets: ['Loud habitual snoring', 'Waking up gasping', 'Daytime fatigue'],
      },
      {
        id: 'sa-diag',
        type: 'pinned_diagram',
        title: 'Interactive Airway View',
        imageUrl: '/src/assets/images/diagram_lungs_asthma_1796233439905.jpg',
        altText: 'Diagram illustrating bronchial and upper airway narrowing during sleep apnea',
        caption: 'Fig 1. Tap pin #1 to see how airway pressure maintains an open passage.',
        pins: [
          {
            number: 1,
            xPercent: 48,
            yPercent: 34,
            label: 'Upper Airway Resistance Zone',
            plainExplanation:
              'Gentle continuous air pressure keeps this soft tissue passage comfortably open all night.',
            clinicalNote: 'Even 4 hours of nightly CPAP reduces daytime sleepiness.',
          },
        ],
      },
    ],
  };

  return [reviewDraft, ...seeded];
}

function syncArticleFieldsFromBlocks(article: Article): Article {
  const blocks = article.contentBlocks ?? [];
  const ktBlock = blocks.find(
    (b): b is Extract<typeof blocks[number], { type: 'key_takeaways' }> =>
      b.type === 'key_takeaways'
  );
  const pinnedBlock = blocks.find(
    (b): b is Extract<typeof blocks[number], { type: 'pinned_diagram' }> =>
      b.type === 'pinned_diagram'
  );
  const splitBlock = blocks.find(
    (b): b is Extract<typeof blocks[number], { type: 'image_split' }> =>
      b.type === 'image_split'
  );
  const stepBlock = blocks.find(
    (b): b is Extract<typeof blocks[number], { type: 'step_procedure' }> =>
      b.type === 'step_procedure'
  );
  const redFlagBlock = blocks.find(
    (b): b is Extract<typeof blocks[number], { type: 'red_flag' }> =>
      b.type === 'red_flag'
  );
  const richBlocks = blocks.filter(
    (b): b is Extract<typeof blocks[number], { type: 'rich_text' }> =>
      b.type === 'rich_text'
  );

  const plainWords = blocks
    .map((b) => {
      if (b.type === 'rich_text') return `${b.heading} ${b.body} ${b.bullets.join(' ')}`;
      if (b.type === 'key_takeaways') return b.items.join(' ');
      if (b.type === 'image_split') return `${b.heading} ${b.body}`;
      if (b.type === 'step_procedure')
        return b.steps.map((s) => `${s.title} ${s.description}`).join(' ');
      if (b.type === 'faq')
        return b.items.map((f) => `${f.question} ${f.answer}`).join(' ');
      return '';
    })
    .join(' ')
    .trim()
    .split(/\s+/).length;

  const pins = pinnedBlock?.pins ?? article.pins ?? [];
  const diagramImageUrl =
    pinnedBlock?.imageUrl || splitBlock?.imageUrl || article.diagramImageUrl || '';

  return {
    ...article,
    pins,
    hasInteractiveDiagram: Boolean(pinnedBlock || pins.length > 0),
    diagramImageUrl: diagramImageUrl || undefined,
    diagramSvgVariant: pinnedBlock?.svgVariant ?? article.diagramSvgVariant,
    diagramCaption:
      pinnedBlock?.caption || splitBlock?.caption || article.diagramCaption || '',
    keyTakeaways: ktBlock?.items ?? article.keyTakeaways ?? [],
    steps: stepBlock?.steps ?? article.steps ?? [],
    redFlags: redFlagBlock?.warnings ?? article.redFlags ?? [],
    summary:
      article.summary.trim() ||
      richBlocks[0]?.body.slice(0, 180) ||
      'Doctor-reviewed visual medical guide.',
    readMinutes: Math.max(2, Math.round(plainWords / 140)),
  };
}

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
    hash: window.location.hash || '',
  }));
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const [articles, setArticles] = useState<Article[]>(() => {
    const saved = readStorage<Article[] | null>(STORAGE_KEYS.articles, null);
    if (!Array.isArray(saved) || saved.length === 0) return buildInitialArticles();
    return saved.map((art) => ({
      ...art,
      ownerId: inferArticleOwnerId(art),
    }));
  });
  const [rawTopics, setRawTopics] = useState<Topic[]>(() =>
    readStorage<Topic[]>(STORAGE_KEYS.topics, MEDICAL_TOPICS)
  );
  const [doctors, setDoctors] = useState<Doctor[]>(() =>
    readStorage<Doctor[]>(STORAGE_KEYS.doctors, buildInitialDoctors())
  );
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>(() => {
    const saved = readStorage<MediaAsset[] | null>(STORAGE_KEYS.media, null);
    if (!Array.isArray(saved) || saved.length === 0) return INITIAL_MEDIA_ASSETS;
    const seedById = new Map(INITIAL_MEDIA_ASSETS.map((m) => [m.id, m]));
    return saved.map((m) => {
      const seeded = seedById.get(m.id);
      return {
        ...m,
        ownerId: m.ownerId || seeded?.ownerId || inferActorIdFromName(m.ownerName || m.credit),
        ownerName: m.ownerName || seeded?.ownerName,
      };
    });
  });
  const [roles, setRoles] = useState<StudioRole[]>(() => loadInitialRoles());
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    const saved = readStorage<AuditLogEntry[] | null>(STORAGE_KEYS.logs, null);
    if (!Array.isArray(saved) || saved.length === 0) return INITIAL_AUDIT_LOGS;
    const seedById = new Map(INITIAL_AUDIT_LOGS.map((l) => [l.id, l]));
    return saved.map((l) => {
      const seeded = seedById.get(l.id);
      return {
        ...l,
        actorId: l.actorId || seeded?.actorId || inferActorIdFromName(l.actorName),
      };
    });
  });
  const [feedbackItems, setFeedbackItems] = useState<FeedbackSubmission[]>(() =>
    readStorage<FeedbackSubmission[]>(STORAGE_KEYS.feedback, INITIAL_FEEDBACK_ITEMS)
  );
  const [session, setSession] = useState<StaffProfileSession>(() => loadInitialSession());
  const [likedSlugs, setLikedSlugs] = useState<Record<string, boolean>>(() =>
    readStorage<Record<string, boolean>>(STORAGE_KEYS.likes, {})
  );
  const [bookmarkedSlugs, setBookmarkedSlugs] = useState<Record<string, boolean>>(() =>
    readStorage<Record<string, boolean>>(STORAGE_KEYS.bookmarks, {
      'understanding-hypertension': true,
    })
  );

  const appendAuditLog = useCallback(
    (action: string, target: string, actorOverride?: StaffProfileSession) => {
      const actor = actorOverride ?? session;
      const now = new Date();
      const timestamp = now.toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const entry: AuditLogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        actorId: getStudioActorId(actor),
        actorName: actor.name,
        actorRole: actor.roleName,
        action,
        target,
        timestamp,
      };
      setAuditLogs((prev) => {
        const next = [entry, ...prev].slice(0, 60);
        writeStorage(STORAGE_KEYS.logs, next);
        return next;
      });
    },
    [session]
  );

  const navDepthRef = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import('../pages/ExplorePage');
      void import('../pages/TopicsPage');
      void import('../pages/ProfilePage');
      void import('../pages/ArticlePage');
      void import('../pages/AuthPage');
    }, 500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      navDepthRef.current = Math.max(0, navDepthRef.current - 1);
      setLocationState({
        pathname: window.location.pathname || '/',
        search: window.location.search || '',
        hash: window.location.hash || '',
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigate = useCallback((to: string) => {
    const url = new URL(to, window.location.origin);
    navDepthRef.current += 1;
    window.history.pushState({}, '', `${url.pathname}${url.search}${url.hash}`);
    setLocationState({
      pathname: url.pathname || '/',
      search: url.search || '',
      hash: url.hash || '',
    });
    setIsSearchOpen(false);

    if (url.hash) {
      const targetId = url.hash.slice(1);
      window.requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const goBack = useCallback(
    (fallbackPath = '/') => {
      const action = getSafeBackAction(navDepthRef.current, fallbackPath);
      if (action === 'history') {
        window.history.back();
        return;
      }
      navigate(action);
    },
    [navigate]
  );

  const openSearch = useCallback(() => setIsSearchOpen(true), []);
  const closeSearch = useCallback(() => setIsSearchOpen(false), []);

  const publishedArticles = useMemo(
    () => articles.filter((a) => (a.editorialStatus ?? 'published') === 'published'),
    [articles]
  );

  const topics = useMemo(
    () => computeTopicsWithLiveCounts(rawTopics, publishedArticles),
    [rawTopics, publishedArticles]
  );

  const bookmarkedArticles = useMemo(
    () => publishedArticles.filter((a) => bookmarkedSlugs[a.slug]),
    [publishedArticles, bookmarkedSlugs]
  );

  const toggleLike = useCallback((slug: string) => {
    setLikedSlugs((prev) => {
      const next = { ...prev, [slug]: !prev[slug] };
      writeStorage(STORAGE_KEYS.likes, next);
      return next;
    });
  }, []);

  const getLikeCount = useCallback(
    (slug: string, baseLikes: number) => baseLikes + (likedSlugs[slug] ? 1 : 0),
    [likedSlugs]
  );

  const toggleBookmark = useCallback((slug: string) => {
    setBookmarkedSlugs((prev) => {
      const next = { ...prev, [slug]: !prev[slug] };
      writeStorage(STORAGE_KEYS.bookmarks, next);
      return next;
    });
  }, []);

  const getCommentsForArticle = useCallback(
    (slug: string, baseComments: CommentThreadItem[] = []) => {
      const found = articles.find((a) => a.slug === slug);
      return getVisiblePublicComments(found ? found.comments : baseComments);
    },
    [articles]
  );

  const addCommentToArticle = useCallback(
    (slug: string, comment: CommentThreadItem) => {
      setArticles((prev) => {
        const next = prev.map((a) => {
          if (a.slug !== slug) return a;
          const updatedComments = [comment, ...a.comments];
          return {
            ...a,
            comments: updatedComments,
            commentCount: getPublishedCommentCount(updatedComments),
          };
        });
        writeStorage(STORAGE_KEYS.articles, next);
        return next;
      });
      appendAuditLog('Submitted reader Q&A (Pending review)', slug);
    },
    [appendAuditLog]
  );

  const getCommentCount = useCallback(
    (slug: string, baseCount = 0) => {
      const found = articles.find((a) => a.slug === slug);
      return found ? getPublishedCommentCount(found.comments) : baseCount;
    },
    [articles]
  );

  const submitFeedback = useCallback(
    (input: {
      name: string;
      email: string;
      message: string;
      articleSlug?: string;
      articleTitle?: string;
    }) => {
      const entry: FeedbackSubmission = {
        id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: input.name.trim(),
        email: input.email.trim(),
        message: input.message.trim(),
        articleSlug: input.articleSlug,
        articleTitle: input.articleTitle,
        createdAt: formatDisplayDate(),
        status: 'open',
      };
      setFeedbackItems((prev) => {
        const next = [entry, ...prev];
        writeStorage(STORAGE_KEYS.feedback, next);
        return next;
      });
      appendAuditLog(
        'Received reader correction / feedback',
        input.articleTitle || input.name.trim()
      );
      return entry;
    },
    [appendAuditLog]
  );

  const resolveFeedback = useCallback(
    (id: string) => {
      setFeedbackItems((prev) => {
        const target = prev.find((f) => f.id === id);
        const next = prev.map((f) =>
          f.id === id ? { ...f, status: 'resolved' as const } : f
        );
        writeStorage(STORAGE_KEYS.feedback, next);
        if (target) {
          appendAuditLog(
            'Resolved reader feedback / correction',
            target.articleTitle || target.name
          );
        }
        return next;
      });
    },
    [appendAuditLog]
  );

  const switchSession = useCallback((next: StaffProfileSession) => {
    setSession(next);
    writeStorage(STORAGE_KEYS.session, next);
  }, []);

  const activeRolePermissions = useMemo<SystemPermission[]>(() => {
    const role = roles.find((r) => r.id === session.roleId);
    return role ? role.permissions : [];
  }, [roles, session.roleId]);

  const hasPermission = useCallback(
    (perm: SystemPermission) => activeRolePermissions.includes(perm),
    [activeRolePermissions]
  );

  const createCustomRole = useCallback(
    (input: { name: string; description: string; permissions: SystemPermission[] }) => {
      const cleanName = input.name.trim();
      if (!cleanName) return;
      const newRole: StudioRole = {
        id: `role-${Date.now()}`,
        name: cleanName,
        description: input.description.trim() || 'Custom editorial workspace role.',
        isPrimaryLocked: false,
        permissions: input.permissions,
      };
      setRoles((prev) => {
        const next = [...prev, newRole];
        writeStorage(STORAGE_KEYS.roles, next);
        return next;
      });
      appendAuditLog('Created custom RBAC role', cleanName);
    },
    [appendAuditLog]
  );

  const toggleRolePermission = useCallback(
    (roleId: string, perm: SystemPermission) => {
      setRoles((prev) => {
        const next = prev.map((r) => {
          if (r.id !== roleId) return r;
          if (r.id === 'superadmin') return r;
          const exists = r.permissions.includes(perm);
          return {
            ...r,
            permissions: exists
              ? r.permissions.filter((p) => p !== perm)
              : [...r.permissions, perm],
          };
        });
        writeStorage(STORAGE_KEYS.roles, next);
        return next;
      });
      appendAuditLog(`Toggled permission (${perm})`, roleId);
    },
    [appendAuditLog]
  );

  const deleteCustomRole = useCallback(
    (roleId: string) => {
      setRoles((prev) => {
        const target = prev.find((r) => r.id === roleId);
        if (!target || target.isPrimaryLocked) return prev;
        const next = prev.filter((r) => r.id !== roleId);
        writeStorage(STORAGE_KEYS.roles, next);
        appendAuditLog('Deleted custom RBAC role', target.name);
        return next;
      });
    },
    [appendAuditLog]
  );

  const saveArticle = useCallback(
    (rawArticle: Article, revisionNote?: string): Article => {
      const viewerId = getStudioActorId(session);
      const syncedBase = syncArticleFieldsFromBlocks(rawArticle);
      const rev = createRevisionSnapshot(
        syncedBase,
        session.name,
        revisionNote ||
          (syncedBase.editorialStatus === 'published'
            ? 'Published update'
            : syncedBase.editorialStatus === 'in_review'
              ? 'Submitted for medical review'
              : 'Saved editorial snapshot')
      );
      const synced: Article = {
        ...syncedBase,
        ownerId: syncedBase.ownerId || viewerId,
        revisions: [rev, ...(syncedBase.revisions ?? [])].slice(0, 15),
      };
      let allowed = true;
      setArticles((prev) => {
        const existsIdx = prev.findIndex(
          (a) =>
            (synced.id && a.id === synced.id) || a.slug === synced.slug
        );
        if (existsIdx >= 0) {
          const existingArticle = prev[existsIdx];
          if (
            !isPrivilegedAdminRole(session.roleId) &&
            !canEditArticleRecord(
              existingArticle.authorName,
              session.name,
              hasPermission,
              existingArticle.ownerId,
              viewerId
            )
          ) {
            allowed = false;
            return prev;
          }
        }
        const next =
          existsIdx >= 0
            ? prev.map((a, idx) => (idx === existsIdx ? synced : a))
            : [synced, ...prev];
        writeStorage(STORAGE_KEYS.articles, next);
        return next;
      });
      if (allowed) {
        appendAuditLog(
          synced.editorialStatus === 'published'
            ? 'Saved & published medical guide'
            : 'Saved article draft',
          synced.title
        );
      }
      return synced;
    },
    [appendAuditLog, hasPermission, session]
  );

  const updateArticleStatus = useCallback(
    (slug: string, status: EditorialStatus, reviewerNote?: string) => {
      const viewerId = getStudioActorId(session);
      if (status === 'published' && !hasPermission('publish_article') && !hasPermission('review_approve_article')) {
        return;
      }
      if (status === 'changes_requested' && !hasPermission('review_approve_article')) {
        return;
      }
      if (status === 'in_review' && !hasPermission('submit_for_review')) {
        return;
      }
      const todayDisplay = formatDisplayDate();
      const todayIso = formatIsoDate();
      let targetTitle: string | null = null;
      setArticles((prev) => {
        const next = prev.map((a) => {
          if (a.slug !== slug) return a;
          if (
            !isPrivilegedAdminRole(session.roleId) &&
            !isRecordOwnedByViewer(a.ownerId, a.authorName, viewerId, session.name)
          ) {
            return a;
          }
          targetTitle = a.title;
          const updated: Article = {
            ...a,
            editorialStatus: status,
            reviewerNote: reviewerNote ?? a.reviewerNote,
            updatedAt: status === 'published' ? todayDisplay : a.updatedAt,
            updatedIso: status === 'published' ? todayIso : a.updatedIso,
            lastReviewedIso: status === 'published' ? todayIso : a.lastReviewedIso,
          };
          const rev = createRevisionSnapshot(
            updated,
            session.name,
            `Status → ${status.replace('_', ' ')}`
          );
          return {
            ...updated,
            revisions: [rev, ...(a.revisions ?? [])].slice(0, 15),
          };
        });
        if (targetTitle) {
          writeStorage(STORAGE_KEYS.articles, next);
        }
        return next;
      });
      if (targetTitle) {
        appendAuditLog(`Changed workflow status to ${status}`, targetTitle);
      }
    },
    [appendAuditLog, hasPermission, session]
  );

  const reverifyArticleFreshness = useCallback(
    (slug: string) => {
      const todayDisplay = formatDisplayDate();
      const todayIso = formatIsoDate();
      let targetTitle = slug;
      setArticles((prev) => {
        const next = prev.map((a) => {
          if (a.slug !== slug) return a;
          targetTitle = a.title;
          return {
            ...a,
            updatedAt: todayDisplay,
            updatedIso: todayIso,
            lastReviewedIso: todayIso,
          };
        });
        writeStorage(STORAGE_KEYS.articles, next);
        return next;
      });
      appendAuditLog('Completed 12-month clinical freshness re-verification', targetTitle);
    },
    [appendAuditLog]
  );

  const deleteArticle = useCallback(
    (slug: string) => {
      const viewerId = getStudioActorId(session);
      let deletedTitle: string | null = null;
      setArticles((prev) => {
        const target = prev.find((a) => a.slug === slug);
        if (!target) return prev;
        const canDelete =
          hasPermission('edit_any_article') ||
          (hasPermission('edit_own_article') &&
            isRecordOwnedByViewer(target.ownerId, target.authorName, viewerId, session.name));
        if (!canDelete) return prev;
        deletedTitle = target.title;
        const next = prev.filter((a) => a.slug !== slug);
        writeStorage(STORAGE_KEYS.articles, next);
        return next;
      });
      if (deletedTitle) {
        appendAuditLog('Deleted draft guide', deletedTitle);
      }
    },
    [appendAuditLog, hasPermission, session]
  );

  const addMediaAsset = useCallback(
    (asset: MediaAsset) => {
      const stamped: MediaAsset = {
        ...asset,
        ownerId: asset.ownerId || getStudioActorId(session),
        ownerName: asset.ownerName || session.name,
      };
      setMediaAssets((prev) => {
        const next = [stamped, ...prev];
        writeStorage(STORAGE_KEYS.media, next);
        return next;
      });
      appendAuditLog('Uploaded & optimized WebP media asset', stamped.title);
    },
    [appendAuditLog, session]
  );

  const updateMediaAsset = useCallback(
    (
      id: string,
      patch: Partial<Pick<MediaAsset, 'title' | 'altText' | 'caption' | 'credit'>>
    ) => {
      const viewerId = getStudioActorId(session);
      let targetTitle: string | null = null;
      setMediaAssets((prev) => {
        const next = prev.map((m) => {
          if (m.id !== id) return m;
          if (
            !isPrivilegedAdminRole(session.roleId) &&
            !isRecordOwnedByViewer(m.ownerId, m.ownerName ?? m.credit, viewerId, session.name)
          ) {
            return m;
          }
          targetTitle = patch.title ?? m.title;
          return { ...m, ...patch };
        });
        if (targetTitle) {
          writeStorage(STORAGE_KEYS.media, next);
        }
        return next;
      });
      if (targetTitle) {
        appendAuditLog('Updated media asset metadata', targetTitle);
      }
    },
    [appendAuditLog, session]
  );

  const deleteMediaAsset = useCallback(
    (id: string) => {
      const viewerId = getStudioActorId(session);
      let deletedTitle: string | null = null;
      setMediaAssets((prev) => {
        const target = prev.find((m) => m.id === id);
        if (!target) return prev;
        if (
          !isPrivilegedAdminRole(session.roleId) &&
          !isRecordOwnedByViewer(
            target.ownerId,
            target.ownerName ?? target.credit,
            viewerId,
            session.name
          )
        ) {
          return prev;
        }
        deletedTitle = target.title;
        const next = prev.filter((m) => m.id !== id);
        writeStorage(STORAGE_KEYS.media, next);
        return next;
      });
      if (deletedTitle) {
        appendAuditLog('Removed media asset', deletedTitle);
      }
    },
    [appendAuditLog, session]
  );

  const addTopic = useCallback(
    (input: Omit<Topic, 'totalGuides'>) => {
      setRawTopics((prev) => {
        if (prev.some((t) => t.slug === input.slug)) return prev;
        const created: Topic = {
          ...input,
          totalGuides: 0,
        };
        const next = [...prev, created];
        writeStorage(STORAGE_KEYS.topics, next);
        return next;
      });
      appendAuditLog('Created main medical topic', input.name);
    },
    [appendAuditLog]
  );

  const updateTopic = useCallback(
    (slug: string, patch: { name: string; description: string; icon: TopicIconName }) => {
      setRawTopics((prev) => {
        const next = prev.map((t) =>
          t.slug === slug
            ? {
                ...t,
                name: patch.name.trim() || t.name,
                description: patch.description.trim() || t.description,
                icon: patch.icon,
              }
            : t
        );
        writeStorage(STORAGE_KEYS.topics, next);
        return next;
      });
      appendAuditLog('Updated medical specialty', patch.name.trim() || slug);
    },
    [appendAuditLog]
  );

  const deleteTopic = useCallback(
    (slug: string) => {
      setRawTopics((prev) => {
        const target = prev.find((t) => t.slug === slug);
        const next = prev.filter((t) => t.slug !== slug);
        writeStorage(STORAGE_KEYS.topics, next);
        if (target) appendAuditLog('Deleted medical topic', target.name);
        return next;
      });
    },
    [appendAuditLog]
  );

  const addSubTopic = useCallback(
    (topicSlug: string, subTopic: SubTopic) => {
      setRawTopics((prev) => {
        const next = prev.map((t) => {
          if (t.slug !== topicSlug) return t;
          if (t.subTopics.some((s) => s.slug === subTopic.slug)) return t;
          return {
            ...t,
            subTopics: [...t.subTopics, subTopic],
          };
        });
        writeStorage(STORAGE_KEYS.topics, next);
        return next;
      });
      appendAuditLog('Added sub-topic to taxonomy', `${subTopic.name} (${topicSlug})`);
    },
    [appendAuditLog]
  );

  const updateSubTopic = useCallback(
    (
      topicSlug: string,
      subSlug: string,
      patch: { name: string; description: string }
    ) => {
      setRawTopics((prev) => {
        const next = prev.map((t) => {
          if (t.slug !== topicSlug) return t;
          return {
            ...t,
            subTopics: t.subTopics.map((s) =>
              s.slug === subSlug
                ? {
                    ...s,
                    name: patch.name.trim() || s.name,
                    description: patch.description.trim() || s.description,
                  }
                : s
            ),
          };
        });
        writeStorage(STORAGE_KEYS.topics, next);
        return next;
      });
      appendAuditLog('Updated sub-topic', patch.name.trim() || subSlug);
    },
    [appendAuditLog]
  );

  const deleteSubTopic = useCallback(
    (topicSlug: string, subSlug: string) => {
      setRawTopics((prev) => {
        const next = prev.map((t) => {
          if (t.slug !== topicSlug) return t;
          return {
            ...t,
            subTopics: t.subTopics.filter((s) => s.slug !== subSlug),
          };
        });
        writeStorage(STORAGE_KEYS.topics, next);
        return next;
      });
      appendAuditLog('Deleted sub-topic', `${subSlug} (${topicSlug})`);
    },
    [appendAuditLog]
  );

  const approveComment = useCallback(
    (articleSlug: string, commentId: string) => {
      setArticles((prev) => {
        const next = prev.map((a) => {
          if (a.slug !== articleSlug) return a;
          const updatedComments = a.comments.map((c) =>
            c.id === commentId ? { ...c, status: 'published' as const } : c
          );
          return {
            ...a,
            comments: updatedComments,
            commentCount: getPublishedCommentCount(updatedComments),
          };
        });
        writeStorage(STORAGE_KEYS.articles, next);
        return next;
      });
      appendAuditLog('Approved reader Q&A comment', articleSlug);
    },
    [appendAuditLog]
  );

  const rejectComment = useCallback(
    (articleSlug: string, commentId: string) => {
      setArticles((prev) => {
        const next = prev.map((a) => {
          if (a.slug !== articleSlug) return a;
          const remaining = a.comments.filter((c) => c.id !== commentId);
          return {
            ...a,
            comments: remaining,
            commentCount: getPublishedCommentCount(remaining),
          };
        });
        writeStorage(STORAGE_KEYS.articles, next);
        return next;
      });
      appendAuditLog('Removed flagged reader Q&A comment', articleSlug);
    },
    [appendAuditLog]
  );

  const addDoctorReply = useCallback(
    (articleSlug: string, commentId: string, body: string, doctorSlugOverride?: string) => {
      const trimmedBody = body.trim();
      if (!trimmedBody) return;
      const targetArticle = articles.find((a) => a.slug === articleSlug);
      const doctor =
        (doctorSlugOverride
          ? doctors.find((d) => d.slug === doctorSlugOverride)
          : undefined) ??
        getDoctorForSession(doctors, session) ??
        (targetArticle
          ? doctors.find((d) => d.slug === targetArticle.reviewerSlug)
          : undefined) ??
        doctors[0];
      const reply = {
        id: `rep-${Date.now()}`,
        authorName: `${doctor.name}, ${doctor.credentials}`,
        doctorSlug: doctor.slug,
        credentials: doctor.credentials,
        body: trimmedBody,
        createdAt: formatDisplayDate(),
      };
      setArticles((prev) => {
        const next = prev.map((a) => {
          if (a.slug !== articleSlug) return a;
          const updatedComments = a.comments.map((c) =>
            c.id === commentId
              ? {
                  ...c,
                  status: 'published' as const,
                  replies: [...c.replies, reply],
                }
              : c
          );
          return {
            ...a,
            comments: updatedComments,
            commentCount: getPublishedCommentCount(updatedComments),
          };
        });
        writeStorage(STORAGE_KEYS.articles, next);
        return next;
      });
      appendAuditLog('Published Verified Doctor reply', `${articleSlug} (${doctor.name})`);
    },
    [appendAuditLog, articles, doctors, session]
  );

  const toggleDoctorVerified = useCallback(
    (doctorSlug: string, registrationId?: string) => {
      let targetName = doctorSlug;
      setDoctors((prev) => {
        const next = prev.map((d) => {
          if (d.slug !== doctorSlug) return d;
          targetName = d.name;
          return {
            ...d,
            verified: !d.verified,
            registrationId: registrationId ?? d.registrationId,
          };
        });
        writeStorage(STORAGE_KEYS.doctors, next);
        return next;
      });
      appendAuditLog('Updated physician credential verification', targetName);
    },
    [appendAuditLog]
  );

  const addDoctor = useCallback(
    (input: {
      name: string;
      credentials: string;
      specialty: string;
      affiliation: string;
      bio: string;
      registrationId?: string;
    }) => {
      const cleanName = input.name.trim();
      if (!cleanName) return;
      const slug = slugifyTitle(cleanName) || `dr-${Date.now()}`;
      const words = cleanName.replace(/^Dr\.?\s+/i, '').split(/\s+/);
      const initials =
        words
          .slice(0, 2)
          .map((w) => w.charAt(0).toUpperCase())
          .join('') || 'MD';
      const created: Doctor = {
        slug,
        name: cleanName,
        credentials: input.credentials.trim() || 'MD',
        specialty: input.specialty.trim() || 'Internal Medicine',
        affiliation: input.affiliation.trim() || 'Kumars MED Advisory Panel',
        bio:
          input.bio.trim() ||
          'Board-certified physician reviewing patient-friendly medical guides and visual diagrams.',
        registrationId:
          input.registrationId?.trim() ||
          `NPI-${Math.floor(840000 + Math.random() * 99999)}`,
        verified: true,
        initials,
        accentTone: 'bg-[#064E3B]',
        reviewedCount: 0,
        helpfulLikes: 0,
      };
      setDoctors((prev) => {
        if (prev.some((d) => d.slug === slug)) return prev;
        const next = [...prev, created];
        writeStorage(STORAGE_KEYS.doctors, next);
        return next;
      });
      appendAuditLog('Added Medical Board physician', cleanName);
    },
    [appendAuditLog]
  );

  const updateDoctor = useCallback(
    (
      doctorSlug: string,
      patch: Partial<
        Pick<
          Doctor,
          'name' | 'credentials' | 'specialty' | 'affiliation' | 'bio' | 'registrationId'
        >
      >
    ) => {
      let targetName = doctorSlug;
      setDoctors((prev) => {
        const next = prev.map((d) => {
          if (d.slug !== doctorSlug) return d;
          targetName = patch.name ?? d.name;
          return { ...d, ...patch };
        });
        writeStorage(STORAGE_KEYS.doctors, next);
        return next;
      });
      appendAuditLog('Updated Medical Board profile', targetName);
    },
    [appendAuditLog]
  );

  useEffect(() => {
    const articleMatch = locationState.pathname.match(/^\/article\/([^/]+)$/);
    if (articleMatch) {
      const found = publishedArticles.find(
        (a) => a.slug === decodeURIComponent(articleMatch[1])
      );
      if (found) {
        document.title = `${found.metaTitle || found.title} — Kumars MED`;
        return;
      }
    }
    if (locationState.pathname === '/studio/patients') {
      document.title = 'Patient Directory & Clinical History — Kumars MED Studio';
      return;
    }
    if (locationState.pathname === '/studio/prescriptions') {
      document.title = 'Digital Prescriptions & bKash Unlock — Kumars MED Studio';
      return;
    }
    if (locationState.pathname.startsWith('/studio')) {
      document.title = 'Kumars MED Studio — Medical Content & Review Engine';
      return;
    }
    if (locationState.pathname.startsWith('/rx/')) {
      document.title = 'Digital Prescription & bKash Unlock — Kumars MED';
      return;
    }
    if (locationState.pathname === '/auth') {
      document.title = 'Sign In & Account — Kumars MED';
      return;
    }
    if (locationState.pathname === '/profile') {
      document.title = 'My Reading List & Account — Kumars MED';
      return;
    }
    document.title = 'Kumars MED — Doctor-Reviewed Visual Medical Guides';
  }, [publishedArticles, locationState.pathname]);

  return (
    <PortalContext.Provider
      value={{
        pathname: locationState.pathname,
        search: locationState.search,
        hash: locationState.hash,
        navigate,
        goBack,
        isSearchOpen,
        openSearch,
        closeSearch,
        articles,
        publishedArticles,
        topics,
        doctors,
        mediaAssets,
        roles,
        auditLogs,
        feedbackItems,
        session,
        likedSlugs,
        toggleLike,
        getLikeCount,
        bookmarkedSlugs,
        toggleBookmark,
        bookmarkedArticles,
        getCommentsForArticle,
        addCommentToArticle,
        getCommentCount,
        submitFeedback,
        resolveFeedback,
        switchSession,
        hasPermission,
        activeRolePermissions,
        createCustomRole,
        toggleRolePermission,
        deleteCustomRole,
        saveArticle,
        updateArticleStatus,
        reverifyArticleFreshness,
        deleteArticle,
        addMediaAsset,
        updateMediaAsset,
        deleteMediaAsset,
        addTopic,
        updateTopic,
        deleteTopic,
        addSubTopic,
        updateSubTopic,
        deleteSubTopic,
        approveComment,
        rejectComment,
        addDoctorReply,
        toggleDoctorVerified,
        addDoctor,
        updateDoctor,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error('usePortal must be used within a PortalProvider');
  }
  return ctx;
}
