import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  Flame,
  Image as ImageIcon,
  LayoutGrid,
  Scissors,
  User,
} from 'lucide-react';
import { BrandMark, StoreLayerIcon } from './components/BrandMark';
import { DiscoverView } from './components/DiscoverView';
import { HubView } from './components/HubView';
import { StoreModal } from './components/StoreModal';
import { StudioView } from './components/StudioView';
import { ToastHost } from './components/ToastHost';
import { VIRAL_TEMPLATES } from './data/templates';
import {
  deleteMediaAsset,
  listMediaAssets,
  restoreMediaAsset,
  saveMediaFile,
} from './lib/mediaDb';
import {
  loadActiveStoreId,
  loadBookmarks,
  loadStores,
  loadWorks,
  saveActiveStoreId,
  saveBookmarks,
  saveStores,
  saveWorks,
} from './lib/storage';
import type {
  GeneratedWork,
  MediaAsset,
  StoreProfile,
  ToastAction,
  ToastItem,
  VideoTemplate,
  WorkspaceMode,
} from './types';

export function App() {
  const [mode, setMode] = useState<WorkspaceMode>('trending');
  const [stores, setStores] = useState<StoreProfile[]>(() => loadStores());
  const [activeStoreId, setActiveStoreId] = useState<string>(() =>
    loadActiveStoreId(),
  );
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks());
  const [works, setWorks] = useState<GeneratedWork[]>(() => loadWorks());
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [storeModalOpen, setStoreModalOpen] = useState(false);

  const [selectedTemplate, setSelectedTemplate] = useState<VideoTemplate>(
    VIRAL_TEMPLATES[0],
  );
  const [preselectedAssetIds, setPreselectedAssetIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (
      type: 'success' | 'info' | 'error',
      message: string,
      action?: ToastAction,
    ) => {
      const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, message, action }]);
      const duration = action ? 5200 : 3000;
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, duration);
    },
    [],
  );

  useEffect(() => {
    let mounted = true;
    listMediaAssets().then((loaded) => {
      if (mounted) setAssets(loaded);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const activeStore = useMemo(
    () => stores.find((s) => s.id === activeStoreId) || stores[0],
    [stores, activeStoreId],
  );

  const handleSelectStore = (id: string) => {
    setActiveStoreId(id);
    saveActiveStoreId(id);
    const chosen = stores.find((s) => s.id === id);
    if (chosen) {
      showToast('success', `已切换为「${chosen.name} · ${chosen.industry}」`);
    }
  };

  const handleAddStore = (payload: Omit<StoreProfile, 'id' | 'createdAt'>) => {
    const nextStore: StoreProfile = {
      ...payload,
      id: `store_${Date.now()}`,
      createdAt: Date.now(),
    };
    const nextList = [nextStore, ...stores];
    setStores(nextList);
    saveStores(nextList);
    setActiveStoreId(nextStore.id);
    saveActiveStoreId(nextStore.id);
    showToast('success', `已启用门店「${nextStore.name}」，做视频时会自动带入`);
  };

  const handleUpdateStore = (
    id: string,
    payload: Omit<StoreProfile, 'id' | 'createdAt'>,
  ) => {
    const nextList = stores.map((s) =>
      s.id === id ? { ...s, ...payload } : s,
    );
    setStores(nextList);
    saveStores(nextList);
    showToast('success', `已更新门店「${payload.name}」资料`);
  };

  const handleDeleteStore = (id: string) => {
    const target = stores.find((s) => s.id === id);
    if (!target) return;
    const prevStores = stores;
    const prevActive = activeStoreId;
    const nextList = stores.filter((s) => s.id !== id);
    if (nextList.length === 0) return;
    setStores(nextList);
    saveStores(nextList);
    if (activeStoreId === id) {
      setActiveStoreId(nextList[0].id);
      saveActiveStoreId(nextList[0].id);
    }
    showToast('info', `已移除门店「${target.name}」`, {
      label: '撤销',
      onClick: () => {
        setStores(prevStores);
        saveStores(prevStores);
        setActiveStoreId(prevActive);
        saveActiveStoreId(prevActive);
      },
    });
  };

  const handleToggleBookmark = (templateId: string) => {
    const exists = bookmarks.includes(templateId);
    const next = exists
      ? bookmarks.filter((id) => id !== templateId)
      : [templateId, ...bookmarks];
    setBookmarks(next);
    saveBookmarks(next);
    showToast(
      exists ? 'info' : 'success',
      exists ? '已取消收藏' : '已收藏到「我的」',
    );
  };

  const handleUseTemplate = (template: VideoTemplate) => {
    setSelectedTemplate(template);
    setPreselectedAssetIds([]);
    setMode('studio');
    showToast('info', `已选中「${template.title}」，填一句卖点就能出片`);
  };

  const handleUploadFiles = async (
    files: FileList | File[],
  ): Promise<MediaAsset[]> => {
    const list = Array.from(files);
    const saved: MediaAsset[] = [];
    for (const file of list) {
      if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
        continue;
      }
      const asset = await saveMediaFile(activeStore.id, file);
      saved.push(asset);
    }
    if (saved.length > 0) {
      setAssets((prev) => [...saved, ...prev]);
      showToast('success', `已存入 ${saved.length} 个门店实拍素材`);
    } else {
      showToast('error', '仅支持常见图片或视频文件，请重新选择');
    }
    return saved;
  };

  const handleDeleteAsset = async (asset: MediaAsset) => {
    await deleteMediaAsset(asset.id);
    setAssets((prev) => prev.filter((a) => a.id !== asset.id));
    setPreselectedAssetIds((prev) => prev.filter((item) => item !== asset.id));

    showToast('info', `已删除素材「${asset.name}」`, {
      label: '撤销',
      onClick: async () => {
        await restoreMediaAsset(asset);
        setAssets((prev) => [asset, ...prev]);
      },
    });
  };

  const handleSaveWork = (work: GeneratedWork) => {
    const next = [work, ...works];
    setWorks(next);
    saveWorks(next);
  };

  const handleDeleteWork = (work: GeneratedWork) => {
    const prevWorks = works;
    const next = works.filter((w) => w.id !== work.id);
    setWorks(next);
    saveWorks(next);

    showToast('info', `已删除成片「${work.title}」`, {
      label: '撤销',
      onClick: () => {
        setWorks(prevWorks);
        saveWorks(prevWorks);
      },
    });
  };

  const handleReopenWorkInStudio = (work: GeneratedWork) => {
    const tpl =
      VIRAL_TEMPLATES.find((t) => t.id === work.templateId) ||
      VIRAL_TEMPLATES[0];
    setSelectedTemplate(tpl);
    setPreselectedAssetIds(
      work.slotAssetIds.filter((id): id is string => Boolean(id)),
    );
    setMode('studio');
    showToast('info', `已重新打开「${work.title}」`);
  };

  const handleSendAssetsToStudio = (assetIds: string[]) => {
    setPreselectedAssetIds(assetIds);
    setMode('studio');
    showToast('success', `已把 ${assetIds.length} 张照片带入「智剪」`);
  };

  const sidebarItems: {
    key: WorkspaceMode;
    label: string;
    icon: typeof Flame;
    badge?: number;
  }[] = [
    { key: 'trending', label: '热门', icon: Flame },
    { key: 'tools', label: '工具', icon: LayoutGrid },
    {
      key: 'assets',
      label: '素材',
      icon: ImageIcon,
      badge: assets.length > 0 ? assets.length : undefined,
    },
    {
      key: 'mine',
      label: '我的',
      icon: User,
      badge: works.length > 0 ? works.length : undefined,
    },
  ];

  return (
    <div className="flex min-h-screen w-full">
      <a href="#main-content" className="zh-skip-link">
        跳到主要内容
      </a>

      {/* DESKTOP LEFT GLASS NAVIGATION RAIL (Preserves 帧火's 5 Modules Naturally on Web) */}
      <aside
        aria-label="桌面侧边导航栏"
        className="zh-glass sticky top-0 hidden h-screen w-[224px] shrink-0 flex-col justify-between px-4 py-6 lg:flex"
      >
        <div>
          {/* 帧火 Brand */}
          <button
            type="button"
            onClick={() => setMode('trending')}
            className="mb-5 flex items-center rounded-[12px] px-2 py-1 text-left"
            aria-label="返回帧火热门首页"
          >
            <BrandMark />
          </button>

          {/* Store / Industry Switcher Pill (Direct Homage to 帧火 Mini Program Header) */}
          <button
            type="button"
            onClick={() => setStoreModalOpen(true)}
            aria-label="切换或设置当前门店与行业"
            className="mb-5 flex w-full items-center justify-between gap-2 rounded-[14px] border bg-white/90 px-3 py-2.5 text-left shadow-xs transition hover:border-black/15"
            style={{ borderColor: 'var(--border)' }}
          >
            <span className="flex min-w-0 items-center gap-2">
              <StoreLayerIcon />
              <span className="min-w-0">
                <span
                  className="block truncate text-xs font-extrabold"
                  style={{ color: 'var(--fg)' }}
                >
                  {activeStore.name}
                </span>
                <span
                  className="block truncate text-[11px]"
                  style={{ color: 'var(--fg-muted)' }}
                >
                  {activeStore.industry}
                </span>
              </span>
            </span>
            <ChevronDown
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: 'var(--fg-subtle)' }}
              aria-hidden="true"
            />
          </button>

          {/* Signature 帧火 Flame CTA: 一键智剪 */}
          <button
            type="button"
            onClick={() => setMode('studio')}
            aria-current={mode === 'studio' ? 'page' : undefined}
            className="zh-btn-primary mb-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-extrabold"
          >
            <Scissors className="h-4 w-4" aria-hidden="true" />
            一键智剪
          </button>

          {/* Clean 4 Module Links */}
          <nav aria-label="帧火功能模块" className="space-y-1">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = mode === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setMode(item.key)}
                  aria-current={active ? 'page' : undefined}
                  className="flex min-h-11 w-full items-center justify-between rounded-[14px] px-3.5 text-sm font-bold transition"
                  style={{
                    backgroundColor: active
                      ? 'var(--accent-soft)'
                      : 'transparent',
                    color: active ? 'var(--accent)' : 'var(--fg-muted)',
                  }}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    {item.label}
                  </span>
                  {typeof item.badge === 'number' && (
                    <span
                      className="tabular-nums rounded-full px-2 py-0.5 text-[11px] font-bold"
                      style={{
                        backgroundColor: active
                          ? 'rgba(255,61,26,0.14)'
                          : 'var(--surface-subtle)',
                        color: active ? 'var(--accent)' : 'var(--fg-muted)',
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Quiet Merchant Reassurance Card */}
        <div
          className="rounded-[16px] p-3.5 text-xs leading-relaxed"
          style={{
            backgroundColor: 'var(--surface-subtle)',
            color: 'var(--fg-muted)',
          }}
        >
          <p className="font-bold" style={{ color: 'var(--fg)' }}>
            不会剪辑也能用
          </p>
          <p className="mt-1 text-[11px]">
            挑喜欢的风格 → 填一句卖点 → 拖入照片，1 分钟导出竖屏大片。
          </p>
        </div>
      </aside>

      {/* RIGHT MAIN CONTENT COLUMN */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile / Tablet Compact Top Bar (<1024px) */}
        <header
          className="zh-glass sticky top-0 z-30 flex h-15 items-center justify-between gap-2 px-4 lg:hidden"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMode('trending')}
              className="shrink-0"
              aria-label="回到帧火热门首页"
            >
              <BrandMark />
            </button>

            <button
              type="button"
              onClick={() => setStoreModalOpen(true)}
              className="inline-flex min-h-9 min-w-0 max-w-full items-center gap-1.5 rounded-full border bg-white/90 px-3 text-xs font-bold"
              style={{ borderColor: 'var(--border)', color: 'var(--fg)' }}
              aria-label="切换门店与行业"
            >
              <StoreLayerIcon />
              <span className="min-w-0 truncate">
                {activeStore.name}-{activeStore.industry}
              </span>
              <ChevronDown
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: 'var(--fg-subtle)' }}
                aria-hidden="true"
              />
            </button>
          </div>
        </header>

        <main id="main-content" className="min-w-0 flex-1">
          {mode === 'trending' && (
            <DiscoverView
              activeStore={activeStore}
              bookmarks={bookmarks}
              onToggleBookmark={handleToggleBookmark}
              onUseTemplate={handleUseTemplate}
              onToast={showToast}
            />
          )}

          {mode === 'studio' && (
            <StudioView
              activeStore={activeStore}
              initialTemplate={selectedTemplate}
              assets={assets}
              preselectedAssetIds={preselectedAssetIds}
              onUploadFiles={handleUploadFiles}
              onSaveWork={handleSaveWork}
              onOpenStoreModal={() => setStoreModalOpen(true)}
              onToast={showToast}
            />
          )}

          {(mode === 'tools' || mode === 'assets' || mode === 'mine') && (
            <HubView
              section={mode}
              activeStore={activeStore}
              stores={stores}
              assets={assets}
              works={works}
              bookmarks={bookmarks}
              onOpenStoreModal={() => setStoreModalOpen(true)}
              onUploadFiles={handleUploadFiles}
              onDeleteAsset={handleDeleteAsset}
              onSendAssetsToStudio={handleSendAssetsToStudio}
              onDeleteWork={handleDeleteWork}
              onReopenWorkInStudio={handleReopenWorkInStudio}
              onUseTemplate={handleUseTemplate}
              onToggleBookmark={handleToggleBookmark}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* MOBILE / TABLET FLOATING GLASS PILL BAR (Authentic 帧火 5-Tab Bar with Center Raised Red Scissors!) */}
      <nav
        aria-label="移动端底部导航"
        className="fixed right-3 bottom-3 left-3 z-30 lg:hidden"
      >
        <div className="zh-glass mx-auto grid max-w-md grid-cols-5 items-center rounded-full px-2 py-1.5 shadow-lg">
          {[
            { key: 'trending' as const, label: '热门', icon: Flame },
            { key: 'tools' as const, label: '工具', icon: LayoutGrid },
            { key: 'studio' as const, label: '智剪', icon: Scissors, hero: true },
            { key: 'assets' as const, label: '素材', icon: ImageIcon },
            { key: 'mine' as const, label: '我的', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const active = mode === item.key;
            if (item.hero) {
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setMode(item.key)}
                  aria-current={active ? 'page' : undefined}
                  className="flex flex-col items-center justify-center"
                >
                  <span className="zh-btn-primary -mt-4 flex h-11 w-14 items-center justify-center rounded-full">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span
                    className="mt-0.5 text-[11px] font-extrabold"
                    style={{ color: active ? 'var(--accent)' : 'var(--fg)' }}
                  >
                    {item.label}
                  </span>
                </button>
              );
            }
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setMode(item.key)}
                aria-current={active ? 'page' : undefined}
                className="flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-bold transition"
                style={{
                  color: active ? 'var(--accent)' : 'var(--fg-muted)',
                }}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      <StoreModal
        open={storeModalOpen}
        stores={stores}
        activeStoreId={activeStore.id}
        onClose={() => setStoreModalOpen(false)}
        onSelectStore={handleSelectStore}
        onAddStore={handleAddStore}
        onUpdateStore={handleUpdateStore}
        onDeleteStore={handleDeleteStore}
      />

      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
