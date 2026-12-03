import React from 'react';
import { Heart, MessageSquare } from 'lucide-react';
import type { Article } from '../types/portal';
import { usePortal } from '../context/PortalContext';
import { ArticleThumbnail } from './MedicalVisuals';

export function ArticleCardHorizontal({ article }: { article: Article }) {
  const { navigate, getLikeCount, getCommentCount, likedSlugs } = usePortal();
  const likes = getLikeCount(article.slug, article.likes);
  const comments = getCommentCount(article.slug, article.commentCount);
  const isLiked = Boolean(likedSlugs[article.slug]);

  return (
    <article className="group editorial-card-hover bg-white border border-stone-200/90 rounded-xl p-4 sm:p-5 hover:border-stone-300">
      <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 items-stretch">
        <a
          href={`/article/${article.slug}`}
          aria-label={`Read visual guide: ${article.title}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/article/${article.slug}`);
          }}
          className="relative sm:w-44 md:w-48 h-36 sm:h-auto min-h-[124px] rounded-lg overflow-hidden border border-stone-200/70 shrink-0 bg-[#ECFDF5]"
        >
          <ArticleThumbnail article={article} className="w-full h-full" />
          {article.hasInteractiveDiagram && (
            <span className="absolute bottom-2 left-2 px-2 py-0.5 text-[11px] font-medium bg-stone-900/80 text-white rounded">
              Interactive Diagram
            </span>
          )}
        </a>

        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-[#064E3B]">
              {article.topicName} · {article.subTopicName}
            </div>
            <h3 className="mt-1 text-lg font-editorial font-medium text-stone-900 leading-snug">
              <a
                href={`/article/${article.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/article/${article.slug}`);
                }}
                className="hover:text-[#064E3B] transition-colors focus-visible:outline-2 focus-visible:outline-[#064E3B] rounded"
              >
                {article.title}
              </a>
            </h3>
            <p className="mt-1.5 text-sm text-stone-600 leading-relaxed line-clamp-2">
              {article.summary}
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-stone-500">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 min-w-0">
              <span className="whitespace-nowrap">Reviewed by</span>
              <a
                href={`/doctor/${article.reviewerSlug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/doctor/${article.reviewerSlug}`);
                }}
                className="font-medium text-stone-800 hover:text-[#064E3B] underline decoration-stone-300 underline-offset-2"
              >
                {article.reviewerName}, {article.reviewerCredentials}
              </a>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="hidden sm:inline whitespace-nowrap">{article.readMinutes} min read</span>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-4 tabular-nums shrink-0">
              <span className="sm:hidden text-stone-500 whitespace-nowrap">{article.readMinutes} min read</span>
              <div className="flex items-center gap-4">
                <span className={`inline-flex items-center gap-1 ${isLiked ? 'text-[#9A3412] font-medium' : 'text-stone-500'}`}>
                  <Heart
                    className={`w-3.5 h-3.5 ${isLiked ? 'fill-[#9A3412] text-[#9A3412]' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{likes}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-stone-500">
                  <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{comments}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
