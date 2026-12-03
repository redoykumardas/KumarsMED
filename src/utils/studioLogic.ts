import type {
  Article,
  ArticleBlock,
  AuditLogEntry,
  BlockType,
  FeedbackSubmission,
  MediaAsset,
  StudioModuleId,
  SystemPermission,
} from '../types/portal';

export interface StudioModuleMeta {
  id: StudioModuleId;
  label: string;
  path: string;
  description: string;
  requiredPermissions: SystemPermission[];
}

export const STUDIO_MODULES: StudioModuleMeta[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/studio',
    description: 'Studio overview KPIs, action queue, and audit activity.',
    requiredPermissions: ['view_dashboard'],
  },
  {
    id: 'prescriptions',
    label: 'Prescriptions & bKash',
    path: '/studio/prescriptions',
    description: 'Issue digital prescriptions and verify bKash TrxID unlocks.',
    requiredPermissions: ['manage_prescriptions'],
  },
  {
    id: 'patients',
    label: 'Patients & History',
    path: '/studio/patients',
    description: 'View and update clinical patient charts and visit timelines.',
    requiredPermissions: ['manage_patients'],
  },
  {
    id: 'articles',
    label: 'Articles & Review',
    path: '/studio/articles',
    description: 'Create, edit, submit, review, and publish medical guides.',
    requiredPermissions: [
      'create_article',
      'edit_own_article',
      'edit_any_article',
      'submit_for_review',
      'review_approve_article',
      'publish_article',
    ],
  },
  {
    id: 'media',
    label: 'Media Library',
    path: '/studio/media',
    description: 'Upload and manage anatomical diagrams and alt-text.',
    requiredPermissions: ['manage_media'],
  },
  {
    id: 'topics',
    label: 'Topic Tree',
    path: '/studio/topics',
    description: 'Organize medical specialties and sub-topic categories.',
    requiredPermissions: ['manage_topics'],
  },
  {
    id: 'moderation',
    label: 'Q&A & Doctors',
    path: '/studio/moderation',
    description: 'Screen reader Q&A comments and verify physician credentials.',
    requiredPermissions: ['moderate_comments', 'verify_doctors'],
  },
  {
    id: 'users',
    label: 'User Management',
    path: '/studio/users',
    description: 'View registered accounts, assign user roles, and oversee team access.',
    requiredPermissions: ['manage_users'],
  },
  {
    id: 'roles',
    label: 'Roles & RBAC',
    path: '/studio/roles',
    description: 'Configure workspace roles, custom roles, and technical permissions.',
    requiredPermissions: ['manage_roles'],
  },
];

