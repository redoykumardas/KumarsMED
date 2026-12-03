import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bold,
  BookMarked,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Columns2,
  CopyPlus,
  Eye,
  HelpCircle,
  History,
  Image as ImageIcon,
  Italic,
  Layers,
  Link2,
  ListOrdered,
  Lock,
  MapPin,
  Monitor,
  MoreHorizontal,
  Plus,
  Save,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  X,
  XCircle,
} from 'lucide-react';
import { useAuthNotifications } from '../../context/AuthNotificationsContext';
import { usePortal } from '../../context/PortalContext';
import type {
  Article,
  ArticleBlock,
  BlockType,
  EditorialStatus,
  ImageSplitLayout,
  MediaAsset,
  ReferenceItem,
  VisualStep,
} from '../../types/portal';
import { formatDisplayDate, formatIsoDate } from '../../utils/portalLogic';
import {
  buildArticleJsonLd,
  canAccessArticleInStudio,
  canEditArticleRecord,
  convertArticleToBlocks,
  createBlockByType,
  evaluateSeoChecklist,
  getStudioActorId,
  insertBlockAfter,
  moveBlock,
  slugifyTitle,
} from '../../utils/studioLogic';
import { BlockArticleRenderer } from '../../components/BlockArticleRenderer';
import { MediaPickerModal } from '../../components/MediaPickerModal';
import { PinAnnotatorCanvas } from '../../components/PinAnnotatorCanvas';

const BLOCK_CATALOG: {
  type: BlockType;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    type: 'rich_text',
    label: 'Rich Text & Heading',
    desc: 'H2/H3 section heading (builds TOC), paragraphs & bullets',
    icon: Type,
  },
  {
    type: 'key_takeaways',
    label: 'Key Takeaways (TL;DR)',
    desc: 'Highlighted patient summary box for quick clarity',
    icon: Sparkles,
  },
  {
    type: 'image_split',
    label: 'Image + Text Split',
    desc: 'Image Left, Image Right, or Full-Width with caption',
    icon: Layers,
  },
  {
    type: 'pinned_diagram',
    label: 'Interactive Pinned Diagram',
    desc: 'Click-to-drop numbered anatomy pins with explanations',
    icon: MapPin,
  },
  {
    type: 'step_procedure',
    label: 'Step-by-Step Procedure',
    desc: 'Sequential illustrated cards for home care or devices',
    icon: ListOrdered,
  },
  {
    type: 'red_flag',
    label: 'Red Flag Warning Box',
    desc: 'High-visibility "When to See a Doctor Immediately" box',
    icon: AlertTriangle,
  },
  {
    type: 'faq',
    label: 'FAQ Accordion (Rich Schema)',
    desc: 'Expandable patient Q&A pairs for Google FAQ Snippets',
    icon: HelpCircle,
  },
];

const VISUAL_STEP_TYPES: VisualStep['visualType'][] = [
  'care',
  'monitor',
  'pressure',
  'lifestyle',
  'barrier',
  'trigger',
  'airway',
  'glucose',
];

