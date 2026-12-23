import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  RefreshCw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
  Wand2,
  X,
} from 'lucide-react';
import { VIRAL_TEMPLATES } from '../data/templates';
import { renderCoverPoster } from '../lib/videoRenderer';
import type {
  CaptionStyleKey,
  GeneratedWork,
  MediaAsset,
  StoreProfile,
  VideoTemplate,
  VoiceToneKey,
} from '../types';
import { VideoStagePlayer, type VideoStageHandle } from './VideoStagePlayer';

interface StudioViewProps {
  activeStore: StoreProfile;
  initialTemplate: VideoTemplate;
  assets: MediaAsset[];
  preselectedAssetIds: string[];
  onUploadFiles: (files: FileList | File[]) => Promise<MediaAsset[]>;
  onSaveWork: (work: GeneratedWork) => void;
  onOpenStoreModal: () => void;
  onToast: (type: 'success' | 'info' | 'error', message: string) => void;
}

const CAPTION_OPTIONS: { key: CaptionStyleKey; label: string }[] = [
  { key: 'viral', label: '爆款描边大字' },
  { key: 'promo', label: '红底团购醒目' },
  { key: 'editorial', label: '电影极简竖线' },
];

const VOICE_OPTIONS: { key: VoiceToneKey; label: string }[] = [
  { key: 'lively', label: '热情种草' },
  { key: 'humor', label: '反转搞笑' },
  { key: 'calm', label: '沉稳真诚' },
];

