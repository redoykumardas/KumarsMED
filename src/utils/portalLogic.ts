import type {
  Article,
  CommentThreadItem,
  ExploreFilterState,
  SubTopic,
  Topic,
} from '../types/portal';

export interface SearchResultsGroup {
  topics: Topic[];
  subTopics: { topic: Topic; subTopic: SubTopic }[];
  articles: Article[];
}

export function searchPortal(
  rawQuery: string,
  topics: Topic[],
  articles: Article[]
): SearchResultsGroup {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return { topics: [], subTopics: [], articles: [] };
  }

  const matchedTopics = topics.filter(
    (t) =>
      t.name.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.subTopics.some((s) => s.name.toLowerCase().includes(q))
  );

  const matchedSubTopics: { topic: Topic; subTopic: SubTopic }[] = [];
  for (const topic of topics) {
    for (const sub of topic.subTopics) {
      if (
        sub.name.toLowerCase().includes(q) ||
        sub.description.toLowerCase().includes(q)
      ) {
        matchedSubTopics.push({ topic, subTopic: sub });
      }
    }
  }

  const matchedArticles = articles.filter(
    (a) =>
      a.title.toLowerCase().includes(q) ||
      a.summary.toLowerCase().includes(q) ||
      a.topicName.toLowerCase().includes(q) ||
      a.subTopicName.toLowerCase().includes(q) ||
      a.reviewerName.toLowerCase().includes(q)
  );

  return {
    topics: matchedTopics.slice(0, 4),
    subTopics: matchedSubTopics.slice(0, 4),
    articles: matchedArticles.slice(0, 5),
  };
}

export function filterTopics(topics: Topic[], rawQuery: string): Topic[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return topics;

  return topics
    .map((topic) => {
      const topicMatches =
        topic.name.toLowerCase().includes(q) ||
        topic.description.toLowerCase().includes(q);
      const matchingSubs = topic.subTopics.filter(
        (sub) =>
          sub.name.toLowerCase().includes(q) ||
          sub.description.toLowerCase().includes(q)
      );

      if (topicMatches) {
        return topic;
      }
      if (matchingSubs.length > 0) {
        return {
          ...topic,
          subTopics: matchingSubs,
        };
      }
      return null;
    })
    .filter((item): item is Topic => item !== null);
}

export interface AlphabeticalGroup {
  letter: string;
  items: {
    label: string;
    kind: 'topic' | 'subtopic';
    topicSlug: string;
    subTopicSlug?: string;
    count: number;
    parentName?: string;
  }[];
}

export function groupTopicsAlphabetically(topics: Topic[]): AlphabeticalGroup[] {
  const flatItems: AlphabeticalGroup['items'] = [];

  for (const topic of topics) {
    flatItems.push({
      label: topic.name,
      kind: 'topic',
      topicSlug: topic.slug,
      count: topic.totalGuides,
    });
    for (const sub of topic.subTopics) {
      flatItems.push({
        label: sub.name,
        kind: 'subtopic',
        topicSlug: topic.slug,
        subTopicSlug: sub.slug,
        count: sub.articleCount,
        parentName: topic.name,
      });
    }
  }

  flatItems.sort((a, b) => a.label.localeCompare(b.label));

  const map = new Map<string, AlphabeticalGroup['items']>();
  for (const item of flatItems) {
    const letter = item.label.charAt(0).toUpperCase();
    const existing = map.get(letter) ?? [];
    existing.push(item);
    map.set(letter, existing);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([letter, items]) => ({ letter, items }));
}

