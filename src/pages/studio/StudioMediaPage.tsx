import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ImagePlus, Pencil, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { useAuthNotifications } from '../../context/AuthNotificationsContext';
import { usePortal } from '../../context/PortalContext';
import type { MediaAsset } from '../../types/portal';
import {
  filterMediaAssets,
  filterMediaAssetsForViewer,
  getStudioActorId,
  isPrivilegedAdminRole,
  isRecordOwnedByViewer,
} from '../../utils/studioLogic';
import { MediaPickerModal } from '../../components/MediaPickerModal';
import { StudioShell } from '../../components/StudioShell';

export function StudioMediaPage() {
  const { mediaAssets, session, updateMediaAsset, deleteMediaAsset, hasPermission } = usePortal();
  const { authUser } = useAuthNotifications();
  const [query, setQuery] = useState('');
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<MediaAsset | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAlt, setEditAlt] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [editCredit, setEditCredit] = useState('');

  const viewerId = getStudioActorId(session, authUser);
  const viewerName = authUser?.fullName || session.name;
  const isAdminScope = isPrivilegedAdminRole(session.roleId);

  const scopedAssets = useMemo(
    () =>
      filterMediaAssetsForViewer(mediaAssets, {
        viewerId,
        viewerName,
        roleId: session.roleId,
      }),
    [mediaAssets, viewerId, viewerName, session.roleId]
  );
  const visibleAssets = filterMediaAssets(scopedAssets, query);
  const canManage = hasPermission('manage_media');

  const openEditModal = (asset: MediaAsset) => {
    setEditingAsset(asset);
    setEditTitle(asset.title);
    setEditAlt(asset.altText);
    setEditCaption(asset.caption);
    setEditCredit(asset.credit);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAsset) return;
    updateMediaAsset(editingAsset.id, {
      title: editTitle.trim() || editingAsset.title,
      altText: editAlt.trim() || editingAsset.altText,
      caption: editCaption.trim(),
      credit: editCredit.trim(),
    });
    setEditingAsset(null);
  };

  return (
    <StudioShell
      title="Media Library & WebP Optimization"
      subtitle={
        isAdminScope
          ? 'Admin View: Managing all users’ anatomical diagrams, portraits, and WebP variants'
          : 'Personal Workspace: Showing only your uploaded diagrams and optimized WebP assets'
      }
      actions={
        canManage ? (
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
          >
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
            <span>Upload Visual Asset</span>
          </button>
        ) : undefined
      }
    >
      <div className="space-y-5">
        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search diagrams, alt-text, or captions..."
                className="w-full pl-9 pr-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm focus:outline-none focus:border-[#064E3B]"
              />
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-3">
              <div className="text-xs text-stone-500 font-mono tabular-nums">
                {visibleAssets.length} assets
              </div>
              <button
                type="button"
                aria-expanded={showAdvancedOptions}
                onClick={() => setShowAdvancedOptions((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-stone-300 bg-white hover:border-[#064E3B] text-xs font-medium text-stone-700 whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                <span>Advanced Options</span>
                {showAdvancedOptions ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {showAdvancedOptions && (
            <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
              <span>
                Showing responsive WebP variant paths (<strong className="font-mono text-stone-800">{visibleAssets.length * 3}</strong> generated URLs) and attribution credits on every asset card.
              </span>
              <span className="font-mono text-[11px] text-[#064E3B]">
                SEO Alt-Text Ready: {visibleAssets.filter((a) => a.altText.trim().length > 0).length}/{visibleAssets.length}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleAssets.map((asset) => (
            <article
              key={asset.id}
              className="bg-white border border-stone-200 rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] w-full bg-[#ECFDF5] border-b border-stone-100 p-2.5">
                <img
                  src={asset.url}
                  alt={asset.altText}
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-editorial font-medium text-stone-900">
                      {asset.title}
                    </h2>
                    {canManage &&
                      (isAdminScope ||
                        isRecordOwnedByViewer(
                          asset.ownerId,
                          asset.ownerName ?? asset.credit,
                          viewerId,
                          viewerName
                        )) && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(asset)}
                          aria-label={`Edit metadata for ${asset.title}`}
                          className="p-1 text-stone-400 hover:text-[#064E3B]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMediaAsset(asset.id)}
                          aria-label={`Remove ${asset.title}`}
                          className="p-1 text-stone-400 hover:text-[#991B1B]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed line-clamp-2">
                    <span className="font-semibold text-stone-800">Alt-Text: </span>
                    {asset.altText}
                  </p>
                  {asset.caption && (
                    <p className="text-xs italic text-stone-500 line-clamp-2">{asset.caption}</p>
                  )}
                </div>

                {showAdvancedOptions && (
                  <div className="pt-3 border-t border-stone-100 space-y-1 text-[11px] font-mono text-stone-500">
                    <div className="text-stone-600 font-sans">Credit: {asset.credit}</div>
                    <div className="text-[#064E3B] font-semibold uppercase pt-1">
                      Responsive WebP Variants
                    </div>
                    <div className="truncate">Thumb: {asset.sizes.thumb}</div>
                    <div className="truncate">Medium: {asset.sizes.medium}</div>
                    <div className="truncate">Full: {asset.sizes.full}</div>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>

      <MediaPickerModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSelect={() => setUploadOpen(false)}
      />

      {editingAsset && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit media metadata"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingAsset(null);
          }}
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md bg-[#F4FBF8] border border-stone-200 rounded-2xl shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-editorial font-medium text-stone-900">
                Edit Visual Asset Metadata
              </h3>
              <button
                type="button"
                onClick={() => setEditingAsset(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Asset Title
              </label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                SEO Alt-Text
              </label>
              <textarea
                rows={2}
                value={editAlt}
                onChange={(e) => setEditAlt(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Figure Caption
              </label>
              <input
                type="text"
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Credit / Attribution
              </label>
              <input
                type="text"
                value={editCredit}
                onChange={(e) => setEditCredit(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingAsset(null)}
                className="px-4 py-2 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#064E3B] rounded-lg"
              >
                Save Metadata
              </button>
            </div>
          </form>
        </div>
      )}
    </StudioShell>
  );
}

