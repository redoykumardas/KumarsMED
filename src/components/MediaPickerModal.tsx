import React, { useMemo, useState } from 'react';
import { Check, ImagePlus, Search, Upload, X } from 'lucide-react';
import { useAuthNotifications } from '../context/AuthNotificationsContext';
import { usePortal } from '../context/PortalContext';
import type { MediaAsset } from '../types/portal';
import { formatDisplayDate } from '../utils/portalLogic';
import {
  compressImageToWebP,
  filterMediaAssets,
  filterMediaAssetsForViewer,
  getStudioActorId,
  slugifyTitle,
} from '../utils/studioLogic';

export function MediaPickerModal({
  isOpen,
  onClose,
  onSelect,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (asset: MediaAsset) => void;
}) {
  const { mediaAssets, session, addMediaAsset } = usePortal();
  const { authUser } = useAuthNotifications();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'library' | 'upload'>('library');

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('/src/assets/images/diagram_heart_hypertension_1796233438400.jpg');
  const [altText, setAltText] = useState('');
  const [caption, setCaption] = useState('');
  const [credit, setCredit] = useState('Kumars MED Anatomical Studio');
  const [generatedSizes, setGeneratedSizes] = useState<{
    thumb: string;
    medium: string;
    full: string;
  } | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const viewerId = getStudioActorId(session, authUser);
  const viewerName = authUser?.fullName || session.name;

  const scopedAssets = useMemo(
    () =>
      filterMediaAssetsForViewer(mediaAssets, {
        viewerId,
        viewerName,
        roleId: session.roleId,
      }),
    [mediaAssets, viewerId, viewerName, session.roleId]
  );

  if (!isOpen) return null;

  const filtered = filterMediaAssets(scopedAssets, query);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
    }
    setCompressing(true);
    setUploadError('');
    try {
      const optimized = await compressImageToWebP(file);
      setUrl(optimized.dataUrl);
      setGeneratedSizes({
        thumb: optimized.thumbLabel,
        medium: optimized.mediumLabel,
        full: optimized.fullLabel,
      });
    } catch {
      setUploadError('Could not process this image file. Please try PNG, JPG, or WebP.');
    } finally {
      setCompressing(false);
    }
  };

  const handleCreateAndPick = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || altText.trim().length < 8 || !url.trim()) {
      setUploadError('Please enter a title, image source, and descriptive alt-text (8+ chars).');
      return;
    }
    setUploadError('');
    const baseName = slugifyTitle(title) || 'medical-diagram';
    const created: MediaAsset = {
      id: `media-${Date.now()}`,
      title: title.trim(),
      url: url.trim(),
      altText: altText.trim(),
      caption: caption.trim() || title.trim(),
      credit: credit.trim() || 'Kumars MED Anatomical Studio',
      ownerId: viewerId,
      ownerName: viewerName,
      format: 'webp',
      sizes: generatedSizes ?? {
        thumb: `${baseName}-400w.webp`,
        medium: `${baseName}-900w.webp`,
        full: `${baseName}-1200w.webp`,
      },
      uploadedAt: formatDisplayDate(),
    };
    addMediaAsset(created);
    onSelect(created);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Select or upload medical image"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[88vh] bg-[#F4FBF8] border border-stone-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 bg-white border-b border-stone-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-editorial font-medium text-stone-900">
              Medical Media Library
            </h2>
            <div className="inline-flex p-0.5 bg-[#ECFDF5] rounded-lg">
              <button
                type="button"
                onClick={() => setTab('library')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  tab === 'library'
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-600'
                }`}
              >
                Browse Assets ({scopedAssets.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('upload')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  tab === 'upload'
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-600'
                }`}
              >
                + Upload & Optimize WebP
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close media picker"
            className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tab === 'library' ? (
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="relative">
              <Search
                className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by diagram title, anatomical alt-text, or caption..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-300 rounded-lg text-sm focus:outline-none focus:border-[#064E3B]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset);
                    onClose();
                  }}
                  className="group text-left bg-white border border-stone-200 rounded-xl overflow-hidden hover:border-[#064E3B] transition-all flex flex-col"
                >
                  <div className="aspect-[4/3] w-full bg-[#ECFDF5] border-b border-stone-100 p-2">
                    <img
                      src={asset.url}
                      alt={asset.altText}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-sm font-semibold text-stone-900 line-clamp-1 group-hover:text-[#064E3B]">
                        {asset.title}
                      </div>
                      <p className="mt-1 text-xs text-stone-500 line-clamp-2">
                        Alt: {asset.altText}
                      </p>
                    </div>
                    <div className="mt-2.5 pt-2 border-t border-stone-100 flex items-center justify-between text-[11px] font-mono text-stone-500">
                      <span>WEBP · 3 sizes</span>
                      <span className="inline-flex items-center gap-1 text-[#064E3B] font-sans font-medium">
                        <Check className="w-3 h-3" />
                        Use Image
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateAndPick} className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Upload Image File (Auto-converted to WebP variants)
                  </label>
                  <label className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-dashed border-stone-300 rounded-xl cursor-pointer hover:border-[#064E3B] text-xs font-medium text-stone-700">
                    <Upload className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                    <span>
                      {compressing
                        ? 'Resizing & converting to WebP...'
                        : 'Choose PNG, JPG, or WebP from device'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Or Image URL
                  </label>
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Asset Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Thyroid Hormone Feedback Loop"
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Descriptive Alt-Text (Required for SEO & Accessibility)
                  </label>
                  <textarea
                    rows={2}
                    value={altText}
                    onChange={(e) => setAltText(e.target.value)}
                    placeholder="Describe the anatomical structures clearly..."
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Figure Caption
                    </label>
                    <input
                      type="text"
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="Fig 1. Anatomical view..."
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Illustrator / Source Credit
                    </label>
                    <input
                      type="text"
                      value={credit}
                      onChange={(e) => setCredit(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
                    Live WebP Preview
                  </div>
                  <div className="aspect-[4/3] w-full bg-[#ECFDF5] rounded-lg border border-stone-200 overflow-hidden flex items-center justify-center p-2">
                    {url ? (
                      <img src={url} alt={altText || 'Preview'} className="w-full h-full object-contain" />
                    ) : (
                      <ImagePlus className="w-8 h-8 text-stone-400" />
                    )}
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-stone-100 text-xs text-stone-500 space-y-1">
                  <div>Generated WebP variants:</div>
                  <div className="font-mono text-[11px] text-stone-600">
                    {generatedSizes
                      ? `${generatedSizes.thumb} · ${generatedSizes.full}`
                      : '400w thumb.webp · 900w medium.webp · 1200w full.webp'}
                  </div>
                </div>
              </div>
            </div>

            {uploadError && (
              <p className="text-xs text-[#991B1B] font-medium" role="alert">
                {uploadError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
              >
                Save & Insert Visual
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
