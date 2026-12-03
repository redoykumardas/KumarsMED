export type TopicIconName =
  | 'heart'
  | 'layers'
  | 'baby'
  | 'droplet'
  | 'wind'
  | 'brain'
  | 'activity'
  | 'bone';

export interface SubTopic {
  slug: string;
  name: string;
  description: string;
  articleCount: number;
}

export interface Topic {
  slug: string;
  name: string;
  description: string;
  icon: TopicIconName;
  totalGuides: number;
  subTopics: SubTopic[];
}

export interface Doctor {
  slug: string;
  name: string;
  credentials: string;
  specialty: string;
  affiliation: string;
  registrationId?: string;
  verified?: boolean;
  bio: string;
  portraitUrl?: string;
  initials: string;
  accentTone: string;
  reviewedCount: number;
  helpfulLikes: number;
}

export interface InteractivePin {
  number: number;
  xPercent: number;
  yPercent: number;
  label: string;
  plainExplanation: string;
  clinicalNote: string;
}

export interface VisualStep {
  stepNumber: number;
  title: string;
  description: string;
  visualType:
    | 'pressure'
    | 'lifestyle'
    | 'monitor'
    | 'barrier'
    | 'care'
    | 'trigger'
    | 'airway'
    | 'glucose';
}

export interface ReferenceItem {
  id: string;
  citation: string;
  source: string;
  year: number;
}

export interface CommentReply {
  id: string;
  authorName: string;
  doctorSlug?: string;
  credentials?: string;
  body: string;
  createdAt: string;
}

export interface CommentThreadItem {
  id: string;
  authorName: string;
  question: string;
  createdAt: string;
  status: 'published' | 'pending';
  replies: CommentReply[];
}

export type BlockType =
  | 'rich_text'
  | 'key_takeaways'
  | 'image_split'
  | 'pinned_diagram'
  | 'step_procedure'
  | 'red_flag'
  | 'faq';

export type ImageSplitLayout = 'image_left' | 'image_right' | 'full_width';

export interface RichTextBlockData {
  id: string;
  type: 'rich_text';
  headingLevel: 'h2' | 'h3' | 'none';
  heading: string;
  body: string;
  bullets: string[];
}

export interface KeyTakeawaysBlockData {
  id: string;
  type: 'key_takeaways';
  title: string;
  items: string[];
}

export interface ImageSplitBlockData {
  id: string;
  type: 'image_split';
  layout: ImageSplitLayout;
  imageUrl: string;
  altText: string;
  caption: string;
  heading: string;
  body: string;
}

export interface PinnedDiagramBlockData {
  id: string;
  type: 'pinned_diagram';
  title: string;
  imageUrl: string;
  svgVariant?: 'ear' | 'migraine' | 'gut' | 'joint';
  altText: string;
  caption: string;
  pins: InteractivePin[];
}

export interface StepProcedureBlockData {
  id: string;
  type: 'step_procedure';
  title: string;
  steps: VisualStep[];
}

export interface RedFlagBlockData {
  id: string;
  type: 'red_flag';
  title: string;
  warnings: string[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqBlockData {
  id: string;
  type: 'faq';
  title: string;
  items: FaqItem[];
}

export type ArticleBlock =
  | RichTextBlockData
  | KeyTakeawaysBlockData
  | ImageSplitBlockData
  | PinnedDiagramBlockData
  | StepProcedureBlockData
  | RedFlagBlockData
  | FaqBlockData;

export type EditorialStatus =
  | 'draft'
  | 'in_review'
  | 'changes_requested'
  | 'published';

export interface Article {
  id?: string;
  slug: string;
  title: string;
  metaTitle?: string;
  metaDescription?: string;
  summary: string;
  topicSlug: string;
  topicName: string;
  subTopicSlug: string;
  subTopicName: string;
  ownerId?: string;
  authorName: string;
  authorSlug?: string;
  reviewerSlug: string;
  reviewerName: string;
  reviewerCredentials: string;
  updatedAt: string;
  updatedIso: string;
  lastReviewedIso?: string;
  editorialStatus?: EditorialStatus;
  reviewerNote?: string;
  readMinutes: number;
  views?: number;
  hasInteractiveDiagram: boolean;
  diagramImageUrl?: string;
  diagramSvgVariant?: 'ear' | 'migraine' | 'gut' | 'joint';
  diagramCaption: string;
  pins: InteractivePin[];
  featured: boolean;
  likes: number;
  commentCount: number;
  keyTakeaways: string[];
  sections: {
    summary: string;
    symptoms: string[];
    treatment: string;
    whenToSeeDoctor: string;
  };
  steps: VisualStep[];
  redFlags: string[];
  references: ReferenceItem[];
  comments: CommentThreadItem[];
  contentBlocks?: ArticleBlock[];
  revisions?: ArticleRevision[];
}

export interface ArticleRevision {
  id: string;
  timestamp: string;
  actorName: string;
  status: EditorialStatus;
  summaryNote: string;
  blockCount: number;
  pinCount: number;
}

export interface FeedbackSubmission {
  id: string;
  name: string;
  email: string;
  message: string;
  articleSlug?: string;
  articleTitle?: string;
  createdAt: string;
  status: 'open' | 'resolved';
}

export interface MediaAsset {
  id: string;
  title: string;
  url: string;
  altText: string;
  caption: string;
  credit: string;
  ownerId?: string;
  ownerName?: string;
  format: 'webp';
  sizes: {
    thumb: string;
    medium: string;
    full: string;
  };
  uploadedAt: string;
}

export type StudioModuleId =
  | 'dashboard'
  | 'prescriptions'
  | 'patients'
  | 'articles'
  | 'media'
  | 'topics'
  | 'moderation'
  | 'users'
  | 'roles';

export type SystemPermission =
  | 'view_dashboard'
  | 'manage_prescriptions'
  | 'manage_patients'
  | 'create_article'
  | 'edit_own_article'
  | 'edit_any_article'
  | 'submit_for_review'
  | 'review_approve_article'
  | 'publish_article'
  | 'manage_media'
  | 'manage_topics'
  | 'moderate_comments'
  | 'verify_doctors'
  | 'manage_users'
  | 'manage_roles'
  | 'view_audit_logs';

export interface StudioRole {
  id: string;
  name: string;
  description: string;
  isPrimaryLocked: boolean;
  permissions: SystemPermission[];
}

export interface AuditLogEntry {
  id: string;
  actorId?: string;
  actorName: string;
  actorRole: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface StaffProfileSession {
  userId?: string;
  name: string;
  roleId: string;
  roleName: string;
  doctorSlug?: string;
}

export type SortOption = 'recent' | 'liked' | 'discussed' | 'az';

export interface ExploreFilterState {
  topic: string | null;
  subTopic: string | null;
  interactiveOnly: boolean;
  query: string;
  sortBy: SortOption;
}