export function StudioView({
  activeStore,
  initialTemplate,
  assets,
  preselectedAssetIds,
  onUploadFiles,
  onSaveWork,
  onOpenStoreModal,
  onToast,
}: StudioViewProps) {
  const [template, setTemplate] = useState<VideoTemplate>(initialTemplate);
  const [videoTitle, setVideoTitle] = useState(initialTemplate.title);
  const [offerText, setOfferText] = useState(
    activeStore.signatureOffer || initialTemplate.defaultOffer,
  );
  const [subtitles, setSubtitles] = useState<string[]>(
    initialTemplate.scenes.map((s) => s.subtitle),
  );
  const [captionStyle, setCaptionStyle] = useState<CaptionStyleKey>('viral');
  const [voiceTone, setVoiceTone] = useState<VoiceToneKey>(
    initialTemplate.voiceTone,
  );
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [slotAssetIds, setSlotAssetIds] = useState<(string | null)[]>([
    null,
    null,
    null,
    null,
  ]);
  const [pickingSlot, setPickingSlot] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [hookVariantIdx, setHookVariantIdx] = useState(0);

  const [isGenerating, setIsGenerating] = useState(false);
  const [genProgressText, setGenProgressText] = useState('');
  const [isGenerated, setIsGenerated] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const stageRef = useRef<VideoStageHandle | null>(null);
  const batchFileInputRef = useRef<HTMLInputElement | null>(null);
  const slotFileInputRef = useRef<HTMLInputElement | null>(null);
  const activeUploadSlotRef = useRef<number>(0);
  const exportAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setTemplate(initialTemplate);
    setVideoTitle(initialTemplate.title);
    setOfferText(activeStore.signatureOffer || initialTemplate.defaultOffer);
    setSubtitles(initialTemplate.scenes.map((s) => s.subtitle));
    setVoiceTone(initialTemplate.voiceTone);
    setIsGenerated(false);
  }, [initialTemplate, activeStore.signatureOffer]);

  useEffect(() => {
    if (preselectedAssetIds.length > 0) {
      const next: (string | null)[] = [null, null, null, null];
      preselectedAssetIds.slice(0, 4).forEach((id, i) => {
        next[i] = id;
      });
      setSlotAssetIds(next);
      setIsGenerated(false);
    }
  }, [preselectedAssetIds]);

  const imageAssets = useMemo(
    () => assets.filter((a) => a.kind === 'image'),
    [assets],
  );

  const slotImageUrls = useMemo(
    () =>
      slotAssetIds.map((id) => {
        if (!id) return null;
        return assets.find((a) => a.id === id)?.objectUrl || null;
      }),
    [slotAssetIds, assets],
  );

  const filledSlotCount = slotImageUrls.filter(Boolean).length;

  const handleSelectTemplate = (tpl: VideoTemplate) => {
    setTemplate(tpl);
    setVideoTitle(tpl.title);
    setOfferText(activeStore.signatureOffer || tpl.defaultOffer);
    setSubtitles(tpl.scenes.map((s) => s.subtitle));
    setVoiceTone(tpl.voiceTone);
    setIsGenerated(false);
  };

  const handleAiRewrite = () => {
    const storeName =
      activeStore.name === '默认门店' ? '我们家宝藏好店' : activeStore.name;
    const poi = activeStore.poiAddress || '同城附近';
    const offer =
      offerText.trim() || activeStore.signatureOffer || template.defaultOffer;

    const presets = [
      {
        title: `${poi}藏不住了！${storeName}太火了`,
        lines: [
          `${poi}竟然藏着这么实在的${storeName}？`,
          `进店必看招牌，实拍品质一眼就放心`,
          `${offer}，老客户都在反复回购`,
          `点左下角直接了解或预约，好福利别错过`,
        ],
      },
      {
        title: `老板亲自放福利：${storeName}实在不套路`,
        lines: [
          `别再花冤枉钱了，直接认准${poi}的${storeName}`,
          `用料实在看得见，细节全都经得起检验`,
          `限时专享：${offer}`,
          `赶紧点左下角抢先锁定，过期随时自动退`,
        ],
      },
      {
        title: `本地人私藏的${storeName}，去一次就爱上`,
        lines: [
          `很多人问${poi}哪家最靠谱？就是这家${storeName}`,
          `环境氛围和出品全在线，随手一拍都高级`,
          `新老客同享：${offer}`,
          `点下方定位直接导航过来，提前囤更划算`,
        ],
      },
    ];

    const chosen = presets[hookVariantIdx % presets.length];
    setHookVariantIdx((i) => i + 1);
    setVideoTitle(chosen.title);
    setSubtitles(chosen.lines);
    setIsGenerated(false);
    onToast('success', '已按你的门店写好一套爆款台词，左侧预览已同步');
  };

  const handleBatchUpload = async (files: FileList | File[] | null) => {
    setUploadError('');
    if (!files || files.length === 0) return;
    const validImages = Array.from(files).filter((f) =>
      f.type.startsWith('image/'),
    );
    if (validImages.length === 0) {
      setUploadError('仅支持常见图片（JPG、PNG、WebP），请重新选择实拍图');
      return;
    }

    const saved = await onUploadFiles(validImages);
    if (saved.length > 0) {
      setSlotAssetIds((prev) => {
        const next = [...prev];
        let saveIdx = 0;
        for (let i = 0; i < 4 && saveIdx < saved.length; i++) {
          if (!next[i]) {
            next[i] = saved[saveIdx].id;
            saveIdx++;
          }
        }
        for (let i = 0; i < 4 && saveIdx < saved.length; i++) {
          next[i] = saved[saveIdx].id;
          saveIdx++;
        }
        return next;
      });
      setIsGenerated(false);
    }
  };

  const handleSingleSlotUpload = async (files: FileList | null) => {
    setUploadError('');
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      setUploadError('这个镜头只支持放图片（JPG、PNG、WebP），换一张试试');
      return;
    }
    const saved = await onUploadFiles([file]);
    if (saved[0]) {
      const targetSlot = activeUploadSlotRef.current;
      setSlotAssetIds((prev) => {
        const next = [...prev];
        next[targetSlot] = saved[0].id;
        return next;
      });
      stageRef.current?.jumpToScene(targetSlot);
      setIsGenerated(false);
    }
  };

  const handleGenerate = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    setIsGenerated(false);

    const stages = [
      '正在套用你选中的爆款风格节奏…',
      '正在智能适配 9:16 竖屏画面与大字字幕…',
      '正在保存成片记录，马上就好…',
    ];
    for (const txt of stages) {
      setGenProgressText(txt);
      await new Promise((r) => setTimeout(r, 360));
    }

    const work: GeneratedWork = {
      id: `work_${Date.now()}`,
      storeId: activeStore.id,
      storeName: activeStore.name,
      templateId: template.id,
      templateTitle: template.title,
      title: videoTitle.trim() || template.title,
      offerText: offerText.trim() || template.defaultOffer,
      subtitleLines: subtitles,
      poiAddress: activeStore.poiAddress,
      captionStyle,
      accentColor: template.scenes[0].accentColor,
      slotAssetIds,
      hashtags: template.hashtags,
      createdAt: Date.now(),
      durationSec: template.durationSec,
    };

    onSaveWork(work);
    stageRef.current?.restart();
    setIsGenerating(false);
    setIsGenerated(true);
    onToast('success', '同款大片已做好！现在可以直接下载视频发抖音/视频号');
  };

  const handleExportVideo = async () => {
    if (!stageRef.current || isExporting) return;
    const ctrl = new AbortController();
    exportAbortRef.current = ctrl;
    setIsExporting(true);
    setExportPct(5);

    try {
      await stageRef.current.exportVideo(
        videoTitle.trim() || template.title,
        (pct) => setExportPct(pct),
        ctrl.signal,
      );
      onToast('success', '高清竖屏视频已保存到电脑，可直接上传抖音或视频号');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '导出失败，请重试';
      if (msg === '已取消导出') {
        onToast('info', '已取消视频导出');
      } else {
        onToast('error', msg);
      }
    } finally {
      setIsExporting(false);
      setExportPct(0);
      exportAbortRef.current = null;
    }
  };

  const handleDownloadCover = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1200;

    const firstUrl = slotImageUrls.find(Boolean) || template.coverImage;
    const photo = await new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = firstUrl;
    });

    renderCoverPoster({
      canvas,
      title: videoTitle.trim() || template.title,
      offerText: offerText.trim() || template.defaultOffer,
      storeName: activeStore.name,
      bgColors: [
        template.scenes[0].bgGradient[0],
        template.scenes[0].bgGradient[1],
      ],
      accent: template.scenes[0].accentColor,
      photo,
    });

    const a = document.createElement('a');
    a.download = `${(videoTitle.trim() || '帧火封面').replace(/[\\/:*?"<>|]/g, '_')}_封面.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
    onToast('success', '3:4 吸睛封面图已保存到电脑');
  };

  const publishCaption = useMemo(() => {
    const store =
      activeStore.name === '默认门店' ? '' : `【${activeStore.name}】`;
    const poi = activeStore.poiAddress ? `地址：${activeStore.poiAddress}\n` : '';
    return `${store}${videoTitle.trim() || template.title}\n${offerText.trim() || template.defaultOffer}\n${poi}${template.hashtags.join(' ')}`;
  }, [activeStore.name, activeStore.poiAddress, videoTitle, offerText, template]);

  const handleCopyPublishCaption = async () => {
    try {
      await navigator.clipboard.writeText(publishCaption);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 1800);
      onToast('success', '发布标题与话题已复制，发视频时直接粘贴');
    } catch {
      onToast('error', '复制失败，请手动选中复制');
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1260px] px-5 pt-6 pb-24 md:px-8 md:pb-12">
      {/* Clean Page Title */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight md:text-[26px]"
            style={{ color: 'var(--fg)' }}
          >
            AI 一键智剪
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--fg-muted)' }}>
            左边实时看成片，右边只需挑风格、填一句卖点、拖进照片，点一下直接出大片
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenStoreModal}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border bg-white px-3.5 text-xs font-semibold transition hover:bg-black/5"
          style={{ borderColor: 'var(--border)', color: 'var(--fg-muted)' }}
        >
          当前门店：
          <span className="font-bold" style={{ color: 'var(--fg)' }}>
            {activeStore.name}
          </span>
          （点击修改）
        </button>
      </div>

      {/* True One-Screen Split Studio: Left Big Cinema Monitor, Right Ultra-Simple 3 Blocks */}
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT: Big Unmistakable Live 9:16 Cinema Preview (Sticky on Desktop) */}
        <aside
          aria-label="左侧实时成片大屏监看"
          className="flex flex-col items-center lg:sticky lg:top-6 lg:col-span-5"
        >
          <VideoStagePlayer
            ref={stageRef}
            template={template}
            title={videoTitle}
            offerText={offerText}
            storeName={activeStore.name}
            poiAddress={activeStore.poiAddress}
            subtitles={subtitles}
            captionStyle={captionStyle}
            voiceTone={voiceTone}
            slotImageUrls={slotImageUrls}
            maxWidthClass="max-w-[320px]"
          />
          <p
            className="mt-2 text-center text-xs"
            style={{ color: 'var(--fg-subtle)' }}
          >
            所见即所得 · 右侧每改一次，这里立刻变成最终成片效果
          </p>
        </aside>

        {/* RIGHT: Ultra-Foolproof 3-Block Creation Panel */}
        <div className="min-w-0 space-y-3.5 lg:col-span-7">
          {/* BLOCK 1: Visual Style Picker (All 6 Styles Visible at Once, Zero Clipping!) */}
          <section
            aria-label="第一步：看图挑你想要的风格"
            className="zh-card rounded-[20px] p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold text-white"
                  style={{ background: 'var(--flame-gradient)' }}
                >
                  1
                </span>
                <h2 className="text-sm font-extrabold" style={{ color: 'var(--fg)' }}>
                  挑你想要的视频风格
                </h2>
              </div>
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }}
              >
                {template.category}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {VIRAL_TEMPLATES.map((tpl) => {
                const active = tpl.id === template.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl)}
                    aria-pressed={active}
                    className="group relative flex flex-col overflow-hidden rounded-[12px] border-2 text-left transition"
                    style={{
                      borderColor: active ? 'var(--accent)' : 'transparent',
                      backgroundColor: '#141110',
                    }}
                  >
                    <div className="relative aspect-[9/11] w-full overflow-hidden">
                      <img
                        src={tpl.coverImage}
                        alt={tpl.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(180deg, transparent 35%, rgba(12,9,8,0.88) 100%)',
                        }}
                      />
                      {active && (
                        <span
                          className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full text-white"
                          style={{ background: 'var(--flame-gradient)' }}
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                        </span>
                      )}
                      <div className="absolute right-1.5 bottom-1.5 left-1.5">
                        <p className="truncate text-[11px] font-extrabold text-white">
                          {tpl.scenarioTag}
                        </p>
                        <p className="truncate text-[10px] text-white/75">
                          {tpl.industry}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* BLOCK 2: One Simple Sentence + 1-Click AI Rewrite */}
          <section
            aria-label="第二步：说一句你的招牌卖点"
            className="zh-card rounded-[20px] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold text-white"
                  style={{ background: 'var(--flame-gradient)' }}
                >
                  2
                </span>
                <h2 className="text-base font-extrabold" style={{ color: 'var(--fg)' }}>
                  写一句你的招牌卖点
                </h2>
              </div>
              <button
                type="button"
                onClick={handleAiRewrite}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }}
              >
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                AI 帮我写爆款台词
              </button>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="studio-title-input"
                  className="mb-1 block text-xs font-semibold"
                  style={{ color: 'var(--fg-muted)' }}
                >
                  视频大标题
                </label>
                <input
                  id="studio-title-input"
                  type="text"
                  value={videoTitle}
                  onChange={(e) => {
                    setVideoTitle(e.target.value);
                    setIsGenerated(false);
                  }}
                  placeholder="例如：老城炭锅羊蝎子双人餐"
                  className="h-11 w-full rounded-[12px] border px-3.5 text-sm font-medium"
                  style={{
                    backgroundColor: 'var(--surface-subtle)',
                    borderColor: 'var(--border)',
                    color: 'var(--fg)',
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="studio-offer-input"
                  className="mb-1 block text-xs font-semibold"
                  style={{ color: 'var(--fg-muted)' }}
                >
                  想推的优惠 / 核心卖点
                </label>
                <input
                  id="studio-offer-input"
                  type="text"
                  value={offerText}
                  onChange={(e) => {
                    setOfferText(e.target.value);
                    setIsGenerated(false);
                  }}
                  placeholder="例如：88 元双人餐，到店核销"
                  className="h-11 w-full rounded-[12px] border px-3.5 text-sm font-medium"
                  style={{
                    backgroundColor: 'var(--surface-subtle)',
                    borderColor: 'var(--border)',
                    color: 'var(--fg)',
                  }}
                />
              </div>
            </div>

            {/* Quiet Progressive Disclosure for Optional Tweaks (Hidden by Default for Beginners) */}
            <div className="mt-3.5">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                aria-expanded={showAdvanced}
                className="inline-flex items-center gap-1.5 text-xs font-semibold transition hover:opacity-80"
                style={{ color: 'var(--fg-muted)' }}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                想自己微调字幕样式或 4 句台词？（不改直接用就行）
                {showAdvanced ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>

              {showAdvanced && (
                <div
                  className="mt-3 space-y-3.5 rounded-[16px] border p-4"
                  style={{
                    backgroundColor: 'var(--surface-subtle)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-xs font-semibold"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      字幕样式：
                    </span>
                    {CAPTION_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setCaptionStyle(opt.key)}
                        className="rounded-full border px-3 py-1 text-xs font-bold transition"
                        style={{
                          backgroundColor:
                            captionStyle === opt.key ? 'var(--fg)' : '#FFFFFF',
                          borderColor:
                            captionStyle === opt.key
                              ? 'var(--fg)'
                              : 'var(--border)',
                          color:
                            captionStyle === opt.key
                              ? '#FFFFFF'
                              : 'var(--fg-muted)',
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-xs font-semibold"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      口播语气：
                    </span>
                    {VOICE_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setVoiceTone(opt.key)}
                        className="rounded-full border px-3 py-1 text-xs font-bold transition"
                        style={{
                          backgroundColor:
                            voiceTone === opt.key ? 'var(--fg)' : '#FFFFFF',
                          borderColor:
                            voiceTone === opt.key ? 'var(--fg)' : 'var(--border)',
                          color:
                            voiceTone === opt.key
                              ? '#FFFFFF'
                              : 'var(--fg-muted)',
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    {subtitles.map((line, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <label
                          htmlFor={`adv-sub-${idx}`}
                          className="w-16 shrink-0 text-xs font-bold"
                          style={{ color: 'var(--fg-muted)' }}
                        >
                          {template.scenes[idx]?.shotLabel || `第 ${idx + 1} 镜`}
                        </label>
                        <input
                          id={`adv-sub-${idx}`}
                          type="text"
                          value={line}
                          onFocus={() => stageRef.current?.jumpToScene(idx)}
                          onChange={(e) => {
                            const next = [...subtitles];
                            next[idx] = e.target.value;
                            setSubtitles(next);
                            setIsGenerated(false);
                          }}
                          className="h-9 flex-1 rounded-[10px] border bg-white px-3 text-xs"
                          style={{
                            borderColor: 'var(--border)',
                            color: 'var(--fg)',
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* BLOCK 3: Foolproof Photo Strip (Drag & Drop or Click, Completely Optional) */}
          <section
            aria-label="第三步：换上你的店里或产品照片"
            className="zh-card rounded-[20px] p-4"
          >
            <input
              ref={batchFileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                handleBatchUpload(e.target.files);
                e.target.value = '';
              }}
            />
            <input
              ref={slotFileInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                handleSingleSlotUpload(e.target.files);
                e.target.value = '';
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold text-white"
                  style={{ background: 'var(--flame-gradient)' }}
                >
                  3
                </span>
                <div>
                  <h2 className="text-base font-extrabold" style={{ color: 'var(--fg)' }}>
                    放入你的实拍照片（选填，拖进来自动铺满）
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => batchFileInputRef.current?.click()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border bg-white px-3.5 text-xs font-bold transition hover:bg-black/5"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--fg)' }}
              >
                <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                批量上传照片
              </button>
            </div>

            {/* Drag-enabled 4-Slot Filmstrip */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleBatchUpload(e.dataTransfer.files);
              }}
              className="mt-3.5 grid grid-cols-2 gap-2.5 rounded-[16px] border-2 border-dashed p-2.5 transition sm:grid-cols-4"
              style={{
                backgroundColor: isDragging
                  ? 'var(--accent-soft)'
                  : 'var(--surface-subtle)',
                borderColor: isDragging ? 'var(--accent)' : 'var(--border)',
              }}
            >
              {template.scenes.map((scene, idx) => {
                const imgUrl = slotImageUrls[idx];
                return (
                  <div
                    key={scene.shotLabel}
                    className="relative flex flex-col overflow-hidden rounded-[12px] border bg-white"
                    style={{
                      borderColor: imgUrl ? 'var(--accent)' : 'var(--border)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        activeUploadSlotRef.current = idx;
                        slotFileInputRef.current?.click();
                      }}
                      className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-black/5 transition hover:opacity-90"
                      aria-label={`上传 ${scene.shotLabel} 照片`}
                    >
                      {imgUrl ? (
                        <img
                          src={imgUrl}
                          alt={scene.shotLabel}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-center">
                          <ImagePlus
                            className="h-5 w-5"
                            style={{ color: 'var(--fg-subtle)' }}
                            aria-hidden="true"
                          />
                          <span
                            className="text-[10px] font-semibold"
                            style={{ color: 'var(--fg-subtle)' }}
                          >
                            点此放图
                          </span>
                        </div>
                      )}
                    </button>

                    {imgUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setSlotAssetIds((prev) => {
                            const next = [...prev];
                            next[idx] = null;
                            return next;
                          });
                          setIsGenerated(false);
                        }}
                        aria-label={`移除 ${scene.shotLabel} 照片`}
                        className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}

                    <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                      <span
                        className="truncate text-[11px] font-bold"
                        style={{ color: 'var(--fg)' }}
                      >
                        {scene.shotLabel}
                      </span>
                      {imageAssets.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPickingSlot(pickingSlot === idx ? null : idx)
                          }
                          className="shrink-0 text-[10px] font-bold"
                          style={{ color: 'var(--accent)' }}
                        >
                          素材库
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {uploadError && (
              <p
                role="alert"
                className="mt-2 text-xs font-semibold"
                style={{ color: 'var(--danger)' }}
              >
                {uploadError}
              </p>
            )}

            {pickingSlot !== null && imageAssets.length > 0 && (
              <div
                className="mt-3 rounded-[14px] border p-3"
                style={{
                  backgroundColor: 'var(--surface-subtle)',
                  borderColor: 'var(--border)',
                }}
              >
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-bold" style={{ color: 'var(--fg)' }}>
                    为「{template.scenes[pickingSlot]?.shotLabel}」挑选已有照片
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickingSlot(null)}
                    style={{ color: 'var(--fg-muted)' }}
                  >
                    收起
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
                  {imageAssets.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        setSlotAssetIds((prev) => {
                          const next = [...prev];
                          next[pickingSlot] = a.id;
                          return next;
                        });
                        setPickingSlot(null);
                        stageRef.current?.jumpToScene(pickingSlot);
                        setIsGenerated(false);
                      }}
                      className="aspect-square overflow-hidden rounded-[10px] border"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <img
                        src={a.objectUrl}
                        alt={a.name}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <p className="mt-2 text-xs" style={{ color: 'var(--fg-subtle)' }}>
              {filledSlotCount > 0
                ? `已放入 ${filledSlotCount} 张门店实拍图，其余镜头将自动延续所选高清大片风格`
                : '手头暂时没照片也没关系，可直接用所选电影风格一键生成并导出'}
            </p>
          </section>

          {/* BOTTOM ACTION: Single Dominant Flame CTA -> Instant Publish Kit */}
          <section
            aria-label="生成与导出成片"
            className="zh-card rounded-[20px] p-4"
          >
            {!isGenerated ? (
              <button
                type="button"
                disabled={isGenerating}
                onClick={handleGenerate}
                className="zh-btn-primary flex min-h-13 w-full items-center justify-center gap-2 rounded-full px-6 text-base font-extrabold"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    {genProgressText || '正在生成同款大片…'}
                  </>
                ) : (
                  <>
                    <Scissors className="h-5 w-5" aria-hidden="true" />
                    一键生成我的同款大片
                  </>
                )}
              </button>
            ) : (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-sm font-extrabold"
                    style={{ color: 'var(--success)' }}
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    成片已生成并存入「我的」，现在可直接保存发帖
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsGenerated(false)}
                    className="inline-flex items-center gap-1 text-xs font-semibold"
                    style={{ color: 'var(--fg-muted)' }}
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    重新调整
                  </button>
                </div>

                {isExporting ? (
                  <div
                    className="rounded-[16px] border p-4"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent)',
                    }}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span style={{ color: 'var(--fg)' }}>
                        正在打包 9:16 高清竖屏成片…
                      </span>
                      <span
                        className="tabular-nums"
                        style={{ color: 'var(--accent)' }}
                      >
                        {exportPct}%
                      </span>
                    </div>
                    <div
                      className="mt-2 h-2 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: 'rgba(255,61,26,0.16)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-150"
                        style={{
                          width: `${exportPct}%`,
                          background: 'var(--flame-gradient)',
                        }}
                      />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <span
                        className="text-[11px]"
                        style={{ color: 'var(--fg-muted)' }}
                      >
                        约 6 秒完成，结束后自动保存到电脑
                      </span>
                      <button
                        type="button"
                        onClick={() => exportAbortRef.current?.abort()}
                        className="rounded-full border bg-white px-3 py-1 text-xs font-semibold"
                        style={{
                          borderColor: 'var(--border)',
                          color: 'var(--fg-muted)',
                        }}
                      >
                        取消导出
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleExportVideo}
                    className="zh-btn-primary flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-extrabold"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    下载高清竖屏视频（直接发抖音 / 视频号）
                  </button>
                )}

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleDownloadCover}
                    className="flex min-h-11 items-center justify-center gap-2 rounded-full border bg-white px-4 text-xs font-bold transition hover:bg-black/5"
                    style={{
                      borderColor: 'var(--border-strong)',
                      color: 'var(--fg)',
                    }}
                  >
                    <ImageIcon className="h-4 w-4" aria-hidden="true" />
                    下载 3:4 吸睛封面图
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyPublishCaption}
                    className="flex min-h-11 items-center justify-center gap-2 rounded-full border bg-white px-4 text-xs font-bold transition hover:bg-black/5"
                    style={{
                      borderColor: 'var(--border-strong)',
                      color: 'var(--fg)',
                    }}
                  >
                    {copiedCaption ? (
                      <Check
                        className="h-4 w-4"
                        style={{ color: 'var(--success)' }}
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    )}
                    {copiedCaption ? '已复制发帖文案' : '复制发帖标题与话题'}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
