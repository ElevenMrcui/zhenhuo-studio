import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Play,
  Scissors,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { INDUSTRIES, VIDEO_STYLES, VIRAL_TEMPLATES } from '../data/templates';
import type { IndustryKey, StoreProfile, VideoTemplate } from '../types';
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
  const [selectedIndustry, setSelectedIndustry] = useState<IndustryKey>(
    activeStore.industry,
  );
  const [selectedStyle, setSelectedStyle] = useState<string>('全部风格');
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Sync industry filter when user switches store industry
  useEffect(() => {
    setSelectedIndustry(activeStore.industry);
  }, [activeStore.industry]);

  const filteredTemplates = useMemo(() => {
    return VIRAL_TEMPLATES.filter((tpl) => {
      if (selectedStyle !== '全部风格' && tpl.category !== selectedStyle) {
        return false;
      }
      if (selectedIndustry === '全部行业') return true;
      if (selectedIndustry === '企业工厂') {
        // Show enterprise-friendly styles (trust / promo / viral story)
        return (
          tpl.id === 'tpl-life-service' ||
          tpl.id === 'tpl-retail-promo' ||
          tpl.id === 'tpl-yangxiezi'
        );
      }
      return tpl.industry === selectedIndustry;
    });
  }, [selectedIndustry, selectedStyle]);

  const previewTemplate = useMemo(
    () =>
      previewId
        ? VIRAL_TEMPLATES.find((t) => t.id === previewId) || null
        : null,
    [previewId],
  );

  // Keyboard navigation in Theater Lightbox (Esc, Left, Right)
  useEffect(() => {
    if (!previewId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewId(null);
        return;
      }
      if (filteredTemplates.length <= 1) return;
      const idx = filteredTemplates.findIndex((t) => t.id === previewId);
      if (idx < 0) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPreviewId(filteredTemplates[(idx + 1) % filteredTemplates.length].id);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPreviewId(
          filteredTemplates[
            (idx - 1 + filteredTemplates.length) % filteredTemplates.length
          ].id,
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewId, filteredTemplates]);

  const handleShare = async (tpl: VideoTemplate) => {
    const text = `【帧火同款爆款视频】${tpl.title}\n风格：${tpl.category}\n${tpl.description}\n${tpl.hashtags.join(' ')}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(tpl.id);
      setTimeout(() => setCopiedId(null), 1800);
      onToast('success', '已复制视频创意链接文案，可直接发微信给同事');
    } catch {
      onToast('error', '复制失败，请检查浏览器剪贴板权限');
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1260px] px-5 pt-6 pb-24 md:px-8 md:pb-14">
      {/* Top Title + Industry & Video Style Dual-Filter (Authentic 帧火 Capabilities) */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1
              className="text-2xl font-extrabold tracking-tight md:text-[28px]"
              style={{ color: 'var(--fg)' }}
            >
              热门爆款样片
            </h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--fg-muted)' }}>
              不用懂剪辑，看中哪个风格直接点「剪同款」，换上你的店名和照片就能出片
            </p>
          </div>

          {/* Quick Style Dropdown (Mirroring 帧火 Mini Program's Style Switcher) */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="discover-style-select"
              className="shrink-0 text-xs font-semibold"
              style={{ color: 'var(--fg-muted)' }}
            >
              视频风格
            </label>
            <div className="relative inline-flex items-center">
              <select
                id="discover-style-select"
                value={selectedStyle}
                onChange={(e) => setSelectedStyle(e.target.value)}
                className="h-10 appearance-none rounded-full border bg-white pr-9 pl-4 text-xs font-bold shadow-xs"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--fg)',
                }}
              >
                {VIDEO_STYLES.map((style) => (
                  <option key={style} value={style}>
                    {style}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 h-3.5 w-3.5"
                style={{ color: 'var(--fg-muted)' }}
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* Clean Industry Pills */}
        <div
          className="zh-no-scrollbar flex items-center gap-2 overflow-x-auto px-0.5 py-1"
          role="tablist"
          aria-label="按行业筛选爆款样片"
        >
          {INDUSTRIES.map((ind) => {
            const active = selectedIndustry === ind;
            return (
              <button
                key={ind}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedIndustry(ind);
                  setSelectedStyle('全部风格');
                }}
                className="min-h-9 shrink-0 rounded-full border px-4 text-xs font-bold transition"
                style={{
                  backgroundColor: active ? 'var(--fg)' : 'rgba(255,255,255,0.78)',
                  borderColor: active ? 'var(--fg)' : 'var(--border)',
                  color: active ? '#FFFFFF' : 'var(--fg-muted)',
                }}
              >
                {ind}
              </button>
            );
          })}
        </div>
      </div>

      {/* Full-Bleed 9:16 Cinema Poster Wall (Authentic 帧火 Visual Identity on Desktop!) */}
      {filteredTemplates.length === 0 ? (
        <div className="zh-card mt-8 flex flex-col items-center justify-center rounded-[24px] px-6 py-16 text-center">
          <p className="text-base font-extrabold" style={{ color: 'var(--fg)' }}>
            当前筛选条件下暂无对应样片
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--fg-muted)' }}>
            可以切换回「全部行业」和「全部风格」，浏览帧火全部爆款模板
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedIndustry('全部行业');
              setSelectedStyle('全部风格');
            }}
            className="zh-btn-primary mt-5 min-h-10 rounded-full px-5 text-xs font-bold"
          >
            查看全部爆款风格
          </button>
        </div>
      ) : (
        <section
          aria-label="热门爆款视频海报墙"
          className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
        >
          {filteredTemplates.map((tpl) => {
            const isSaved = bookmarks.includes(tpl.id);
            return (
              <article
                key={tpl.id}
                className="group relative aspect-[9/15] w-full overflow-hidden rounded-[28px] bg-[#141110]"
                style={{ boxShadow: 'var(--shadow-poster)' }}
              >
                {/* Full-Bleed HD Cinema Visual */}
                <img
                  src={tpl.coverImage}
                  alt={tpl.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                />

                {/* Top & Bottom Cinema Readability Scrims */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(12,9,8,0.52) 0%, rgba(12,9,8,0.04) 28%, rgba(12,9,8,0.12) 52%, rgba(10,7,6,0.92) 100%)',
                  }}
                />

                {/* Clickable Center Play Area -> Opens Full Cinema Theater */}
                <button
                  type="button"
                  onClick={() => setPreviewId(tpl.id)}
                  aria-label={`放大预览样片：${tpl.title}`}
                  className="absolute inset-x-0 top-14 bottom-40 flex items-center justify-center focus-visible:outline-none"
                >
                  <span className="zh-poster-glass flex h-14 w-14 items-center justify-center rounded-full opacity-0 transition duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                    <Play className="h-6 w-6 translate-x-0.5 fill-current text-white" aria-hidden="true" />
                  </span>
                </button>

                {/* Top Floating Frosted Bar (Direct homage to 帧火 Mini Program!) */}
                <div className="absolute top-4 right-4 left-4 flex items-center justify-between gap-2">
                  <span className="zh-poster-glass inline-flex max-w-[78%] items-center truncate rounded-full px-3.5 py-1.5 text-xs font-semibold">
                    {tpl.category}
                  </span>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(tpl.id)}
                    aria-label={isSaved ? `取消收藏 ${tpl.title}` : `收藏 ${tpl.title}`}
                    aria-pressed={isSaved}
                    className="zh-poster-glass flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition"
                    style={
                      isSaved
                        ? {
                            backgroundColor: 'var(--accent)',
                            borderColor: 'var(--accent)',
                          }
                        : undefined
                    }
                  >
                    <Bookmark
                      className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {/* Bottom Overlay: Title + Description + Iconic Dual Frosted/Flame Pills */}
                <div className="absolute right-4 bottom-4 left-4">
                  <button
                    type="button"
                    onClick={() => setPreviewId(tpl.id)}
                    className="block w-full text-left"
                  >
                    <h2 className="text-[20px] font-extrabold leading-snug text-white">
                      {tpl.title}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-white/82">
                      {tpl.description}
                    </p>
                  </button>

                  {/* Authentic 帧火 Twin Action Pills */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => onUseTemplate(tpl)}
                      className="zh-btn-primary inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-bold"
                    >
                      <Scissors className="h-4 w-4" aria-hidden="true" />
                      剪同款
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShare(tpl)}
                      className="zh-poster-glass inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition"
                    >
                      {copiedId === tpl.id ? (
                        <>
                          <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                          已复制
                        </>
                      ) : (
                        <>
                          <Share2 className="h-4 w-4" aria-hidden="true" />
                          分享视频
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Centered Cinema Lightbox Theater when user clicks a poster to watch */}
      {previewTemplate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(14, 11, 10, 0.72)', backdropFilter: 'blur(8px)' }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="theater-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewId(null);
          }}
        >
          <div className="zh-elevated relative grid max-h-[92vh] w-full max-w-4xl grid-cols-1 gap-6 overflow-y-auto rounded-[28px] p-6 md:grid-cols-12 md:items-center md:p-8">
            <button
              type="button"
              onClick={() => setPreviewId(null)}
              aria-label="关闭样片预览"
              className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-black/5"
              style={{ color: 'var(--fg-muted)' }}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* Left: Large Live Playing 9:16 Stage */}
            <div className="flex flex-col items-center md:col-span-6">
              <VideoStagePlayer
                template={previewTemplate}
                title={previewTemplate.title}
                offerText={
                  activeStore.signatureOffer || previewTemplate.defaultOffer
                }
                storeName={activeStore.name}
                poiAddress={activeStore.poiAddress}
                subtitles={previewTemplate.scenes.map((s) => s.subtitle)}
                captionStyle="viral"
                voiceTone={previewTemplate.voiceTone}
                slotImageUrls={[null, null, null, null]}
                maxWidthClass="max-w-[300px]"
              />
            </div>

            {/* Right: Clear Non-Technical Breakdown + Single Dominant Flame CTA */}
            <div className="flex flex-col justify-between md:col-span-6">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-full px-3 py-1 text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    {previewTemplate.category}
                  </span>
                  <span
                    className="rounded-full px-3 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--surface-subtle)',
                      color: 'var(--fg-muted)',
                    }}
                  >
                    {previewTemplate.industry} · {previewTemplate.durationSec} 秒
                  </span>
                </div>

                <h2
                  id="theater-modal-title"
                  className="mt-3 text-2xl font-extrabold"
                  style={{ color: 'var(--fg)' }}
                >
                  {previewTemplate.title}
                </h2>
                <p
                  className="mt-2 text-sm leading-relaxed"
                  style={{ color: 'var(--fg-muted)' }}
                >
                  {previewTemplate.description}
                </p>

                <div
                  className="mt-5 rounded-[16px] p-4"
                  style={{ backgroundColor: 'var(--surface-subtle)' }}
                >
                  <p
                    className="flex items-center gap-1.5 text-xs font-bold"
                    style={{ color: 'var(--fg)' }}
                  >
                    <Sparkles
                      className="h-4 w-4"
                      style={{ color: 'var(--accent)' }}
                      aria-hidden="true"
                    />
                    这套风格怎么帮你吸客
                  </p>
                  <p
                    className="mt-1.5 text-xs leading-relaxed"
                    style={{ color: 'var(--fg-muted)' }}
                  >
                    {previewTemplate.hookFormula}
                  </p>
                </div>

                <div className="mt-4">
                  <p
                    className="text-xs font-bold"
                    style={{ color: 'var(--fg-muted)' }}
                  >
                    做同款只需要准备这 4 张普通照片（不传也能先用样片风格生成）
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {previewTemplate.scenes.map((sc, i) => (
                      <div
                        key={sc.shotLabel}
                        className="rounded-[12px] border px-3 py-2 text-xs"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <span
                          className="font-bold"
                          style={{ color: 'var(--fg)' }}
                        >
                          {i + 1}. {sc.shotLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    const chosen = previewTemplate;
                    setPreviewId(null);
                    onUseTemplate(chosen);
                  }}
                  className="zh-btn-primary flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-bold"
                >
                  <Scissors className="h-4 w-4" aria-hidden="true" />
                  用这套风格，立即剪同款
                </button>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(previewTemplate.id)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition hover:bg-black/5"
                      style={{
                        borderColor: bookmarks.includes(previewTemplate.id)
                          ? 'var(--accent)'
                          : 'var(--border)',
                        color: bookmarks.includes(previewTemplate.id)
                          ? 'var(--accent)'
                          : 'var(--fg-muted)',
                      }}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${bookmarks.includes(previewTemplate.id) ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                      {bookmarks.includes(previewTemplate.id) ? '已收藏' : '收藏风格'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShare(previewTemplate)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition hover:bg-black/5"
                      style={{
                        borderColor: 'var(--border)',
                        color: 'var(--fg-muted)',
                      }}
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      分享视频
                    </button>
                  </div>

                  {filteredTemplates.length > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="上一个样片"
                        onClick={() => {
                          const idx = filteredTemplates.findIndex(
                            (t) => t.id === previewTemplate.id,
                          );
                          setPreviewId(
                            filteredTemplates[
                              (idx - 1 + filteredTemplates.length) %
                                filteredTemplates.length
                            ].id,
                          );
                        }}
                        className="flex h-9 w-9 items-center justify-center rounded-full border transition hover:bg-black/5"
                        style={{
                          borderColor: 'var(--border)',
                          color: 'var(--fg-muted)',
                        }}
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="下一个样片"
                        onClick={() => {
                          const idx = filteredTemplates.findIndex(
                            (t) => t.id === previewTemplate.id,
                          );
                          setPreviewId(
                            filteredTemplates[
                              (idx + 1) % filteredTemplates.length
                            ].id,
                          );
                        }}
                        className="flex h-9 w-9 items-center justify-center rounded-full border transition hover:bg-black/5"
                        style={{
                          borderColor: 'var(--border)',
                          color: 'var(--fg-muted)',
                        }}
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
