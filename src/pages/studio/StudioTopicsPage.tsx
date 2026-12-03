import React, { useState } from 'react';
import { ChevronDown, ChevronUp, FolderPlus, Pencil, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import type { TopicIconName } from '../../types/portal';
import { slugifyTitle } from '../../utils/studioLogic';
import { TopicIcon } from '../../components/MedicalVisuals';
import { StudioShell } from '../../components/StudioShell';

const ICON_OPTIONS: TopicIconName[] = [
  'heart',
  'layers',
  'baby',
  'droplet',
  'wind',
  'brain',
  'activity',
  'bone',
];

export function StudioTopicsPage() {
  const {
    topics,
    addTopic,
    updateTopic,
    deleteTopic,
    addSubTopic,
    updateSubTopic,
    deleteSubTopic,
    hasPermission,
  } = usePortal();
  const canManage = hasPermission('manage_topics');

  const [topicName, setTopicName] = useState('');
  const [topicDesc, setTopicDesc] = useState('');
  const [topicIcon, setTopicIcon] = useState<TopicIconName>('activity');
  const [firstSubName, setFirstSubName] = useState('');

  const [subTargetSlug, setSubTargetSlug] = useState(topics[0]?.slug ?? '');
  const [subName, setSubName] = useState('');
  const [subDesc, setSubDesc] = useState('');
  const [feedback, setFeedback] = useState('');
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);

  const [editingTopicSlug, setEditingTopicSlug] = useState<string | null>(null);
  const [editTopicName, setEditTopicName] = useState('');
  const [editTopicDesc, setEditTopicDesc] = useState('');
  const [editTopicIcon, setEditTopicIcon] = useState<TopicIconName>('activity');

  const [editingSubKey, setEditingSubKey] = useState<string | null>(null);
  const [editSubName, setEditSubName] = useState('');
  const [editSubDesc, setEditSubDesc] = useState('');

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 3000);
  };

  const handleAddTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicName.trim()) return;
    const slug = slugifyTitle(topicName);
    const subSlug = slugifyTitle(firstSubName || 'general-care');
    addTopic({
      slug,
      name: topicName.trim(),
      description:
        topicDesc.trim() || 'Doctor-reviewed visual guides and patient care basics.',
      icon: topicIcon,
      subTopics: [
        {
          slug: subSlug,
          name: firstSubName.trim() || 'General Care',
          description: 'Foundational patient guides.',
          articleCount: 0,
        },
      ],
    });
    setTopicName('');
    setTopicDesc('');
    setFirstSubName('');
    notify(`Added "${topicName.trim()}" to live Topics Directory & Editor dropdowns.`);
  };

  const handleAddSubTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subTargetSlug || !subName.trim()) return;
    addSubTopic(subTargetSlug, {
      slug: slugifyTitle(subName),
      name: subName.trim(),
      description: subDesc.trim() || 'Focused condition sub-topic.',
      articleCount: 0,
    });
    setSubName('');
    setSubDesc('');
    notify(`Added sub-topic "${subName.trim()}" cleanly.`);
  };

  return (
    <StudioShell
      title="Dynamic Topic & Sub-Topic Tree"
      subtitle="Live guide counts automatically sync with published articles across the Topics Directory, Explore Sidebar, and Editor"
    >
      <div className="space-y-6">
        {feedback && (
          <div
            role="status"
            className="px-4 py-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#065F46]"
          >
            {feedback}
          </div>
        )}

        {canManage && (
          <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
            <button
              type="button"
              aria-expanded={showAdvancedOptions}
              onClick={() => setShowAdvancedOptions((v) => !v)}
              className="w-full px-5 py-3.5 min-h-[48px] flex items-center justify-between gap-3 text-left hover:bg-[#F4FBF8] transition-colors"
            >
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-stone-900">
                <SlidersHorizontal className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
                <span>Advanced Options</span>
                <span className="text-xs font-normal text-stone-500 hidden sm:inline">
                  · Create new specialties, sub-topics &amp; URL slugs ({topics.length} active)
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#064E3B] whitespace-nowrap shrink-0">
                <span>{showAdvancedOptions ? 'Hide' : 'Show'}</span>
                {showAdvancedOptions ? (
                  <ChevronUp className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                )}
              </span>
            </button>

            {showAdvancedOptions && (
              <div className="p-5 border-t border-stone-100 bg-[#F4FBF8]/50 grid grid-cols-1 lg:grid-cols-2 gap-5">
            <form
              onSubmit={handleAddTopic}
              className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-center gap-2 text-base font-editorial font-medium text-stone-900">
                <FolderPlus className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                <h2>Create Main Medical Specialty</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Specialty Name
                  </label>
                  <input
                    type="text"
                    value={topicName}
                    onChange={(e) => setTopicName(e.target.value)}
                    placeholder="e.g., Ophthalmology"
                    className="w-full px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Icon Style
                  </label>
                  <select
                    value={topicIcon}
                    onChange={(e) => setTopicIcon(e.target.value as TopicIconName)}
                    className="w-full px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm"
                  >
                    {ICON_OPTIONS.map((ic) => (
                      <option key={ic} value={ic}>
                        {ic}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Initial Sub-Topic
                </label>
                <input
                  type="text"
                  value={firstSubName}
                  onChange={(e) => setFirstSubName(e.target.value)}
                  placeholder="e.g., Glaucoma & Eye Pressure"
                  className="w-full px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Specialty Description
                </label>
                <input
                  type="text"
                  value={topicDesc}
                  onChange={(e) => setTopicDesc(e.target.value)}
                  placeholder="Short clinical scope description..."
                  className="w-full px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Main Topic</span>
              </button>
            </form>

            <form
              onSubmit={handleAddSubTopic}
              className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-center gap-2 text-base font-editorial font-medium text-stone-900">
                <Plus className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                <h2>Add Sub-Topic to Existing Specialty</h2>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Parent Medical Topic
                </label>
                <select
                  value={subTargetSlug}
                  onChange={(e) => setSubTargetSlug(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm"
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
                  Sub-Topic Name
                </label>
                <input
                  type="text"
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  placeholder="e.g., Heart Valve Health"
                  className="w-full px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={subDesc}
                  onChange={(e) => setSubDesc(e.target.value)}
                  placeholder="Concise sub-topic focus..."
                  className="w-full px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Sub-Topic</span>
              </button>
            </form>
              </div>
            )}
          </div>
        )}

        {/* Current Dynamic Hierarchy */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {topics.map((topic) => {
            const isEditingTopic = editingTopicSlug === topic.slug;
            return (
              <section
                key={topic.slug}
                className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3"
              >
                {isEditingTopic ? (
                  <div className="space-y-2 pb-3 border-b border-stone-100">
                    <input
                      type="text"
                      value={editTopicName}
                      onChange={(e) => setEditTopicName(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm font-medium"
                    />
                    <input
                      type="text"
                      value={editTopicDesc}
                      onChange={(e) => setEditTopicDesc(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-[#F4FBF8] border border-stone-300 rounded-lg text-xs"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={editTopicIcon}
                        onChange={(e) => setEditTopicIcon(e.target.value as TopicIconName)}
                        className="px-2 py-1 bg-[#F4FBF8] border border-stone-300 rounded text-xs"
                      >
                        {ICON_OPTIONS.map((ic) => (
                          <option key={ic} value={ic}>
                            {ic}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingTopicSlug(null)}
                          className="px-2.5 py-1 text-xs text-stone-600"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateTopic(topic.slug, {
                              name: editTopicName,
                              description: editTopicDesc,
                              icon: editTopicIcon,
                            });
                            setEditingTopicSlug(null);
                            notify(`Updated specialty "${editTopicName}".`);
                          }}
                          className="px-2.5 py-1 text-xs font-medium text-white bg-[#064E3B] rounded"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-100">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#ECFDF5] text-[#064E3B] flex items-center justify-center shrink-0">
                        <TopicIcon name={topic.icon} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-editorial font-medium text-stone-900 truncate">
                          {topic.name}
                        </h3>
                        <div className="text-[11px] font-mono text-stone-500">
                          {showAdvancedOptions ? `/${topic.slug} · ` : ''}
                          {topic.totalGuides} live guides
                        </div>
                      </div>
                    </div>

                    {canManage && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTopicSlug(topic.slug);
                            setEditTopicName(topic.name);
                            setEditTopicDesc(topic.description);
                            setEditTopicIcon(topic.icon);
                          }}
                          aria-label={`Edit topic ${topic.name}`}
                          className="p-1 text-stone-400 hover:text-[#064E3B]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {topic.totalGuides === 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              deleteTopic(topic.slug);
                              notify(`Removed specialty "${topic.name}".`);
                            }}
                            aria-label={`Delete empty topic ${topic.name}`}
                            className="p-1 text-stone-400 hover:text-[#991B1B]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <p className="text-xs text-stone-600 leading-relaxed">{topic.description}</p>
                <div className="space-y-1.5">
                  {topic.subTopics.map((sub) => {
                    const subKey = `${topic.slug}:${sub.slug}`;
                    const isEditingSub = editingSubKey === subKey;
                    if (isEditingSub) {
                      return (
                        <div
                          key={sub.slug}
                          className="p-2.5 rounded-lg bg-[#F4FBF8] border border-[#064E3B]/40 space-y-2 text-xs"
                        >
                          <input
                            type="text"
                            value={editSubName}
                            onChange={(e) => setEditSubName(e.target.value)}
                            className="w-full px-2 py-1 bg-white border border-stone-300 rounded"
                          />
                          <input
                            type="text"
                            value={editSubDesc}
                            onChange={(e) => setEditSubDesc(e.target.value)}
                            className="w-full px-2 py-1 bg-white border border-stone-300 rounded"
                          />
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingSubKey(null)}
                              className="px-2 py-1 text-stone-600"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                updateSubTopic(topic.slug, sub.slug, {
                                  name: editSubName,
                                  description: editSubDesc,
                                });
                                setEditingSubKey(null);
                                notify(`Updated sub-topic "${editSubName}".`);
                              }}
                              className="px-2.5 py-1 text-white bg-[#064E3B] rounded"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div
                        key={sub.slug}
                        className="px-3 py-2 rounded-lg bg-[#F4FBF8] border border-stone-200/80 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-medium text-stone-800 truncate">{sub.name}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-stone-400 tabular-nums">
                            {sub.articleCount}
                          </span>
                          {canManage && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingSubKey(subKey);
                                  setEditSubName(sub.name);
                                  setEditSubDesc(sub.description);
                                }}
                                aria-label={`Edit sub-topic ${sub.name}`}
                                className="text-stone-400 hover:text-[#064E3B]"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                              {sub.articleCount === 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    deleteSubTopic(topic.slug, sub.slug);
                                    notify(`Removed sub-topic "${sub.name}".`);
                                  }}
                                  aria-label={`Delete sub-topic ${sub.name}`}
                                  className="text-stone-400 hover:text-[#991B1B]"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </StudioShell>
  );
}

