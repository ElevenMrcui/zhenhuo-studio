import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  RefreshCw,
  Scissors,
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

const CAPTION_OPTIONS: { key: CaptionStyleKey; label: string; desc: string }[] = [
  { key: 'viral', label: '爆款大字', desc: '高对比描边，划屏一眼看清' },
  { key: 'promo', label: '团购醒目', desc: '暖色底块，突出优惠与价格' },
  { key: 'editorial', label: '极简电影', desc: '左侧竖线，适合咖啡与美业' },
];

const VOICE_OPTIONS: { key: VoiceToneKey; label: string }[] = [
  { key: 'lively', label: '热情种草' },
  { key: 'humor', label: '反转搞笑' },
  { key: 'calm', label: '温柔治愈' },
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
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [template, setTemplate] = useState<VideoTemplate>(initialTemplate);
  const [videoTitle, setVideoTitle] = useState(initialTemplate.title);
  const [offerText, setOfferText] = useState(
    activeStore.signatureOffer || initialTemplate.defaultOffer,
  );
  const [subtitles, setSubtitles] = useState<string[]>(
    initialTemplate.scenes.map((s) => s.subtitle),
  );
  const [showSubtitleEditor, setShowSubtitleEditor] = useState(false);
  const [captionStyle, setCaptionStyle] = useState<CaptionStyleKey>('viral');
  const [voiceTone, setVoiceTone] = useState<VoiceToneKey>(
    initialTemplate.voiceTone,
  );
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

  // Generation & Export states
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

  // Sync when user chooses a template from Discover
  useEffect(() => {
    setTemplate(initialTemplate);
    setVideoTitle(initialTemplate.title);
    setOfferText(activeStore.signatureOffer || initialTemplate.defaultOffer);
    setSubtitles(initialTemplate.scenes.map((s) => s.subtitle));
    setVoiceTone(initialTemplate.voiceTone);
    setStep(1);
    setIsGenerated(false);
  }, [initialTemplate, activeStore.signatureOffer]);

  // Sync preselected assets coming from Hub
  useEffect(() => {
    if (preselectedAssetIds.length > 0) {
      const next: (string | null)[] = [null, null, null, null];
      preselectedAssetIds.slice(0, 4).forEach((id, i) => {
        next[i] = id;
      });
      setSlotAssetIds(next);
      setStep(2);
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

  const handleCycleViralHook = () => {
    const storeName =
      activeStore.name === '默认门店' ? '这家宝藏小店' : activeStore.name;
    const poi = activeStore.poiAddress || '周边三公里';
    const offer = offerText.trim() || activeStore.signatureOffer || template.defaultOffer;

    const presets = [
      {
        title: `${poi}藏不住了！${storeName}太火了`,
        lines: [
          `${poi}竟然藏着这么实在的${storeName}？`,
          `进店必点招牌，实拍分量一眼看得到`,
          `${offer}，老顾客一周能来三次`,
          `点左下角定位直接冲，好福利先囤着`,
        ],
      },
      {
        title: `老板疯了？${storeName}直接放价`,
        lines: [
          `路过${poi}被长队吓一跳，原来都在抢这家`,
          `现点现做不套路，热乎上桌香气直冲天灵盖`,
          `现在到店就享：${offer}`,
          `同城邻居赶紧左下角团一张，过期自动退`,
        ],
      },
      {
        title: `本地人私藏的${storeName}，盲点不踩雷`,
        lines: [
          `还在纠结周末去哪？直接锁死${poi}这家店`,
          `环境舒服品质稳，随便拍一张都很出片`,
          `新老客人同享：${offer}`,
          `点开定位直接导航过来，提前囤更划算`,
        ],
      },
    ];

    const chosen = presets[hookVariantIdx % presets.length];
    setHookVariantIdx((i) => i + 1);
    setVideoTitle(chosen.title);
    setSubtitles(chosen.lines);
    setIsGenerated(false);
    onToast('success', '已换好一套门店爆款台词，右侧画面已同步更新');
  };

  const handleBatchUpload = async (files: FileList | File[] | null) => {
    setUploadError('');
    if (!files || files.length === 0) return;
    const fileArr = Array.from(files);
    const validImages = fileArr.filter((f) => f.type.startsWith('image/'));
    if (validImages.length === 0) {
      setUploadError('仅支持常见图片格式（JPG、PNG、WebP），请重新选择店里实拍图');
      return;
    }

    const saved = await onUploadFiles(validImages);
    if (saved.length > 0) {
      setSlotAssetIds((prev) => {
        const next = [...prev];
        let saveIdx = 0;
        // First fill empty slots in order
        for (let i = 0; i < 4 && saveIdx < saved.length; i++) {
          if (!next[i]) {
            next[i] = saved[saveIdx].id;
            saveIdx++;
          }
        }
        // If all slots were already filled, replace from start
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
      setUploadError('这个镜头只支持放图片（JPG、PNG、WebP），换一张试试吧');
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

  const assignLibraryAssetToSlot = (slotIdx: number, assetId: string) => {
    setSlotAssetIds((prev) => {
      const next = [...prev];
      next[slotIdx] = assetId;
      return next;
    });
    setPickingSlot(null);
    stageRef.current?.jumpToScene(slotIdx);
    setIsGenerated(false);
  };

  const clearSlot = (slotIdx: number) => {
    setSlotAssetIds((prev) => {
      const next = [...prev];
      next[slotIdx] = null;
      return next;
    });
    setIsGenerated(false);
  };

  const handleGenerate = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    setIsGenerated(false);

    const stages = [
      '第 1/3 步：正在按 9:16 竖屏智能排布门店画面…',
      '第 2/3 步：正在套用爆款节奏与动态高对比字幕…',
      '第 3/3 步：正在写入门店定位与成片记录…',
    ];
    for (const txt of stages) {
      setGenProgressText(txt);
      await new Promise((r) => setTimeout(r, 380));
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
    onToast('success', '成片已做好！现在可以直接下载视频或复制发帖文案');
  };

  const handleExportVideo = async () => {
    if (!stageRef.current || isExporting) return;
    const ctrl = new AbortController();
    exportAbortRef.current = ctrl;
    setIsExporting(true);
    setExportPct(4);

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

    let firstPhoto: HTMLImageElement | null = null;
    const firstUrl = slotImageUrls.find(Boolean) || null;
    if (firstUrl) {
      firstPhoto = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = firstUrl;
      });
    }

    renderCoverPoster({
      canvas,
      title: videoTitle.trim() || template.title,
      offerText: offerText.trim() || template.defaultOffer,
      storeName: activeStore.name,
      bgColors: [template.scenes[0].bgGradient[0], template.scenes[0].bgGradient[1]],
      accent: template.scenes[0].accentColor,
      photo: firstPhoto,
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
      setTimeout(() => setCopiedCaption(false), 2000);
      onToast('success', '发布标题与话题已复制，发视频时直接粘贴即可');
    } catch {
      onToast('error', '复制失败，请手动选中复制');
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-24 md:px-8 md:pb-12">
      {/* Compact Studio Header + Step Indicator */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight"
            style={{ color: 'var(--fg)' }}
          >
            3 步做出门店爆款视频
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--fg-muted)' }}>
            按顺序走完这 3 步就行，右侧随时能看真实成片效果
          </p>
        </div>

        {/* 3-Step Visual Progress Stepper */}
        <ol
          className="flex items-center gap-2"
          aria-label="出片步骤进度"
        >
          {[
            { num: 1 as const, label: '写卖点' },
            { num: 2 as const, label: '放照片' },
            { num: 3 as const, label: '出成片' },
          ].map((item, idx) => {
            const isCurrent = step === item.num;
            const isDone = step > item.num || (item.num === 3 && isGenerated);
            return (
              <li key={item.num} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep(item.num)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-xs font-bold transition"
                  style={{
                    backgroundColor: isCurrent
                      ? 'var(--accent)'
                      : isDone
                        ? 'var(--surface-tint)'
                        : 'var(--surface)',
                    borderColor:
                      isCurrent || isDone ? 'var(--accent)' : 'var(--border)',
                    color: isCurrent
                      ? 'var(--accent-ink)'
                      : isDone
                        ? 'var(--accent)'
                        : 'var(--fg-muted)',
                  }}
                >
                  <span className="tabular-nums flex h-5 w-5 items-center justify-center rounded-full bg-black/10 text-[11px]">
                    {isDone && !isCurrent ? (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      item.num
                    )}
                  </span>
                  {item.label}
                </button>
                {idx < 2 && (
                  <span
                    className="hidden h-px w-4 sm:block"
                    style={{ backgroundColor: 'var(--border-strong)' }}
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {/* Main Split Workspace: Left Progressive 1->2->3 Rail, Right Sticky Live Monitor */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 space-y-4 lg:col-span-7">
          {/* STEP 1 CARD */}
          <section
            aria-label="第 1 步：选模板与卖点"
            className="zh-card rounded-[20px] p-5 md:p-6"
            style={{
              borderColor: step === 1 ? 'var(--border-strong)' : 'var(--border)',
            }}
          >
            {step !== 1 ? (
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: 'var(--success-soft)',
                      color: 'var(--success)',
                    }}
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p
                      className="text-xs font-semibold"
                      style={{ color: 'var(--fg-subtle)' }}
                    >
                      第 1 步 · 卖点已填好
                    </p>
                    <p
                      className="truncate text-sm font-bold"
                      style={{ color: 'var(--fg)' }}
                    >
                      {videoTitle} · {offerText}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="shrink-0 rounded-[10px] border px-3 py-1.5 text-xs font-semibold transition hover:bg-black/5"
                  style={{
                    borderColor: 'var(--border)',
                    color: 'var(--fg-muted)',
                  }}
                >
                  修改
                </button>
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p
                      className="text-xs font-bold"
                      style={{ color: 'var(--accent)' }}
                    >
                      第 1 步（共 3 步）
                    </p>
                    <h2
                      className="mt-0.5 text-lg font-extrabold"
                      style={{ color: 'var(--fg)' }}
                    >
                      确认模板，写一句最抓人的卖点
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleCycleViralHook}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] px-3.5 text-xs font-bold transition"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                    帮我换一句爆款词
                  </button>
                </div>

                {/* Compact Template Switcher Strip */}
                <div className="mt-4">
                  <span
                    className="mb-2 block text-xs font-semibold"
                    style={{ color: 'var(--fg-muted)' }}
                  >
                    套用模板
                  </span>
                  <div className="zh-no-scrollbar flex gap-2 overflow-x-auto px-0.5 py-1.5">
                    {VIRAL_TEMPLATES.map((tpl) => {
                      const active = tpl.id === template.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleSelectTemplate(tpl)}
                          className="min-h-10 shrink-0 rounded-[10px] border px-3 text-xs font-semibold transition"
                          style={{
                            backgroundColor: active
                              ? 'var(--surface-tint)'
                              : 'var(--surface)',
                            borderColor: active
                              ? 'var(--accent)'
                              : 'var(--border)',
                            color: active ? 'var(--accent)' : 'var(--fg-muted)',
                          }}
                        >
                          {tpl.title}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Two Simple Inputs */}
                <div className="mt-5 grid grid-cols-1 gap-4">
                  <div>
                    <label
                      htmlFor="studio-video-title"
                      className="mb-1.5 block text-sm font-semibold"
                      style={{ color: 'var(--fg)' }}
                    >
                      视频主标题
                    </label>
                    <input
                      id="studio-video-title"
                      type="text"
                      value={videoTitle}
                      onChange={(e) => {
                        setVideoTitle(e.target.value);
                        setIsGenerated(false);
                      }}
                      placeholder="例如：老城炭锅羊蝎子双人餐 88 元"
                      className="min-h-11 w-full rounded-[10px] border px-3.5 text-sm font-medium"
                      style={{
                        backgroundColor: 'var(--surface-subtle)',
                        borderColor: 'var(--border)',
                        color: 'var(--fg)',
                      }}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="studio-offer-text"
                      className="mb-1.5 block text-sm font-semibold"
                      style={{ color: 'var(--fg)' }}
                    >
                      招牌优惠或引流福利
                    </label>
                    <input
                      id="studio-offer-text"
                      type="text"
                      value={offerText}
                      onChange={(e) => {
                        setOfferText(e.target.value);
                        setIsGenerated(false);
                      }}
                      placeholder="例如：团购立减 50 元，到店直接核销"
                      className="min-h-11 w-full rounded-[10px] border px-3.5 text-sm font-medium"
                      style={{
                        backgroundColor: 'var(--surface-subtle)',
                        borderColor: 'var(--border)',
                        color: 'var(--fg)',
                      }}
                    />
                  </div>
                </div>

                {/* Caption Visual Style */}
                <div className="mt-5">
                  <span
                    className="mb-2 block text-sm font-semibold"
                    style={{ color: 'var(--fg)' }}
                  >
                    字幕样式
                  </span>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {CAPTION_OPTIONS.map((opt) => {
                      const active = captionStyle === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => {
                            setCaptionStyle(opt.key);
                            setIsGenerated(false);
                          }}
                          className="rounded-[12px] border p-3 text-left transition"
                          style={{
                            backgroundColor: active
                              ? 'var(--surface-tint)'
                              : 'var(--surface)',
                            borderColor: active
                              ? 'var(--accent)'
                              : 'var(--border)',
                          }}
                        >
                          <p
                            className="text-xs font-bold"
                            style={{
                              color: active ? 'var(--accent)' : 'var(--fg)',
                            }}
                          >
                            {opt.label}
                          </p>
                          <p
                            className="mt-0.5 text-[11px]"
                            style={{ color: 'var(--fg-muted)' }}
                          >
                            {opt.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Collapsible 4-Line Subtitle Tweak (Progressive Disclosure) */}
                <div
                  className="mt-5 rounded-[12px] border p-3.5"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <button
                    type="button"
                    onClick={() => setShowSubtitleEditor((v) => !v)}
                    aria-expanded={showSubtitleEditor}
                    className="flex w-full items-center justify-between text-xs font-semibold"
                    style={{ color: 'var(--fg-muted)' }}
                  >
                    <span>
                      想逐句修改 4 个镜头的字幕？（不改也能直接用）
                    </span>
                    {showSubtitleEditor ? (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  {showSubtitleEditor && (
                    <div className="mt-3 space-y-2.5">
                      {subtitles.map((line, idx) => (
                        <div key={idx} className="flex items-center gap-2.5">
                          <label
                            htmlFor={`subtitle-line-${idx}`}
                            className="tabular-nums w-12 shrink-0 text-xs font-bold"
                            style={{ color: 'var(--fg-subtle)' }}
                          >
                            镜头 {idx + 1}
                          </label>
                          <input
                            id={`subtitle-line-${idx}`}
                            type="text"
                            value={line}
                            onFocus={() => stageRef.current?.jumpToScene(idx)}
                            onChange={(e) => {
                              const next = [...subtitles];
                              next[idx] = e.target.value;
                              setSubtitles(next);
                              setIsGenerated(false);
                            }}
                            className="min-h-10 flex-1 rounded-[10px] border px-3 text-xs"
                            style={{
                              backgroundColor: 'var(--surface-subtle)',
                              borderColor: 'var(--border)',
                              color: 'var(--fg)',
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between gap-3">
                  {activeStore.name === '默认门店' ? (
                    <button
                      type="button"
                      onClick={onOpenStoreModal}
                      className="text-xs font-semibold underline-offset-4 hover:underline"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      填上我的真实店名与商圈定位
                    </button>
                  ) : (
                    <span
                      className="text-xs font-medium"
                      style={{ color: 'var(--fg-subtle)' }}
                    >
                      已自动带入「{activeStore.name}」
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="zh-btn-primary inline-flex min-h-11 items-center gap-2 rounded-[12px] px-5 text-sm font-bold"
                  >
                    下一步：放店里照片
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* STEP 2 CARD */}
          <section
            aria-label="第 2 步：放店里照片"
            className="zh-card rounded-[20px] p-5 md:p-6"
            style={{
              borderColor: step === 2 ? 'var(--border-strong)' : 'var(--border)',
            }}
          >
            {step !== 2 ? (
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="tabular-nums flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                    style={{
                      backgroundColor:
                        step > 2
                          ? 'var(--success-soft)'
                          : 'var(--surface-subtle)',
                      color:
                        step > 2 ? 'var(--success)' : 'var(--fg-subtle)',
                    }}
                  >
                    {step > 2 ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      '2'
                    )}
                  </span>
                  <div className="min-w-0">
                    <p
                      className="text-xs font-semibold"
                      style={{ color: 'var(--fg-subtle)' }}
                    >
                      第 2 步 · 门店实拍画面
                    </p>
                    <p
                      className="truncate text-sm font-bold"
                      style={{ color: 'var(--fg)' }}
                    >
                      {filledSlotCount > 0
                        ? `已放入 ${filledSlotCount} 张店里照片，系统已自动适配竖屏`
                        : '暂未放照片（也可先用模板默认画面预览生成）'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="shrink-0 rounded-[10px] border px-3 py-1.5 text-xs font-semibold transition hover:bg-black/5"
                  style={{
                    borderColor: 'var(--border)',
                    color: 'var(--fg-muted)',
                  }}
                >
                  {step > 2 ? '修改' : '打开'}
                </button>
              </div>
            ) : (
              <div>
                <p
                  className="text-xs font-bold"
                  style={{ color: 'var(--accent)' }}
                >
                  第 2 步（共 3 步）
                </p>
                <h2
                  className="mt-0.5 text-lg font-extrabold"
                  style={{ color: 'var(--fg)' }}
                >
                  拖入 1~4 张店里照片，自动铺满竖屏
                </h2>
                <p className="mt-1 text-xs" style={{ color: 'var(--fg-muted)' }}>
                  横屏拍的照片也不用裁剪，拖进来会自动居中放大并加上柔和推镜动效
                </p>

                {/* Big Forgiving Multi-File Drop Zone */}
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
                  className="mt-4 flex flex-col items-center justify-center rounded-[16px] border-2 border-dashed px-4 py-6 text-center transition"
                  style={{
                    backgroundColor: isDragging
                      ? 'var(--surface-tint)'
                      : 'var(--surface-subtle)',
                    borderColor: isDragging
                      ? 'var(--accent)'
                      : 'var(--border-strong)',
                  }}
                >
                  <UploadCloud
                    className="h-7 w-7"
                    style={{ color: 'var(--accent)' }}
                    aria-hidden="true"
                  />
                  <p
                    className="mt-2 text-sm font-bold"
                    style={{ color: 'var(--fg)' }}
                  >
                    把电脑里的菜品、门店照片拖到这里，一次可多选
                  </p>
                  <p
                    className="mt-1 text-xs"
                    style={{ color: 'var(--fg-muted)' }}
                  >
                    自动按顺序填入下方 4 个镜头，支持 JPG、PNG、WebP
                  </p>
                  <button
                    type="button"
                    onClick={() => batchFileInputRef.current?.click()}
                    className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-[10px] border bg-white px-4 text-xs font-bold transition hover:bg-black/5"
                    style={{
                      borderColor: 'var(--border-strong)',
                      color: 'var(--fg)',
                    }}
                  >
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    从电脑选择多张照片
                  </button>
                </div>

                {uploadError && (
                  <p
                    role="alert"
                    className="mt-2.5 text-xs font-semibold"
                    style={{ color: 'var(--danger)' }}
                  >
                    {uploadError}
                  </p>
                )}

                {/* 4 Visual Storyboard Slots */}
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {template.scenes.map((scene, idx) => {
                    const imgUrl = slotImageUrls[idx];
                    return (
                      <div
                        key={scene.shotLabel}
                        className="flex items-start gap-3 rounded-[14px] border p-3"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: imgUrl
                            ? 'var(--accent)'
                            : 'var(--border)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            activeUploadSlotRef.current = idx;
                            slotFileInputRef.current?.click();
                          }}
                          className="relative flex h-20 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border transition hover:opacity-90"
                          style={{
                            backgroundColor: 'var(--surface-subtle)',
                            borderColor: 'var(--border)',
                          }}
                          aria-label={`上传或替换 ${scene.shotLabel} 的照片`}
                        >
                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt={`${scene.shotLabel}已选门店实拍图`}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImagePlus
                              className="h-5 w-5"
                              style={{ color: 'var(--fg-subtle)' }}
                              aria-hidden="true"
                            />
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="text-xs font-bold"
                              style={{ color: 'var(--fg)' }}
                            >
                              {scene.shotLabel}
                            </span>
                            {imgUrl && (
                              <button
                                type="button"
                                onClick={() => clearSlot(idx)}
                                aria-label={`移除 ${scene.shotLabel} 的照片`}
                                className="rounded p-1 hover:bg-black/5"
                                style={{ color: 'var(--fg-subtle)' }}
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                          <p
                            className="mt-0.5 text-[11px] leading-snug"
                            style={{ color: 'var(--fg-muted)' }}
                          >
                            {scene.shotGuide}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                activeUploadSlotRef.current = idx;
                                slotFileInputRef.current?.click();
                              }}
                              className="rounded-[8px] border px-2 py-1 text-[11px] font-semibold transition hover:bg-black/5"
                              style={{
                                borderColor: 'var(--border)',
                                color: 'var(--fg)',
                              }}
                            >
                              {imgUrl ? '换一张' : '上传照片'}
                            </button>
                            {imageAssets.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPickingSlot(pickingSlot === idx ? null : idx)
                                }
                                className="rounded-[8px] px-2 py-1 text-[11px] font-semibold transition"
                                style={{
                                  backgroundColor: 'var(--surface-subtle)',
                                  color: 'var(--fg-muted)',
                                }}
                              >
                                从素材库选
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Inline Library Picker when clicked */}
                {pickingSlot !== null && imageAssets.length > 0 && (
                  <div
                    className="mt-3 rounded-[14px] border p-3.5"
                    style={{
                      backgroundColor: 'var(--surface-subtle)',
                      borderColor: 'var(--border)',
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span
                        className="text-xs font-bold"
                        style={{ color: 'var(--fg)' }}
                      >
                        为「镜头 {pickingSlot + 1}」挑选一张已有素材
                      </span>
                      <button
                        type="button"
                        onClick={() => setPickingSlot(null)}
                        className="text-xs font-semibold"
                        style={{ color: 'var(--fg-muted)' }}
                      >
                        收起
                      </button>
                    </div>
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                      {imageAssets.map((asset) => (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() =>
                            assignLibraryAssetToSlot(pickingSlot, asset.id)
                          }
                          className="group relative aspect-square overflow-hidden rounded-[10px] border transition hover:scale-[1.02]"
                          style={{ borderColor: 'var(--border)' }}
                        >
                          <img
                            src={asset.objectUrl}
                            alt={asset.name}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Simple Voice Tone Picker */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
                  <span
                    className="text-xs font-semibold"
                    style={{ color: 'var(--fg-muted)' }}
                  >
                    口播配音语气（可点右侧喇叭试听）
                  </span>
                  <div className="flex items-center gap-1.5">
                    {VOICE_OPTIONS.map((v) => {
                      const active = voiceTone === v.key;
                      return (
                        <button
                          key={v.key}
                          type="button"
                          onClick={() => setVoiceTone(v.key)}
                          className="min-h-9 rounded-full border px-3 text-xs font-semibold transition"
                          style={{
                            backgroundColor: active
                              ? 'var(--fg)'
                              : 'var(--surface)',
                            borderColor: active ? 'var(--fg)' : 'var(--border)',
                            color: active
                              ? 'var(--surface)'
                              : 'var(--fg-muted)',
                          }}
                        >
                          {v.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-[12px] border px-4 text-sm font-semibold transition hover:bg-black/5"
                    style={{
                      borderColor: 'var(--border)',
                      color: 'var(--fg-muted)',
                    }}
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    上一步
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="zh-btn-primary inline-flex min-h-11 items-center gap-2 rounded-[12px] px-5 text-sm font-bold"
                  >
                    {filledSlotCount > 0
                      ? '下一步：生成高清成片'
                      : '先用模板画面，去生成成片'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* STEP 3 CARD */}
          <section
            aria-label="第 3 步：一键生成与导出"
            className="zh-card rounded-[20px] p-5 md:p-6"
            style={{
              borderColor: step === 3 ? 'var(--border-strong)' : 'var(--border)',
            }}
          >
            {step !== 3 ? (
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span
                    className="tabular-nums flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--surface-subtle)',
                      color: 'var(--fg-subtle)',
                    }}
                  >
                    3
                  </span>
                  <div>
                    <p
                      className="text-xs font-semibold"
                      style={{ color: 'var(--fg-subtle)' }}
                    >
                      第 3 步 · 生成高清成片并导出
                    </p>
                    <p
                      className="text-sm font-bold"
                      style={{ color: 'var(--fg)' }}
                    >
                      导出竖屏视频、3:4 吸睛封面与发帖话题
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="shrink-0 rounded-[10px] border px-3 py-1.5 text-xs font-semibold transition hover:bg-black/5"
                  style={{
                    borderColor: 'var(--border)',
                    color: 'var(--fg-muted)',
                  }}
                >
                  直接去出片
                </button>
              </div>
            ) : (
              <div>
                <p
                  className="text-xs font-bold"
                  style={{ color: 'var(--accent)' }}
                >
                  第 3 步（最后一步）
                </p>
                <h2
                  className="mt-0.5 text-lg font-extrabold"
                  style={{ color: 'var(--fg)' }}
                >
                  {isGenerated ? '成片已就绪，挑你要保存的内容' : '检查无误，一键合成成片'}
                </h2>

                {/* Calm Readiness Summary */}
                <ul
                  className="mt-4 grid grid-cols-1 gap-2 rounded-[14px] p-3.5 text-xs sm:grid-cols-3"
                  style={{ backgroundColor: 'var(--surface-subtle)' }}
                >
                  <li className="flex items-center gap-2 font-medium" style={{ color: 'var(--fg)' }}>
                    <CheckCircle2
                      className="h-4 w-4 shrink-0"
                      style={{ color: 'var(--success)' }}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      门店：{activeStore.name}
                    </span>
                  </li>
                  <li className="flex items-center gap-2 font-medium" style={{ color: 'var(--fg)' }}>
                    <CheckCircle2
                      className="h-4 w-4 shrink-0"
                      style={{ color: 'var(--success)' }}
                      aria-hidden="true"
                    />
                    <span>
                      {filledSlotCount > 0
                        ? `已套入 ${filledSlotCount} 张实拍图`
                        : '使用模板专属视觉'}
                    </span>
                  </li>
                  <li className="flex items-center gap-2 font-medium" style={{ color: 'var(--fg)' }}>
                    <CheckCircle2
                      className="h-4 w-4 shrink-0"
                      style={{ color: 'var(--success)' }}
                      aria-hidden="true"
                    />
                    <span>9:16 竖屏 · {template.durationSec} 秒</span>
                  </li>
                </ul>

                {!isGenerated ? (
                  <div className="mt-5">
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={handleGenerate}
                      className="zh-btn-primary flex min-h-12 w-full items-center justify-center gap-2 rounded-[12px] px-5 text-sm font-bold"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          {genProgressText || '正在合成成片…'}
                        </>
                      ) : (
                        <>
                          <Scissors className="h-4 w-4" aria-hidden="true" />
                          一键合成门店爆款视频
                        </>
                      )}
                    </button>

                    <div className="mt-4 flex justify-start">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        disabled={isGenerating}
                        className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold"
                        style={{ color: 'var(--fg-muted)' }}
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        返回调整照片
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    {/* Primary Export Action with Live Progress + Cancel */}
                    {isExporting ? (
                      <div
                        className="rounded-[14px] border p-4"
                        style={{
                          backgroundColor: 'var(--surface-tint)',
                          borderColor: 'var(--accent)',
                        }}
                      >
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span style={{ color: 'var(--fg)' }}>
                            正在录制并打包高清竖屏视频…
                          </span>
                          <span
                            className="tabular-nums"
                            style={{ color: 'var(--accent)' }}
                          >
                            {exportPct}%
                          </span>
                        </div>
                        <div
                          className="mt-2.5 h-2 w-full overflow-hidden rounded-full"
                          style={{ backgroundColor: 'var(--border)' }}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-150"
                            style={{
                              width: `${exportPct}%`,
                              backgroundColor: 'var(--accent)',
                            }}
                          />
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <span
                            className="text-[11px]"
                            style={{ color: 'var(--fg-muted)' }}
                          >
                            大约需要 6 秒，完成后自动下载到电脑
                          </span>
                          <button
                            type="button"
                            onClick={() => exportAbortRef.current?.abort()}
                            className="rounded-[8px] border bg-white px-2.5 py-1 text-xs font-semibold"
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
                        className="zh-btn-primary flex min-h-12 w-full items-center justify-center gap-2 rounded-[12px] px-5 text-sm font-bold"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        下载高清竖屏视频（发抖音 / 视频号）
                      </button>
                    )}

                    {/* Helpful One-Click Publish Extras */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={handleDownloadCover}
                        className="flex min-h-11 items-center justify-center gap-2 rounded-[12px] border px-4 text-xs font-bold transition hover:bg-black/5"
                        style={{
                          borderColor: 'var(--border-strong)',
                          color: 'var(--fg)',
                        }}
                      >
                        <ImageIcon className="h-4 w-4" aria-hidden="true" />
                        顺便下载 3:4 吸睛封面图
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyPublishCaption}
                        className="flex min-h-11 items-center justify-center gap-2 rounded-[12px] border px-4 text-xs font-bold transition hover:bg-black/5"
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
                        {copiedCaption ? '发布文案已复制' : '复制发帖文案与话题'}
                      </button>
                    </div>

                    {/* Ready-to-Paste Publish Copy Preview */}
                    <div
                      className="rounded-[12px] p-3.5 text-xs leading-relaxed whitespace-pre-line"
                      style={{
                        backgroundColor: 'var(--surface-subtle)',
                        color: 'var(--fg-muted)',
                      }}
                    >
                      <span
                        className="mb-1 flex items-center gap-1 font-bold"
                        style={{ color: 'var(--fg)' }}
                      >
                        <Sparkles
                          className="h-3.5 w-3.5"
                          style={{ color: 'var(--accent)' }}
                          aria-hidden="true"
                        />
                        发抖音 / 视频号可直接粘贴的文案
                      </span>
                      {publishCaption}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setIsGenerated(false);
                          setStep(1);
                        }}
                        className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold"
                        style={{ color: 'var(--fg-muted)' }}
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        回去微调内容
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Right: Sticky Live 9:16 Phone Monitor (Always in View while Editing) */}
        <aside
          aria-label="右侧实时成片监看"
          className="zh-card min-w-0 rounded-[24px] p-5 lg:sticky lg:top-20 lg:col-span-5"
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p
                className="text-xs font-bold"
                style={{ color: 'var(--fg)' }}
              >
                成片实时预览
              </p>
              <p
                className="text-[11px]"
                style={{ color: 'var(--fg-subtle)' }}
              >
                改字或换图后这里会立刻跟着变
              </p>
            </div>
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--surface-subtle)',
                color: 'var(--fg-muted)',
              }}
            >
              9:16 竖屏
            </span>
          </div>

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
          />
        </aside>
      </div>
    </div>
  );
}
