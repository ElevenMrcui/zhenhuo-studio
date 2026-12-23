import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, MapPin, Plus, Store, Tag, Trash2, X } from 'lucide-react';
import { INDUSTRIES } from '../data/templates';
import type { IndustryKey, StoreProfile } from '../types';

interface StoreModalProps {
  open: boolean;
  stores: StoreProfile[];
  activeStoreId: string;
  onClose: () => void;
  onSelectStore: (id: string) => void;
  onAddStore: (payload: Omit<StoreProfile, 'id' | 'createdAt'>) => void;
  onUpdateStore: (
    id: string,
    payload: Omit<StoreProfile, 'id' | 'createdAt'>,
  ) => void;
  onDeleteStore: (id: string) => void;
}

export function StoreModal({
  open,
  stores,
  activeStoreId,
  onClose,
  onSelectStore,
  onAddStore,
  onUpdateStore,
  onDeleteStore,
}: StoreModalProps) {
  const [mode, setMode] = useState<'list' | 'create' | 'edit'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState<IndustryKey>('餐饮美食');
  const [poiAddress, setPoiAddress] = useState('');
  const [signatureOffer, setSignatureOffer] = useState('');
  const [nameError, setNameError] = useState('');
  const [touchedName, setTouchedName] = useState(false);

  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode('list');
    setNameError('');
    setTouchedName(false);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open && (mode === 'create' || mode === 'edit')) {
      setTimeout(() => nameInputRef.current?.focus(), 40);
    }
  }, [open, mode]);

  if (!open) return null;

  const startCreate = () => {
    setMode('create');
    setEditingId(null);
    setName('');
    setIndustry('餐饮美食');
    setPoiAddress('');
    setSignatureOffer('');
    setNameError('');
    setTouchedName(false);
  };

  const startEdit = (store: StoreProfile) => {
    setMode('edit');
    setEditingId(store.id);
    setName(store.name === '默认门店' ? '' : store.name);
    setIndustry(store.industry === '全部行业' ? '餐饮美食' : store.industry);
    setPoiAddress(store.poiAddress);
    setSignatureOffer(store.signatureOffer);
    setNameError('');
    setTouchedName(false);
  };

  const validateName = (val: string) => {
    if (!val.trim()) {
      return '请填写你的门店名称，方便自动写进视频标题与定位';
    }
    return '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouchedName(true);
    const err = validateName(name);
    setNameError(err);
    if (err) {
      nameInputRef.current?.focus();
      return;
    }

    const payload = {
      name: name.trim(),
      industry,
      poiAddress: poiAddress.trim(),
      signatureOffer: signatureOffer.trim(),
    };

    if (mode === 'edit' && editingId) {
      onUpdateStore(editingId, payload);
    } else {
      onAddStore(payload);
    }
    setMode('list');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'oklch(0.15 0.01 40 / 0.45)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="store-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="zh-elevated w-full max-w-lg rounded-[24px] p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="store-modal-title"
              className="text-lg font-extrabold"
              style={{ color: 'var(--fg)' }}
            >
              {mode === 'list'
                ? '切换或设置你的门店'
                : mode === 'edit'
                  ? '完善门店信息'
                  : '添加一家新门店'}
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--fg-muted)' }}>
              填好一次，做视频时自动带入店名、商圈位置和招牌优惠
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭门店设置弹窗"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] transition hover:bg-black/5"
            style={{ color: 'var(--fg-muted)' }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {mode === 'list' ? (
          <div className="mt-5 space-y-3">
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {stores.map((store) => {
                const active = store.id === activeStoreId;
                return (
                  <div
                    key={store.id}
                    className="flex items-center justify-between gap-3 rounded-[16px] border p-3.5 transition"
                    style={{
                      backgroundColor: active
                        ? 'var(--surface-tint)'
                        : 'var(--surface)',
                      borderColor: active
                        ? 'var(--accent)'
                        : 'var(--border)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectStore(store.id);
                        onClose();
                      }}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      <span
                        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
                        style={{
                          backgroundColor: active
                            ? 'var(--accent)'
                            : 'var(--surface-subtle)',
                          color: active ? 'var(--accent-ink)' : 'var(--fg-muted)',
                        }}
                      >
                        <Store className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span
                            className="truncate text-sm font-bold"
                            style={{ color: 'var(--fg)' }}
                          >
                            {store.name}
                          </span>
                          <span
                            className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                            style={{
                              backgroundColor: 'var(--surface-subtle)',
                              color: 'var(--fg-muted)',
                            }}
                          >
                            {store.industry}
                          </span>
                        </span>
                        <span
                          className="mt-1 block truncate text-xs"
                          style={{ color: 'var(--fg-muted)' }}
                        >
                          {store.poiAddress || store.signatureOffer
                            ? [store.poiAddress, store.signatureOffer]
                                .filter(Boolean)
                                .join(' · ')
                            : '点击右侧「补充资料」即可自动带入店名和优惠'}
                        </span>
                      </span>
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(store)}
                        className="rounded-[10px] border px-2.5 py-1.5 text-xs font-semibold transition hover:bg-black/5"
                        style={{
                          borderColor: 'var(--border)',
                          color: 'var(--fg-muted)',
                        }}
                      >
                        {store.name === '默认门店' ? '补充资料' : '修改'}
                      </button>
                      {stores.length > 1 && store.id !== 'store_default' && (
                        <button
                          type="button"
                          onClick={() => onDeleteStore(store.id)}
                          aria-label={`删除门店 ${store.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-[10px] transition hover:bg-red-50"
                          style={{ color: 'var(--fg-subtle)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                      {active && (
                        <span
                          className="flex h-6 w-6 items-center justify-center rounded-full"
                          style={{
                            backgroundColor: 'var(--accent)',
                            color: 'var(--accent-ink)',
                          }}
                          aria-label="当前使用中"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={startCreate}
              className="zh-btn-primary flex min-h-11 w-full items-center justify-center gap-2 rounded-[12px] px-4 py-2.5 text-sm font-bold"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              添加我的实体门店
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div>
              <label
                htmlFor="store-name-input"
                className="mb-1.5 block text-sm font-semibold"
                style={{ color: 'var(--fg)' }}
              >
                门店名称 <span style={{ color: 'var(--accent)' }}>*</span>
              </label>
              <input
                ref={nameInputRef}
                id="store-name-input"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (touchedName && nameError) {
                    setNameError(validateName(e.target.value));
                  }
                }}
                onBlur={() => {
                  setTouchedName(true);
                  setNameError(validateName(name));
                }}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? 'store-name-err' : undefined}
                placeholder="例如：老城炭锅羊蝎子（望京店）"
                className="min-h-11 w-full rounded-[10px] border px-3.5 text-sm"
                style={{
                  backgroundColor: 'var(--surface-subtle)',
                  borderColor: nameError ? 'var(--danger)' : 'var(--border)',
                  color: 'var(--fg)',
                }}
              />
              {nameError && (
                <p
                  id="store-name-err"
                  className="mt-1.5 text-xs font-medium"
                  style={{ color: 'var(--danger)' }}
                >
                  {nameError}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="store-industry-select"
                className="mb-1.5 block text-sm font-semibold"
                style={{ color: 'var(--fg)' }}
              >
                所属行业
              </label>
              <div className="relative">
                <select
                  id="store-industry-select"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value as IndustryKey)}
                  className="h-11 w-full appearance-none rounded-[10px] border pr-10 pl-3.5 text-sm leading-normal"
                  style={{
                    backgroundColor: 'var(--surface-subtle)',
                    borderColor: 'var(--border)',
                    color: 'var(--fg)',
                  }}
                >
                  {INDUSTRIES.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2"
                  style={{ color: 'var(--fg-muted)' }}
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="store-poi-input"
                  className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold"
                  style={{ color: 'var(--fg)' }}
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  所在商圈 / 地址
                </label>
                <input
                  id="store-poi-input"
                  type="text"
                  value={poiAddress}
                  onChange={(e) => setPoiAddress(e.target.value)}
                  placeholder="例如：万达广场 2 楼东侧"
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
                  htmlFor="store-offer-input"
                  className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold"
                  style={{ color: 'var(--fg)' }}
                >
                  <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                  招牌优惠 / 套餐
                </label>
                <input
                  id="store-offer-input"
                  type="text"
                  value={signatureOffer}
                  onChange={(e) => setSignatureOffer(e.target.value)}
                  placeholder="例如：双人餐 88 元团购"
                  className="min-h-11 w-full rounded-[10px] border px-3.5 text-sm"
                  style={{
                    backgroundColor: 'var(--surface-subtle)',
                    borderColor: 'var(--border)',
                    color: 'var(--fg)',
                  }}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setMode('list')}
                className="min-h-11 rounded-[10px] border px-4 text-sm font-semibold transition hover:bg-black/5"
                style={{
                  borderColor: 'var(--border)',
                  color: 'var(--fg-muted)',
                }}
              >
                返回列表
              </button>
              <button
                type="submit"
                className="zh-btn-primary min-h-11 rounded-[10px] px-5 text-sm font-bold"
              >
                保存并使用该门店
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
