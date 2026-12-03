import type {
  Article,
  CommentThreadItem,
  Doctor,
  StaffProfileSession,
  SystemPermission,
} from '../types/portal';
import { isPrivilegedAdminRole } from './studioLogic';

export type DoctorQaFilter = 'all' | 'needs_reply' | 'pending' | 'answered';

export interface DoctorQaThreadItem {
  articleSlug: string;
  articleTitle: string;
  topicName: string;
  subTopicName: string;
  doctorRole: 'reviewer' | 'author' | 'both';
  comment: CommentThreadItem;
}

export interface DoctorQaStats {
  totalQuestions: number;
  pendingCount: number;
  needsReplyCount: number;
  answeredCount: number;
}

function normalizeDoctorName(name?: string | null): string {
  return String(name || '')
    .toLowerCase()
    .replace(/,.*$/, '')
    .trim();
}

export function isArticleAssignedToDoctor(
  article: Pick<Article, 'reviewerSlug' | 'authorSlug' | 'reviewerName' | 'authorName'>,
  doctor: Pick<Doctor, 'slug' | 'name'>
): boolean {
  if (article.reviewerSlug === doctor.slug || article.authorSlug === doctor.slug) {
    return true;
  }
  const docName = normalizeDoctorName(doctor.name);
  if (!docName) return false;
  return (
    normalizeDoctorName(article.reviewerName) === docName ||
    normalizeDoctorName(article.authorName) === docName
  );
}

export function getDoctorRoleInArticle(
  article: Pick<Article, 'reviewerSlug' | 'authorSlug' | 'reviewerName' | 'authorName'>,
  doctor: Pick<Doctor, 'slug' | 'name'>
): 'reviewer' | 'author' | 'both' {
  const docName = normalizeDoctorName(doctor.name);
  const isReviewer =
    article.reviewerSlug === doctor.slug ||
    (Boolean(docName) && normalizeDoctorName(article.reviewerName) === docName);
  const isAuthor =
    article.authorSlug === doctor.slug ||
    (Boolean(docName) && normalizeDoctorName(article.authorName) === docName);

  if (isReviewer && isAuthor) return 'both';
  if (isAuthor) return 'author';
  return 'reviewer';
}

export function getDoctorForSession(
  doctors: Doctor[],
  session: Pick<StaffProfileSession, 'name' | 'doctorSlug' | 'roleId'>,
  authUser?: { fullName?: string | null; roleId?: string | null } | null
): Doctor | null {
  if (authUser?.fullName) {
    const authNorm = normalizeDoctorName(authUser.fullName);
    const byAuthName = doctors.find((d) => normalizeDoctorName(d.name) === authNorm);
    if (byAuthName) return byAuthName;
  }

  if (session.doctorSlug) {
    const bySlug = doctors.find((d) => d.slug === session.doctorSlug);
    if (bySlug) return bySlug;
  }

  const sessionNorm = normalizeDoctorName(session.name);
  if (!sessionNorm) return null;
  return doctors.find((d) => normalizeDoctorName(d.name) === sessionNorm) ?? null;
}

export function hasDoctorReply(comment: Pick<CommentThreadItem, 'replies'>, doctorSlug?: string): boolean {
  if (!doctorSlug) return comment.replies.length > 0;
  return comment.replies.some(
    (r) => r.doctorSlug === doctorSlug || (!r.doctorSlug && comment.replies.length > 0)
  );
}

export function getDoctorQaThreads(
  articles: Article[],
  doctor: Pick<Doctor, 'slug' | 'name'>,
  options?: {
    filter?: DoctorQaFilter;
    includePending?: boolean;
    articleSlug?: string;
    query?: string;
  }
): DoctorQaThreadItem[] {
  const includePending = options?.includePending ?? true;
  const filter = options?.filter ?? 'all';
  const articleSlugFilter = options?.articleSlug?.trim() || '';
  const q = (options?.query || '').trim().toLowerCase();

  const assignedArticles = articles.filter(
    (art) =>
      (art.editorialStatus ?? 'published') === 'published' &&
      isArticleAssignedToDoctor(art, doctor)
  );

  const items: DoctorQaThreadItem[] = [];
  for (const art of assignedArticles) {
    if (articleSlugFilter && art.slug !== articleSlugFilter) continue;
    const doctorRole = getDoctorRoleInArticle(art, doctor);
    for (const comment of art.comments) {
      if (!includePending && comment.status === 'pending') continue;

      if (filter === 'pending' && comment.status !== 'pending') continue;
      if (filter === 'needs_reply' && comment.replies.length > 0) continue;
      if (filter === 'answered' && comment.replies.length === 0) continue;

      if (q) {
        const hay = `${art.title} ${comment.authorName} ${comment.question} ${comment.replies
          .map((r) => `${r.authorName} ${r.body}`)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }

      items.push({
        articleSlug: art.slug,
        articleTitle: art.title,
        topicName: art.topicName,
        subTopicName: art.subTopicName,
        doctorRole,
        comment,
      });
    }
  }

  // Sort pending first, then unanswered, then answered
  return items.sort((a, b) => {
    const score = (c: CommentThreadItem) =>
      c.status === 'pending' ? 0 : c.replies.length === 0 ? 1 : 2;
    return score(a.comment) - score(b.comment);
  });
}

export function computeDoctorQaStats(threads: DoctorQaThreadItem[]): DoctorQaStats {
  let pendingCount = 0;
  let needsReplyCount = 0;
  let answeredCount = 0;

  for (const item of threads) {
    if (item.comment.status === 'pending') pendingCount += 1;
    if (item.comment.replies.length === 0) {
      needsReplyCount += 1;
    } else {
      answeredCount += 1;
    }
  }

  return {
    totalQuestions: threads.length,
    pendingCount,
    needsReplyCount,
    answeredCount,
  };
}

export function canSessionModerateDoctorQa(params: {
  doctorSlug: string;
  session: Pick<StaffProfileSession, 'name' | 'doctorSlug' | 'roleId'>;
  doctors: Doctor[];
  hasPermission: (perm: SystemPermission) => boolean;
  authUser?: { fullName?: string | null; roleId?: string | null } | null;
}): boolean {
  const effectiveRoleId = params.authUser?.roleId || params.session.roleId;
  if (isPrivilegedAdminRole(effectiveRoleId) || params.hasPermission('moderate_comments')) {
    return true;
  }
  const activeDoctor = getDoctorForSession(params.doctors, params.session, params.authUser);
  return Boolean(activeDoctor && activeDoctor.slug === params.doctorSlug);
}

export function buildDoctorStaffSession(doctor: Pick<Doctor, 'slug' | 'name'>): StaffProfileSession {
  return {
    userId: `usr-${doctor.slug}`,
    name: doctor.name,
    roleId: 'special-author',
    roleName: 'Senior Medical Author',
    doctorSlug: doctor.slug,
  };
}
