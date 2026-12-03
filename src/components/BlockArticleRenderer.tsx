import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  FileHeart,
  Maximize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ArticleBlock } from '../types/portal';
import {
  getNextPinIndex,
  getPrevPinIndex,
  tokenizeInlineFormatting,
} from '../utils/portalLogic';
import { AnatomicalSvgDiagram, StepVisualIllustration } from './MedicalVisuals';

function FormattedInlineText({ text }: { text: string }) {
  const tokens = tokenizeInlineFormatting(text);
  return (
    <>
      {tokens.map((tok, i) => {
        if (tok.type === 'bold') {
          return (
            <strong key={i} className="font-semibold text-stone-900">
              {tok.text}
            </strong>
          );
        }
        if (tok.type === 'italic') {
          return (
            <em key={i} className="italic">
              {tok.text}
            </em>
          );
        }
        if (tok.type === 'link' && tok.href) {
          const isExternal = tok.href.startsWith('http');
          return (
            <a
              key={i}
              href={tok.href}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              className="text-[#064E3B] font-medium underline decoration-[#064E3B]/40 underline-offset-2 hover:text-[#08453F]"
            >
              {tok.text}
            </a>
          );
        }
        return <React.Fragment key={i}>{tok.text}</React.Fragment>;
      })}
    </>
  );
}

