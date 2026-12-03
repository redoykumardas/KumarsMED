import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Heart, Search } from 'lucide-react';
import { QUICK_TOPICS_HERO } from '../data/medicalData';
import { usePortal } from '../context/PortalContext';
import { searchPortal } from '../utils/portalLogic';
import { ArticleThumbnail, TopicIcon } from '../components/MedicalVisuals';

export function HomePage() {
  const { navigate, getLikeCount, likedSlugs, publishedArticles, topics } = usePortal();
  const [heroQuery, setHeroQuery] = useState('');
  const [heroFocused, setHeroFocused] = useState(false);

  const featuredArticles = publishedArticles
    .filter((a) => a.featured)
    .concat(publishedArticles.filter((a) => !a.featured))
    .slice(0, 6);
  const topSpecialties = topics.slice(0, 4);
  const maxGuides = Math.max(1, ...topSpecialties.map((t) => t.totalGuides));

  const previewArticle =
    featuredArticles.find((a) => a.pins && a.pins.length > 0) || featuredArticles[0];
  const [activePinNum, setActivePinNum] = useState<number>(
    previewArticle?.pins?.[0]?.number ?? 1
  );
  const selectedPin =
    previewArticle?.pins?.find((p) => p.number === activePinNum) ??
    previewArticle?.pins?.[0];

  const grouped = searchPortal(heroQuery, topics, publishedArticles);
  const showDropdown =
    heroFocused &&
    heroQuery.trim().length > 0 &&
    (grouped.topics.length > 0 ||
      grouped.subTopics.length > 0 ||
      grouped.articles.length > 0);

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroQuery.trim();
    if (!q) return;
    if (grouped.articles.length > 0 && grouped.topics.length === 0) {
      navigate(`/article/${grouped.articles[0].slug}`);
      return;
    }
    navigate(`/explore?q=${encodeURIComponent(q)}`);
  };

  return (
    <div>
      {/* Section 1: Desktop Two-Column Split Hero & Interactive Visual Library Card */}
      <section className="editorial-hero-wash pt-5 pb-8 sm:pt-7 sm:pb-9 px-4 sm:px-6 border-b border-[#064E3B]/10">
        <div className="max-w-[1240px] mx-auto grid grid-cols-1 lg:grid-cols-[1.12fr_0.98fr] gap-5 sm:gap-6 items-stretch">
          {/* Left Hero Card: Headline, Medical Copy, & Live Search */}
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#064E3B]/12 p-5 sm:p-7 lg:p-8 shadow-[0_14px_34px_-18px_rgba(6,78,59,0.16)] flex flex-col justify-center gap-6">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#064E3B] mb-2">
                Doctor-Reviewed Public Health Library · {publishedArticles.length} Visual Guides across{' '}
                {topics.length} Specialties
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-editorial font-semibold tracking-tight text-[#111827] text-balance leading-[1.1]">
                Medical clarity, visually explained.
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-xl leading-relaxed">
                Plain-language guides reviewed by licensed physicians and paired with
                interactive anatomical diagrams you can explore step by step.
              </p>
            </div>

            {/* Hero Search Bar with Live Grouped Suggestions */}
            <div className="relative text-left">
              <form onSubmit={handleHeroSubmit} role="search" aria-label="Search medical library">
                <div className="flex items-center bg-[#F4FBF8] border border-[#064E3B]/20 rounded-xl sm:rounded-2xl shadow-2xs focus-within:bg-white focus-within:border-[#064E3B] focus-within:ring-2 focus-within:ring-[#10B981]/25 transition-all">
                  <Search className="w-5 h-5 text-[#064E3B]/70 ml-3.5 sm:ml-4 shrink-0" aria-hidden="true" />
                  <label htmlFor="hero-search-input" className="sr-only">
                    Search medical topics or articles
                  </label>
                  <input
                    id="hero-search-input"
                    type="search"
                    inputMode="search"
                    enterKeyHint="search"
                    value={heroQuery}
                    onFocus={() => setHeroFocused(true)}
                    onBlur={() => {
                      window.setTimeout(() => setHeroFocused(false), 180);
                    }}
                    onChange={(e) => setHeroQuery(e.target.value)}
                    placeholder="Search conditions or guides..."
                    className="w-full px-3 sm:px-3.5 py-3.5 text-base text-[#111827] placeholder:text-slate-400 bg-transparent focus:outline-none min-w-0"
                  />
                  <button
                    type="submit"
                    className="mr-1.5 sm:mr-2 px-4 sm:px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg sm:rounded-xl transition-colors whitespace-nowrap shrink-0"
                  >
                    Search
                  </button>
                </div>
              </form>

              {showDropdown && (
                <div
                  className="absolute left-0 right-0 mt-2 bg-white border border-[#064E3B]/15 rounded-xl shadow-xl z-30 p-3 space-y-3"
                  role="listbox"
                  aria-label="Live search suggestions"
                >
                  {grouped.topics.length > 0 && (
                    <div>
                      <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Topics
                      </div>
                      {grouped.topics.map((topic) => (
                        <button
                          key={topic.slug}
                          type="button"
                          onMouseDown={() => navigate(`/explore?topic=${topic.slug}`)}
                          className="w-full flex items-center justify-between px-2.5 py-2.5 min-h-[44px] rounded-lg hover:bg-[#ECFDF5] text-left text-sm"
                        >
                          <span className="font-medium text-[#111827]">{topic.name}</span>
                          <span className="text-xs text-slate-500 tabular-nums">
                            {topic.totalGuides} guides
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {grouped.subTopics.length > 0 && (
                    <div>
                      <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Sub-Topics
                      </div>
                      {grouped.subTopics.map(({ topic, subTopic }) => (
                        <button
                          key={`${topic.slug}-${subTopic.slug}`}
                          type="button"
                          onMouseDown={() =>
                            navigate(`/explore?topic=${topic.slug}&sub=${subTopic.slug}`)
                          }
                          className="w-full flex items-center justify-between px-2.5 py-2.5 min-h-[44px] rounded-lg hover:bg-[#ECFDF5] text-left text-sm"
                        >
                          <span className="font-medium text-[#111827]">{subTopic.name}</span>
                          <span className="text-xs text-slate-500">{topic.name}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {grouped.articles.length > 0 && (
                    <div>
                      <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Articles
                      </div>
                      {grouped.articles.map((article) => (
                        <button
                          key={article.slug}
                          type="button"
                          onMouseDown={() => navigate(`/article/${article.slug}`)}
                          className="w-full flex items-center justify-between gap-3 px-2.5 py-2.5 min-h-[44px] rounded-lg hover:bg-[#ECFDF5] text-left"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[#111827] truncate">
                              {article.title}
                            </div>
                            <div className="text-xs text-slate-500">
                              {article.subTopicName} · {article.reviewerName}
                            </div>
                          </div>
                          <BookOpen className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Quick-Tap Chips */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500 mr-0.5">Quick topics:</span>
                {QUICK_TOPICS_HERO.map((item) => (
                  <button
                    key={item.topicSlug}
                    type="button"
                    onClick={() => navigate(`/explore?topic=${item.topicSlug}`)}
                    className="px-3.5 py-2 min-h-[44px] sm:min-h-[36px] text-xs font-medium text-[#064E3B] bg-[#ECFDF5]/80 border border-[#064E3B]/15 rounded-lg hover:bg-[#064E3B] hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Hero Card: Interactive Visual Library with Glowing Electric Jade Pins */}
          {previewArticle && (
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#10B981]/35 p-4 sm:p-5 shadow-[0_14px_34px_-18px_rgba(6,78,59,0.18)] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 pb-2.5">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#111827]">
                    Interactive Visual Library
                  </div>
                  <div className="text-xs text-[#064E3B] font-medium truncate">
                    {previewArticle.topicName} · {previewArticle.subTopicName}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/article/${previewArticle.slug}`)}
                  className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#064E3B] bg-[#ECFDF5] hover:bg-[#D1FAE5] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Explore Guide</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Interactive Anatomical Plate with Live Clickable Pins */}
              <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-[#064E3B]/12 bg-[#ECFDF5]/40">
                <ArticleThumbnail
                  article={previewArticle}
                  className="w-full h-full object-cover"
                />
                {(previewArticle.pins || []).slice(0, 5).map((pin) => {
                  const isActive = selectedPin?.number === pin.number;
                  return (
                    <button
                      key={pin.number}
                      type="button"
                      onClick={() => setActivePinNum(pin.number)}
                      style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
                      aria-label={`Inspect anatomical pin ${pin.number}: ${pin.label}`}
                      aria-pressed={isActive}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center focus:outline-none group"
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute w-7 h-7 rounded-full ${
                          isActive
                            ? 'bg-[#10B981]/50 animate-pin-beacon'
                            : 'bg-[#10B981]/30'
                        }`}
                      />
                      <span
                        className={`relative w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center border-2 border-white shadow-md transition-transform ${
                          isActive
                            ? 'bg-[#064E3B] text-white scale-110'
                            : 'bg-[#10B981] text-[#111827] group-hover:scale-105'
                        }`}
                      >
                        {pin.number}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Live Pin Callout Strip */}
              {selectedPin && (
                <div className="mt-2.5 p-3 rounded-xl bg-[#ECFDF5] border border-[#10B981]/25">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#064E3B] truncate">
                      {selectedPin.number}. {selectedPin.label}
                    </span>
                    <span className="text-[11px] font-medium text-[#064E3B]/80 shrink-0">
                      {previewArticle.reviewerName}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-700 line-clamp-2 leading-relaxed">
                    {selectedPin.plainExplanation}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Section 2: Top Medical Specialties */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-8 pb-6">
        <div className="flex items-baseline justify-between gap-4 mb-6">
          <h2 className="text-2xl font-editorial font-semibold text-[#111827]">
            Top Medical Specialties
          </h2>
          <a
            href="/topics"
            onClick={(e) => {
              e.preventDefault();
              navigate('/topics');
            }}
            className="inline-flex items-center gap-1.5 py-2 min-h-[44px] text-sm font-semibold text-[#064E3B] hover:text-[#10B981] whitespace-nowrap shrink-0 transition-colors"
          >
            <span>View All Topics</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {topSpecialties.map((topic) => {
            const fillPct = Math.max(25, Math.round((topic.totalGuides / maxGuides) * 100));
            return (
              <button
                key={topic.slug}
                type="button"
                onClick={() => navigate(`/explore?topic=${topic.slug}`)}
                className="group editorial-card-hover text-left bg-white border border-[#064E3B]/12 rounded-2xl p-5 hover:border-[#10B981] flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] text-[#064E3B] flex items-center justify-center shrink-0 group-hover:bg-[#064E3B] group-hover:text-white transition-colors">
                    <TopicIcon name={topic.icon} className="w-5 h-5" />
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-slate-300 group-hover:text-[#064E3B] transition-colors shrink-0 mt-1"
                    aria-hidden="true"
                  />
                </div>

                <div>
                  <div className="text-base font-bold text-[#111827] truncate">
                    {topic.name}
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#064E3B]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" aria-hidden="true" />
                    <span>Verified Doctor</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                    <span className="font-medium">
                      {topic.totalGuides} {topic.totalGuides === 1 ? 'guide' : 'guides'}
                    </span>
                    <span className="font-mono text-[11px] text-[#064E3B]">{fillPct}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#ECFDF5] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#10B981] group-hover:bg-[#064E3B] transition-colors"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Featured Visual Guides (4-element minimal card anatomy) */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-baseline justify-between gap-4 mb-6">
          <h2 className="text-2xl font-editorial font-semibold text-[#111827]">
            Featured Visual Guides
          </h2>
          <a
            href="/explore"
            onClick={(e) => {
              e.preventDefault();
              navigate('/explore');
            }}
            className="inline-flex items-center gap-1.5 py-2 min-h-[44px] text-sm font-medium text-slate-600 hover:text-[#064E3B] whitespace-nowrap shrink-0 transition-colors"
          >
            <span>Explore Library</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredArticles.map((article) => {
            const likes = getLikeCount(article.slug, article.likes);
            const isLiked = Boolean(likedSlugs[article.slug]);

            return (
              <a
                key={article.slug}
                href={`/article/${article.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/article/${article.slug}`);
                }}
                className="group editorial-card-hover bg-white border border-[#064E3B]/12 rounded-2xl overflow-hidden hover:border-[#10B981] flex flex-col"
              >
                {/* 1. Clean cover visual framed like an archival plate with small badge */}
                <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#064E3B]/10 bg-[#ECFDF5]/40">
                  <ArticleThumbnail
                    article={article}
                    className="w-full h-full group-hover:scale-[1.02] transition-transform duration-200"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-medium bg-[#111827]/85 text-white rounded-md backdrop-blur-xs">
                    Interactive Pins
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    {/* 2. Sub-topic label */}
                    <div className="text-xs font-semibold text-[#064E3B]">
                      {article.subTopicName}
                    </div>
                    {/* 3. 2-line bold title */}
                    <h3 className="mt-1.5 text-lg font-editorial font-medium text-[#111827] leading-snug line-clamp-2 group-hover:text-[#064E3B] transition-colors">
                      {article.title}
                    </h3>
                  </div>

                  {/* 4. Bottom metadata row: Reviewed by Dr. [Name] + Like Count */}
                  <div className="mt-4 pt-3 border-t border-emerald-950/10 flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="truncate">Reviewed by {article.reviewerName}</span>
                    <span
                      className={`inline-flex items-center gap-1 tabular-nums shrink-0 ${
                        isLiked ? 'text-[#9A3412] font-medium' : 'text-slate-600'
                      }`}
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          isLiked ? 'fill-[#9A3412] text-[#9A3412]' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span>{likes}</span>
                    </span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}