export const SYSTEM_PERMISSIONS: {
  key: SystemPermission;
  label: string;
  group: 'Clinical' | 'Editorial' | 'Visuals & Taxonomy' | 'Trust & Admin';
  moduleId: StudioModuleId | 'dashboard';
  moduleLabel: string;
}[] = [
  {
    key: 'view_dashboard',
    label: 'View studio dashboard',
    group: 'Clinical',
    moduleId: 'dashboard',
    moduleLabel: 'Dashboard',
  },
  {
    key: 'manage_prescriptions',
    label: 'Manage digital Rx & bKash',
    group: 'Clinical',
    moduleId: 'prescriptions',
    moduleLabel: 'Prescriptions & bKash',
  },
  {
    key: 'manage_patients',
    label: 'Access patient charts & history',
    group: 'Clinical',
    moduleId: 'patients',
    moduleLabel: 'Patients & History',
  },
  {
    key: 'create_article',
    label: 'Create articles',
    group: 'Editorial',
    moduleId: 'articles',
    moduleLabel: 'Articles & Review',
  },
  {
    key: 'edit_own_article',
    label: 'Edit own drafts',
    group: 'Editorial',
    moduleId: 'articles',
    moduleLabel: 'Articles & Review',
  },
  {
    key: 'edit_any_article',
    label: 'Edit any article',
    group: 'Editorial',
    moduleId: 'articles',
    moduleLabel: 'Articles & Review',
  },
  {
    key: 'submit_for_review',
    label: 'Submit for medical review',
    group: 'Editorial',
    moduleId: 'articles',
    moduleLabel: 'Articles & Review',
  },
  {
    key: 'review_approve_article',
    label: 'Medical review & approve',
    group: 'Editorial',
    moduleId: 'articles',
    moduleLabel: 'Articles & Review',
  },
  {
    key: 'publish_article',
    label: 'Publish live guides',
    group: 'Editorial',
    moduleId: 'articles',
    moduleLabel: 'Articles & Review',
  },
  {
    key: 'manage_media',
    label: 'Upload & optimize media',
    group: 'Visuals & Taxonomy',
    moduleId: 'media',
    moduleLabel: 'Media Library',
  },
  {
    key: 'manage_topics',
    label: 'Manage topic tree',
    group: 'Visuals & Taxonomy',
    moduleId: 'topics',
    moduleLabel: 'Topic Tree',
  },
  {
    key: 'moderate_comments',
    label: 'Moderate Q&A comments',
    group: 'Trust & Admin',
    moduleId: 'moderation',
    moduleLabel: 'Q&A & Doctors',
  },
  {
    key: 'verify_doctors',
    label: 'Verify doctor credentials',
    group: 'Trust & Admin',
    moduleId: 'moderation',
    moduleLabel: 'Q&A & Doctors',
  },
  {
    key: 'manage_users',
    label: 'Manage user accounts & roles',
    group: 'Trust & Admin',
    moduleId: 'users',
    moduleLabel: 'User Management',
  },
  {
    key: 'manage_roles',
    label: 'Manage RBAC roles',
    group: 'Trust & Admin',
    moduleId: 'roles',
    moduleLabel: 'Roles & RBAC',
  },
  {
    key: 'view_audit_logs',
    label: 'View audit logs',
    group: 'Trust & Admin',
    moduleId: 'dashboard',
    moduleLabel: 'Dashboard (Audit Logs)',
  },
];

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function clampPinPercent(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Number(Math.min(95, Math.max(5, value)).toFixed(1));
}