function DiagramLightboxModal({
  isOpen,
  onClose,
  title,
  caption,
  imageUrl,
  altText,
  svgVariant,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  caption?: string;
  imageUrl?: string;
  altText?: string;
  svgVariant?: 'ear' | 'migraine' | 'gut' | 'joint';
}) {
  const [zoom, setZoom] = useState(1);
  if (!isOpen) return null;

  const zoomOut = () => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))));
  const zoomIn = () => setZoom((z) => Math.min(2.5, Number((z + 0.5).toFixed(1))));

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/85 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 pb-safe"
      role="dialog"
      aria-modal="true"
      aria-label={`Expanded diagram: ${title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setZoom(1);
          onClose();
        }
      }}
    >
      <div className="w-full max-w-5xl max-h-[92vh] bg-[#F4FBF8] border border-stone-300 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 sm:px-5 py-3 bg-white border-b border-stone-200 flex items-center justify-between gap-2 sm:gap-4">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-editorial font-medium text-stone-900 truncate">
              {title}
            </h3>
            {caption && (
              <p className="text-[11px] sm:text-xs italic text-stone-500 truncate">{caption}</p>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={zoomOut}
              disabled={zoom <= 1}
              aria-label="Zoom out diagram"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-stone-200 text-stone-700 disabled:opacity-40 hover:bg-stone-50"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-1.5 text-xs font-mono font-medium text-stone-600 tabular-nums min-w-[42px] text-center">
              {zoom}×
            </span>
            <button
              type="button"
              onClick={zoomIn}
              disabled={zoom >= 2.5}
              aria-label="Zoom in diagram"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-stone-200 text-stone-700 disabled:opacity-40 hover:bg-stone-50"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            {zoom > 1 && (
              <button
                type="button"
                onClick={() => setZoom(1)}
                aria-label="Reset zoom"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                onClose();
              }}
              aria-label="Close expanded diagram"
              className="ml-1 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 hover:text-stone-900 shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-4 sm:p-6 bg-[#ECFDF5] flex items-center justify-center">
          <div
            className="transition-transform duration-150 origin-center"
            style={{
              width: zoom > 1 ? `${zoom * 100}%` : undefined,
              maxWidth: zoom === 1 ? '48rem' : 'none',
            }}
          >
            {svgVariant ? (
              <div className="w-full aspect-[4/3]">
                <AnatomicalSvgDiagram variant={svgVariant} />
              </div>
            ) : imageUrl ? (
              <img
                src={imageUrl}
                alt={altText || title}
                referrerPolicy="no-referrer"
                className="w-full max-h-[72vh] object-contain rounded-lg mx-auto"
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function PinnedDiagramViewer({
  block,
  sectionId,
}: {
  block: Extract<ArticleBlock, { type: 'pinned_diagram' }>;
  sectionId: string;
}) {
  const [activePinIndex, setActivePinIndex] = useState(0);
  const [imgError, setImgError] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const safeIndex = Math.min(activePinIndex, Math.max(0, block.pins.length - 1));
  const activePin = block.pins[safeIndex];

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (touch) {
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || block.pins.length <= 1) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) {
        setActivePinIndex((i) => getNextPinIndex(i, block.pins.length));
      } else {
        setActivePinIndex((i) => getPrevPinIndex(i, block.pins.length));
      }
    }
  };

  return (
    <section id={sectionId} className="scroll-mt-24">
      <div className="flex items-baseline justify-between gap-3 mb-3">
        <h2 className="text-xl sm:text-2xl font-editorial font-medium text-stone-900">
          {block.title || 'Interactive Visual Guide'}
        </h2>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {block.pins.length > 0 && (
            <span className="text-xs font-mono text-stone-500 tabular-nums">
              Pin {safeIndex + 1}/{block.pins.length}
            </span>
          )}
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Expand diagram"
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-0 sm:px-2.5 sm:py-1 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:border-[#064E3B] hover:text-[#064E3B]"
          >
            <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Expand</span>
          </button>
        </div>
      </div>

      <div
        className="bg-white border border-stone-200/90 rounded-xl overflow-hidden shadow-[0_8px_24px_-16px_rgba(28,25,23,0.12)]"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="relative aspect-[4/3] w-full bg-[#ECFDF5]">
          {block.svgVariant ? (
            <div className="w-full h-full overflow-hidden bg-[#ECFDF5]">
              <AnatomicalSvgDiagram variant={block.svgVariant} />
            </div>
          ) : block.imageUrl && !imgError ? (
            <img
              src={block.imageUrl}
              alt={block.altText || block.caption || block.title}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-contain bg-[#ECFDF5]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-stone-500 p-4">
              <FileHeart className="w-8 h-8 text-[#064E3B] mb-2" aria-hidden="true" />
              <span className="text-xs font-medium">Anatomical Diagram Placeholder</span>
            </div>
          )}

          {block.pins.map((pin, idx) => {
            const isActive = idx === safeIndex;
            const clampedX = Math.min(94, Math.max(6, pin.xPercent));
            const clampedY = Math.min(92, Math.max(8, pin.yPercent));
            return (
              <button
                key={`${pin.number}-${idx}`}
                type="button"
                onClick={() => setActivePinIndex(idx)}
                aria-label={`Pin ${pin.number}: ${pin.label}`}
                aria-pressed={isActive}
                style={{ left: `${clampedX}%`, top: `${clampedY}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064E3B] ${
                  isActive ? 'z-20' : 'z-10'
                }`}
              >
                <span
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full font-mono text-xs font-semibold flex items-center justify-center transition-transform ${
                    isActive
                      ? 'bg-[#9A3412] text-white ring-4 ring-white shadow-md scale-110'
                      : 'bg-stone-900/90 text-white ring-2 ring-white hover:scale-105'
                  }`}
                >
                  {pin.number}
                </span>
              </button>
            );
          })}
        </div>

        {block.caption && (
          <div className="px-4 py-2 bg-[#ECFDF5] border-t border-stone-200/80 text-xs italic text-stone-600 flex items-center justify-between gap-2">
            <span>{block.caption}</span>
            {block.pins.length > 1 && (
              <span className="sm:hidden not-italic text-[11px] font-medium text-[#064E3B] whitespace-nowrap shrink-0">
                Swipe or tap pin
              </span>
            )}
          </div>
        )}

        {activePin && (
          <div className="p-4 sm:p-6 border-t border-stone-200 bg-white">
            {block.pins.length > 4 && (
              <div className="mb-4 pb-3 border-b border-stone-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {block.pins.map((p, idx) => (
                  <button
                    key={p.number}
                    type="button"
                    onClick={() => setActivePinIndex(idx)}
                    className={`min-w-[40px] min-h-[38px] sm:min-h-0 sm:px-2.5 sm:py-1 px-2.5 py-1.5 rounded-lg sm:rounded-md font-mono text-xs shrink-0 transition-colors ${
                      idx === safeIndex
                        ? 'bg-[#9A3412] text-white font-semibold'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    #{p.number}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-full bg-[#9A3412] text-white font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                  {activePin.number}
                </span>
                <h3 className="text-lg font-editorial font-medium text-stone-900">
                  {activePin.label}
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setActivePinIndex((i) => getPrevPinIndex(i, block.pins.length))
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] sm:min-h-0 sm:py-1.5 text-xs font-medium text-stone-700 bg-[#F4FBF8] border border-stone-300 rounded-xl sm:rounded-lg hover:border-stone-400"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Prev Pin</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActivePinIndex((i) => getNextPinIndex(i, block.pins.length))
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] sm:min-h-0 sm:py-1.5 text-xs font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-xl sm:rounded-lg"
                >
                  <span>Next Pin</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <p className="mt-3 text-sm sm:text-base text-stone-700 leading-relaxed">
              <FormattedInlineText text={activePin.plainExplanation} />
            </p>
            {activePin.clinicalNote && (
              <p className="mt-2.5 text-xs sm:text-sm text-[#064E3B] font-medium">
                Clinical note: {activePin.clinicalNote}
              </p>
            )}
          </div>
        )}
      </div>

      <DiagramLightboxModal
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title={block.title || 'Interactive Visual Guide'}
        caption={block.caption}
        imageUrl={block.imageUrl}
        altText={block.altText}
        svgVariant={block.svgVariant}
      />
    </section>
  );
}

function ImageSplitViewer({
  block,
  sectionId,
  bodyTextClass,
}: {
  block: Extract<ArticleBlock, { type: 'image_split' }>;
  sectionId: string;
  bodyTextClass: string;
}) {
  const [imgError, setImgError] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const imageFigure = (
    <figure className="bg-white border border-stone-200/90 rounded-xl overflow-hidden group">
      <div className="relative aspect-[4/3] w-full bg-[#ECFDF5]">
        {block.imageUrl && !imgError ? (
          <>
            <img
              src={block.imageUrl}
              alt={block.altText || block.heading}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-contain bg-[#ECFDF5]"
            />
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label={`Expand visual: ${block.heading || block.altText}`}
              className="absolute top-2.5 right-2.5 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:p-1.5 flex items-center justify-center rounded-xl sm:rounded-lg bg-white/95 border border-stone-200 text-stone-700 hover:text-[#064E3B] shadow-xs"
            >
              <Maximize2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
            </button>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-stone-500 p-4">
            <FileHeart className="w-7 h-7 text-[#064E3B] mb-1.5" aria-hidden="true" />
            <span className="text-xs">Medical Figure</span>
          </div>
        )}
      </div>
      {block.caption && (
        <figcaption className="px-3.5 py-2 bg-[#ECFDF5] border-t border-stone-200/80 text-xs italic text-stone-600">
          {block.caption}
        </figcaption>
      )}
    </figure>
  );

  if (block.layout === 'full_width') {
    return (
      <section id={sectionId} className="scroll-mt-24 space-y-3">
        {block.heading && (
          <h2 className="text-2xl font-editorial font-medium text-stone-900">
            {block.heading}
          </h2>
        )}
        {imageFigure}
        {block.body && (
          <p className={`${bodyTextClass} text-stone-700 leading-[1.75]`}>
            <FormattedInlineText text={block.body} />
          </p>
        )}
        <DiagramLightboxModal
          isOpen={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
          title={block.heading || 'Medical Figure'}
          caption={block.caption}
          imageUrl={block.imageUrl}
          altText={block.altText}
        />
      </section>
    );
  }

  return (
    <section
      id={sectionId}
      className="scroll-mt-24 grid grid-cols-1 md:grid-cols-2 gap-6 items-center"
    >
      <div className={block.layout === 'image_right' ? 'md:order-2' : ''}>
        {imageFigure}
      </div>
      <div className={block.layout === 'image_right' ? 'md:order-1' : ''}>
        {block.heading && (
          <h2 className="text-2xl font-editorial font-medium text-stone-900">
            {block.heading}
          </h2>
        )}
        {block.body && (
          <p className={`mt-2.5 ${bodyTextClass} text-stone-700 leading-[1.75]`}>
            <FormattedInlineText text={block.body} />
          </p>
        )}
      </div>
      <DiagramLightboxModal
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title={block.heading || 'Medical Figure'}
        caption={block.caption}
        imageUrl={block.imageUrl}
        altText={block.altText}
      />
    </section>
  );
}

function FaqAccordionViewer({
  block,
  sectionId,
}: {
  block: Extract<ArticleBlock, { type: 'faq' }>;
  sectionId: string;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id={sectionId} className="scroll-mt-24">
      <h2 className="text-2xl font-editorial font-medium text-stone-900 mb-4">
        {block.title || 'Frequently Asked Questions'}
      </h2>
      <div className="space-y-2.5">
        {block.items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className="bg-white border border-stone-200 rounded-xl overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="w-full px-5 py-4 min-h-[52px] flex items-center justify-between gap-3 text-left hover:bg-stone-50 transition-colors"
              >
                <span className="text-sm sm:text-base font-semibold text-stone-900">
                  {item.question}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-stone-500 shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-4 pt-1 border-t border-stone-100 text-sm sm:text-base text-stone-700 leading-relaxed">
                  <FormattedInlineText text={item.answer} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function extractTocFromBlocks(blocks: ArticleBlock[]) {
  const toc: { id: string; label: string }[] = [];
  for (const block of blocks) {
    const id = `block-${block.id}`;
    if (block.type === 'rich_text' && block.headingLevel === 'h2' && block.heading.trim()) {
      toc.push({ id, label: block.heading });
    } else if (block.type === 'pinned_diagram') {
      toc.push({ id, label: block.title || 'Interactive Visual Guide' });
    } else if (block.type === 'step_procedure') {
      toc.push({ id, label: block.title || 'Step-by-Step Guide' });
    } else if (block.type === 'faq') {
      toc.push({ id, label: block.title || 'Frequently Asked Questions' });
    }
  }
  return toc;
}

export function BlockArticleRenderer({
  blocks,
  fontScale = 'normal',
}: {
  blocks: ArticleBlock[];
  fontScale?: 'normal' | 'large';
}) {
  const bodyTextClass = fontScale === 'large' ? 'text-[18px]' : 'text-base';

  return (
    <div className="space-y-8">
      {blocks.map((block) => {
        const sectionId = `block-${block.id}`;

        if (block.type === 'key_takeaways') {
          return (
            <section
              key={block.id}
              id={sectionId}
              className="bg-[#ECFDF5] border border-stone-200/90 rounded-xl p-5 sm:p-6 scroll-mt-24"
            >
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#064E3B] pb-2.5 border-b border-stone-200/80">
                {block.title || 'Key Takeaways'}
              </h2>
              <ul
                className={`mt-3.5 space-y-2.5 ${
                  fontScale === 'large' ? 'text-base sm:text-[17px]' : 'text-sm sm:text-base'
                } text-stone-800 leading-relaxed list-disc pl-5`}
              >
                {block.items.map((point, idx) => (
                  <li key={idx}>
                    <FormattedInlineText text={point} />
                  </li>
                ))}
              </ul>
            </section>
          );
        }

        if (block.type === 'rich_text') {
          return (
            <section key={block.id} id={sectionId} className="scroll-mt-24">
              {block.headingLevel === 'h2' && block.heading && (
                <h2 className="text-2xl font-editorial font-medium text-stone-900">
                  {block.heading}
                </h2>
              )}
              {block.headingLevel === 'h3' && block.heading && (
                <h3 className="text-xl font-editorial font-medium text-stone-900">
                  {block.heading}
                </h3>
              )}
              {block.body && (
                <div className={`mt-3 space-y-3 ${bodyTextClass} text-stone-700 leading-[1.75]`}>
                  {block.body
                    .split(/\n{2,}/)
                    .filter((p) => p.trim().length > 0)
                    .map((para, i) => (
                      <p key={i}>
                        <FormattedInlineText text={para} />
                      </p>
                    ))}
                </div>
              )}
              {block.bullets.length > 0 && (
                <ul className={`mt-3 space-y-2 ${bodyTextClass} text-stone-700 leading-relaxed list-disc pl-5`}>
                  {block.bullets.map((b, i) => (
                    <li key={i}>
                      <FormattedInlineText text={b} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        }

        if (block.type === 'image_split') {
          return (
            <ImageSplitViewer
              key={block.id}
              block={block}
              sectionId={sectionId}
              bodyTextClass={bodyTextClass}
            />
          );
        }

        if (block.type === 'pinned_diagram') {
          return <PinnedDiagramViewer key={block.id} block={block} sectionId={sectionId} />;
        }

        if (block.type === 'step_procedure') {
          return (
            <section key={block.id} id={sectionId} className="scroll-mt-24">
              <h2 className="text-2xl font-editorial font-medium text-stone-900 mb-4">
                {block.title || 'Practical Steps at Home'}
              </h2>
              <div className="space-y-4">
                {block.steps.map((step) => (
                  <div
                    key={step.stepNumber}
                    className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-4 items-center"
                  >
                    <StepVisualIllustration type={step.visualType} />
                    <div>
                      <div className="text-xs font-mono font-medium uppercase tracking-wider text-[#064E3B]">
                        Step {step.stepNumber}
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-stone-900">
                        {step.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">
                        <FormattedInlineText text={step.description} />
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        }

        if (block.type === 'red_flag') {
          return (
            <section
              key={block.id}
              id={sectionId}
              aria-label="Emergency warning signs"
              className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-5 sm:p-6 scroll-mt-24"
            >
              <div className="flex items-center gap-2 text-[#991B1B]">
                <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <h2 className="text-base font-semibold">
                  {block.title || 'When to See a Doctor Immediately'}
                </h2>
              </div>
              <ul className="mt-2.5 space-y-2 text-sm sm:text-base text-[#7F1D1D] leading-relaxed list-disc pl-5">
                {block.warnings.map((w, i) => (
                  <li key={i}>
                    <FormattedInlineText text={w} />
                  </li>
                ))}
              </ul>
            </section>
          );
        }

        return <FaqAccordionViewer key={block.id} block={block} sectionId={sectionId} />;
      })}
    </div>
  );
}