export function ArticleEditorPage({ articleId }: { articleId?: string }) {
  const {
    articles,
    topics,
    doctors,
    session,
    search,
    navigate,
    saveArticle,
    hasPermission,
  } = usePortal();
  const { authUser } = useAuthNotifications();

  const viewerId = getStudioActorId(session, authUser);
  const viewerName = authUser?.fullName || session.name;

  const isExampleMode =
    !articleId && new URLSearchParams(search).get('example') === 'asthma';

  const existing = useMemo(() => {
    if (!articleId) return undefined;
    return articles.find((a) => a.id === articleId || a.slug === articleId);
  }, [articleId, articles]);

  const canViewThisArticle =
    !existing ||
    canAccessArticleInStudio(existing, {
      viewerId,
      viewerName,
      roleId: session.roleId,
    });

  const defaultTopic = topics[0];
  const defaultSub = defaultTopic?.subTopics[0];
  const defaultDoctor = doctors[0];

  const [title, setTitle] = useState(
    existing?.title ??
      (isExampleMode ? 'How an Asthma Inhaler Opens Narrowed Airways' : '')
  );
  const [slug, setSlug] = useState(
    existing?.slug ?? (isExampleMode ? 'how-an-asthma-inhaler-opens-narrowed-airways' : '')
  );
  const [slugEditedManually, setSlugEditedManually] = useState(Boolean(existing?.slug));
  const [topicSlug, setTopicSlug] = useState(
    existing?.topicSlug ?? (isExampleMode ? 'pulmonology' : defaultTopic?.slug ?? '')
  );
  const [subTopicSlug, setSubTopicSlug] = useState(
    existing?.subTopicSlug ?? (isExampleMode ? 'asthma' : defaultSub?.slug ?? '')
  );
  const [reviewerSlug, setReviewerSlug] = useState(
    existing?.reviewerSlug ?? (isExampleMode ? 'dr-claire-dubois' : defaultDoctor?.slug ?? '')
  );
  const [summary, setSummary] = useState(
    existing?.summary ??
      (isExampleMode
        ? 'See how rescue inhalers relax tight smooth muscle bands inside narrowed airways and calm swelling step by step.'
        : '')
  );
  const [metaTitle, setMetaTitle] = useState(
    existing?.metaTitle ??
      existing?.title ??
      (isExampleMode ? 'How Asthma Inhalers Open Narrowed Airways' : '')
  );
  const [metaDescription, setMetaDescription] = useState(
    existing?.metaDescription ??
      existing?.summary ??
      (isExampleMode
        ? 'Explore how asthma inhalers relax bronchial muscle and clear breathing passages with interactive doctor-reviewed diagrams.'
        : '')
  );
  const [authorName, setAuthorName] = useState(
    existing?.authorName ?? viewerName
  );
  const [featured, setFeatured] = useState(existing?.featured ?? false);
  const [editorialStatus, setEditorialStatus] = useState<EditorialStatus>(
    existing?.editorialStatus ?? 'draft'
  );
  const [reviewerNote, setReviewerNote] = useState(existing?.reviewerNote ?? '');
  const [references, setReferences] = useState<ReferenceItem[]>(
    existing?.references ?? [
      {
        id: 'ref-editorial-1',
        citation: 'Clinical Guidelines & Patient Visual Standards Committee',
        source: 'Kumars MED Editorial Board',
        year: new Date().getFullYear(),
      },
    ]
  );
  const [blocks, setBlocks] = useState<ArticleBlock[]>(() => {
    if (existing) return convertArticleToBlocks(existing);
    if (isExampleMode) {
      return [
        {
          id: 'ex-kt',
          type: 'key_takeaways',
          title: 'Key Takeaways',
          items: [
            'Rescue inhalers relax squeezed bronchial muscles within 5–15 minutes.',
            'Using a spacer helps fine mist reach deep lower airways instead of your throat.',
          ],
        },
        {
          id: 'ex-split',
          type: 'image_split',
          layout: 'image_left',
          imageUrl: '/src/assets/images/diagram_lungs_asthma_1796233439905.jpg',
          altText:
            'Medical diagram comparing an open healthy airway with a narrowed asthmatic bronchiole',
          caption: 'Fig 1. Smooth muscle constriction and mucus swelling during an asthma flare.',
          heading: 'What Happens Inside Your Airways',
          body: 'During a flare, bands of smooth muscle tighten around your breathing tubes while the inner lining swells. Compare Image Left vs Image Right or switch to Side-by-Side above to see how patients view this.',
        },
        {
          id: 'ex-pin',
          type: 'pinned_diagram',
          title: 'Interactive Airway Landmarks',
          imageUrl: '/src/assets/images/diagram_lungs_asthma_1796233439905.jpg',
          altText: 'Interactive bronchial diagram showing smooth muscle ring and mucus lining',
          caption: 'Fig 2. Click anywhere on this diagram to drop another pin or drag existing pins.',
          pins: [
            {
              number: 1,
              xPercent: 48,
              yPercent: 34,
              label: 'Tightened Smooth Muscle Ring',
              plainExplanation:
                'Rescue bronchodilator medicine relaxes this muscle band so the airway opens back up.',
              clinicalNote: 'Relief usually begins within 5 minutes.',
            },
            {
              number: 2,
              xPercent: 60,
              yPercent: 58,
              label: 'Swollen Mucus Lining',
              plainExplanation:
                'Daily controller inhalers calm this swelling so flares happen less often.',
              clinicalNote: 'Rinse mouth after steroid inhalers.',
            },
          ],
        },
        {
          id: 'ex-faq',
          type: 'faq',
          title: 'Frequently Asked Questions',
          items: [
            {
              question: 'Should I shake my metered-dose inhaler before using it?',
              answer:
                'Yes—shake 4 to 5 times before each puff so the medicine and propellant mix evenly.',
            },
          ],
        },
      ];
    }
    return [createBlockByType('key_takeaways'), createBlockByType('rich_text')];
  });

  const [viewMode, setViewMode] = useState<'edit' | 'split' | 'preview'>(() =>
    isExampleMode && typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'split' : 'edit'
  );
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [openInserterAfter, setOpenInserterAfter] = useState<number | null>(null);
  const [mediaTargetBlockId, setMediaTargetBlockId] = useState<string | null>(null);
  const [showSchemaPreview, setShowSchemaPreview] = useState(false);
  const [showAdvancedSeoOptions, setShowAdvancedSeoOptions] = useState(false);
  const [showQuickGuide, setShowQuickGuide] = useState(false);
  const [showChangesModal, setShowChangesModal] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [changesDraftNote, setChangesDraftNote] = useState('');
  const [autoSaveLabel, setAutoSaveLabel] = useState(
    isExampleMode ? 'Loaded Image Example' : 'Ready'
  );
  const [toastMessage, setToastMessage] = useState('');
  const [savedId] = useState(() => existing?.id ?? `art-${Date.now()}`);

  const activeTopic = topics.find((t) => t.slug === topicSlug) ?? topics[0];
  const activeSubTopic =
    activeTopic?.subTopics.find((s) => s.slug === subTopicSlug) ??
    activeTopic?.subTopics[0];
  const activeDoctor = doctors.find((d) => d.slug === reviewerSlug) ?? doctors[0];

  // Auto-slug from title when user hasn't manually overridden slug
  useEffect(() => {
    if (!slugEditedManually) {
      setSlug(slugifyTitle(title));
    }
  }, [title, slugEditedManually]);

  // Keep sub-topic synced when main topic changes
  useEffect(() => {
    if (activeTopic && !activeTopic.subTopics.some((s) => s.slug === subTopicSlug)) {
      setSubTopicSlug(activeTopic.subTopics[0]?.slug ?? '');
    }
  }, [activeTopic, subTopicSlug]);

  const todayDisplay = formatDisplayDate();
  const todayIso = formatIsoDate();

  const canEditThisArticle = existing
    ? canEditArticleRecord(
        existing.authorName,
        viewerName,
        hasPermission,
        existing.ownerId,
        viewerId
      )
    : hasPermission('create_article') || hasPermission('edit_own_article');

  const estimatedReadMinutes = useMemo(() => {
    const words = blocks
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
      .split(/\s+/)
      .filter(Boolean).length;
    return Math.max(2, Math.round(words / 140));
  }, [blocks]);

  const buildCurrentArticle = (statusOverride?: EditorialStatus, noteOverride?: string): Article => {
    const cleanTitle = title.trim() || 'Untitled Visual Medical Guide';
    const cleanSlug = slug.trim() || slugifyTitle(cleanTitle) || `guide-${Date.now()}`;
    return {
      id: savedId,
      slug: cleanSlug,
      title: cleanTitle,
      metaTitle: (metaTitle.trim() || cleanTitle).slice(0, 60),
      metaDescription: (metaDescription.trim() || summary.trim()).slice(0, 155),
      summary: summary.trim(),
      topicSlug: activeTopic?.slug ?? 'cardiology',
      topicName: activeTopic?.name ?? 'Cardiology',
      subTopicSlug: activeSubTopic?.slug ?? 'hypertension',
      subTopicName: activeSubTopic?.name ?? 'Hypertension',
      authorName: authorName.trim() || viewerName,
      ownerId: existing?.ownerId || viewerId,
      authorSlug: existing?.authorSlug ?? 'hannah-brooks',
      reviewerSlug: activeDoctor?.slug ?? 'dr-ananya-patel',
      reviewerName: activeDoctor?.name ?? 'Dr. Ananya Patel',
      reviewerCredentials: activeDoctor?.credentials ?? 'MD',
      updatedAt: todayDisplay,
      updatedIso: todayIso,
      lastReviewedIso: todayIso,
      editorialStatus: statusOverride ?? editorialStatus,
      reviewerNote: noteOverride ?? reviewerNote,
      readMinutes: estimatedReadMinutes,
      views: existing?.views ?? 0,
      hasInteractiveDiagram: blocks.some((b) => b.type === 'pinned_diagram'),
      diagramCaption: existing?.diagramCaption ?? '',
      pins: existing?.pins ?? [],
      featured,
      likes: existing?.likes ?? 0,
      commentCount: existing?.commentCount ?? 0,
      keyTakeaways: existing?.keyTakeaways ?? [],
      sections: existing?.sections ?? {
        summary: summary.trim(),
        symptoms: [],
        treatment: '',
        whenToSeeDoctor: '',
      },
      steps: existing?.steps ?? [],
      redFlags: existing?.redFlags ?? [],
      references,
      comments: existing?.comments ?? [],
      contentBlocks: blocks,
      revisions: existing?.revisions ?? [],
    };
  };

  // Auto-save every 5 seconds once user has started writing a title on existing or named draft
  useEffect(() => {
    if (!title.trim() || !canEditThisArticle) return;
    setAutoSaveLabel('Unsaved changes...');
    const timer = window.setTimeout(() => {
      saveArticle(buildCurrentArticle(), 'Auto-saved block edits');
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setAutoSaveLabel(`Auto-saved at ${now}`);
    }, 5000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, slug, authorName, topicSlug, subTopicSlug, reviewerSlug, metaTitle, metaDescription, summary, featured, blocks, references, canEditThisArticle]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(''), 3000);
  };

  const handleSaveStatus = (nextStatus: EditorialStatus, note?: string) => {
    if (!canEditThisArticle) {
      showToast('Read-only mode: your role cannot modify this guide.');
      return;
    }
    if (!title.trim()) {
      showToast('Please enter an article headline before saving.');
      return;
    }
    const saved = saveArticle(
      buildCurrentArticle(nextStatus, note),
      note ? `Revision note: ${note}` : `Saved as ${nextStatus.replace('_', ' ')}`
    );
    setEditorialStatus(nextStatus);
    if (note !== undefined) setReviewerNote(note);
    setAutoSaveLabel(`Saved (${nextStatus.replace('_', ' ')})`);
    if (nextStatus === 'published') {
      showToast(`Published "${saved.title}" to the Public Reader Portal.`);
    } else if (nextStatus === 'in_review') {
      showToast('Submitted to Medical Reviewer queue.');
    } else if (nextStatus === 'changes_requested') {
      showToast('Returned to Author with clinical review feedback.');
    } else {
      showToast('Saved draft.');
    }
  };

  const handleDuplicateAsDraft = () => {
    const base = buildCurrentArticle('draft');
    const copyId = `art-${Date.now()}`;
    const copyTitle = `${base.title} (Copy)`;
    const copySlug = `${base.slug}-copy-${String(Date.now()).slice(-4)}`;
    const duplicated: Article = {
      ...base,
      id: copyId,
      slug: copySlug,
      title: copyTitle,
      metaTitle: copyTitle.slice(0, 60),
      ownerId: viewerId,
      authorName: viewerName,
      editorialStatus: 'draft',
      featured: false,
      likes: 0,
      views: 0,
      commentCount: 0,
      comments: [],
      revisions: [],
    };
    saveArticle(duplicated, `Duplicated from "${base.title}"`);
    showToast('Created duplicate draft.');
    navigate(`/studio/articles/edit/${encodeURIComponent(copyId)}`);
  };

  const applyRichFormat = (
    blockId: string,
    formatType: 'bold' | 'italic' | 'link'
  ) => {
    const targetEl = document.getElementById(
      `rich-body-${blockId}`
    ) as HTMLTextAreaElement | null;
    updateBlock(blockId, (prev) => {
      if (prev.type !== 'rich_text') return prev;
      const start = targetEl?.selectionStart ?? prev.body.length;
      const end = targetEl?.selectionEnd ?? prev.body.length;
      const selected = prev.body.slice(start, end) || (formatType === 'link' ? 'Source Label' : 'highlighted clinical phrase');
      let wrapped = selected;
      if (formatType === 'bold') wrapped = `**${selected}**`;
      if (formatType === 'italic') wrapped = `*${selected}*`;
      if (formatType === 'link') wrapped = `[${selected}](https://www.who.int)`;
      const nextBody = prev.body.slice(0, start) + wrapped + prev.body.slice(end);
      return { ...prev, body: nextBody };
    });
  };

  const updateBlock = (blockId: string, updater: (prev: ArticleBlock) => ArticleBlock) => {
    setBlocks((prev) => prev.map((b) => (b.id === blockId ? updater(b) : b)));
  };

  const handleMediaSelected = (asset: MediaAsset) => {
    if (!mediaTargetBlockId) return;
    updateBlock(mediaTargetBlockId, (prev) => {
      if (prev.type === 'image_split') {
        return {
          ...prev,
          imageUrl: asset.url,
          altText: asset.altText,
          caption: asset.caption,
        };
      }
      if (prev.type === 'pinned_diagram') {
        return {
          ...prev,
          svgVariant: undefined,
          imageUrl: asset.url,
          altText: asset.altText,
          caption: asset.caption,
        };
      }
      return prev;
    });
    setMediaTargetBlockId(null);
  };

  const seoEval = useMemo(
    () =>
      evaluateSeoChecklist({
        title: title.trim() || 'Untitled Visual Medical Guide',
        metaTitle: metaTitle.trim() || undefined,
        metaDescription: metaDescription.trim() || summary.trim(),
        slug: slug.trim(),
        topicSlug,
        reviewerSlug,
        blocks,
      }),
    [title, metaTitle, metaDescription, summary, slug, topicSlug, reviewerSlug, blocks]
  );

  const liveJsonLd = useMemo(
    () =>
      buildArticleJsonLd(
        {
          title: title.trim() || 'Untitled Visual Medical Guide',
          slug: slug.trim() || 'preview-guide',
          summary: metaDescription.trim() || summary.trim() || 'Doctor-reviewed medical guide.',
          topicName: activeTopic?.name ?? 'Cardiology',
          subTopicName: activeSubTopic?.name ?? '',
          reviewerName: activeDoctor?.name ?? 'Dr. Ananya Patel',
          reviewerCredentials: activeDoctor?.credentials ?? 'MD',
          updatedIso: todayIso,
        },
        blocks
      ),
    [title, slug, metaDescription, summary, activeTopic, activeSubTopic, activeDoctor, blocks, todayIso]
  );

  const canReviewApprove = hasPermission('review_approve_article');
  const canDirectPublish = hasPermission('publish_article') && !canReviewApprove;

  const seoPanel = (
    <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-editorial font-medium text-stone-900">
          SEO & Medical Trust
        </h2>
        <span
          className={`px-2.5 py-1 rounded-md font-mono text-xs font-semibold tabular-nums ${
            seoEval.score >= 80
              ? 'bg-[#ECFDF5] text-[#065F46]'
              : 'bg-[#FEF3C7] text-[#92400E]'
          }`}
        >
          {seoEval.score}% Ready
        </span>
      </div>

      {/* Google Search Snippet Preview */}
      <div className="p-3.5 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-1">
        <div className="text-[11px] font-medium uppercase tracking-wider text-stone-400">
          Google Search Snippet Preview
        </div>
        <div className="text-[11px] text-[#064E3B] truncate font-mono">
          kumarsmed.health › article › {slug || 'your-slug'}
        </div>
        <div className="text-sm font-medium text-[#1A0DAB] line-clamp-1">
          {metaTitle.trim() || title.trim() || 'Article SEO Title Appears Here'}
        </div>
        <div className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
          {metaDescription.trim() ||
            summary.trim() ||
            'Add a concise 120–155 character medical meta summary for patients searching Google.'}
        </div>
      </div>

      {/* Real-Time Checklist */}
      <div className="pt-3 border-t border-stone-100 space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-stone-500">
          Real-Time SEO Checklist
        </div>
        {seoEval.checks.map((chk) => (
          <div key={chk.id} className="flex items-start gap-2 text-xs">
            <span
              className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                chk.passed
                  ? 'bg-[#ECFDF5] text-[#064E3B]'
                  : 'bg-stone-100 text-stone-400'
              }`}
            >
              <Check className="w-3 h-3" aria-hidden="true" />
            </span>
            <div>
              <div
                className={
                  chk.passed ? 'text-stone-800 font-medium' : 'text-stone-600'
                }
              >
                {chk.label}
              </div>
              {!chk.passed && (
                <div className="text-[11px] text-stone-400">{chk.hint}</div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Collapsible Advanced Options: Slug, Meta Fields, Schema JSON-LD & Revisions */}
      <div className="pt-3 border-t border-stone-100 space-y-3">
        <button
          type="button"
          aria-expanded={showAdvancedSeoOptions}
          onClick={() => setShowAdvancedSeoOptions((v) => !v)}
          className="w-full py-1.5 flex items-center justify-between gap-2 text-left text-xs font-semibold text-stone-800 hover:text-[#064E3B]"
        >
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
            <span>Advanced Options</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#064E3B] whitespace-nowrap shrink-0">
            <span>{showAdvancedSeoOptions ? 'Hide' : 'Show'}</span>
            {showAdvancedSeoOptions ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </span>
        </button>

        {showAdvancedSeoOptions && (
          <div className="space-y-4 pt-1">
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  URL Slug
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugEditedManually(true);
                    setSlug(slugifyTitle(e.target.value));
                  }}
                  className="w-full px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-xs font-mono"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label className="font-semibold text-stone-700">SEO Title</label>
                  <span
                    className={`font-mono tabular-nums ${
                      seoEval.titleLength > 60 ? 'text-[#991B1B]' : 'text-stone-500'
                    }`}
                  >
                    {seoEval.titleLength}/60
                  </span>
                </div>
                <input
                  type="text"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder={title || 'Under 60 characters'}
                  className="w-full px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-xs"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label className="font-semibold text-stone-700">Meta Description</label>
                  <span
                    className={`font-mono tabular-nums ${
                      seoEval.metaLength > 155 ? 'text-[#991B1B]' : 'text-stone-500'
                    }`}
                  >
                    {seoEval.metaLength}/155
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Clear summary under 155 characters..."
                  className="w-full px-3 py-2 sm:py-1.5 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-xs"
                />
              </div>
            </div>

            {/* Schema.org JSON-LD Live Inspector */}
            <div className="pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setShowSchemaPreview((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-semibold text-[#064E3B] hover:underline"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Code2 className="w-4 h-4" aria-hidden="true" />
                  <span>Auto Medical JSON-LD Schema ({liveJsonLd.length} blocks)</span>
                </span>
                <span>{showSchemaPreview ? 'Hide' : 'Inspect'}</span>
              </button>
              {showSchemaPreview && (
                <pre className="mt-2 p-2.5 bg-stone-900 text-stone-100 rounded-lg text-[10px] font-mono overflow-x-auto max-h-56">
                  {JSON.stringify(liveJsonLd, null, 2)}
                </pre>
              )}
            </div>

            {/* Revision History Snapshots */}
            <div className="pt-3 border-t border-stone-100 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-stone-500">
                <span className="inline-flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                  <span>Revision History ({existing?.revisions?.length ?? 0})</span>
                </span>
              </div>
              {(existing?.revisions ?? []).length === 0 ? (
                <p className="text-[11px] text-stone-400">
                  Save or publish your draft to record timestamped clinical snapshots.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {(existing?.revisions ?? []).map((rev) => (
                    <div
                      key={rev.id}
                      className="p-2.5 rounded-lg bg-[#F4FBF8] border border-stone-200/80 text-[11px] space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2 font-medium text-stone-800">
                        <span className="truncate">{rev.actorName}</span>
                        <span className="font-mono text-[10px] uppercase text-[#064E3B] shrink-0">
                          {rev.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="text-stone-600">{rev.summaryNote}</div>
                      <div className="font-mono text-[10px] text-stone-400">
                        {rev.timestamp} · {rev.blockCount} blocks · {rev.pinCount} pins
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );

  if (!canViewThisArticle) {
    return (
      <div className="min-h-screen bg-[#F4FBF8] text-stone-900 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-stone-200 rounded-2xl p-7 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#FEF2F2] text-[#991B1B] flex items-center justify-center">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-editorial font-medium text-stone-900">
            Private Author Workspace
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            This medical guide belongs to another author. Only <strong>Admin</strong> and{' '}
            <strong>Superadmin</strong> roles can open or manage other users&apos; content.
          </p>
          <button
            type="button"
            onClick={() => navigate('/studio/articles')}
            className="inline-flex items-center justify-center px-4 py-2.5 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
          >
            Return to Your Articles
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4FBF8] text-stone-900 flex flex-col">
      {/* Top Distraction-Free Studio Editor Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-stone-200 px-3 lg:px-6 py-2 lg:py-3">
        <div
          className={`mx-auto flex items-center justify-between gap-2 lg:gap-3 ${
            viewMode === 'split' ? 'max-w-[1640px]' : 'max-w-[1440px]'
          }`}
        >
          <div className="flex items-center gap-2 lg:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('/studio/articles')}
              aria-label="Back to articles"
              className="inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 px-2.5 lg:px-3 py-1.5 text-xs font-medium text-stone-700 bg-[#F4FBF8] border border-stone-300 rounded-lg hover:border-stone-400 shrink-0"
            >
              <ArrowLeft className="w-4 h-4 lg:w-3.5 lg:h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Articles</span>
            </button>

            <div className="min-w-0 hidden sm:block">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-[#ECFDF5] text-stone-700 whitespace-nowrap">
                  {editorialStatus.replace('_', ' ')}
                </span>
                <span className="text-xs text-stone-500 hidden 2xl:inline truncate">
                  {autoSaveLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 lg:gap-2 min-w-0">
            {/* 3-Way Live View & Side-by-Side Compare Toggle */}
            <div
              className="inline-flex p-0.5 bg-[#ECFDF5] rounded-lg shrink-0"
              role="tablist"
              aria-label="Editor view mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'edit'}
                onClick={() => setViewMode('edit')}
                className={`px-2.5 lg:px-3 py-1.5 min-h-[40px] lg:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'edit' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600'
                }`}
              >
                <span className="sm:hidden">Edit</span>
                <span className="hidden sm:inline">Block Editor</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'split'}
                onClick={() => setViewMode('split')}
                className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'split'
                    ? 'bg-[#064E3B] text-white shadow-2xs'
                    : 'text-stone-700 hover:text-stone-900'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Side-by-Side</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'preview'}
                onClick={() => setViewMode('preview')}
                className={`inline-flex items-center gap-1 lg:gap-1.5 px-2.5 lg:px-3 py-1.5 min-h-[40px] lg:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'preview' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600'
                }`}
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="sm:hidden">Preview</span>
                <span className="hidden sm:inline">Reader View</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowQuickGuide(true)}
              aria-label="How-To Guide"
              title="How-To Guide"
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#064E3B] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg hover:bg-[#D1FAE5] whitespace-nowrap shrink-0"
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden 2xl:inline">How-To Guide</span>
            </button>

            {hasPermission('create_article') && (
              <button
                type="button"
                onClick={handleDuplicateAsDraft}
                aria-label="Duplicate Draft"
                title="Duplicate Draft"
                className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:border-[#064E3B] whitespace-nowrap shrink-0"
              >
                <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden 2xl:inline">Duplicate Draft</span>
              </button>
            )}

            <button
              type="button"
              disabled={!canEditThisArticle}
              onClick={() => handleSaveStatus('draft')}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 text-xs font-medium text-stone-800 bg-white border border-stone-300 rounded-lg hover:border-stone-400 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Save <span className="hidden xl:inline">Draft</span>
              </span>
            </button>

            {hasPermission('submit_for_review') &&
              canEditThisArticle &&
              !canDirectPublish && (
              <button
                type="button"
                onClick={() => handleSaveStatus('in_review')}
                className="hidden lg:inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 text-xs font-medium text-[#064E3B] bg-[#064E3B]/10 border border-[#064E3B]/30 rounded-lg hover:bg-[#064E3B]/15 whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  Submit <span className="hidden xl:inline">for Review</span>
                </span>
              </button>
            )}

            {canDirectPublish && canEditThisArticle && (
              <button
                type="button"
                onClick={() => handleSaveStatus('published')}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 xl:px-4 py-1.5 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  Publish<span className="hidden xl:inline"> Directly</span>
                </span>
              </button>
            )}

            {canReviewApprove && (
              <>
                <button
                  type="button"
                  onClick={() => setShowChangesModal((v) => !v)}
                  className="hidden lg:inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 text-xs font-medium text-[#9A3412] bg-[#FEF2F2] border border-[#FECACA] rounded-lg hover:bg-[#FEE2E2] whitespace-nowrap shrink-0"
                >
                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    <span className="hidden xl:inline">Request </span>Changes
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveStatus('published')}
                  className="hidden lg:inline-flex items-center gap-1.5 px-3 xl:px-4 py-1.5 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    Approve<span className="hidden xl:inline"> &amp; Publish</span>
                  </span>
                </button>
              </>
            )}

            {/* Mobile Primary CTA + Overflow Menu */}
            {canReviewApprove || (canDirectPublish && canEditThisArticle) ? (
              <button
                type="button"
                onClick={() => handleSaveStatus('published')}
                className="lg:hidden inline-flex items-center gap-1 px-3 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Publish</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!canEditThisArticle}
                onClick={() => handleSaveStatus('draft')}
                className="lg:hidden inline-flex items-center gap-1 px-3 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] disabled:opacity-40 rounded-lg whitespace-nowrap shrink-0"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save</span>
              </button>
            )}

            <div className="relative lg:hidden shrink-0">
              <button
                type="button"
                aria-label="More editor actions"
                aria-expanded={mobileMoreOpen}
                onClick={() => setMobileMoreOpen((v) => !v)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-stone-300 bg-[#F4FBF8] text-stone-700 hover:border-stone-400"
              >
                <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
              </button>

              {mobileMoreOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setMobileMoreOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 top-full mt-1.5 z-50 w-60 bg-white border border-stone-200 rounded-xl shadow-xl p-2 space-y-1">
                    <div className="px-2.5 py-1.5 border-b border-stone-100 flex items-center justify-between text-[11px] font-mono text-stone-500">
                      <span className="uppercase">{editorialStatus.replace('_', ' ')}</span>
                      <span className="truncate max-w-[120px]">{autoSaveLabel}</span>
                    </div>
                    <button
                      type="button"
                      disabled={!canEditThisArticle}
                      onClick={() => {
                        setMobileMoreOpen(false);
                        handleSaveStatus('draft');
                      }}
                      className="w-full min-h-[44px] px-2.5 py-2 text-left text-xs font-medium text-stone-800 hover:bg-[#F4FBF8] rounded-lg flex items-center gap-2 disabled:opacity-40"
                    >
                      <Save className="w-4 h-4 text-stone-500" aria-hidden="true" />
                      <span>Save Draft</span>
                    </button>
                    {hasPermission('submit_for_review') &&
                      canEditThisArticle &&
                      !canDirectPublish && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMoreOpen(false);
                          handleSaveStatus('in_review');
                        }}
                        className="w-full min-h-[44px] px-2.5 py-2 text-left text-xs font-medium text-[#064E3B] hover:bg-[#ECFDF5] rounded-lg flex items-center gap-2"
                      >
                        <Send className="w-4 h-4" aria-hidden="true" />
                        <span>Submit for Review</span>
                      </button>
                    )}
                    {canReviewApprove && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMoreOpen(false);
                          setShowChangesModal((v) => !v);
                        }}
                        className="w-full min-h-[44px] px-2.5 py-2 text-left text-xs font-medium text-[#9A3412] hover:bg-[#FEF2F2] rounded-lg flex items-center gap-2"
                      >
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                        <span>Request Changes</span>
                      </button>
                    )}
                    {hasPermission('create_article') && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMoreOpen(false);
                          handleDuplicateAsDraft();
                        }}
                        className="w-full min-h-[44px] px-2.5 py-2 text-left text-xs font-medium text-stone-700 hover:bg-[#F4FBF8] rounded-lg flex items-center gap-2"
                      >
                        <CopyPlus className="w-4 h-4 text-stone-500" aria-hidden="true" />
                        <span>Duplicate Draft</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        setShowQuickGuide(true);
                      }}
                      className="w-full min-h-[44px] px-2.5 py-2 text-left text-xs font-medium text-[#064E3B] hover:bg-[#ECFDF5] rounded-lg flex items-center gap-2"
                    >
                      <HelpCircle className="w-4 h-4" aria-hidden="true" />
                      <span>How-To Guide</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {showChangesModal && (
          <div className="max-w-[1440px] mx-auto mt-3 p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
            <input
              type="text"
              value={changesDraftNote}
              onChange={(e) => setChangesDraftNote(e.target.value)}
              placeholder="Clinical feedback for the author (e.g., Clarify dosage or pin #2 caption)..."
              className="flex-1 min-w-0 px-3 py-2 min-h-[44px] sm:min-h-0 bg-white border border-[#FCA5A5] rounded-lg text-base sm:text-xs"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  handleSaveStatus(
                    'changes_requested',
                    changesDraftNote.trim() || 'Clinical revision requested by medical board.'
                  );
                  setShowChangesModal(false);
                }}
                className="px-3.5 py-2 min-h-[44px] sm:min-h-0 text-xs font-semibold text-white bg-[#9A3412] rounded-lg"
              >
                Send Revision Note
              </button>
              <button
                type="button"
                onClick={() => setShowChangesModal(false)}
                className="px-3 py-2 min-h-[44px] sm:min-h-0 text-xs text-stone-600"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </header>

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-4 sm:right-5 z-50 px-4 py-3 rounded-xl bg-stone-900 text-white text-xs font-medium shadow-xl flex items-center gap-2 max-w-[calc(100vw-2rem)]"
        >
          <Check className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
          {editorialStatus === 'published' && slug && (
            <button
              type="button"
              onClick={() => navigate(`/article/${slug}`)}
              className="ml-2 underline text-emerald-300 shrink-0"
            >
              View Live →
            </button>
          )}
        </div>
      )}

      {viewMode === 'preview' ? (
        <main className="flex-1 py-6 sm:py-8 px-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
          <div className="max-w-4xl mx-auto mb-5 flex flex-wrap items-center justify-between gap-3 bg-white border border-stone-200 rounded-xl px-4 py-3">
            <span className="text-xs font-medium text-stone-600">
              Live Public Reader View Preview
            </span>
            <div className="inline-flex p-0.5 bg-[#ECFDF5] rounded-lg">
              <button
                type="button"
                onClick={() => setPreviewViewport('desktop')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-1 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md ${
                  previewViewport === 'desktop' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Desktop (700px)</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewViewport('mobile')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-1 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md ${
                  previewViewport === 'mobile' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mobile (375px)</span>
              </button>
            </div>
          </div>

          <div className="max-w-[760px] mx-auto bg-[#F4FBF8] border border-stone-300 rounded-2xl p-5 sm:p-8 shadow-sm transition-all">
            <div
              className={`mx-auto transition-all ${
                previewViewport === 'mobile' ? 'w-[375px] max-w-full' : 'w-full'
              }`}
            >
              <div className="text-xs text-stone-500">
                Topics › {activeTopic?.name} ›{' '}
                <span className="text-stone-800 font-medium">{activeSubTopic?.name}</span>
              </div>
              <h1 className="mt-2 text-2xl sm:text-4xl font-editorial font-medium text-stone-900 leading-tight">
                {title || 'Untitled Visual Medical Guide'}
              </h1>
              <div className="mt-3 py-2.5 border-y border-stone-200 text-xs text-stone-600 flex flex-wrap gap-2">
                <span>Written by {authorName.trim() || session.name}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                  <span>
                    Medically Reviewed by {activeDoctor?.name}, {activeDoctor?.credentials}
                  </span>
                </span>
                <span>·</span>
                <span>Updated {todayDisplay}</span>
                <span>·</span>
                <span>{estimatedReadMinutes} min read</span>
              </div>
              <div className="mt-7">
                <BlockArticleRenderer blocks={blocks} />
              </div>
            </div>
          </div>
        </main>
      ) : (
        <div
          className={`flex-1 w-full mx-auto px-4 sm:px-6 py-6 grid gap-6 items-start ${
            viewMode === 'split'
              ? 'max-w-[1640px] grid-cols-1 lg:grid-cols-2'
              : 'max-w-[1440px] grid-cols-1 lg:grid-cols-[1fr_360px]'
          }`}
        >
          {/* Left Distraction-Free Block Canvas */}
          <div data-testid="editor-left-pane" className="space-y-5 min-w-0">
            {!canEditThisArticle && (
              <div
                role="status"
                className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs sm:text-sm text-[#991B1B] flex items-center gap-2.5"
              >
                <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Read-Only View: Signed in as <strong>{session.name}</strong> ({session.roleName}). Authors can only edit their own drafts unless granted{' '}
                  <code>edit_any_article</code>.
                </span>
              </div>
            )}

            {reviewerNote && (
              <div className="p-4 rounded-xl bg-[#FEF3C7] border border-[#FCD34D] text-xs sm:text-sm text-[#92400E]">
                <span className="font-semibold">Clinical Reviewer Note: </span>
                {reviewerNote}
              </div>
            )}

            {/* Title & Clinical Metadata Card */}
            <section className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-6 space-y-4">
              <div>
                <label htmlFor="editor-title" className="sr-only">
                  Article Headline
                </label>
                <textarea
                  id="editor-title"
                  rows={2}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Write a clear patient-friendly medical headline..."
                  className="w-full text-2xl sm:text-3xl font-editorial font-medium text-stone-900 placeholder:text-stone-300 bg-transparent focus:outline-none resize-none leading-tight"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Plain-Language Summary
                </label>
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="1–2 sentence overview shown on cards and Google snippets..."
                  className="w-full px-3 py-2 bg-[#F4FBF8] border border-stone-200 rounded-lg text-base sm:text-sm text-stone-800 focus:outline-none focus:border-[#064E3B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-stone-100">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Main Specialty
                  </label>
                  <select
                    value={topicSlug}
                    onChange={(e) => setTopicSlug(e.target.value)}
                    className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-xs font-medium"
                  >
                    {topics.map((t) => (
                      <option key={t.slug} value={t.slug}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Sub-Topic
                  </label>
                  <select
                    value={subTopicSlug}
                    onChange={(e) => setSubTopicSlug(e.target.value)}
                    className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-xs font-medium"
                  >
                    {(activeTopic?.subTopics ?? []).map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Medical Reviewer (E-E-A-T)
                  </label>
                  <select
                    value={reviewerSlug}
                    onChange={(e) => setReviewerSlug(e.target.value)}
                    className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-xs font-medium"
                  >
                    {doctors.map((d) => (
                      <option key={d.slug} value={d.slug}>
                        {d.name} ({d.specialty})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Author Byline
                  </label>
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Medical writer name..."
                    className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-xs font-medium"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer min-h-[44px] sm:min-h-0">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="accent-[#064E3B] w-4 h-4 rounded"
                  />
                  <span>Feature in Home Page Visual Guides grid</span>
                </label>
                <span className="text-xs font-mono text-stone-500">
                  Est. {estimatedReadMinutes} min read · {blocks.length} blocks
                </span>
              </div>
            </section>

            {/* Dynamic Medical Blocks */}
            <div className="space-y-4">
              {blocks.map((block, index) => (
                <div key={block.id} className="space-y-2">
                  <section className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
                    {/* Block Toolbar */}
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-100">
                      <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[#064E3B]">
                        {BLOCK_CATALOG.find((c) => c.type === block.type)?.label ?? block.type}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => setBlocks((prev) => moveBlock(prev, index, 'up'))}
                          aria-label="Move block up"
                          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1.5 rounded-md text-stone-500 hover:bg-stone-100 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === blocks.length - 1}
                          onClick={() => setBlocks((prev) => moveBlock(prev, index, 'down'))}
                          aria-label="Move block down"
                          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1.5 rounded-md text-stone-500 hover:bg-stone-100 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={blocks.length <= 1}
                          onClick={() =>
                            setBlocks((prev) => prev.filter((b) => b.id !== block.id))
                          }
                          aria-label="Delete block"
                          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1.5 rounded-md text-[#991B1B] hover:bg-[#FEF2F2] disabled:opacity-30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* 1. Rich Text & Heading Block */}
                    {block.type === 'rich_text' && (
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <select
                            value={block.headingLevel}
                            onChange={(e) =>
                              updateBlock(block.id, (prev) =>
                                prev.type === 'rich_text'
                                  ? {
                                      ...prev,
                                      headingLevel: e.target.value as 'h2' | 'h3' | 'none',
                                    }
                                  : prev
                              )
                            }
                            aria-label="Heading level"
                            className="px-2.5 py-2 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-xs font-mono font-semibold sm:w-28"
                          >
                            <option value="h2">H2 (TOC)</option>
                            <option value="h3">H3 Sub</option>
                            <option value="none">Body Only</option>
                          </select>
                          {block.headingLevel !== 'none' && (
                            <input
                              type="text"
                              value={block.heading}
                              onChange={(e) =>
                                updateBlock(block.id, (prev) =>
                                  prev.type === 'rich_text'
                                    ? { ...prev, heading: e.target.value }
                                    : prev
                                )
                              }
                              placeholder="Section heading..."
                              className="flex-1 min-w-0 px-3 py-2 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base font-editorial font-medium"
                            />
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-stone-500">
                              Inline formatting (renders cleanly in Reader View)
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => applyRichFormat(block.id, 'bold')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-1 min-h-[38px] sm:min-h-0 text-xs sm:text-[11px] font-semibold bg-[#F4FBF8] border border-stone-200 rounded hover:border-[#064E3B]"
                              >
                                <Bold className="w-3 h-3" aria-hidden="true" />
                                <span>Bold</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => applyRichFormat(block.id, 'italic')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-1 min-h-[38px] sm:min-h-0 text-xs sm:text-[11px] font-medium bg-[#F4FBF8] border border-stone-200 rounded hover:border-[#064E3B]"
                              >
                                <Italic className="w-3 h-3" aria-hidden="true" />
                                <span>Italic</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => applyRichFormat(block.id, 'link')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-1 min-h-[38px] sm:min-h-0 text-xs sm:text-[11px] font-medium bg-[#F4FBF8] border border-stone-200 rounded hover:border-[#064E3B]"
                              >
                                <Link2 className="w-3 h-3" aria-hidden="true" />
                                <span>Link</span>
                              </button>
                            </div>
                          </div>

                          <textarea
                            id={`rich-body-${block.id}`}
                            rows={4}
                            value={block.body}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val.endsWith('\n/') || val === '/') {
                                setOpenInserterAfter(index);
                              }
                              updateBlock(block.id, (prev) =>
                                prev.type === 'rich_text' ? { ...prev, body: val } : prev
                              );
                            }}
                            placeholder="Write clear medical prose (type / on a new line to insert a visual block)..."
                            className="w-full px-3 py-2.5 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-sm leading-relaxed"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-stone-600 mb-1">
                            Bullet Points (One per line, optional)
                          </label>
                          <textarea
                            rows={2}
                            value={block.bullets.join('\n')}
                            onChange={(e) =>
                              updateBlock(block.id, (prev) =>
                                prev.type === 'rich_text'
                                  ? {
                                      ...prev,
                                      bullets: e.target.value
                                        .split('\n')
                                        .filter((line) => line.length > 0),
                                    }
                                  : prev
                              )
                            }
                            placeholder="Optional bullet symptom or key point..."
                            className="w-full px-3 py-2 bg-[#F4FBF8] border border-stone-200 rounded-lg text-base sm:text-xs"
                          />
                        </div>
                      </div>
                    )}

                    {/* 2. Key Takeaways Box */}
                    {block.type === 'key_takeaways' && (
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={block.title}
                          onChange={(e) =>
                            updateBlock(block.id, (prev) =>
                              prev.type === 'key_takeaways'
                                ? { ...prev, title: e.target.value }
                                : prev
                            )
                          }
                          className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 bg-[#ECFDF5] border border-stone-300 rounded-lg text-base sm:text-sm font-semibold text-[#064E3B]"
                        />
                        {block.items.map((item, itemIdx) => (
                          <div key={itemIdx} className="flex gap-2">
                            <input
                              type="text"
                              value={item}
                              onChange={(e) =>
                                updateBlock(block.id, (prev) =>
                                  prev.type === 'key_takeaways'
                                    ? {
                                        ...prev,
                                        items: prev.items.map((it, idx) =>
                                          idx === itemIdx ? e.target.value : it
                                        ),
                                      }
                                    : prev
                                )
                              }
                              className="flex-1 min-w-0 px-3 py-2 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-sm"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateBlock(block.id, (prev) =>
                                  prev.type === 'key_takeaways'
                                    ? {
                                        ...prev,
                                        items: prev.items.filter((_, idx) => idx !== itemIdx),
                                      }
                                    : prev
                                )
                              }
                              className="px-2.5 min-h-[44px] sm:min-h-0 text-xs text-stone-500 hover:text-[#991B1B]"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(block.id, (prev) =>
                              prev.type === 'key_takeaways'
                                ? { ...prev, items: [...prev.items, 'New takeaway point'] }
                                : prev
                            )
                          }
                          className="inline-flex items-center min-h-[40px] sm:min-h-0 text-xs font-medium text-[#064E3B] hover:underline"
                        >
                          + Add Takeaway Point
                        </button>
                      </div>
                    )}

                    {/* 3. Image + Text Split Block */}
                    {block.type === 'image_split' && (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex flex-wrap p-0.5 bg-[#ECFDF5] rounded-lg">
                            {(
                              [
                                { val: 'image_left', label: 'Image Left' },
                                { val: 'image_right', label: 'Image Right' },
                                { val: 'full_width', label: 'Full Width' },
                              ] as { val: ImageSplitLayout; label: string }[]
                            ).map((opt) => (
                              <button
                                key={opt.val}
                                type="button"
                                onClick={() =>
                                  updateBlock(block.id, (prev) =>
                                    prev.type === 'image_split'
                                      ? { ...prev, layout: opt.val }
                                      : prev
                                  )
                                }
                                className={`px-2.5 py-2 sm:py-1 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md transition-colors ${
                                  block.layout === opt.val
                                    ? 'bg-white text-stone-900 shadow-2xs'
                                    : 'text-stone-600'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => setMediaTargetBlockId(block.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium bg-[#F4FBF8] border border-stone-300 rounded-lg hover:border-[#064E3B]"
                          >
                            <ImageIcon className="w-3.5 h-3.5 text-[#064E3B]" />
                            <span>Pick / Upload Image</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4 items-start">
                          <div className="aspect-[4/3] bg-[#ECFDF5] border border-stone-200 rounded-xl overflow-hidden p-1.5">
                            <img
                              src={block.imageUrl}
                              alt={block.altText || 'Medical preview'}
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="space-y-2.5">
                            <input
                              type="text"
                              value={block.heading}
                              onChange={(e) =>
                                updateBlock(block.id, (prev) =>
                                  prev.type === 'image_split'
                                    ? { ...prev, heading: e.target.value }
                                    : prev
                                )
                              }
                              placeholder="Split section heading..."
                              className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-sm font-semibold"
                            />
                            <textarea
                              rows={3}
                              value={block.body}
                              onChange={(e) =>
                                updateBlock(block.id, (prev) =>
                                  prev.type === 'image_split'
                                    ? { ...prev, body: e.target.value }
                                    : prev
                                )
                              }
                              placeholder="Explanatory medical text alongside visual..."
                              className="w-full px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-sm"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-stone-700 mb-1">
                              Image Alt-Text (SEO Required)
                            </label>
                            <input
                              type="text"
                              value={block.altText}
                              onChange={(e) =>
                                updateBlock(block.id, (prev) =>
                                  prev.type === 'image_split'
                                    ? { ...prev, altText: e.target.value }
                                    : prev
                                )
                              }
                              className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-stone-700 mb-1">
                              Figure Caption
                            </label>
                            <input
                              type="text"
                              value={block.caption}
                              onChange={(e) =>
                                updateBlock(block.id, (prev) =>
                                  prev.type === 'image_split'
                                    ? { ...prev, caption: e.target.value }
                                    : prev
                                )
                              }
                              className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 4. Interactive Pinned Diagram Block (Module 8) */}
                    {block.type === 'pinned_diagram' && (
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={block.title}
                          onChange={(e) =>
                            updateBlock(block.id, (prev) =>
                              prev.type === 'pinned_diagram'
                                ? { ...prev, title: e.target.value }
                                : prev
                            )
                          }
                          placeholder="Diagram Section Title..."
                          className="w-full px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base font-editorial font-medium"
                        />
                        <PinAnnotatorCanvas
                          block={block}
                          onChange={(updated) => updateBlock(block.id, () => updated)}
                          onOpenMediaPicker={() => setMediaTargetBlockId(block.id)}
                        />
                      </div>
                    )}

                    {/* 5. Step-by-Step Procedure Block */}
                    {block.type === 'step_procedure' && (
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={block.title}
                          onChange={(e) =>
                            updateBlock(block.id, (prev) =>
                              prev.type === 'step_procedure'
                                ? { ...prev, title: e.target.value }
                                : prev
                            )
                          }
                          className="w-full px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base font-editorial font-medium"
                        />
                        {block.steps.map((step, sIdx) => (
                          <div
                            key={sIdx}
                            className="p-3.5 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-mono font-semibold text-[#064E3B]">
                                Step {step.stepNumber}
                              </span>
                              <div className="flex items-center gap-2">
                                <select
                                  value={step.visualType}
                                  onChange={(e) =>
                                    updateBlock(block.id, (prev) =>
                                      prev.type === 'step_procedure'
                                        ? {
                                            ...prev,
                                            steps: prev.steps.map((st, idx) =>
                                              idx === sIdx
                                                ? {
                                                    ...st,
                                                    visualType: e.target
                                                      .value as VisualStep['visualType'],
                                                  }
                                                : st
                                            ),
                                          }
                                        : prev
                                    )
                                  }
                                  className="px-2 py-1.5 sm:py-1 min-h-[40px] sm:min-h-0 bg-white border border-stone-300 rounded text-base sm:text-xs"
                                >
                                  {VISUAL_STEP_TYPES.map((vt) => (
                                    <option key={vt} value={vt}>
                                      Visual: {vt}
                                    </option>
                                  ))}
                                </select>
                                {block.steps.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBlock(block.id, (prev) =>
                                        prev.type === 'step_procedure'
                                          ? {
                                              ...prev,
                                              steps: prev.steps
                                                .filter((_, idx) => idx !== sIdx)
                                                .map((st, i) => ({
                                                  ...st,
                                                  stepNumber: i + 1,
                                                })),
                                            }
                                          : prev
                                      )
                                    }
                                    className="px-2 min-h-[40px] sm:min-h-0 text-xs text-[#991B1B]"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                            </div>
                            <input
                              type="text"
                              value={step.title}
                              onChange={(e) =>
                                updateBlock(block.id, (prev) =>
                                  prev.type === 'step_procedure'
                                    ? {
                                        ...prev,
                                        steps: prev.steps.map((st, idx) =>
                                          idx === sIdx ? { ...st, title: e.target.value } : st
                                        ),
                                      }
                                    : prev
                                )
                              }
                              className="w-full px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 bg-white border border-stone-300 rounded-lg text-base sm:text-sm font-medium"
                            />
                            <textarea
                              rows={2}
                              value={step.description}
                              onChange={(e) =>
                                updateBlock(block.id, (prev) =>
                                  prev.type === 'step_procedure'
                                    ? {
                                        ...prev,
                                        steps: prev.steps.map((st, idx) =>
                                          idx === sIdx
                                            ? { ...st, description: e.target.value }
                                            : st
                                        ),
                                      }
                                    : prev
                                )
                              }
                              className="w-full px-3 py-2 sm:py-1.5 bg-white border border-stone-300 rounded-lg text-base sm:text-xs"
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(block.id, (prev) =>
                              prev.type === 'step_procedure'
                                ? {
                                    ...prev,
                                    steps: [
                                      ...prev.steps,
                                      {
                                        stepNumber: prev.steps.length + 1,
                                        title: 'Next practical step',
                                        description: 'Explain this step clearly.',
                                        visualType: 'care',
                                      },
                                    ],
                                  }
                                : prev
                            )
                          }
                          className="inline-flex items-center min-h-[40px] sm:min-h-0 text-xs font-medium text-[#064E3B] hover:underline"
                        >
                          + Add Step
                        </button>
                      </div>
                    )}

                    {/* 6. Red Flag Emergency Callout */}
                    {block.type === 'red_flag' && (
                      <div className="space-y-3 bg-[#FEF2F2] p-4 rounded-xl border border-[#FECACA]">
                        <input
                          type="text"
                          value={block.title}
                          onChange={(e) =>
                            updateBlock(block.id, (prev) =>
                              prev.type === 'red_flag'
                                ? { ...prev, title: e.target.value }
                                : prev
                            )
                          }
                          className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 bg-white border border-[#FCA5A5] rounded-lg text-base sm:text-sm font-semibold text-[#991B1B]"
                        />
                        {block.warnings.map((w, wIdx) => (
                          <div key={wIdx} className="flex gap-2">
                            <input
                              type="text"
                              value={w}
                              onChange={(e) =>
                                updateBlock(block.id, (prev) =>
                                  prev.type === 'red_flag'
                                    ? {
                                        ...prev,
                                        warnings: prev.warnings.map((item, idx) =>
                                          idx === wIdx ? e.target.value : item
                                        ),
                                      }
                                    : prev
                                )
                              }
                              className="flex-1 min-w-0 px-3 py-2 min-h-[44px] sm:min-h-0 bg-white border border-[#FCA5A5] rounded-lg text-base sm:text-sm text-[#7F1D1D]"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateBlock(block.id, (prev) =>
                                  prev.type === 'red_flag'
                                    ? {
                                        ...prev,
                                        warnings: prev.warnings.filter((_, idx) => idx !== wIdx),
                                      }
                                    : prev
                                )
                              }
                              className="min-h-[44px] sm:min-h-0 text-xs text-[#991B1B] px-2"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(block.id, (prev) =>
                              prev.type === 'red_flag'
                                ? {
                                    ...prev,
                                    warnings: [...prev.warnings, 'Seek urgent care if...'],
                                  }
                                : prev
                            )
                          }
                          className="inline-flex items-center min-h-[40px] sm:min-h-0 text-xs font-semibold text-[#991B1B] hover:underline"
                        >
                          + Add Warning Sign
                        </button>
                      </div>
                    )}

                    {/* 7. FAQ Accordion Block */}
                    {block.type === 'faq' && (
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={block.title}
                          onChange={(e) =>
                            updateBlock(block.id, (prev) =>
                              prev.type === 'faq' ? { ...prev, title: e.target.value } : prev
                            )
                          }
                          className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base font-editorial font-medium"
                        />
                        {block.items.map((faq, fIdx) => (
                          <div
                            key={fIdx}
                            className="p-3.5 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-mono text-stone-500">
                                Q&A #{fIdx + 1} (Generates FAQPage JSON-LD)
                              </span>
                              {block.items.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(block.id, (prev) =>
                                      prev.type === 'faq'
                                        ? {
                                            ...prev,
                                            items: prev.items.filter((_, idx) => idx !== fIdx),
                                          }
                                        : prev
                                    )
                                  }
                                  className="px-2 min-h-[40px] sm:min-h-0 text-xs text-[#991B1B]"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                            <input
                              type="text"
                              value={faq.question}
                              onChange={(e) =>
                                updateBlock(block.id, (prev) =>
                                  prev.type === 'faq'
                                    ? {
                                        ...prev,
                                        items: prev.items.map((it, idx) =>
                                          idx === fIdx ? { ...it, question: e.target.value } : it
                                        ),
                                      }
                                    : prev
                                )
                              }
                              placeholder="Patient question..."
                              className="w-full px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 bg-white border border-stone-300 rounded-lg text-base sm:text-sm font-medium"
                            />
                            <textarea
                              rows={2}
                              value={faq.answer}
                              onChange={(e) =>
                                updateBlock(block.id, (prev) =>
                                  prev.type === 'faq'
                                    ? {
                                        ...prev,
                                        items: prev.items.map((it, idx) =>
                                          idx === fIdx ? { ...it, answer: e.target.value } : it
                                        ),
                                      }
                                    : prev
                                )
                              }
                              placeholder="Clear doctor-reviewed answer..."
                              className="w-full px-3 py-2 sm:py-1.5 bg-white border border-stone-300 rounded-lg text-base sm:text-xs"
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(block.id, (prev) =>
                              prev.type === 'faq'
                                ? {
                                    ...prev,
                                    items: [
                                      ...prev.items,
                                      {
                                        question: 'New patient question?',
                                        answer: 'Clear clinical answer.',
                                      },
                                    ],
                                  }
                                : prev
                            )
                          }
                          className="inline-flex items-center min-h-[40px] sm:min-h-0 text-xs font-medium text-[#064E3B] hover:underline"
                        >
                          + Add Q&A Pair
                        </button>
                      </div>
                    )}
                  </section>

                  {/* + Insert Medical Block Trigger Between Blocks */}
                  <div className="flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenInserterAfter((prev) => (prev === index ? null : index))
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-1 min-h-[40px] sm:min-h-0 rounded-full bg-white border border-stone-200 text-xs font-medium text-stone-600 hover:border-[#064E3B] hover:text-[#064E3B] transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Insert Block ( / )</span>
                    </button>

                    {openInserterAfter === index && (
                      <div className="mt-2 w-full bg-white border border-[#064E3B]/40 rounded-xl p-3 shadow-lg grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                        {BLOCK_CATALOG.map((item) => {
                          const Icon = item.icon;
                          return (
                            <button
                              key={item.type}
                              type="button"
                              onClick={() => {
                                setBlocks((prev) => insertBlockAfter(prev, index, item.type));
                                setOpenInserterAfter(null);
                              }}
                              className="flex items-start gap-2.5 p-2.5 rounded-lg border border-stone-200 hover:border-[#064E3B] hover:bg-[#F4FBF8] text-left transition-colors"
                            >
                              <Icon className="w-4 h-4 text-[#064E3B] shrink-0 mt-0.5" />
                              <div>
                                <div className="text-xs font-semibold text-stone-900">
                                  {item.label}
                                </div>
                                <div className="text-[11px] text-stone-500 leading-snug">
                                  {item.desc}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Clinical Sources & Citations CRUD */}
            <section className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <BookMarked className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                  <h2 className="text-base font-editorial font-medium text-stone-900">
                    Clinical Sources & Citations ({references.length})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setReferences((prev) => [
                      ...prev,
                      {
                        id: `ref-${Date.now()}`,
                        citation: 'Peer-reviewed medical guideline or study title',
                        source: 'WHO / CDC / NEJM',
                        year: new Date().getFullYear(),
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-2 sm:py-1 min-h-[40px] sm:min-h-0 text-xs font-medium text-[#064E3B] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Citation</span>
                </button>
              </div>

              {references.map((ref, rIdx) => (
                <div
                  key={ref.id}
                  className="p-3 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-stone-500">Source #{rIdx + 1}</span>
                    {references.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setReferences((prev) => prev.filter((item) => item.id !== ref.id))
                        }
                        className="px-2 min-h-[36px] sm:min-h-0 text-[#991B1B] hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={ref.citation}
                    onChange={(e) =>
                      setReferences((prev) =>
                        prev.map((item) =>
                          item.id === ref.id ? { ...item, citation: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Guideline or paper title..."
                    aria-label={`Citation title #${rIdx + 1}`}
                    className="w-full px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 bg-white border border-stone-300 rounded-lg text-base sm:text-xs"
                  />
                  <div className="grid grid-cols-[1fr_96px] gap-2">
                    <input
                      type="text"
                      value={ref.source}
                      onChange={(e) =>
                        setReferences((prev) =>
                          prev.map((item) =>
                            item.id === ref.id ? { ...item, source: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Organization / Journal"
                      aria-label={`Journal or organization #${rIdx + 1}`}
                      className="w-full min-w-0 px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 bg-white border border-stone-300 rounded-lg text-base sm:text-xs"
                    />
                    <input
                      type="number"
                      min={1950}
                      max={2100}
                      value={ref.year}
                      onChange={(e) =>
                        setReferences((prev) =>
                          prev.map((item) =>
                            item.id === ref.id
                              ? { ...item, year: Number(e.target.value) || 2026 }
                              : item
                          )
                        )
                      }
                      aria-label={`Publication year #${rIdx + 1}`}
                      className="w-full min-w-0 px-2.5 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 bg-white border border-stone-300 rounded-lg text-base sm:text-xs font-mono"
                    />
                  </div>
                </div>
              ))}
            </section>

            {viewMode === 'split' && seoPanel}
          </div>

          {/* Right Sticky SEO, Medical Schema & E-E-A-T Sidebar (Visible in Block Editor Mode) */}
          {viewMode === 'edit' && (
            <aside className="lg:sticky lg:top-20 space-y-4">
              {seoPanel}
            </aside>
          )}

          {/* Right Live Public Reader Pane (Visible in Side-by-Side Compare Mode) */}
          {viewMode === 'split' && (
            <aside
              data-testid="editor-preview-pane"
              aria-label="Live side-by-side public reader preview"
              className="lg:sticky lg:top-20 bg-white border border-[#064E3B]/35 rounded-2xl overflow-hidden shadow-sm min-w-0"
            >
              <div className="px-4 py-3 bg-[#ECFDF5] border-b border-[#A7F3D0] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Columns2 className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                  <span className="text-xs font-semibold text-[#065F46]">
                    Live Public Reader Preview (Side-by-Side)
                  </span>
                </div>
                <div className="inline-flex p-0.5 bg-white/80 border border-[#A7F3D0] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('desktop')}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded ${
                      previewViewport === 'desktop'
                        ? 'bg-[#064E3B] text-white'
                        : 'text-stone-600'
                    }`}
                  >
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('mobile')}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded ${
                      previewViewport === 'mobile'
                        ? 'bg-[#064E3B] text-white'
                        : 'text-stone-600'
                    }`}
                  >
                    Mobile
                  </button>
                </div>
              </div>

              <div className="p-4 sm:p-6 bg-[#F4FBF8] max-h-[calc(100vh-140px)] overflow-y-auto">
                <div
                  className={`mx-auto transition-all ${
                    previewViewport === 'mobile'
                      ? 'w-[360px] max-w-full bg-white border border-stone-200 rounded-xl p-4'
                      : 'w-full'
                  }`}
                >
                  <div className="text-xs text-stone-500">
                    Topics › {activeTopic?.name} ›{' '}
                    <span className="text-stone-800 font-medium">
                      {activeSubTopic?.name}
                    </span>
                  </div>
                  <h2 className="mt-2 text-2xl sm:text-3xl font-editorial font-medium text-stone-900 leading-tight">
                    {title || 'Untitled Visual Medical Guide'}
                  </h2>
                  <div className="mt-3 py-2.5 border-y border-stone-200 text-xs text-stone-600 flex flex-wrap gap-2">
                    <span>Written by {authorName.trim() || session.name}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                      <span>
                        Reviewed by {activeDoctor?.name}, {activeDoctor?.credentials}
                      </span>
                    </span>
                    <span>·</span>
                    <span>{estimatedReadMinutes} min read</span>
                  </div>
                  <div className="mt-6">
                    <BlockArticleRenderer blocks={blocks} />
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>
      )}

      {/* Quick In-Editor Button & Media How-To Modal */}
      {showQuickGuide && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px] flex items-center justify-center p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
          role="dialog"
          aria-modal="true"
          aria-label="Editor Button and Media Guide"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowQuickGuide(false);
          }}
        >
          <div className="w-full max-w-2xl max-h-[85vh] bg-[#F4FBF8] border border-stone-200 rounded-2xl shadow-2xl overflow-y-auto p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-4">
              <div>
                <h2 className="text-xl font-editorial font-medium text-stone-900">
                  Quick Guide: Buttons, Media & Live Compare
                </h2>
                <p className="text-xs text-stone-600 mt-1">
                  See what every toolbar button does without leaving your draft.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickGuide(false)}
                aria-label="Close guide"
                className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 rounded-lg text-stone-500 hover:bg-stone-200/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-white border border-stone-200 space-y-1">
                <div className="font-semibold text-[#064E3B]">
                  1. How to Add Images & Media
                </div>
                <p className="text-stone-600 leading-relaxed">
                  Click <strong>+ Insert Block ( / )</strong> between blocks and choose{' '}
                  <strong>Image + Text Split</strong> or{' '}
                  <strong>Interactive Pinned Diagram</strong>. Then click{' '}
                  <strong>Pick / Upload Image</strong> to choose an anatomical diagram or
                  upload a PNG/JPG/WebP from your computer with Alt-Text and Caption.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-stone-200 space-y-1">
                <div className="font-semibold text-[#064E3B]">
                  2. Side-by-Side Live Compare vs. Reader View
                </div>
                <p className="text-stone-600 leading-relaxed">
                  Click <strong>Side-by-Side</strong> in the top bar to keep your editor on
                  the left and see the exact Public Reader page update live on the right.
                  Click <strong>Reader View</strong> for a full-screen Desktop/Mobile
                  inspection.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-stone-200 space-y-1.5">
                <div className="font-semibold text-[#064E3B]">
                  3. Workflow & Review Buttons
                </div>
                <ul className="space-y-1 text-stone-600 list-disc pl-4">
                  <li>
                    <strong>Save Draft</strong>: Saves privately in Studio (auto-saves
                    every 5s).
                  </li>
                  <li>
                    <strong>Submit for Review</strong>: Sends guide to the assigned doctor
                    under In Medical Review.
                  </li>
                  <li>
                    <strong>Request Changes</strong>: Reviewer returns draft with clinical
                    notes.
                  </li>
                  <li>
                    <strong>Approve & Publish</strong>: Publishes live to Home, Explore,
                    and Search with SEO JSON-LD.
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-200">
              <button
                type="button"
                onClick={() => {
                  setShowQuickGuide(false);
                  navigate('/tutorial');
                }}
                className="text-xs font-semibold text-[#064E3B] hover:underline"
              >
                Open Full Interactive Visual Tutorial →
              </button>
              <button
                type="button"
                onClick={() => setShowQuickGuide(false)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#064E3B] rounded-lg"
              >
                Back to Editor
              </button>
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        isOpen={Boolean(mediaTargetBlockId)}
        onClose={() => setMediaTargetBlockId(null)}
        onSelect={handleMediaSelected}
      />
    </div>
  );
}
