import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Film,
  Flame,
  Scissors,
  Share2,
  Sparkles,
} from 'lucide-react';
import { TEMPLATE_CATEGORIES, VIRAL_TEMPLATES } from '../data/templates';
import type { StoreProfile, VideoTemplate } from '../types';
import { VideoStagePlayer } from './VideoStagePlayer';

interface DiscoverViewProps {
  activeStore: StoreProfile;
  bookmarks: string[];
  onToggleBookmark: (templateId: string) => void;
  onUseTemplate: (template: VideoTemplate) => void;
  onToast: (type: 'success' | 'info' | 'error', message: string) => void;
}

export function DiscoverView({
  activeStore,
  bookmarks,
  onToggleBookmark,
  onUseTemplate,
  onToast,
}: DiscoverViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('全部分类');
  const [activeId, setActiveId] = useState<string>(VIRAL_TEMPLATES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredTemplates = useMemo(() => {
    return VIRAL_TEMPLATES.filter((tpl) => {
      if (selectedCategory !== '全部分类' && tpl.category !== selectedCategory) {
        return false;
      }
      if (
        activeStore.industry !== '全部行业' &&
        selectedCategory === '全部分类'
      ) {
        // Show all when browsing, but sort matching industry first below
        return true;
      }
      return true;
    }).sort((a, b) => {
      if (activeStore.industry === '全部行业') return 0;
      const aMatch = a.industry === activeStore.industry ? 1 : 0;
      const bMatch = b.industry === activeStore.industry ? 1 : 0;
      return bMatch - aMatch;
    });
  }, [selectedCategory, activeStore.industry]);

  const activeTemplate = useMemo(() => {
    return (
      filteredTemplates.find((t) => t.id === activeId) ||
      filteredTemplates[0] ||
      VIRAL_TEMPLATES[0]
    );
  }, [filteredTemplates, activeId]);

  useEffect(() => {
    if (
      filteredTemplates.length > 0 &&
      !filteredTemplates.some((t) => t.id === activeId)
    ) {
      setActiveId(filteredTemplates[0].id);
    }
  }, [filteredTemplates, activeId]);

  // Keyboard ↑ / ↓ navigation across templates
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (filteredTemplates.length <= 1) return;
      const idx = filteredTemplates.findIndex((t) => t.id === activeTemplate.id);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = filteredTemplates[(idx + 1) % filteredTemplates.length];
        setActiveId(next.id);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev =
          filteredTemplates[
            (idx - 1 + filteredTemplates.length) % filteredTemplates.length
          ];
        setActiveId(prev.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filteredTemplates, activeTemplate.id]);

  const handleShareTemplate = async (tpl: VideoTemplate) => {
    const shareText = `【帧火同城爆款模板】${tpl.title}\n${tpl.description}\n爆款公式：${tpl.hookFormula}\n${tpl.hashtags.join(' ')}`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedId(tpl.id);
      setTimeout(() => setCopiedId(null), 2000);
      onToast('success', '已复制模板创意与发布话题，可直接发给同事参考');
    } catch {
      onToast('error', '复制失败，请检查浏览器剪贴板权限');
    }
  };

  const isBookmarked = bookmarks.includes(activeTemplate.id);

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 pt-5 pb-24 md:px-8 md:pb-12">
      {/* Calm Page Header + Category Strip */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight md:text-[26px]"
            style={{ color: 'var(--fg)' }}
          >
            选一个同城爆款模板
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--fg-muted)' }}>
            挑一个喜欢的剧情或节奏，实时预览成片效果，点一次就能套进你的门店
          </p>
        </div>

        <p
          className="hidden text-xs font-medium lg:block"
          style={{ color: 'var(--fg-subtle)' }}
        >
          提示：按键盘 ↑ / ↓ 键可快速切换预览
        </p>
      </div>

      {/* Category Filter Pills */}
      <div
        className="zh-no-scrollbar mt-4 flex items-center gap-2 overflow-x-auto px-0.5 py-1.5"
        role="tablist"
        aria-label="按内容类型筛选模板"
      >
        {TEMPLATE_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat)}
              className="min-h-10 shrink-0 rounded-full border px-4 text-xs font-semibold transition"
              style={{
                backgroundColor: active ? 'var(--fg)' : 'var(--surface)',
                borderColor: active ? 'var(--fg)' : 'var(--border)',
                color: active ? 'var(--surface)' : 'var(--fg-muted)',
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Master-Detail Split Theater: Left Calm Cards, Right Single Live Focus Stage */}
      <div className="mt-4 grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-start">
        {/* Left: Quiet Scannable Template Cards */}
        <section
          aria-label="爆款模板列表"
          className="min-w-0 lg:col-span-7"
        >
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {filteredTemplates.map((tpl) => {
              const isSelected = tpl.id === activeTemplate.id;
              const isSaved = bookmarks.includes(tpl.id);
              const industryMatched =
                activeStore.industry !== '全部行业' &&
                tpl.industry === activeStore.industry;

              return (
                <article
                  key={tpl.id}
                  className="zh-card group relative flex flex-col overflow-hidden rounded-[16px] transition"
                  style={{
                    borderColor: isSelected ? 'var(--accent)' : 'var(--border)',
                    boxShadow: isSelected
                      ? '0 0 0 1px var(--accent), var(--shadow-card)'
                      : 'var(--shadow-card)',
                  }}
                >
                  {/* Visual Calm Static Poster Header (No chaotic multi-animation) */}
                  <button
                    type="button"
                    onClick={() => setActiveId(tpl.id)}
                    className="relative flex w-full flex-col justify-between p-4 text-left transition"
                    style={{
                      background: `linear-gradient(135deg, ${tpl.scenes[0].bgGradient[0]} 0%, ${tpl.scenes[0].bgGradient[1]} 100%)`,
                      minHeight: '148px',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-semibold text-white/95 backdrop-blur-sm">
                        <Flame
                          className="h-3 w-3"
                          style={{ color: tpl.scenes[0].accentColor }}
                          aria-hidden="true"
                        />
                        {tpl.scenarioTag}
                      </span>
                      {industryMatched && (
                        <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#1f1916]">
                          适配当前门店
                        </span>
                      )}
                    </div>

                    <div className="mt-6">
                      <p className="text-[11px] font-medium text-white/70">
                        {tpl.category}
                      </p>
                      <h2 className="mt-0.5 text-base font-extrabold leading-snug text-white">
                        {tpl.title}
                      </h2>
                    </div>
                  </button>

                  {/* Card Footer */}
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <p
                      className="line-clamp-2 text-xs leading-relaxed"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      {tpl.description}
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
                      <span
                        className="tabular-nums inline-flex items-center gap-2.5 text-[11px] font-medium"
                        style={{ color: 'var(--fg-subtle)' }}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {tpl.durationSec} 秒
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Film className="h-3 w-3" aria-hidden="true" />
                          {tpl.scenes.length} 镜
                        </span>
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(tpl.id)}
                          aria-label={isSaved ? `取消收藏 ${tpl.title}` : `收藏 ${tpl.title}`}
                          aria-pressed={isSaved}
                          className="flex h-8 w-8 items-center justify-center rounded-[8px] border transition hover:bg-black/5"
                          style={{
                            borderColor: isSaved
                              ? 'var(--accent)'
                              : 'var(--border)',
                            color: isSaved
                              ? 'var(--accent)'
                              : 'var(--fg-subtle)',
                            backgroundColor: isSaved
                              ? 'var(--accent-soft)'
                              : 'transparent',
                          }}
                        >
                          <Bookmark
                            className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onUseTemplate(tpl)}
                          className="inline-flex h-8 items-center gap-1 rounded-[8px] px-3 text-xs font-bold transition"
                          style={{
                            backgroundColor: isSelected
                              ? 'var(--accent)'
                              : 'var(--surface-subtle)',
                            color: isSelected
                              ? 'var(--accent-ink)'
                              : 'var(--fg)',
                          }}
                        >
                          <Scissors className="h-3 w-3" aria-hidden="true" />
                          剪同款
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Right: Single Focused Live Stage Theater (Sticky on Desktop) */}
        <aside
          aria-label="当前选中模板实时预览"
          className="zh-card min-w-0 rounded-[24px] p-4 lg:sticky lg:top-20 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
            <div className="min-w-0">
              <p
                className="text-[11px] font-semibold"
                style={{ color: 'var(--accent)' }}
              >
                正在实时预览 · {activeTemplate.industry}
              </p>
              <h2
                className="truncate text-lg font-extrabold"
                style={{ color: 'var(--fg)' }}
              >
                {activeTemplate.title}
              </h2>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onToggleBookmark(activeTemplate.id)}
                aria-label={isBookmarked ? '取消收藏该模板' : '收藏该模板'}
                aria-pressed={isBookmarked}
                className="flex h-10 w-10 items-center justify-center rounded-[10px] border transition hover:bg-black/5"
                style={{
                  borderColor: isBookmarked ? 'var(--accent)' : 'var(--border)',
                  color: isBookmarked ? 'var(--accent)' : 'var(--fg-muted)',
                  backgroundColor: isBookmarked
                    ? 'var(--accent-soft)'
                    : 'var(--surface)',
                }}
              >
                <Bookmark
                  className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={() => handleShareTemplate(activeTemplate)}
                aria-label="复制模板分享文案"
                className="flex h-10 w-10 items-center justify-center rounded-[10px] border transition hover:bg-black/5"
                style={{
                  borderColor: 'var(--border)',
                  color: 'var(--fg-muted)',
                  backgroundColor: 'var(--surface)',
                }}
              >
                {copiedId === activeTemplate.id ? (
                  <Check
                    className="h-4 w-4"
                    style={{ color: 'var(--success)' }}
                    aria-hidden="true"
                  />
                ) : (
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Live 9:16 Stage */}
          <div className="mt-3.5">
            <VideoStagePlayer
              template={activeTemplate}
              title={activeTemplate.title}
              offerText={
                activeStore.signatureOffer || activeTemplate.defaultOffer
              }
              storeName={activeStore.name}
              poiAddress={activeStore.poiAddress}
              subtitles={activeTemplate.scenes.map((s) => s.subtitle)}
              captionStyle="viral"
              voiceTone={activeTemplate.voiceTone}
              slotImageUrls={[null, null, null, null]}
              compact
            />
          </div>

          {/* Why It Works (Concise 1-Block Insight) */}
          <div
            className="mt-3 rounded-[12px] px-3.5 py-2.5"
            style={{ backgroundColor: 'var(--surface-subtle)' }}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--fg)' }}>
              <Sparkles
                className="h-3.5 w-3.5"
                style={{ color: 'var(--accent)' }}
                aria-hidden="true"
              />
              为什么容易火
            </div>
            <p
              className="mt-0.5 text-xs leading-relaxed"
              style={{ color: 'var(--fg-muted)' }}
            >
              {activeTemplate.hookFormula}
            </p>
          </div>

          {/* Single Dominant Primary CTA */}
          <button
            type="button"
            onClick={() => onUseTemplate(activeTemplate)}
            className="zh-btn-primary mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-[12px] px-5 text-sm font-bold"
          >
            <Scissors className="h-4 w-4" aria-hidden="true" />
            用这个模板，3 步做同款
          </button>
        </aside>
      </div>
    </div>
  );
}
