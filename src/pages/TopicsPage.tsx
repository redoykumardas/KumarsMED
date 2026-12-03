import React, { useState } from 'react';
import { ArrowRight, Filter, X } from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { filterTopics, groupTopicsAlphabetically } from '../utils/portalLogic';
import { TopicIcon } from '../components/MedicalVisuals';

export function TopicsPage() {
  const { navigate, topics } = usePortal();
  const [filterText, setFilterText] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'az'>('cards');

  const visibleTopics = filterTopics(topics, filterText);
  const alphaGroups = groupTopicsAlphabetically(visibleTopics);

  const scrollToLetter = (letter: string) => {
    const el = document.getElementById(`az-letter-${letter}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-editorial font-medium text-stone-900 text-balance">
          All Medical Topics & Sub-Topics
        </h1>
        <p className="mt-2.5 text-base text-stone-600 leading-relaxed">
          Scan every medical specialty and jump directly into focused sub-topics reviewed by
          licensed physicians.
        </p>
      </div>

      {/* Top Control Strip */}
      <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 pb-6 border-b border-stone-200">
        <div className="relative flex-1 max-w-md">
          <Filter
            className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="topic-directory-filter" className="sr-only">
            Filter topics and sub-topics
          </label>
          <input
            id="topic-directory-filter"
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter topics (e.g. heart, eczema)..."
            className="w-full pl-10 pr-10 py-2.5 min-h-[44px] bg-white border border-stone-300 rounded-xl sm:rounded-lg text-base sm:text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#064E3B]"
          />
          {filterText && (
            <button
              type="button"
              onClick={() => setFilterText('')}
              aria-label="Clear topic filter"
              className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center text-stone-400 hover:text-stone-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* View Switcher */}
        <div
          className="grid grid-cols-2 sm:inline-flex items-center p-1 bg-[#ECFDF5] rounded-xl sm:rounded-lg"
          role="tablist"
          aria-label="Directory view mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'cards'}
            onClick={() => setViewMode('cards')}
            className={`px-3.5 py-2 min-h-[40px] sm:min-h-0 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'cards'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Category Cards
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'az'}
            onClick={() => setViewMode('az')}
            className={`px-3.5 py-2 min-h-[40px] sm:min-h-0 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'az'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            A–Z Index
          </button>
        </div>
      </div>

      {/* Empty state */}
      {visibleTopics.length === 0 && (
        <div className="mt-12 bg-white border border-stone-200 rounded-xl p-10 text-center">
          <p className="text-base font-medium text-stone-900">
            No topics matched “{filterText}”
          </p>
          <p className="mt-1 text-sm text-stone-500">
            Clear your filter to view all {topics.length} medical specialties.
          </p>
          <button
            type="button"
            onClick={() => setFilterText('')}
            className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#064E3B] rounded-lg hover:bg-[#04392B]"
          >
            Show All Topics
          </button>
        </div>
      )}

      {/* View 1: Category Cards */}
      {viewMode === 'cards' && visibleTopics.length > 0 && (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleTopics.map((topic) => (
            <section
              key={topic.slug}
              className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <button
                  type="button"
                  onClick={() => navigate(`/explore?topic=${topic.slug}`)}
                  className="w-full text-left flex items-center justify-between gap-3 pb-3.5 border-b border-stone-100 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-lg bg-[#ECFDF5] text-[#064E3B] flex items-center justify-center shrink-0 group-hover:bg-[#064E3B] group-hover:text-white transition-colors">
                      <TopicIcon name={topic.icon} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-lg font-editorial font-medium text-stone-900 group-hover:text-[#064E3B] truncate">
                        {topic.name} ({topic.totalGuides})
                      </h2>
                    </div>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-stone-400 group-hover:text-[#064E3B] shrink-0"
                    aria-hidden="true"
                  />
                </button>

                <p className="mt-3 text-xs text-stone-600 leading-relaxed">
                  {topic.description}
                </p>

                <div className="mt-4 space-y-1.5">
                  {topic.subTopics.map((sub) => (
                    <button
                      key={sub.slug}
                      type="button"
                      onClick={() =>
                        navigate(`/explore?topic=${topic.slug}&sub=${sub.slug}`)
                      }
                      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 min-h-[44px] rounded-lg bg-[#F4FBF8] border border-stone-200/80 hover:border-[#064E3B] hover:bg-white text-left transition-colors"
                    >
                      <span className="text-sm font-medium text-stone-800 truncate">
                        {sub.name}
                      </span>
                      <span className="text-xs text-stone-500 tabular-nums shrink-0">
                        ({sub.articleCount})
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* View 2: A-Z Alphabetical Index */}
      {viewMode === 'az' && visibleTopics.length > 0 && (
        <div className="mt-6">
          <div
            aria-label="Alphabetical jump bar"
            className="sticky top-[52px] md:top-16 z-20 bg-[#F4FBF8]/95 backdrop-blur-xs py-2.5 -mx-4 px-4 sm:mx-0 sm:px-0 border-b border-stone-200 flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap"
          >
            {alphaGroups.map((group) => (
              <button
                key={group.letter}
                type="button"
                onClick={() => scrollToLetter(group.letter)}
                className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-9 sm:h-9 rounded-lg sm:rounded-md text-xs font-semibold bg-white border border-stone-200 text-stone-700 hover:border-[#064E3B] hover:text-[#064E3B] transition-colors flex items-center justify-center shrink-0"
              >
                {group.letter}
              </button>
            ))}
          </div>

          <div className="mt-6 space-y-8">
            {alphaGroups.map((group) => (
              <section
                key={group.letter}
                id={`az-letter-${group.letter}`}
                className="scroll-mt-32 md:scroll-mt-36"
              >
                <h2 className="text-xl font-editorial font-medium text-stone-900 pb-2 border-b border-stone-200">
                  {group.letter}
                </h2>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {group.items.map((item) => (
                    <button
                      key={`${item.topicSlug}-${item.subTopicSlug ?? 'main'}`}
                      type="button"
                      onClick={() =>
                        navigate(
                          item.subTopicSlug
                            ? `/explore?topic=${item.topicSlug}&sub=${item.subTopicSlug}`
                            : `/explore?topic=${item.topicSlug}`
                        )
                      }
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-white border border-stone-200 hover:border-[#064E3B] text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-stone-900 truncate">
                          {item.label}
                        </div>
                        <div className="text-xs text-stone-500">
                          {item.kind === 'topic'
                            ? 'Main Specialty'
                            : `Sub-topic · ${item.parentName}`}
                        </div>
                      </div>
                      <span className="text-xs text-stone-500 tabular-nums shrink-0">
                        {item.count}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
