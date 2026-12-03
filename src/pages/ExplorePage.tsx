import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import type { ExploreFilterState, SortOption } from '../types/portal';
import { filterAndSortArticles } from '../utils/portalLogic';
import { ArticleCardHorizontal } from '../components/ArticleCardHorizontal';

function parseUrlFilters(search: string): Partial<ExploreFilterState> {
  const params = new URLSearchParams(search);
  const topic = params.get('topic');
  const subTopic = params.get('sub');
  const query = params.get('q') ?? '';
  const interactiveOnly = params.get('interactive') === '1';
  const sortParam = params.get('sort') as SortOption | null;
  return {
    topic: topic || null,
    subTopic: subTopic || null,
    query,
    interactiveOnly,
    sortBy:
      sortParam && ['recent', 'liked', 'discussed', 'az'].includes(sortParam)
        ? sortParam
        : 'recent',
  };
}

export function ExplorePage() {
  const {
    search,
    navigate,
    likedSlugs,
    getCommentCount,
    publishedArticles,
    topics,
  } = usePortal();
  const [filter, setFilter] = useState<ExploreFilterState>(() => ({
    topic: null,
    subTopic: null,
    interactiveOnly: false,
    query: '',
    sortBy: 'recent',
    ...parseUrlFilters(search),
  }));
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>(() => {
    const initial = parseUrlFilters(search);
    return initial.topic ? { [initial.topic]: true } : { cardiology: true };
  });
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  // Sync whenever URL query changes via navigation
  useEffect(() => {
    const parsed = parseUrlFilters(search);
    setFilter((prev) => ({
      ...prev,
      topic: parsed.topic ?? null,
      subTopic: parsed.subTopic ?? null,
      query: parsed.query ?? '',
      interactiveOnly: parsed.interactiveOnly ?? false,
      sortBy: parsed.sortBy ?? 'recent',
    }));
    if (parsed.topic) {
      setExpandedTopics((prev) => ({ ...prev, [parsed.topic!]: true }));
    }
  }, [search]);

  const syncUrl = (next: ExploreFilterState) => {
    const params = new URLSearchParams();
    if (next.topic) params.set('topic', next.topic);
    if (next.subTopic) params.set('sub', next.subTopic);
    if (next.interactiveOnly) params.set('interactive', '1');
    if (next.query.trim()) params.set('q', next.query.trim());
    if (next.sortBy !== 'recent') params.set('sort', next.sortBy);
    const qs = params.toString();
    navigate(qs ? `/explore?${qs}` : '/explore');
  };

  const applyFilter = (partial: Partial<ExploreFilterState>) => {
    const next = { ...filter, ...partial };
    setFilter(next);
    syncUrl(next);
  };

  const resetAll = () => {
    const cleared: ExploreFilterState = {
      topic: null,
      subTopic: null,
      interactiveOnly: false,
      query: '',
      sortBy: 'recent',
    };
    setFilter(cleared);
    navigate('/explore');
  };

  const likeOverrides: Record<string, number> = {};
  const commentOverrides: Record<string, number> = {};
  for (const a of publishedArticles) {
    likeOverrides[a.slug] = a.likes + (likedSlugs[a.slug] ? 1 : 0);
    commentOverrides[a.slug] = getCommentCount(a.slug, a.commentCount);
  }

  const results = filterAndSortArticles(
    publishedArticles,
    filter,
    likeOverrides,
    commentOverrides
  );

  const activeTopicObj = topics.find((t) => t.slug === filter.topic);
  const activeSubObj = activeTopicObj?.subTopics.find(
    (s) => s.slug === filter.subTopic
  );

  const hasActiveChips =
    Boolean(filter.topic) ||
    Boolean(filter.subTopic) ||
    filter.interactiveOnly ||
    filter.query.trim().length > 0;

  const renderTopicAccordion = (onPickClose?: () => void) => (
    <nav aria-label="Filter by medical specialty">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-stone-900">Medical Specialties</h2>
        {filter.topic && (
          <button
            type="button"
            onClick={() => {
              applyFilter({ topic: null, subTopic: null });
              onPickClose?.();
            }}
            className="text-xs font-medium text-[#064E3B] hover:underline px-2 py-1.5 min-h-[36px] sm:min-h-0"
          >
            All Topics
          </button>
        )}
      </div>

      <ul className="space-y-1">
        {topics.map((topic) => {
          const isExpanded = Boolean(expandedTopics[topic.slug]);
          const isTopicActive = filter.topic === topic.slug && !filter.subTopic;

          return (
            <li key={topic.slug} className="rounded-lg overflow-hidden">
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    setExpandedTopics((prev) => ({
                      ...prev,
                      [topic.slug]: !prev[topic.slug],
                    }));
                    applyFilter({ topic: topic.slug, subTopic: null });
                    onPickClose?.();
                  }}
                  className={`flex-1 flex items-center justify-between gap-2 px-3 py-2.5 min-h-[44px] sm:min-h-0 sm:py-2 text-sm rounded-lg transition-colors text-left ${
                    isTopicActive
                      ? 'bg-[#064E3B] text-white font-medium'
                      : filter.topic === topic.slug
                      ? 'bg-[#ECFDF5] text-stone-900 font-medium'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <span className="truncate">{topic.name}</span>
                  <span
                    className={`text-xs tabular-nums ${
                      isTopicActive ? 'text-white/80' : 'text-stone-400'
                    }`}
                  >
                    {topic.totalGuides}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedTopics((prev) => ({
                      ...prev,
                      [topic.slug]: !prev[topic.slug],
                    }))
                  }
                  aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${topic.name} sub-topics`}
                  aria-expanded={isExpanded}
                  className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2 flex items-center justify-center text-stone-500 hover:text-stone-900 shrink-0 rounded-lg"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {isExpanded && (
                <ul className="ml-4 pl-3 mt-1 mb-2 border-l border-stone-200 space-y-1">
                  {topic.subTopics.map((sub) => {
                    const isSubActive =
                      filter.topic === topic.slug && filter.subTopic === sub.slug;
                    return (
                      <li key={sub.slug}>
                        <button
                          type="button"
                          onClick={() => {
                            applyFilter({ topic: topic.slug, subTopic: sub.slug });
                            onPickClose?.();
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 min-h-[44px] sm:min-h-0 sm:px-2.5 sm:py-1.5 rounded-lg sm:rounded-md text-sm sm:text-xs transition-colors text-left ${
                            isSubActive
                              ? 'bg-[#064E3B]/12 text-[#064E3B] font-semibold'
                              : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                          }`}
                        >
                          <span className="truncate">{sub.name}</span>
                          <span className="tabular-nums text-stone-400">
                            {sub.articleCount}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-6 sm:py-10 break-words">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-4xl font-editorial font-medium text-stone-900">
          Explore Visual Medical Guides
        </h1>
        <p className="mt-1.5 sm:mt-2 text-sm sm:text-base text-stone-600">
          Filter doctor-reviewed articles by specialty, sub-topic, or interactive diagram
          availability.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Desktop Left Sidebar (280px Dynamic Topic Accordion) */}
        <aside className="hidden lg:block w-[280px] shrink-0 bg-white border border-stone-200 rounded-xl p-4 sticky top-20">
          {renderTopicAccordion()}
        </aside>

        {/* Right Main Feed */}
        <div className="flex-1 min-w-0 w-full">
          {/* Top Toolbar */}
          <div className="bg-white border border-stone-200 rounded-xl p-4 mb-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Interactive Diagrams Only Quick Toggle */}
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none min-h-[40px] sm:min-h-0">
                <input
                  type="checkbox"
                  checked={filter.interactiveOnly}
                  onChange={(e) => applyFilter({ interactiveOnly: e.target.checked })}
                  className="w-4 h-4 accent-[#064E3B] rounded"
                />
                <span className="text-sm font-medium text-stone-800">
                  Interactive Diagrams Only
                </span>
              </label>

              <div className="flex items-center justify-between sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(true)}
                  className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] text-sm font-medium text-stone-900 bg-[#F4FBF8] border border-stone-300 rounded-xl hover:border-[#064E3B] whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                  <span>{activeTopicObj ? activeTopicObj.name : 'Topics & Filters'}</span>
                </button>

                {/* Sort Dropdown */}
                <div className="flex items-center gap-2">
                  <label htmlFor="explore-sort" className="text-xs font-medium text-stone-500 hidden sm:inline">
                    Sort by:
                  </label>
                  <select
                    id="explore-sort"
                    value={filter.sortBy}
                    onChange={(e) => applyFilter({ sortBy: e.target.value as SortOption })}
                    className="px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-xl sm:rounded-lg text-stone-800 focus:outline-none focus:border-[#064E3B]"
                  >
                    <option value="recent">Most Recent</option>
                    <option value="liked">Most Liked</option>
                    <option value="discussed">Most Discussed</option>
                    <option value="az">A–Z Title</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Active Filter Chips */}
            {hasActiveChips && (
              <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center gap-2">
                <span className="text-xs text-stone-500">Active filters:</span>

                {activeTopicObj && (
                  <button
                    type="button"
                    onClick={() => applyFilter({ topic: null, subTopic: null })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] sm:min-h-0 sm:px-2.5 sm:py-1 text-xs font-medium bg-[#064E3B]/10 text-[#064E3B] rounded-md hover:bg-[#064E3B]/15"
                  >
                    <span>{activeTopicObj.name}</span>
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}

                {activeSubObj && (
                  <button
                    type="button"
                    onClick={() => applyFilter({ subTopic: null })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] sm:min-h-0 sm:px-2.5 sm:py-1 text-xs font-medium bg-[#064E3B]/10 text-[#064E3B] rounded-md hover:bg-[#064E3B]/15"
                  >
                    <span>{activeSubObj.name}</span>
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}

                {filter.interactiveOnly && (
                  <button
                    type="button"
                    onClick={() => applyFilter({ interactiveOnly: false })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] sm:min-h-0 sm:px-2.5 sm:py-1 text-xs font-medium bg-stone-100 text-stone-800 rounded-md hover:bg-stone-200"
                  >
                    <span>Interactive Visuals</span>
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}

                {filter.query.trim() && (
                  <button
                    type="button"
                    onClick={() => applyFilter({ query: '' })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] sm:min-h-0 sm:px-2.5 sm:py-1 text-xs font-medium bg-stone-100 text-stone-800 rounded-md hover:bg-stone-200"
                  >
                    <span>Search: “{filter.query.trim()}”</span>
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={resetAll}
                  className="ml-auto px-2 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-medium text-stone-600 hover:text-stone-900 underline underline-offset-2"
                >
                  Reset All
                </button>
              </div>
            )}
          </div>

          <div className="mb-3 text-xs font-medium text-stone-500 tabular-nums">
            Showing {results.length} {results.length === 1 ? 'guide' : 'guides'}
          </div>

          {results.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center">
              <p className="text-base font-medium text-stone-900">
                No medical guides match these filters
              </p>
              <p className="mt-1 text-sm text-stone-500">
                Try clearing a sub-topic or turning off the interactive diagram filter.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-4 px-5 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#064E3B] rounded-lg hover:bg-[#04392B]"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {results.map((article) => (
                <ArticleCardHorizontal key={article.slug} article={article} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Slide-Up Filter Sheet */}
      {mobileSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-stone-950/45 flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile topic filters"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileSheetOpen(false);
          }}
        >
          <div className="w-full max-h-[82vh] bg-[#F4FBF8] rounded-t-3xl border-t border-stone-200 px-5 pt-3 pb-safe overflow-y-auto animate-sheet-up">
            <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mb-3" />
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-stone-200">
              <h2 className="text-base font-editorial font-medium text-stone-900">
                Topics & Filters
              </h2>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                aria-label="Close topics drawer"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="pb-6">{renderTopicAccordion(() => setMobileSheetOpen(false))}</div>
          </div>
        </div>
      )}
    </div>
  );
}
