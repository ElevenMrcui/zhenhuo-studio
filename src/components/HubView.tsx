import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Film,
  Image as ImageIcon,
  ImagePlus,
  Scissors,
  Square,
  Store,
  Trash2,
  UploadCloud,
  Volume2,
  Wand2,
} from 'lucide-react';
import {
  INDUSTRIES,
  SHOT_CHECKLIST_BY_INDUSTRY,
  VIRAL_TEMPLATES,
} from '../data/templates';
import { renderCoverPoster } from '../lib/videoRenderer';
import type {
  GeneratedWork,
  IndustryKey,
  MediaAsset,
  StoreProfile,
  VideoTemplate,
} from '../types';

interface HubViewProps {
  section: 'tools' | 'assets' | 'mine';
  activeStore: StoreProfile;
  stores: StoreProfile[];
  assets: MediaAsset[];
  works: GeneratedWork[];
  bookmarks: string[];
  onOpenStoreModal: () => void;
  onUploadFiles: (files: FileList | File[]) => Promise<MediaAsset[]>;
  onDeleteAsset: (asset: MediaAsset) => void;
  onSendAssetsToStudio: (assetIds: string[]) => void;
  onDeleteWork: (work: GeneratedWork) => void;
  onReopenWorkInStudio: (work: GeneratedWork) => void;
  onUseTemplate: (template: VideoTemplate) => void;
  onToggleBookmark: (templateId: string) => void;
  onToast: (type: 'success' | 'info' | 'error', message: string) => void;
}

type ToolTab = 'copy' | 'cover' | 'shots' | 'voice';

const COVER_THEMES = [
  { id: 'flame', name: '帧火烈焰', bg: ['#2A0F0B', '#B8331B'] as [string, string], accent: '#FFD166' },
  { id: 'obsidian', name: '黑金质感', bg: ['#161311', '#3B2D1F'] as [string, string], accent: '#F5B041' },
  { id: 'rose', name: '美业柔粉', bg: ['#26131C', '#782B4B'] as [string, string], accent: '#FFC4D4' },
  { id: 'forest', name: '探店松林', bg: ['#11241E', '#205B47'] as [string, string], accent: '#A7F3D0' },
];