export function createBlockByType(type: BlockType): ArticleBlock {
  const id = `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case 'rich_text':
      return {
        id,
        type: 'rich_text',
        headingLevel: 'h2',
        heading: 'Section Heading',
        body: 'Write clear, plain-language medical guidance here.',
        bullets: [],
      };
    case 'key_takeaways':
      return {
        id,
        type: 'key_takeaways',
        title: 'Key Takeaways',
        items: [
          'Summarize the primary clinical insight in one sentence.',
          'Highlight an actionable step patients can use right away.',
        ],
      };
    case 'image_split':
      return {
        id,
        type: 'image_split',
        layout: 'image_left',
        imageUrl: '/src/assets/images/diagram_heart_hypertension_1796233438400.jpg',
        altText: 'Medical anatomical diagram supporting explanation',
        caption: 'Fig. Anatomical overview',
        heading: 'Visual Comparison',
        body: 'Explain what the reader is seeing in this diagram in everyday language.',
      };
    case 'pinned_diagram':
      return {
        id,
        type: 'pinned_diagram',
        title: 'Interactive Anatomical Guide',
        imageUrl: '/src/assets/images/diagram_heart_hypertension_1796233438400.jpg',
        altText: 'Interactive anatomical diagram with clickable pins',
        caption: 'Fig. Tap numbered pins to explore anatomical landmarks.',
        pins: [
          {
            number: 1,
            xPercent: 48,
            yPercent: 32,
            label: 'Primary Landmark',
            plainExplanation: 'Click anywhere on the image or drag this pin to adjust its position.',
            clinicalNote: 'Coordinates save as responsive percentages.',
          },
        ],
      };
    case 'step_procedure':
      return {
        id,
        type: 'step_procedure',
        title: 'Step-by-Step Care Guide',
        steps: [
          {
            stepNumber: 1,
            title: 'Prepare safely',
            description: 'Describe the first practical step clearly.',
            visualType: 'care',
          },
          {
            stepNumber: 2,
            title: 'Follow through gently',
            description: 'Describe the second step with clear guidance.',
            visualType: 'monitor',
          },
        ],
      };
    case 'red_flag':
      return {
        id,
        type: 'red_flag',
        title: 'When to See a Doctor Immediately',
        warnings: [
          'Seek emergency evaluation if severe chest pain, breathing trouble, or sudden confusion develops.',
        ],
      };
    case 'faq':
      return {
        id,
        type: 'faq',
        title: 'Frequently Asked Questions',
        items: [
          {
            question: 'How soon do symptoms typically improve?',
            answer: 'Most mild cases begin easing within 48 to 72 hours with supportive care.',
          },
        ],
      };
  }
}

export function moveBlock(
  blocks: ArticleBlock[],
  index: number,
  direction: 'up' | 'down'
): ArticleBlock[] {
  const target = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || index >= blocks.length || target < 0 || target >= blocks.length) {
    return blocks;
  }
  const copy = [...blocks];
  const [item] = copy.splice(index, 1);
  copy.splice(target, 0, item);
  return copy;
}

export function insertBlockAfter(
  blocks: ArticleBlock[],
  index: number,
  type: BlockType
): ArticleBlock[] {
  const created = createBlockByType(type);
  const copy = [...blocks];
  copy.splice(index + 1, 0, created);
  return copy;
}

export function convertArticleToBlocks(article: Article): ArticleBlock[] {
  if (article.contentBlocks && article.contentBlocks.length > 0) {
    return article.contentBlocks;
  }

  const blocks: ArticleBlock[] = [
    {
      id: `${article.slug}-kt`,
      type: 'key_takeaways',
      title: 'Key Takeaways',
      items: article.keyTakeaways,
    },
    {
      id: `${article.slug}-sum`,
      type: 'rich_text',
      headingLevel: 'h2',
      heading: 'Overview',
      body: article.sections.summary,
      bullets: [],
    },
    {
      id: `${article.slug}-sym`,
      type: 'rich_text',
      headingLevel: 'h2',
      heading: 'Common Symptoms',
      body: '',
      bullets: article.sections.symptoms,
    },
  ];

  if (article.pins.length > 0 || article.hasInteractiveDiagram) {
    blocks.push({
      id: `${article.slug}-diag`,
      type: 'pinned_diagram',
      title: 'Interactive Visual Guide',
      imageUrl: article.diagramImageUrl ?? '',
      svgVariant: article.diagramSvgVariant,
      altText: article.diagramCaption || article.title,
      caption: article.diagramCaption,
      pins: article.pins,
    });
  }

  if (article.steps.length > 0) {
    blocks.push({
      id: `${article.slug}-steps`,
      type: 'step_procedure',
      title: 'Practical Steps at Home',
      steps: article.steps,
    });
  }

  blocks.push({
    id: `${article.slug}-treat`,
    type: 'rich_text',
    headingLevel: 'h2',
    heading: 'Treatment & Ongoing Care',
    body: article.sections.treatment,
    bullets: [],
  });

  blocks.push({
    id: `${article.slug}-doc`,
    type: 'rich_text',
    headingLevel: 'h2',
    heading: 'When to See a Doctor',
    body: article.sections.whenToSeeDoctor,
    bullets: [],
  });

  if (article.redFlags.length > 0) {
    blocks.push({
      id: `${article.slug}-rf`,
      type: 'red_flag',
      title: 'Emergency Warning Signs',
      warnings: article.redFlags,
    });
  }

  return blocks;
}

export interface SeoCheckItem {
  id: string;
  label: string;
  passed: boolean;
  hint: string;
}

export interface SeoEvaluationResult {
  score: number;
  checks: SeoCheckItem[];
  titleLength: number;
  metaLength: number;
}

export function evaluateSeoChecklist(input: {
  title: string;
  metaTitle?: string;
  metaDescription?: string;
  slug: string;
  topicSlug: string;
  reviewerSlug: string;
  blocks: ArticleBlock[];
}): SeoEvaluationResult {
  const effectiveTitle = (input.metaTitle || input.title).trim();
  const effectiveDesc = (input.metaDescription || '').trim();

  const hasH2 = input.blocks.some(
    (b) => b.type === 'rich_text' && b.headingLevel === 'h2' && b.heading.trim().length > 0
  );

  const imageBlocks = input.blocks.filter(
    (b): b is Extract<ArticleBlock, { type: 'image_split' | 'pinned_diagram' }> =>
      b.type === 'image_split' || b.type === 'pinned_diagram'
  );
  const allImagesHaveAlt =
    imageBlocks.length === 0 ||
    imageBlocks.every((img) => img.altText.trim().length >= 8);

  const hasInternalTopic =
    Boolean(input.topicSlug.trim()) && input.slug.trim().length >= 3;

  const hasDoctorReviewer = Boolean(input.reviewerSlug.trim());

  const titleLengthOk = effectiveTitle.length >= 15 && effectiveTitle.length <= 60;
  const descLengthOk = effectiveDesc.length >= 50 && effectiveDesc.length <= 155;

  const checks: SeoCheckItem[] = [
    {
      id: 'h2',
      label: 'H2 headings used for TOC & structure',
      passed: hasH2,
      hint: 'Include at least one H2 heading block.',
    },
    {
      id: 'alt',
      label: 'Descriptive alt-text added to all images',
      passed: allImagesHaveAlt,
      hint: 'Add clear anatomical alt-text (8+ chars) on every image block.',
    },
    {
      id: 'topic',
      label: 'Internal topic & clean slug linked',
      passed: hasInternalTopic,
      hint: 'Assign a medical topic and valid URL slug.',
    },
    {
      id: 'reviewer',
      label: 'Licensed doctor reviewer assigned',
      passed: hasDoctorReviewer,
      hint: 'Assign a verified physician for E-E-A-T medical trust.',
    },
    {
      id: 'metaTitle',
      label: 'SEO title under 60 characters',
      passed: titleLengthOk,
      hint: `Current length: ${effectiveTitle.length}/60 chars.`,
    },
    {
      id: 'metaDesc',
      label: 'Meta summary 50–155 characters',
      passed: descLengthOk,
      hint: `Current length: ${effectiveDesc.length}/155 chars.`,
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);

  return {
    score,
    checks,
    titleLength: effectiveTitle.length,
    metaLength: effectiveDesc.length,
  };
}

export function buildArticleJsonLd(
  article: {
    title: string;
    slug: string;
    summary: string;
    topicName: string;
    subTopicName: string;
    reviewerName: string;
    reviewerCredentials: string;
    updatedIso: string;
  },
  blocks: ArticleBlock[]
) {
  const faqBlocks = blocks.filter(
    (b): b is Extract<ArticleBlock, { type: 'faq' }> => b.type === 'faq'
  );
  const faqItems = faqBlocks.flatMap((fb) => fb.items);

  const schemas: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'MedicalWebPage',
      headline: article.title,
      description: article.summary,
      url: `/article/${article.slug}`,
      dateModified: article.updatedIso,
      lastReviewed: article.updatedIso,
      reviewedBy: {
        '@type': 'Physician',
        name: `${article.reviewerName}, ${article.reviewerCredentials}`,
      },
      about: {
        '@type': 'MedicalCondition',
        name: article.subTopicName || article.topicName,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Topics', item: '/topics' },
        { '@type': 'ListItem', position: 2, name: article.topicName, item: `/explore?topic=${slugifyTitle(article.topicName)}` },
        { '@type': 'ListItem', position: 3, name: article.title, item: `/article/${article.slug}` },
      ],
    },
  ];

  if (faqItems.length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqItems.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    });
  }

  return schemas;
}

export function filterMediaAssets(assets: MediaAsset[], rawQuery: string): MediaAsset[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return assets;
  return assets.filter(
    (a) =>
      a.title.toLowerCase().includes(q) ||
      a.altText.toLowerCase().includes(q) ||
      a.caption.toLowerCase().includes(q)
  );
}

export function isFreshnessReviewDue(updatedIso: string, referenceDateIso?: string): boolean {
  const updated = new Date(updatedIso);
  const ref = referenceDateIso ? new Date(referenceDateIso) : new Date();
  if (Number.isNaN(updated.getTime()) || Number.isNaN(ref.getTime())) return false;
  const diffDays = (ref.getTime() - updated.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 365;
}

export function canAccessStudioWorkspace(
  hasPermission: (perm: SystemPermission) => boolean
): boolean {
  return SYSTEM_PERMISSIONS.some((p) => hasPermission(p.key));
}

export function canAccessStudioModule(
  moduleId: StudioModuleId,
  hasPermission: (perm: SystemPermission) => boolean
): boolean {
  const mod = STUDIO_MODULES.find((m) => m.id === moduleId);
  if (!mod) return false;
  return mod.requiredPermissions.some((perm) => hasPermission(perm));
}

export function getRequiredModuleForPath(pathname: string): StudioModuleId | null {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (clean === '/studio') return 'dashboard';
  if (clean === '/studio/prescriptions' || clean.startsWith('/studio/prescriptions/')) {
    return 'prescriptions';
  }
  if (clean === '/studio/patients' || clean.startsWith('/studio/patients/')) {
    return 'patients';
  }
  if (clean === '/studio/articles' || clean.startsWith('/studio/articles/')) {
    return 'articles';
  }
  if (clean === '/studio/media' || clean.startsWith('/studio/media/')) {
    return 'media';
  }
  if (clean === '/studio/topics' || clean.startsWith('/studio/topics/')) {
    return 'topics';
  }
  if (clean === '/studio/moderation' || clean.startsWith('/studio/moderation/')) {
    return 'moderation';
  }
  if (clean === '/studio/users' || clean.startsWith('/studio/users/')) {
    return 'users';
  }
  if (clean === '/studio/roles' || clean.startsWith('/studio/roles/')) {
    return 'roles';
  }
  return null;
}

export function getDefaultStudioPath(
  hasPermission: (perm: SystemPermission) => boolean
): string {
  for (const mod of STUDIO_MODULES) {
    if (canAccessStudioModule(mod.id, hasPermission)) {
      return mod.path;
    }
  }
  return '/';
}

export function getStudioModuleLabel(moduleId: StudioModuleId): string {
  return STUDIO_MODULES.find((m) => m.id === moduleId)?.label ?? 'Studio Module';
}

export function isPrivilegedAdminRole(roleId?: string | null): boolean {
  const clean = String(roleId || '').trim().toLowerCase();
  return clean === 'superadmin' || clean === 'admin';
}

export function getDefaultUserIdForRole(roleId?: string | null): string {
  switch (String(roleId || '').trim().toLowerCase()) {
    case 'superadmin':
      return 'usr-superadmin';
    case 'admin':
      return 'usr-admin';
    case 'special-author':
      return 'usr-special-author';
    case 'author':
      return 'usr-author';
    case 'normal-user':
      return 'usr-reader';
    default:
      return `usr-${String(roleId || 'guest').trim().toLowerCase()}`;
  }
}

export function getStudioActorId(
  session: { userId?: string; roleId: string; name: string },
  authUser?: { id: string } | null
): string {
  if (authUser?.id) return authUser.id;
  if (session.userId) return session.userId;
  return getDefaultUserIdForRole(session.roleId);
}

export function isRecordOwnedByViewer(
  ownerId: string | undefined | null,
  ownerName: string | undefined | null,
  viewerId: string,
  viewerName: string
): boolean {
  if (ownerId && viewerId) {
    return ownerId.trim() === viewerId.trim();
  }
  if (ownerName && viewerName) {
    return ownerName.trim().toLowerCase() === viewerName.trim().toLowerCase();
  }
  return false;
}

export function canAccessArticleInStudio(
  article: Pick<Article, 'ownerId' | 'authorName'>,
  viewer: { viewerId: string; viewerName: string; roleId: string }
): boolean {
  if (isPrivilegedAdminRole(viewer.roleId)) return true;
  return isRecordOwnedByViewer(
    article.ownerId,
    article.authorName,
    viewer.viewerId,
    viewer.viewerName
  );
}

export function filterStudioArticlesForViewer(
  articles: Article[],
  viewer: { viewerId: string; viewerName: string; roleId: string }
): Article[] {
  if (isPrivilegedAdminRole(viewer.roleId)) return articles;
  return articles.filter((a) => canAccessArticleInStudio(a, viewer));
}

export function filterMediaAssetsForViewer(
  assets: MediaAsset[],
  viewer: { viewerId: string; viewerName: string; roleId: string }
): MediaAsset[] {
  if (isPrivilegedAdminRole(viewer.roleId)) return assets;
  return assets.filter((m) =>
    isRecordOwnedByViewer(m.ownerId, m.ownerName ?? m.credit, viewer.viewerId, viewer.viewerName)
  );
}

export function filterAuditLogsForViewer(
  logs: AuditLogEntry[],
  viewer: { viewerId: string; viewerName: string; roleId: string }
): AuditLogEntry[] {
  if (isPrivilegedAdminRole(viewer.roleId)) return logs;
  return logs.filter((l) =>
    isRecordOwnedByViewer(l.actorId, l.actorName, viewer.viewerId, viewer.viewerName)
  );
}

export function filterFeedbackForViewer(
  feedbackItems: FeedbackSubmission[],
  ownedArticleSlugs: Set<string>,
  roleId: string
): FeedbackSubmission[] {
  if (isPrivilegedAdminRole(roleId)) return feedbackItems;
  return feedbackItems.filter(
    (fb) => Boolean(fb.articleSlug) && ownedArticleSlugs.has(fb.articleSlug!)
  );
}

export function buildStudioRequestHeaders(params: {
  authToken?: string | null;
  authUser?: { id: string; fullName: string } | null;
  session: { userId?: string; roleId: string; name: string };
  activeRolePermissions?: SystemPermission[];
  json?: boolean;
}): Record<string, string> {
  const headers: Record<string, string> = {
    'x-studio-role': params.session.roleId,
    'x-studio-actor': params.authUser?.fullName || params.session.name,
    'x-studio-user-id': getStudioActorId(params.session, params.authUser),
  };
  if (params.activeRolePermissions) {
    headers['x-studio-permissions'] = params.activeRolePermissions.join(',');
  }
  if (params.json) {
    headers['Content-Type'] = 'application/json';
  }
  if (params.authToken) {
    headers.Authorization = `Bearer ${params.authToken}`;
  }
  return headers;
}

export function canEditArticleRecord(
  articleAuthorName: string | undefined,
  sessionName: string,
  hasPermission: (perm: SystemPermission) => boolean,
  articleOwnerId?: string,
  viewerId?: string
): boolean {
  if (hasPermission('edit_any_article')) return true;
  if (hasPermission('edit_own_article')) {
    if (articleOwnerId && viewerId) {
      return articleOwnerId.trim() === viewerId.trim();
    }
    if (!articleAuthorName) return true;
    return articleAuthorName.trim().toLowerCase() === sessionName.trim().toLowerCase();
  }
  return false;
}

export function createRevisionSnapshot(
  article: Article,
  actorName: string,
  summaryNote: string,
  date: Date = new Date()
) {
  const blocks = article.contentBlocks ?? [];
  const pinCount = blocks.reduce(
    (sum, b) => sum + (b.type === 'pinned_diagram' ? b.pins.length : 0),
    0
  );
  return {
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: date.toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }),
    actorName,
    status: article.editorialStatus ?? 'draft',
    summaryNote,
    blockCount: blocks.length,
    pinCount: pinCount || article.pins.length,
  };
}

export async function compressImageToWebP(
  file: File,
  maxWidth = 1200
): Promise<{
  dataUrl: string;
  thumbLabel: string;
  mediumLabel: string;
  fullLabel: string;
}> {
  const baseName = slugifyTitle(file.name.replace(/\.[^.]+$/, '')) || 'medical-visual';
  const fallbackRead = () =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    const raw = await fallbackRead();
    return {
      dataUrl: raw,
      thumbLabel: `${baseName}-400w.webp`,
      mediumLabel: `${baseName}-900w.webp`,
      fullLabel: `${baseName}-1600w.webp`,
    };
  }

  const rawUrl = await fallbackRead();
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid image format.'));
      el.src = rawUrl;
    });

    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');
    ctx.drawImage(img, 0, 0, width, height);

    const webpUrl = canvas.toDataURL('image/webp', 0.84);
    const approxBytes = Math.round((webpUrl.length * 3) / 4);
    const fullKb = Math.max(8, Math.round(approxBytes / 1024));
    const medKb = Math.max(4, Math.round(fullKb * 0.55));
    const thumbKb = Math.max(2, Math.round(fullKb * 0.25));

    return {
      dataUrl: webpUrl.startsWith('data:image/webp') ? webpUrl : rawUrl,
      thumbLabel: `${baseName}-400w.webp (~${thumbKb} KB)`,
      mediumLabel: `${baseName}-900w.webp (~${medKb} KB)`,
      fullLabel: `${baseName}-${width}w.webp (${fullKb} KB)`,
    };
  } catch {
    const rawKb = Math.max(8, Math.round(file.size / 1024));
    return {
      dataUrl: rawUrl,
      thumbLabel: `${baseName}-400w.webp`,
      mediumLabel: `${baseName}-900w.webp`,
      fullLabel: `${baseName}-full.webp (${rawKb} KB)`,
    };
  }
}

