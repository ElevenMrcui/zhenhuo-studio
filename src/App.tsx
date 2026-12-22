import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  Flame,
  FolderKanban,
  Scissors,
  Store,
} from 'lucide-react';
import { BrandMark } from './components/BrandMark';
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
  HubSection,
  MediaAsset,
  StoreProfile,
  ToastAction,
  ToastItem,
  VideoTemplate,
  WorkspaceMode,
} from './types';

export function App() {
  const [mode, setMode] = useState<WorkspaceMode>('discover');
  const [hubSection, setHubSection] = useState<HubSection>('assets');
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
      exists ? '已取消收藏' : '已收藏，可在「素材与工具」随时找回',
    );
  };

  const handleUseTemplate = (template: VideoTemplate) => {
    setSelectedTemplate(template);
    setPreselectedAssetIds([]);
    setMode('studio');
    showToast('info', `已套用「${template.title}」，按 1→2→3 步就能出片`);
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
    showToast('success', `已把 ${assetIds.length} 张门店照片带入制作台`);
  };

  const navItems: {
    key: WorkspaceMode;
    label: string;
    icon: typeof Flame;
  }[] = [
    { key: 'discover', label: '选爆款', icon: Flame },
    { key: 'studio', label: '做视频', icon: Scissors },
    { key: 'hub', label: '素材与工具', icon: FolderKanban },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main-content" className="zh-skip-link">
        跳到主要内容
      </a>

      {/* Calm Single-Row Studio Top Bar */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'oklch(0.996 0.003 68 / 0.92)',
          borderColor: 'var(--border)',
        }}
      >
        <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between gap-3 px-4 md:px-8">
          {/* Left: Brand + Store Switcher */}
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3 md:flex-initial md:gap-4">
            <button
              type="button"
              onClick={() => setMode('discover')}
              className="shrink-0 rounded-[10px] py-1 text-left"
              aria-label="回到帧火选爆款首页"
            >
              <BrandMark />
            </button>

            <span
              className="hidden h-5 w-px sm:block"
              style={{ backgroundColor: 'var(--border)' }}
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={() => setStoreModalOpen(true)}
              className="inline-flex min-h-9 min-w-0 max-w-full items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition hover:bg-black/5 sm:max-w-[230px] sm:px-3"
              style={{
                backgroundColor: 'var(--surface-subtle)',
                borderColor: 'var(--border)',
                color: 'var(--fg)',
              }}
              aria-label="切换或设置当前实体门店"
            >
              <Store
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: 'var(--accent)' }}
                aria-hidden="true"
              />
              <span className="min-w-0 truncate">
                {activeStore.name} · {activeStore.industry}
              </span>
              <ChevronDown
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: 'var(--fg-subtle)' }}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Center: 3-Mode Desktop Navigation */}
          <nav
            aria-label="主工作区切换"
            className="hidden items-center gap-1 rounded-full border p-1 md:flex"
            style={{
              backgroundColor: 'var(--surface-subtle)',
              borderColor: 'var(--border)',
            }}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = mode === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setMode(item.key)}
                  aria-current={active ? 'page' : undefined}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition"
                  style={{
                    backgroundColor: active ? 'var(--surface)' : 'transparent',
                    color: active ? 'var(--accent)' : 'var(--fg-muted)',
                    boxShadow: active ? 'var(--shadow-card)' : 'none',
                  }}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Quiet Contextual Quick Action */}
          <div className="flex shrink-0 items-center gap-2">
            {mode !== 'studio' ? (
              <button
                type="button"
                onClick={() => setMode('studio')}
                className="zh-btn-primary inline-flex min-h-9 items-center gap-1.5 rounded-full px-4 text-xs font-bold"
              >
                <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                直接开始剪
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setHubSection('works');
                  setMode('hub');
                }}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition hover:bg-black/5"
                style={{
                  borderColor: 'var(--border)',
                  color: 'var(--fg-muted)',
                }}
              >
                我的成片（{works.length}）
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="min-w-0 flex-1">
        {mode === 'discover' && (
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

        {mode === 'hub' && (
          <HubView
            section={hubSection}
            onChangeSection={setHubSection}
            activeStore={activeStore}
            assets={assets}
            works={works}
            bookmarks={bookmarks}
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

      {/* Mobile Bottom 3-Mode Bar (<768px) */}
      <nav
        aria-label="移动端主工作区切换"
        className="fixed right-0 bottom-0 left-0 z-30 border-t px-4 py-2 backdrop-blur-md md:hidden"
        style={{
          backgroundColor: 'oklch(0.996 0.003 68 / 0.96)',
          borderColor: 'var(--border)',
        }}
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = mode === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setMode(item.key)}
                aria-current={active ? 'page' : undefined}
                className="flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-[12px] text-[11px] font-bold transition"
                style={{
                  backgroundColor: active
                    ? 'var(--accent-soft)'
                    : 'transparent',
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
