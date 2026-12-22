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
  HubSection,
  IndustryKey,
  MediaAsset,
  StoreProfile,
  VideoTemplate,
} from '../types';

interface HubViewProps {
  section: HubSection;
  onChangeSection: (section: HubSection) => void;
  activeStore: StoreProfile;
  assets: MediaAsset[];
  works: GeneratedWork[];
  bookmarks: string[];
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
  { id: 'flame', name: '烈焰主色', bg: ['#2A0F0B', '#B8331B'] as [string, string], accent: '#FFD166' },
  { id: 'obsidian', name: '黑金质感', bg: ['#161311', '#3B2D1F'] as [string, string], accent: '#F5B041' },
  { id: 'rose', name: '美业柔粉', bg: ['#26131C', '#782B4B'] as [string, string], accent: '#FFC4D4' },
  { id: 'forest', name: '探店松林', bg: ['#11241E', '#205B47'] as [string, string], accent: '#A7F3D0' },
];

export function HubView({
  section,
  onChangeSection,
  activeStore,
  assets,
  works,
  bookmarks,
  onUploadFiles,
  onDeleteAsset,
  onSendAssetsToStudio,
  onDeleteWork,
  onReopenWorkInStudio,
  onUseTemplate,
  onToggleBookmark,
  onToast,
}: HubViewProps) {
  // Assets state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Tools state
  const [activeTool, setActiveTool] = useState<ToolTab>('copy');
  const [productInput, setProductInput] = useState(
    activeStore.signatureOffer || '',
  );
  const [scripts, setScripts] = useState<
    { style: string; title: string; body: string }[]
  >([]);

  // Cover maker
  const [coverTitle, setCoverTitle] = useState(
    activeStore.name === '默认门店' ? '同城必打卡招牌' : `${activeStore.name}招牌必点`,
  );
  const [coverOffer, setCoverOffer] = useState(
    activeStore.signatureOffer || '到店享专属团购福利',
  );
  const [coverThemeIdx, setCoverThemeIdx] = useState(0);
  const [coverPhotoId, setCoverPhotoId] = useState<string | null>(null);
  const coverCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Shot checklist
  const [shotIndustry, setShotIndustry] = useState<
    Exclude<IndustryKey, '全部行业'>
  >(activeStore.industry === '全部行业' ? '餐饮美食' : activeStore.industry);
  const [checkedShots, setCheckedShots] = useState<Record<string, boolean>>({});

  // Voice tester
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

  // Render live 3:4 cover canvas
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
      activeStore.name === '默认门店' ? '我们家宝藏小店' : activeStore.name;
    const poi = activeStore.poiAddress || '附近商圈';
    const item = productInput.trim() || '招牌人气套餐';

    setScripts([
      {
        style: '反差吸睛版（拉高完播）',
        title: `老板真不亏本？${item}居然这么实在！`,
        body: `本来只是路过${poi}，结果被${store}门口的人气吸引进来了！点了一份${item}，端上来直接看呆，这分量难怪老顾客天天来，左下角先囤准没错！`,
      },
      {
        style: '直给福利版（促进核销）',
        title: `${poi}周边三公里邻居专属福利来了！`,
        body: `刷到这条视频的同城朋友有福啦！${store}限时放出${item}，不用拼单不用等位，到店直接核销，过期自动退，周末赶紧约朋友安排上！`,
      },
      {
        style: '真实口碑版（消除顾虑）',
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
    <div className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-24 md:px-8 md:pb-12">
      {/* Header + 3 Sub-Section Switcher */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight"
            style={{ color: 'var(--fg)' }}
          >
            门店素材与营销百宝箱
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--fg-muted)' }}>
            统一管理店里实拍图、回看已做好的成片，或随时顺手写文案、做封面
          </p>
        </div>

        <div
          className="inline-flex rounded-[12px] border p-1"
          style={{
            backgroundColor: 'var(--surface-subtle)',
            borderColor: 'var(--border)',
          }}
          role="tablist"
          aria-label="素材与工具子栏目"
        >
          {[
            { key: 'assets' as const, label: '门店素材', count: assets.length },
            {
              key: 'works' as const,
              label: '成片与收藏',
              count: works.length + bookmarkedTemplates.length,
            },
            { key: 'tools' as const, label: '营销小工具', count: undefined },
          ].map((tab) => {
            const active = section === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeSection(tab.key)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-[9px] px-3.5 text-xs font-bold transition"
                style={{
                  backgroundColor: active ? 'var(--surface)' : 'transparent',
                  color: active ? 'var(--fg)' : 'var(--fg-muted)',
                  boxShadow: active ? 'var(--shadow-card)' : 'none',
                }}
              >
                {tab.label}
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span
                    className="tabular-nums rounded-full px-1.5 py-0.5 text-[10px]"
                    style={{
                      backgroundColor: active
                        ? 'var(--accent-soft)'
                        : 'var(--border)',
                      color: active ? 'var(--accent)' : 'var(--fg-muted)',
                    }}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 1: ASSETS LIBRARY */}
      {section === 'assets' && (
        <section className="mt-6" aria-label="门店素材库">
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

          {/* Dropzone + Batch Action Header */}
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
            className="zh-card flex flex-col items-center justify-between gap-4 rounded-[20px] border-2 border-dashed p-6 sm:flex-row"
            style={{
              backgroundColor: isDragging
                ? 'var(--surface-tint)'
                : 'var(--surface)',
              borderColor: isDragging ? 'var(--accent)' : 'var(--border-strong)',
            }}
          >
            <div className="flex items-center gap-4">
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px]"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }}
              >
                <UploadCloud className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h2
                  className="text-base font-extrabold"
                  style={{ color: 'var(--fg)' }}
                >
                  把门店照片或视频拖进来存好，随时一键套进模板
                </h2>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--fg-muted)' }}>
                  素材直接保存在当前浏览器本地，关掉网页也不会丢
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onSendAssetsToStudio(selectedIds);
                    setSelectedIds([]);
                  }}
                  className="zh-btn-primary inline-flex min-h-11 items-center gap-1.5 rounded-[12px] px-4 text-xs font-bold"
                >
                  <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                  带已选 {selectedIds.length} 张去做视频
                </button>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-[12px] border bg-white px-4 text-xs font-bold transition hover:bg-black/5"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--fg)',
                }}
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                上传门店素材
              </button>
            </div>
          </div>

          {assets.length === 0 ? (
            <div className="zh-card mt-5 flex flex-col items-center justify-center rounded-[20px] px-6 py-16 text-center">
              <span
                className="flex h-14 w-14 items-center justify-center rounded-full"
                style={{
                  backgroundColor: 'var(--surface-subtle)',
                  color: 'var(--fg-subtle)',
                }}
              >
                <ImageIcon className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3
                className="mt-4 text-base font-extrabold"
                style={{ color: 'var(--fg)' }}
              >
                素材库还是空的
              </h3>
              <p
                className="mt-1 max-w-md text-xs leading-relaxed"
                style={{ color: 'var(--fg-muted)' }}
              >
                上传 2~4 张菜品特写、门头招牌或店内环境照片，以后每次做爆款视频直接点一下就能套用。
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="zh-btn-primary mt-5 inline-flex min-h-11 items-center gap-2 rounded-[12px] px-5 text-sm font-bold"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                现在上传第一批照片
              </button>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {assets.map((asset) => {
                const selected = selectedIds.includes(asset.id);
                return (
                  <div
                    key={asset.id}
                    className="zh-card group overflow-hidden rounded-[16px] transition"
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
                            backgroundColor: selected
                              ? 'var(--accent)'
                              : 'rgba(20,16,14,0.45)',
                            borderColor: selected
                              ? 'var(--accent)'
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
                          className="shrink-0 rounded-[8px] px-2 py-1 text-[11px] font-bold"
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
        </section>
      )}

      {/* SECTION 2: WORKS & BOOKMARKS */}
      {section === 'works' && (
        <section className="mt-6 space-y-8" aria-label="我的成片与收藏">
          {/* Generated Works */}
          <div>
            <h2
              className="text-base font-extrabold"
              style={{ color: 'var(--fg)' }}
            >
              我做好的门店成片（{works.length}）
            </h2>
            {works.length === 0 ? (
              <div className="zh-card mt-3 flex flex-col items-center justify-center rounded-[20px] px-6 py-12 text-center">
                <Film
                  className="h-7 w-7"
                  style={{ color: 'var(--fg-subtle)' }}
                  aria-hidden="true"
                />
                <p
                  className="mt-3 text-sm font-bold"
                  style={{ color: 'var(--fg)' }}
                >
                  还没有生成过成片
                </p>
                <p
                  className="mt-1 text-xs"
                  style={{ color: 'var(--fg-muted)' }}
                >
                  去挑一个爆款模板，3 步就能生成并保存你的第一条门店视频
                </p>
                <button
                  type="button"
                  onClick={() => onUseTemplate(VIRAL_TEMPLATES[0])}
                  className="zh-btn-primary mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-[10px] px-4 text-xs font-bold"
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
                    className="zh-card flex flex-col justify-between rounded-[16px] p-4"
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
                          className="rounded-[8px] p-1.5 transition hover:bg-red-50"
                          style={{ color: 'var(--fg-subtle)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <h3
                        className="mt-2 text-sm font-extrabold"
                        style={{ color: 'var(--fg)' }}
                      >
                        {work.title}
                      </h3>
                      <p
                        className="mt-1 text-xs"
                        style={{ color: 'var(--fg-muted)' }}
                      >
                        {work.offerText}
                      </p>
                      <p
                        className="tabular-nums mt-2 text-[11px]"
                        style={{ color: 'var(--fg-subtle)' }}
                      >
                        套用模板：{work.templateTitle} ·{' '}
                        {new Date(work.createdAt).toLocaleString('zh-CN', {
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
                      <button
                        type="button"
                        onClick={() => onReopenWorkInStudio(work)}
                        className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-[10px] text-xs font-bold transition"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent)',
                        }}
                      >
                        <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                        打开继续编辑或重新导出
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Bookmarked Templates */}
          <div>
            <h2
              className="text-base font-extrabold"
              style={{ color: 'var(--fg)' }}
            >
              我收藏的爆款模板（{bookmarkedTemplates.length}）
            </h2>
            {bookmarkedTemplates.length === 0 ? (
              <div className="zh-card mt-3 rounded-[16px] p-6 text-center">
                <p className="text-xs" style={{ color: 'var(--fg-muted)' }}>
                  在「选爆款」页面点右上角书签图标，常拍的好模板就会安静地躺在这里。
                </p>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                {bookmarkedTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="zh-card flex items-center justify-between gap-3 rounded-[16px] p-4"
                  >
                    <div className="min-w-0">
                      <p
                        className="text-[11px] font-semibold"
                        style={{ color: 'var(--accent)' }}
                      >
                        {tpl.scenarioTag}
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
                        className="flex h-9 w-9 items-center justify-center rounded-[10px] border"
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
                        className="zh-btn-primary min-h-9 rounded-[10px] px-3 text-xs font-bold"
                      >
                        剪同款
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* SECTION 3: MERCHANT TOOLS */}
      {section === 'tools' && (
        <section
          className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
          aria-label="门店营销小工具"
        >
          {/* Tool Selector Sidebar */}
          <div className="space-y-2 lg:col-span-3">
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
                  className="flex w-full items-start gap-3 rounded-[14px] border p-3.5 text-left transition"
                  style={{
                    backgroundColor: active
                      ? 'var(--surface-tint)'
                      : 'var(--surface)',
                    borderColor: active ? 'var(--accent)' : 'var(--border)',
                  }}
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
                    style={{
                      backgroundColor: active
                        ? 'var(--accent)'
                        : 'var(--surface-subtle)',
                      color: active ? 'var(--accent-ink)' : 'var(--fg-muted)',
                    }}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span
                      className="block text-sm font-bold"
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

          {/* Active Tool Panel */}
          <div className="zh-card rounded-[20px] p-6 lg:col-span-9">
            {activeTool === 'copy' && (
              <div>
                <h2
                  className="text-lg font-extrabold"
                  style={{ color: 'var(--fg)' }}
                >
                  输入店里想推的招牌，马上出 3 套口播脚本
                </h2>
                <form
                  onSubmit={handleGenerateScripts}
                  className="mt-4 flex flex-col gap-3 sm:flex-row"
                >
                  <label htmlFor="tool-product-input" className="sr-only">
                    想推广的招牌菜、套餐或活动
                  </label>
                  <input
                    id="tool-product-input"
                    type="text"
                    value={productInput}
                    onChange={(e) => setProductInput(e.target.value)}
                    placeholder="例如：炭锅羊蝎子双人餐 88 元 / 新客美甲 68 元不限款"
                    className="min-h-11 flex-1 rounded-[12px] border px-4 text-sm"
                    style={{
                      backgroundColor: 'var(--surface-subtle)',
                      borderColor: 'var(--border)',
                      color: 'var(--fg)',
                    }}
                  />
                  <button
                    type="submit"
                    className="zh-btn-primary inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-[12px] px-5 text-sm font-bold"
                  >
                    <Wand2 className="h-4 w-4" aria-hidden="true" />
                    生成 3 套脚本
                  </button>
                </form>

                {scripts.length === 0 ? (
                  <p
                    className="mt-6 rounded-[14px] p-5 text-center text-xs"
                    style={{
                      backgroundColor: 'var(--surface-subtle)',
                      color: 'var(--fg-muted)',
                    }}
                  >
                    在上方写一句你的招牌产品或优惠价，点「生成 3 套脚本」，直接拿去念就能拍。
                  </p>
                ) : (
                  <div className="mt-5 space-y-3">
                    {scripts.map((s) => (
                      <div
                        key={s.style}
                        className="rounded-[14px] border p-4"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                            style={{
                              backgroundColor: 'var(--accent-soft)',
                              color: 'var(--accent)',
                            }}
                          >
                            {s.style}
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await navigator.clipboard.writeText(
                                `${s.title}\n${s.body}`,
                              );
                              onToast('success', '已复制这条口播脚本');
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold"
                            style={{ color: 'var(--fg-muted)' }}
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            复制文案
                          </button>
                        </div>
                        <h3
                          className="mt-2 text-sm font-extrabold"
                          style={{ color: 'var(--fg)' }}
                        >
                          {s.title}
                        </h3>
                        <p
                          className="mt-1 text-xs leading-relaxed"
                          style={{ color: 'var(--fg-muted)' }}
                        >
                          {s.body}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTool === 'cover' && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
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
                      className="min-h-11 w-full rounded-[10px] border px-3.5 text-sm"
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
                      className="min-h-11 w-full rounded-[10px] border px-3.5 text-sm"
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
                          className="min-h-9 rounded-[10px] border px-3 text-xs font-bold transition"
                          style={{
                            backgroundColor:
                              coverThemeIdx === idx
                                ? 'var(--surface-tint)'
                                : 'var(--surface)',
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
                          className="h-12 rounded-[10px] border px-3 text-xs font-semibold"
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
                            className="h-12 w-12 overflow-hidden rounded-[10px] border-2"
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
                    className="zh-btn-primary inline-flex min-h-11 items-center gap-2 rounded-[12px] px-5 text-sm font-bold"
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
                    className="aspect-[3/4] w-full max-w-[260px] rounded-[16px] border shadow-md"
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
                      每个镜头竖屏拍 3 秒，拍完拖进「做视频」立刻成片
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
                        className="min-h-9 rounded-full border px-3 text-xs font-semibold transition"
                        style={{
                          backgroundColor:
                            shotIndustry === ind
                              ? 'var(--fg)'
                              : 'var(--surface)',
                          borderColor:
                            shotIndustry === ind
                              ? 'var(--fg)'
                              : 'var(--border)',
                          color:
                            shotIndustry === ind
                              ? 'var(--surface)'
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
                        className="flex items-start gap-3 rounded-[14px] border p-4 text-left transition"
                        style={{
                          backgroundColor: done
                            ? 'var(--success-soft)'
                            : 'var(--surface)',
                          borderColor: done ? 'var(--success)' : 'var(--border)',
                        }}
                      >
                        <CheckCircle2
                          className="mt-0.5 h-5 w-5 shrink-0"
                          style={{
                            color: done ? 'var(--success)' : 'var(--border-strong)',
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
                    className="w-full rounded-[12px] border p-3.5 text-sm leading-relaxed"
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
                    className="zh-btn-primary inline-flex min-h-11 items-center gap-2 rounded-[12px] px-5 text-sm font-bold"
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
        </section>
      )}
    </div>
  );
}
