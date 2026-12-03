import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  Hand,
  Image as ImageIcon,
  MapPin,
  Plus,
  Trash2,
  ZoomIn,
} from 'lucide-react';
import type { InteractivePin, PinnedDiagramBlockData } from '../types/portal';
import { clampPinPercent } from '../utils/studioLogic';
import { AnatomicalSvgDiagram } from './MedicalVisuals';

const SVG_OPTIONS: { value: '' | 'ear' | 'migraine' | 'gut' | 'joint'; label: string }[] = [
  { value: '', label: 'Uploaded / Library Image' },
  { value: 'ear', label: 'Vector: Pediatric Ear Canal' },
  { value: 'migraine', label: 'Vector: Migraine Trigeminal Nerve' },
  { value: 'gut', label: 'Vector: Gut-Brain Microbiome' },
  { value: 'joint', label: 'Vector: Synovial Joint & Tendon' },
];

export function PinAnnotatorCanvas({
  block,
  onChange,
  onOpenMediaPicker,
}: {
  block: PinnedDiagramBlockData;
  onChange: (updated: PinnedDiagramBlockData) => void;
  onOpenMediaPicker: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [mode, setMode] = useState<'drop' | 'drag'>('drop');
  const [zoom, setZoom] = useState<1 | 1.5 | 2>(1);
  const didDragRef = useRef(false);

  const safeSelectedIdx = Math.min(selectedIdx, Math.max(0, block.pins.length - 1));
  const selectedPin = block.pins[safeSelectedIdx];

  const getPercentCoords = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { xPercent: 50, yPercent: 50 };
    }
    const rawX = ((clientX - rect.left) / rect.width) * 100;
    const rawY = ((clientY - rect.top) / rect.height) * 100;
    return {
      xPercent: clampPinPercent(rawX),
      yPercent: clampPinPercent(rawY),
    };
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    if (mode !== 'drop') return;
    // Only add a new pin when clicking directly on the diagram canvas, not an existing pin button
    if ((e.target as HTMLElement).closest('[data-pin-handle]')) return;

    const { xPercent, yPercent } = getPercentCoords(e.clientX, e.clientY);
    const nextNumber = block.pins.length + 1;
    const newPin: InteractivePin = {
      number: nextNumber,
      xPercent,
      yPercent,
      label: `Anatomical Zone ${nextNumber}`,
      plainExplanation: 'Explain what happens at this landmark in clear patient language.',
      clinicalNote: 'Optional clinical reference or diagnostic pearl.',
    };
    const nextPins = [...block.pins, newPin];
    onChange({ ...block, pins: nextPins });
    setSelectedIdx(nextPins.length - 1);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingIdx === null) return;
    didDragRef.current = true;
    const { xPercent, yPercent } = getPercentCoords(e.clientX, e.clientY);
    const nextPins = block.pins.map((p, idx) =>
      idx === draggingIdx ? { ...p, xPercent, yPercent } : p
    );
    onChange({ ...block, pins: nextPins });
  };

  const handlePointerUp = () => {
    if (draggingIdx !== null) {
      setDraggingIdx(null);
      window.setTimeout(() => {
        didDragRef.current = false;
      }, 40);
    }
  };

  const updateSelectedPin = (patch: Partial<InteractivePin>) => {
    const nextPins = block.pins.map((p, idx) =>
      idx === safeSelectedIdx ? { ...p, ...patch } : p
    );
    onChange({ ...block, pins: nextPins });
  };

  const duplicateSelectedPin = () => {
    if (!selectedPin) return;
    const nextNumber = block.pins.length + 1;
    const cloned: InteractivePin = {
      ...selectedPin,
      number: nextNumber,
      xPercent: clampPinPercent(selectedPin.xPercent + 4),
      yPercent: clampPinPercent(selectedPin.yPercent + 4),
      label: `${selectedPin.label} (Copy)`,
    };
    const nextPins = [...block.pins, cloned];
    onChange({ ...block, pins: nextPins });
    setSelectedIdx(nextPins.length - 1);
  };

  const deletePin = (idxToRemove: number) => {
    const filtered = block.pins
      .filter((_, idx) => idx !== idxToRemove)
      .map((p, idx) => ({ ...p, number: idx + 1 }));
    onChange({ ...block, pins: filtered });
    setSelectedIdx(Math.max(0, Math.min(safeSelectedIdx, filtered.length - 1)));
  };

  return (
    <div className="space-y-4">
      {/* Canvas Controls: Drop vs Drag, Zoom, SVG / Library Image Picker */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 bg-[#ECFDF5] px-3 sm:px-3.5 py-2.5 rounded-lg border border-stone-200">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-0.5 bg-white border border-stone-200 rounded-md">
            <button
              type="button"
              onClick={() => setMode('drop')}
              className={`inline-flex items-center gap-1 px-2.5 py-2 sm:py-1 min-h-[40px] sm:min-h-0 rounded text-xs font-medium transition-colors ${
                mode === 'drop'
                  ? 'bg-[#9A3412] text-white'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <MapPin className="w-3 h-3" aria-hidden="true" />
              <span>Drop Pin</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('drag')}
              className={`inline-flex items-center gap-1 px-2.5 py-2 sm:py-1 min-h-[40px] sm:min-h-0 rounded text-xs font-medium transition-colors ${
                mode === 'drag'
                  ? 'bg-[#064E3B] text-white'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Hand className="w-3 h-3" aria-hidden="true" />
              <span>Drag / Select</span>
            </button>
          </div>

          <div className="inline-flex items-center gap-1 bg-white border border-stone-200 rounded-md p-0.5">
            <ZoomIn className="w-3.5 h-3.5 text-stone-400 ml-1.5" aria-hidden="true" />
            {([1, 1.5, 2] as const).map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoom(z)}
                className={`px-2.5 py-1.5 sm:px-2 sm:py-0.5 min-h-[38px] sm:min-h-0 rounded text-[11px] font-mono font-medium ${
                  zoom === z ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                {z}×
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <select
            aria-label="Diagram source type"
            value={block.svgVariant ?? ''}
            onChange={(e) => {
              const val = e.target.value as '' | 'ear' | 'migraine' | 'gut' | 'joint';
              onChange({
                ...block,
                svgVariant: val || undefined,
              });
            }}
            className="flex-1 sm:flex-initial px-2.5 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 rounded-md bg-white border border-stone-300 text-base sm:text-xs font-medium text-stone-800"
          >
            {SVG_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenMediaPicker}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:px-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 rounded-md bg-white border border-stone-300 text-xs font-medium text-stone-800 hover:border-[#064E3B]"
          >
            <ImageIcon className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
            <span>Pick / Upload Image</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_1fr] gap-4 items-start">
        {/* Interactive Canvas with Precision Zoom */}
        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          <div className="overflow-auto max-h-[480px] bg-[#ECFDF5]">
            <div
              ref={containerRef}
              onClick={handleCanvasClick}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              style={{ width: `${zoom * 100}%` }}
              className={`relative aspect-[4/3] bg-[#ECFDF5] select-none ${
                draggingIdx !== null ? 'touch-none' : 'touch-pan-y'
              } ${
                mode === 'drop' ? 'cursor-crosshair' : 'cursor-default'
              }`}
            >
              {block.svgVariant ? (
                <AnatomicalSvgDiagram variant={block.svgVariant} />
              ) : (
                <img
                  src={block.imageUrl}
                  alt={block.altText || 'Diagram canvas'}
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
              )}

              {block.pins.map((pin, idx) => {
                const isSelected = idx === safeSelectedIdx;
                return (
                  <button
                    key={`${pin.number}-${idx}`}
                    type="button"
                    data-pin-handle="true"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedIdx(idx);
                      setDraggingIdx(idx);
                    }}
                    style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
                    aria-label={`Drag pin ${pin.number}: ${pin.label}`}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center cursor-grab active:cursor-grabbing ${
                      isSelected ? 'z-20' : 'z-10'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full font-mono text-xs font-semibold flex items-center justify-center transition-transform ${
                        isSelected
                          ? 'bg-[#9A3412] text-white ring-4 ring-white shadow-lg scale-110'
                          : 'bg-stone-900/90 text-white ring-2 ring-white hover:scale-105'
                      }`}
                    >
                      {pin.number}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="px-3 py-2 border-t border-stone-200 bg-white flex items-center justify-between text-[11px] font-mono text-stone-500">
            <span>
              {block.pins.length} pins · {mode === 'drop' ? 'Click image to drop pin' : 'Drag-only mode'}
            </span>
            {selectedPin && (
              <span>
                Active #{selectedPin.number}: {selectedPin.xPercent}% × {selectedPin.yPercent}%
              </span>
            )}
          </div>
        </div>

        {/* Pin Editor Drawer */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
            <div className="flex items-center gap-1.5 flex-wrap">
              {block.pins.map((pin, idx) => (
                <button
                  key={pin.number}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`px-3 py-1.5 sm:px-2.5 sm:py-1 min-h-[40px] sm:min-h-0 rounded-md font-mono text-xs font-semibold transition-colors ${
                    idx === safeSelectedIdx
                      ? 'bg-[#9A3412] text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  #{pin.number}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const n = block.pins.length + 1;
                  const next = [
                    ...block.pins,
                    {
                      number: n,
                      xPercent: 50,
                      yPercent: 50,
                      label: `Pin ${n}`,
                      plainExplanation: 'Describe this anatomical zone clearly.',
                      clinicalNote: '',
                    },
                  ];
                  onChange({ ...block, pins: next });
                  setSelectedIdx(next.length - 1);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:px-2 sm:py-1 min-h-[40px] sm:min-h-0 rounded-md text-xs font-medium text-[#064E3B] border border-[#064E3B]/30 hover:bg-[#064E3B]/5"
              >
                <Plus className="w-3 h-3" />
                Add Pin
              </button>
            </div>
          </div>

          {selectedPin ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#9A3412]">
                  Editing Pin #{selectedPin.number}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={duplicateSelectedPin}
                    className="inline-flex items-center gap-1 min-h-[38px] sm:min-h-0 text-xs text-[#064E3B] hover:underline"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Duplicate</span>
                  </button>
                  {block.pins.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deletePin(safeSelectedIdx)}
                      className="inline-flex items-center gap-1 min-h-[38px] sm:min-h-0 text-xs text-[#991B1B] hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete Pin</span>
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Pin Title
                </label>
                <input
                  type="text"
                  value={selectedPin.label}
                  onChange={(e) => updateSelectedPin({ label: e.target.value })}
                  className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Plain-Language Explanation
                </label>
                <textarea
                  rows={3}
                  value={selectedPin.plainExplanation}
                  onChange={(e) =>
                    updateSelectedPin({ plainExplanation: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Clinical Note (Optional)
                </label>
                <input
                  type="text"
                  value={selectedPin.clinicalNote}
                  onChange={(e) => updateSelectedPin({ clinicalNote: e.target.value })}
                  className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block text-[11px] font-mono text-stone-500 mb-1">
                    X Coordinate (%)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={95}
                    step={0.5}
                    value={selectedPin.xPercent}
                    onChange={(e) =>
                      updateSelectedPin({ xPercent: clampPinPercent(Number(e.target.value)) })
                    }
                    className="w-full px-2.5 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-md text-base sm:text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-stone-500 mb-1">
                    Y Coordinate (%)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={95}
                    step={0.5}
                    value={selectedPin.yPercent}
                    onChange={(e) =>
                      updateSelectedPin({ yPercent: clampPinPercent(Number(e.target.value)) })
                    }
                    className="w-full px-2.5 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-md text-base sm:text-xs font-mono"
                  />
                </div>
              </div>

              {/* Precision Nudge Controls for Mobile Touch */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] font-mono text-stone-500">Nudge 1%:</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Nudge pin left"
                    onClick={() =>
                      updateSelectedPin({ xPercent: clampPinPercent(selectedPin.xPercent - 1) })
                    }
                    className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-lg border border-stone-300 bg-[#F4FBF8] text-stone-700 hover:border-[#064E3B]"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Nudge pin up"
                    onClick={() =>
                      updateSelectedPin({ yPercent: clampPinPercent(selectedPin.yPercent - 1) })
                    }
                    className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-lg border border-stone-300 bg-[#F4FBF8] text-stone-700 hover:border-[#064E3B]"
                  >
                    <ArrowUp className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Nudge pin down"
                    onClick={() =>
                      updateSelectedPin({ yPercent: clampPinPercent(selectedPin.yPercent + 1) })
                    }
                    className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-lg border border-stone-300 bg-[#F4FBF8] text-stone-700 hover:border-[#064E3B]"
                  >
                    <ArrowDown className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Nudge pin right"
                    onClick={() =>
                      updateSelectedPin({ xPercent: clampPinPercent(selectedPin.xPercent + 1) })
                    }
                    className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-lg border border-stone-300 bg-[#F4FBF8] text-stone-700 hover:border-[#064E3B]"
                  >
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-stone-500 py-4 text-center">
              Click on the medical diagram to drop your first explanation pin.
            </p>
          )}
        </div>
      </div>

      {/* Alt-text & Caption for SEO */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            Image Alt-Text (SEO & Screen Readers)
          </label>
          <input
            type="text"
            value={block.altText}
            onChange={(e) => onChange({ ...block, altText: e.target.value })}
            placeholder="Describe the anatomical diagram clearly..."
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
            onChange={(e) => onChange({ ...block, caption: e.target.value })}
            placeholder="Fig 1. Anatomical view..."
            className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-xs"
          />
        </div>
      </div>
    </div>
  );
}