export function filterAndSortArticles(
  articles: Article[],
  filter: ExploreFilterState,
  likeOverrides?: Record<string, number>,
  commentOverrides?: Record<string, number>
): Article[] {
  const q = filter.query.trim().toLowerCase();

  const filtered = articles.filter((article) => {
    if (filter.topic && article.topicSlug !== filter.topic) {
      return false;
    }
    if (filter.subTopic && article.subTopicSlug !== filter.subTopic) {
      return false;
    }
    if (filter.interactiveOnly && !article.hasInteractiveDiagram) {
      return false;
    }
    if (q) {
      const hay = `${article.title} ${article.summary} ${article.topicName} ${article.subTopicName} ${article.reviewerName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const getLikes = (a: Article) => likeOverrides?.[a.slug] ?? a.likes;
  const getComments = (a: Article) => commentOverrides?.[a.slug] ?? a.commentCount;

  return [...filtered].sort((a, b) => {
    switch (filter.sortBy) {
      case 'liked':
        return getLikes(b) - getLikes(a);
      case 'discussed':
        return getComments(b) - getComments(a);
      case 'az':
        return a.title.localeCompare(b.title);
      case 'recent':
      default:
        return b.updatedIso.localeCompare(a.updatedIso);
    }
  });
}

export function getNextPinIndex(currentIndex: number, totalPins: number): number {
  if (totalPins <= 0) return 0;
  return (currentIndex + 1) % totalPins;
}

export function getPrevPinIndex(currentIndex: number, totalPins: number): number {
  if (totalPins <= 0) return 0;
  return (currentIndex - 1 + totalPins) % totalPins;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateCommentInput(name: string, question: string): ValidationResult {
  const errors: Record<string, string> = {};
  if (name.trim().length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  }
  if (question.trim().length < 10) {
    errors.question = 'Please enter a question or comment (at least 10 characters).';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function createPendingComment(name: string, question: string): CommentThreadItem {
  return {
    id: `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    authorName: name.trim(),
    question: question.trim(),
    createdAt: 'Just now',
    status: 'pending',
    replies: [],
  };
}

export function validateFeedbackInput(
  name: string,
  email: string,
  message: string
): ValidationResult {
  const errors: Record<string, string> = {};
  if (name.trim().length < 2) {
    errors.name = 'Please enter your name.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (message.trim().length < 12) {
    errors.message = 'Please describe your feedback or correction (at least 12 characters).';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function formatDisplayDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

export function formatIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeTopicsWithLiveCounts(
  topics: Topic[],
  publishedArticles: Article[]
): Topic[] {
  return topics.map((topic) => {
    const topicArticles = publishedArticles.filter((a) => a.topicSlug === topic.slug);
    const updatedSubs = topic.subTopics.map((sub) => {
      const subCount = topicArticles.filter((a) => a.subTopicSlug === sub.slug).length;
      return { ...sub, articleCount: subCount };
    });
    return {
      ...topic,
      totalGuides: topicArticles.length,
      subTopics: updatedSubs,
    };
  });
}

export function getVisiblePublicComments(
  comments: CommentThreadItem[]
): CommentThreadItem[] {
  return comments.filter((c) => c.status === 'published');
}

export function getPublishedCommentCount(comments: CommentThreadItem[]): number {
  return comments.filter((c) => c.status === 'published').length;
}

export function getRelatedArticles(
  current: Article,
  publishedArticles: Article[],
  limit = 3
): Article[] {
  const others = publishedArticles.filter((a) => a.slug !== current.slug);
  const sameSub = others.filter((a) => a.subTopicSlug === current.subTopicSlug);
  const sameTopic = others.filter(
    (a) => a.subTopicSlug !== current.subTopicSlug && a.topicSlug === current.topicSlug
  );
  const fallback = others.filter(
    (a) => a.topicSlug !== current.topicSlug && a.subTopicSlug !== current.subTopicSlug
  );
  return [...sameSub, ...sameTopic, ...fallback].slice(0, limit);
}

export interface InlineToken {
  type: 'text' | 'bold' | 'italic' | 'link';
  text: string;
  href?: string;
}

export function isSafePortalHref(href: string): boolean {
  const trimmed = href.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function tokenizeInlineFormatting(input: string): InlineToken[] {
  if (!input) return [];
  const tokens: InlineToken[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(input)) !== null) {
    if (match.index > lastIdx) {
      tokens.push({ type: 'text', text: input.slice(lastIdx, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'bold', text: raw.slice(2, -2) });
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push({ type: 'italic', text: raw.slice(1, -1) });
    } else if (raw.startsWith('[')) {
      const linkMatch = raw.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafePortalHref(linkMatch[2])) {
        tokens.push({ type: 'link', text: linkMatch[1], href: linkMatch[2].trim() });
      } else {
        tokens.push({ type: 'text', text: raw });
      }
    }
    lastIdx = match.index + raw.length;
  }

  if (lastIdx < input.length) {
    tokens.push({ type: 'text', text: input.slice(lastIdx) });
  }
  return tokens;
}