export function HubView({
  section,
  activeStore,
  stores,
  assets,
  works,
  bookmarks,
  onOpenStoreModal,
  onUploadFiles,
  onDeleteAsset,
  onSendAssetsToStudio,
  onDeleteWork,
  onReopenWorkInStudio,
  onUseTemplate,
  onToggleBookmark,
  onToast,
}: HubViewProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTool, setActiveTool] = useState<ToolTab>('copy');
  const [productInput, setProductInput] = useState(
    activeStore.signatureOffer || '',
  );
  const [scripts, setScripts] = useState<
    { style: string; title: string; body: string }[]
  >([]);

  const [coverTitle, setCoverTitle] = useState(
    activeStore.name === '默认门店' ? '同城必打卡招牌' : `${activeStore.name}招牌必点`,
  );
  const [coverOffer, setCoverOffer] = useState(
    activeStore.signatureOffer || '到店享专属团购福利',
  );
  const [coverThemeIdx, setCoverThemeIdx] = useState(0);
  const [coverPhotoId, setCoverPhotoId] = useState<string | null>(null);
  const coverCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [shotIndustry, setShotIndustry] = useState<
    Exclude<IndustryKey, '全部行业'>
  >(activeStore.industry === '全部行业' ? '餐饮美食' : activeStore.industry);
  const [checkedShots, setCheckedShots] = useState<Record<string, boolean>>({});

  const [voiceText, setVoiceText] = useState(
    `${activeStore.name === '默认门店' ? '同城邻居注意啦' : activeStore.name}今天放大招！${activeStore.signatureOffer || '招牌套餐限时优惠'}，点左下角定位直接到店核销。`,
  );
  const [voiceRate, setVoiceRate] = useState(1.06);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const imageAssets = useMemo(
    () => assets.filter((a) => a.kind === 'image'),
    [assets],
  );

  const bookmarkedTemplates = useMemo(
    () => VIRAL_TEMPLATES.filter((t) => bookmarks.includes(t.id)),
    [bookmarks],
  );

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (section !== 'tools' || activeTool !== 'cover') return;
    const canvas = coverCanvasRef.current;
    if (!canvas) return;

    const theme = COVER_THEMES[coverThemeIdx];
    const photoAsset = coverPhotoId
      ? assets.find((a) => a.id === coverPhotoId) || null
      : null;

    const draw = (photoEl: HTMLImageElement | null) => {
      renderCoverPoster({
        canvas,
        title: coverTitle,
        offerText: coverOffer,
        storeName: activeStore.name,
        bgColors: theme.bg,
        accent: theme.accent,
        photo: photoEl,
      });
    };

    if (photoAsset) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => draw(img);
      img.onerror = () => draw(null);
      img.src = photoAsset.objectUrl;
    } else {
      draw(null);
    }
  }, [
    section,
    activeTool,
    coverTitle,
    coverOffer,
    coverThemeIdx,
    coverPhotoId,
    assets,
    activeStore.name,
  ]);

  const toggleAssetSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleGenerateScripts = (e: React.FormEvent) => {
    e.preventDefault();
    const store =
      activeStore.name === '默认门店' ? '我们家宝藏好店' : activeStore.name;
    const poi = activeStore.poiAddress || '附近商圈';
    const item = productInput.trim() || '招牌人气套餐';

    setScripts([
      {
        style: '反差吸睛版（高完播）',
        title: `老板真不亏本？${item}居然这么实在！`,
        body: `本来只是路过${poi}，结果被${store}门口的人气吸引进来了！点了一份${item}，端上来直接看呆，这分量难怪老顾客天天来，左下角先囤准没错！`,
      },
      {
        style: '直给福利版（高核销）',
        title: `${poi}周边三公里邻居专属福利来了！`,
        body: `刷到这条视频的同城朋友有福啦！${store}限时放出${item}，不用拼单不用等位，到店直接核销，过期自动退，周末赶紧约朋友安排上！`,
      },
      {
        style: '老板口碑版（强信任）',
        title: `本地人常去的${store}，主打实在不套路`,
        body: `经常有朋友问${poi}附近哪家靠谱，直接锁死${store}！${item}实拍品质看得到，明码标价无隐形消费，点左下角定位直接导航到店。`,
      },
    ]);
    onToast('success', '已写好 3 套可直接发抖音/视频号的口播脚本');
  };

  const handleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onToast('error', '当前浏览器暂不支持语音朗读试听');
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    if (!voiceText.trim()) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(voiceText);
    utter.lang = 'zh-CN';
    utter.rate = voiceRate;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleDownloadCover = () => {
    const canvas = coverCanvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `${(coverTitle || '帧火吸睛封面').replace(/[\\/:*?"<>|]/g, '_')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    onToast('success', '高清 3:4 吸睛封面已保存到电脑');
  };

  const shotList = SHOT_CHECKLIST_BY_INDUSTRY[shotIndustry];

  return (
    <div className="mx-auto w-full max-w-[1260px] px-5 pt-6 pb-24 md:px-8 md:pb-12">
      {/* SECTION 1: TOOLS (工具) */}
      {section === 'tools' && (
        <>
          <div>
            <h1
              className="text-2xl font-extrabold tracking-tight md:text-[26px]"
              style={{ color: 'var(--fg)' }}
            >
              AI 实用工具箱
            </h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--fg-muted)' }}>
              写爆款口播、做吸睛封面、看手机怎么拍、试听配音语速，全是大白话傻瓜操作
            </p>
          </div>

          {/* 4 Tool Cards Row */}
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              {
                key: 'copy' as const,
                icon: FileText,
                title: '爆款口播改写',
                desc: '1 句话变出 3 套高转化脚本',
              },
              {
                key: 'cover' as const,
                icon: ImageIcon,
                title: '3:4 吸睛封面',
                desc: '套门店照片导出高清封面图',
              },
              {
                key: 'shots' as const,
                icon: Camera,
                title: '门店拍摄清单',
                desc: '照着拍 4 个镜头就能成片',
              },
              {
                key: 'voice' as const,
                icon: Volume2,
                title: '口播配音试听',
                desc: '听听台词念起来顺不顺口',
              },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTool === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTool(item.key)}
                  className="zh-card flex items-start gap-3 rounded-[18px] p-4 text-left transition"
                  style={{
                    backgroundColor: active
                      ? 'var(--accent-soft)'
                      : 'var(--surface)',
                    borderColor: active ? 'var(--accent)' : 'var(--border)',
                  }}
                >
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]"
                    style={{
                      background: active
                        ? 'var(--flame-gradient)'
                        : 'var(--surface-subtle)',
                      color: active ? '#FFFFFF' : 'var(--fg-muted)',
                    }}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span
                      className="block text-sm font-extrabold"
                      style={{ color: 'var(--fg)' }}
                    >
                      {item.title}
                    </span>
                    <span
                      className="mt-0.5 block text-xs"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      {item.desc}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="zh-card mt-5 rounded-[24px] p-6">
            {activeTool === 'copy' && (
              <div>
                <h2
                  className="text-lg font-extrabold"
                  style={{ color: 'var(--fg)' }}
                >
                  输入想推的招牌产品或活动，马上出 3 套口播脚本
                </h2>
                <form
                  onSubmit={handleGenerateScripts}
                  className="mt-4 flex flex-col gap-3 sm:flex-row"
                >
                  <label htmlFor="tool-product-input" className="sr-only">
                    想推广的招牌菜、产品或优惠活动
                  </label>
                  <input
                    id="tool-product-input"
                    type="text"
                    value={productInput}
                    onChange={(e) => setProductInput(e.target.value)}
                    placeholder="例如：炭锅羊蝎子双人餐 88 元 / 源头工厂定制免费寄样"
                    className="h-12 flex-1 rounded-full border px-5 text-sm"
                    style={{
                      backgroundColor: 'var(--surface-subtle)',
                      borderColor: 'var(--border)',
                      color: 'var(--fg)',
                    }}
                  />
                  <button
                    type="submit"
                    className="zh-btn-primary inline-flex min-h-12 shrink-0 items-center justify-center gap-1.5 rounded-full px-6 text-sm font-bold"
                  >
                    <Wand2 className="h-4 w-4" aria-hidden="true" />
                    生成 3 套脚本
                  </button>
                </form>

                {scripts.length === 0 ? (
                  <p
                    className="mt-6 rounded-[16px] p-6 text-center text-xs"
                    style={{
                      backgroundColor: 'var(--surface-subtle)',
                      color: 'var(--fg-muted)',
                    }}
                  >
                    写一句你的招牌产品、优惠价或企业优势，点「生成 3 套脚本」，直接照着念就能拍。
                  </p>
                ) : (
                  <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
                    {scripts.map((s) => (
                      <div
                        key={s.style}
                        className="flex flex-col justify-between rounded-[18px] border p-4"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <div>
                          <span
                            className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                            style={{
                              backgroundColor: 'var(--accent-soft)',
                              color: 'var(--accent)',
                            }}
                          >
                            {s.style}
                          </span>
                          <h3
                            className="mt-2.5 text-sm font-extrabold"
                            style={{ color: 'var(--fg)' }}
                          >
                            {s.title}
                          </h3>
                          <p
                            className="mt-1.5 text-xs leading-relaxed"
                            style={{ color: 'var(--fg-muted)' }}
                          >
                            {s.body}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await navigator.clipboard.writeText(
                              `${s.title}\n${s.body}`,
                            );
                            onToast('success', '已复制这条口播脚本');
                          }}
                          className="mt-4 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full border text-xs font-bold transition hover:bg-black/5"
                          style={{
                            borderColor: 'var(--border-strong)',
                            color: 'var(--fg)',
                          }}
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          复制这条文案
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTool === 'cover' && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
                <div className="space-y-4 md:col-span-7">
                  <h2
                    className="text-lg font-extrabold"
                    style={{ color: 'var(--fg)' }}
                  >
                    10 秒做好 3:4 吸睛视频封面
                  </h2>

                  <div>
                    <label
                      htmlFor="cover-title-input"
                      className="mb-1.5 block text-sm font-semibold"
                      style={{ color: 'var(--fg)' }}
                    >
                      封面大标题
                    </label>
                    <input
                      id="cover-title-input"
                      type="text"
                      value={coverTitle}
                      onChange={(e) => setCoverTitle(e.target.value)}
                      className="h-11 w-full rounded-[12px] border px-3.5 text-sm"
                      style={{
                        backgroundColor: 'var(--surface-subtle)',
                        borderColor: 'var(--border)',
                        color: 'var(--fg)',
                      }}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cover-offer-input"
                      className="mb-1.5 block text-sm font-semibold"
                      style={{ color: 'var(--fg)' }}
                    >
                      底部福利卖点
                    </label>
                    <input
                      id="cover-offer-input"
                      type="text"
                      value={coverOffer}
                      onChange={(e) => setCoverOffer(e.target.value)}
                      className="h-11 w-full rounded-[12px] border px-3.5 text-sm"
                      style={{
                        backgroundColor: 'var(--surface-subtle)',
                        borderColor: 'var(--border)',
                        color: 'var(--fg)',
                      }}
                    />
                  </div>

                  <div>
                    <span
                      className="mb-2 block text-sm font-semibold"
                      style={{ color: 'var(--fg)' }}
                    >
                      配色风格
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {COVER_THEMES.map((t, idx) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setCoverThemeIdx(idx)}
                          className="min-h-9 rounded-full border px-4 text-xs font-bold transition"
                          style={{
                            backgroundColor:
                              coverThemeIdx === idx
                                ? 'var(--accent-soft)'
                                : '#FFFFFF',
                            borderColor:
                              coverThemeIdx === idx
                                ? 'var(--accent)'
                                : 'var(--border)',
                            color:
                              coverThemeIdx === idx
                                ? 'var(--accent)'
                                : 'var(--fg-muted)',
                          }}
                        >
                          {t.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {imageAssets.length > 0 && (
                    <div>
                      <span
                        className="mb-2 block text-sm font-semibold"
                        style={{ color: 'var(--fg)' }}
                      >
                        用店里照片当封面背景（可选）
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setCoverPhotoId(null)}
                          className="h-12 rounded-[12px] border px-3 text-xs font-semibold"
                          style={{
                            borderColor:
                              coverPhotoId === null
                                ? 'var(--accent)'
                                : 'var(--border)',
                            color: 'var(--fg-muted)',
                          }}
                        >
                          纯色底
                        </button>
                        {imageAssets.slice(0, 5).map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => setCoverPhotoId(a.id)}
                            className="h-12 w-12 overflow-hidden rounded-[12px] border-2"
                            style={{
                              borderColor:
                                coverPhotoId === a.id
                                  ? 'var(--accent)'
                                  : 'transparent',
                            }}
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

                  <button
                    type="button"
                    onClick={handleDownloadCover}
                    className="zh-btn-primary inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-sm font-bold"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    保存高清封面图（PNG）
                  </button>
                </div>

                <div className="flex justify-center md:col-span-5">
                  <canvas
                    ref={coverCanvasRef}
                    width={900}
                    height={1200}
                    aria-label="3比4封面图实时预览"
                    className="aspect-[3/4] w-full max-w-[270px] rounded-[20px] border shadow-lg"
                    style={{ borderColor: 'var(--border)' }}
                  />
                </div>
              </div>
            )}

            {activeTool === 'shots' && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2
                      className="text-lg font-extrabold"
                      style={{ color: 'var(--fg)' }}
                    >
                      手机拿起来照着拍这 4 个镜头就够了
                    </h2>
                    <p
                      className="mt-0.5 text-xs"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      每个镜头竖屏拍 3 秒，拍完拖进「智剪」立刻出大片
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {INDUSTRIES.filter(
                      (i): i is Exclude<IndustryKey, '全部行业'> =>
                        i !== '全部行业',
                    ).map((ind) => (
                      <button
                        key={ind}
                        type="button"
                        onClick={() => setShotIndustry(ind)}
                        className="min-h-9 rounded-full border px-3.5 text-xs font-bold transition"
                        style={{
                          backgroundColor:
                            shotIndustry === ind ? 'var(--fg)' : '#FFFFFF',
                          borderColor:
                            shotIndustry === ind ? 'var(--fg)' : 'var(--border)',
                          color:
                            shotIndustry === ind
                              ? '#FFFFFF'
                              : 'var(--fg-muted)',
                        }}
                      >
                        {ind}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {shotList.map((shot, idx) => {
                    const key = `${shotIndustry}_${idx}`;
                    const done = Boolean(checkedShots[key]);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          setCheckedShots((prev) => ({
                            ...prev,
                            [key]: !prev[key],
                          }))
                        }
                        aria-pressed={done}
                        className="flex items-start gap-3 rounded-[16px] border p-4 text-left transition"
                        style={{
                          backgroundColor: done
                            ? 'var(--success-soft)'
                            : '#FFFFFF',
                          borderColor: done ? 'var(--success)' : 'var(--border)',
                        }}
                      >
                        <CheckCircle2
                          className="mt-0.5 h-5 w-5 shrink-0"
                          style={{
                            color: done
                              ? 'var(--success)'
                              : 'var(--border-strong)',
                          }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-sm font-bold"
                              style={{ color: 'var(--fg)' }}
                            >
                              镜头 {idx + 1} · {shot.title}
                            </span>
                            <span
                              className="tabular-nums text-[11px] font-semibold"
                              style={{ color: 'var(--fg-subtle)' }}
                            >
                              {shot.duration}
                            </span>
                          </div>
                          <p
                            className="mt-1 text-xs leading-relaxed"
                            style={{ color: 'var(--fg-muted)' }}
                          >
                            {shot.tip}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTool === 'voice' && (
              <div>
                <h2
                  className="text-lg font-extrabold"
                  style={{ color: 'var(--fg)' }}
                >
                  听听你的口播台词念起来顺不顺口
                </h2>
                <div className="mt-4">
                  <label
                    htmlFor="voice-script-area"
                    className="mb-1.5 block text-sm font-semibold"
                    style={{ color: 'var(--fg)' }}
                  >
                    口播内容
                  </label>
                  <textarea
                    id="voice-script-area"
                    rows={4}
                    value={voiceText}
                    onChange={(e) => setVoiceText(e.target.value)}
                    className="w-full rounded-[14px] border p-4 text-sm leading-relaxed"
                    style={{
                      backgroundColor: 'var(--surface-subtle)',
                      borderColor: 'var(--border)',
                      color: 'var(--fg)',
                    }}
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="voice-rate-range"
                      className="text-xs font-semibold"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      语速：{voiceRate.toFixed(2)} 倍
                    </label>
                    <input
                      id="voice-rate-range"
                      type="range"
                      min={0.8}
                      max={1.35}
                      step={0.05}
                      value={voiceRate}
                      onChange={(e) => setVoiceRate(Number(e.target.value))}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSpeak}
                    className="zh-btn-primary inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-sm font-bold"
                  >
                    {isSpeaking ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        停止试听
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                        立即真人语速试听
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* SECTION 2: ASSETS (素材) */}
      {section === 'assets' && (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) onUploadFiles(e.target.files);
              e.target.value = '';
            }}
          />

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1
                className="text-2xl font-extrabold tracking-tight md:text-[26px]"
                style={{ color: 'var(--fg)' }}
              >
                门店实拍素材库
              </h1>
              <p className="mt-1 text-sm" style={{ color: 'var(--fg-muted)' }}>
                把菜品、厂房、产品或门店照片拖进来存好，做视频时随时一键套入
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onSendAssetsToStudio(selectedIds);
                    setSelectedIds([]);
                  }}
                  className="zh-btn-primary inline-flex min-h-10 items-center gap-1.5 rounded-full px-5 text-xs font-bold"
                >
                  <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                  带已选 {selectedIds.length} 张去剪同款
                </button>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border bg-white px-4 text-xs font-bold transition hover:bg-black/5"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--fg)' }}
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                上传门店照片
              </button>
            </div>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files) onUploadFiles(e.dataTransfer.files);
            }}
            className="zh-card mt-5 flex flex-col items-center justify-center rounded-[24px] border-2 border-dashed px-6 py-10 text-center transition"
            style={{
              backgroundColor: isDragging
                ? 'var(--accent-soft)'
                : 'rgba(255,255,255,0.78)',
              borderColor: isDragging ? 'var(--accent)' : 'var(--border-strong)',
            }}
          >
            <UploadCloud
              className="h-8 w-8"
              style={{ color: 'var(--accent)' }}
              aria-hidden="true"
            />
            <p className="mt-2.5 text-sm font-extrabold" style={{ color: 'var(--fg)' }}>
              {assets.length === 0
                ? '素材库还是空的，把店里或产品照片直接拖到这里吧'
                : '继续拖入更多照片或短视频片段，自动保存在本地不丢失'}
            </p>
            <p className="mt-1 text-xs" style={{ color: 'var(--fg-muted)' }}>
              支持多选上传 JPG、PNG、WebP 图片及 MP4 视频
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="zh-btn-primary mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-full px-5 text-xs font-bold"
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              从电脑挑选照片
            </button>
          </div>

          {assets.length > 0 && (
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {assets.map((asset) => {
                const selected = selectedIds.includes(asset.id);
                return (
                  <div
                    key={asset.id}
                    className="zh-card overflow-hidden rounded-[18px] transition"
                    style={{
                      borderColor: selected ? 'var(--accent)' : 'var(--border)',
                    }}
                  >
                    <div className="relative aspect-[4/5] w-full overflow-hidden bg-black/5">
                      {asset.kind === 'image' ? (
                        <img
                          src={asset.objectUrl}
                          alt={asset.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <video
                          src={asset.objectUrl}
                          muted
                          className="h-full w-full object-cover"
                        />
                      )}

                      {asset.kind === 'image' && (
                        <button
                          type="button"
                          onClick={() => toggleAssetSelect(asset.id)}
                          aria-label={selected ? `取消选中 ${asset.name}` : `选中 ${asset.name}`}
                          aria-pressed={selected}
                          className="absolute top-2.5 left-2.5 flex h-7 w-7 items-center justify-center rounded-full border transition"
                          style={{
                            background: selected
                              ? 'var(--flame-gradient)'
                              : 'rgba(18,15,14,0.48)',
                            borderColor: selected
                              ? 'transparent'
                              : 'rgba(255,255,255,0.7)',
                            color: '#FFF',
                          }}
                        >
                          {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedIds((prev) =>
                            prev.filter((i) => i !== asset.id),
                          );
                          onDeleteAsset(asset);
                        }}
                        aria-label={`删除素材 ${asset.name}`}
                        className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 p-2.5">
                      <p
                        className="truncate text-xs font-medium"
                        style={{ color: 'var(--fg)' }}
                        title={asset.name}
                      >
                        {asset.name}
                      </p>
                      {asset.kind === 'image' && (
                        <button
                          type="button"
                          onClick={() => onSendAssetsToStudio([asset.id])}
                          className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent)',
                          }}
                        >
                          去剪
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* SECTION 3: MINE (我的 — 门店、成片与收藏) */}
      {section === 'mine' && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1
                className="text-2xl font-extrabold tracking-tight md:text-[26px]"
                style={{ color: 'var(--fg)' }}
              >
                我的门店与成片
              </h1>
              <p className="mt-1 text-sm" style={{ color: 'var(--fg-muted)' }}>
                管理你的门店资料、随时回看或继续导出已经做好的视频与收藏风格
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenStoreModal}
              className="zh-btn-primary inline-flex min-h-10 items-center gap-1.5 rounded-full px-5 text-xs font-bold"
            >
              <Store className="h-4 w-4" aria-hidden="true" />
              管理 / 切换门店（{stores.length}）
            </button>
          </div>

          {/* Active Store Summary Card */}
          <div className="zh-card flex flex-wrap items-center justify-between gap-4 rounded-[22px] p-5">
            <div className="flex items-center gap-4">
              <span
                className="flex h-12 w-12 items-center justify-center rounded-[14px] text-white"
                style={{ background: 'var(--flame-gradient)' }}
              >
                <Store className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-extrabold" style={{ color: 'var(--fg)' }}>
                    {activeStore.name}
                  </h2>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    {activeStore.industry}
                  </span>
                </div>
                <p className="mt-1 text-xs" style={{ color: 'var(--fg-muted)' }}>
                  {activeStore.poiAddress || activeStore.signatureOffer
                    ? [activeStore.poiAddress, activeStore.signatureOffer]
                        .filter(Boolean)
                        .join(' · ')
                    : '补充店名、地址与招牌优惠后，每次做视频都会自动帮你填好'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenStoreModal}
              className="min-h-10 rounded-full border bg-white px-4 text-xs font-bold transition hover:bg-black/5"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--fg)' }}
            >
              编辑门店资料
            </button>
          </div>

          {/* Generated Works */}
          <section aria-label="我的已生成成片">
            <h2 className="text-base font-extrabold" style={{ color: 'var(--fg)' }}>
              已生成的成片（{works.length}）
            </h2>
            {works.length === 0 ? (
              <div className="zh-card mt-3 flex flex-col items-center justify-center rounded-[22px] px-6 py-12 text-center">
                <Film
                  className="h-7 w-7"
                  style={{ color: 'var(--fg-subtle)' }}
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-bold" style={{ color: 'var(--fg)' }}>
                  还没有生成过成片
                </p>
                <p className="mt-1 text-xs" style={{ color: 'var(--fg-muted)' }}>
                  挑一个爆款风格，1 分钟就能生成并保存你的第一条门店大片
                </p>
                <button
                  type="button"
                  onClick={() => onUseTemplate(VIRAL_TEMPLATES[0])}
                  className="zh-btn-primary mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-full px-5 text-xs font-bold"
                >
                  <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                  马上去做第一条视频
                </button>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {works.map((work) => (
                  <article
                    key={work.id}
                    className="zh-card flex flex-col justify-between rounded-[20px] p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                          style={{
                            backgroundColor: 'var(--surface-subtle)',
                            color: 'var(--fg-muted)',
                          }}
                        >
                          {work.storeName} · {work.durationSec} 秒
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteWork(work)}
                          aria-label={`删除成片 ${work.title}`}
                          className="rounded-full p-1.5 transition hover:bg-red-50"
                          style={{ color: 'var(--fg-subtle)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <h3
                        className="mt-2.5 text-sm font-extrabold"
                        style={{ color: 'var(--fg)' }}
                      >
                        {work.title}
                      </h3>
                      <p className="mt-1 text-xs" style={{ color: 'var(--fg-muted)' }}>
                        {work.offerText}
                      </p>
                      <p
                        className="tabular-nums mt-2 text-[11px]"
                        style={{ color: 'var(--fg-subtle)' }}
                      >
                        风格：{work.templateTitle} ·{' '}
                        {new Date(work.createdAt).toLocaleString('zh-CN', {
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onReopenWorkInStudio(work)}
                      className="mt-4 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full text-xs font-bold transition"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent)',
                      }}
                    >
                      <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                      打开继续编辑或重新导出
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Bookmarked Templates */}
          <section aria-label="我收藏的爆款风格">
            <h2 className="text-base font-extrabold" style={{ color: 'var(--fg)' }}>
              我收藏的爆款风格（{bookmarkedTemplates.length}）
            </h2>
            {bookmarkedTemplates.length === 0 ? (
              <div className="zh-card mt-3 rounded-[20px] p-6 text-center">
                <p className="text-xs" style={{ color: 'var(--fg-muted)' }}>
                  在「热门」页面点海报右上角书签图标，喜欢的爆款风格就会保存在这里。
                </p>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {bookmarkedTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="zh-card flex items-center gap-3 rounded-[18px] p-3"
                  >
                    <img
                      src={tpl.coverImage}
                      alt={tpl.title}
                      className="h-16 w-12 shrink-0 rounded-[10px] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className="truncate text-[11px] font-bold"
                        style={{ color: 'var(--accent)' }}
                      >
                        {tpl.category}
                      </p>
                      <h3
                        className="truncate text-sm font-extrabold"
                        style={{ color: 'var(--fg)' }}
                      >
                        {tpl.title}
                      </h3>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(tpl.id)}
                        aria-label={`取消收藏 ${tpl.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full border"
                        style={{
                          borderColor: 'var(--border)',
                          color: 'var(--accent)',
                        }}
                      >
                        <Bookmark className="h-4 w-4 fill-current" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUseTemplate(tpl)}
                        className="zh-btn-primary min-h-9 rounded-full px-3.5 text-xs font-bold"
                      >
                        剪同款
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
