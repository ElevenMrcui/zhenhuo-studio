import type { GeneratedWork, StoreProfile } from '../types';

const KEYS = {
  STORES: 'zh_studio_v2_stores',
  ACTIVE_STORE: 'zh_studio_v2_active_store',
  BOOKMARKS: 'zh_studio_v2_bookmarks',
  WORKS: 'zh_studio_v2_works',
} as const;

const DEFAULT_STORE: StoreProfile = {
  id: 'store_default',
  name: '默认门店',
  industry: '全部行业',
  poiAddress: '',
  signatureOffer: '',
  createdAt: 1700000000000,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadStores(): StoreProfile[] {
  const list = safeRead<StoreProfile[]>(KEYS.STORES, []);
  if (list.length === 0) return [DEFAULT_STORE];
  return list;
}

export function saveStores(stores: StoreProfile[]): void {
  localStorage.setItem(KEYS.STORES, JSON.stringify(stores));
}

export function loadActiveStoreId(): string {
  return localStorage.getItem(KEYS.ACTIVE_STORE) || DEFAULT_STORE.id;
}

export function saveActiveStoreId(id: string): void {
  localStorage.setItem(KEYS.ACTIVE_STORE, id);
}

export function loadBookmarks(): string[] {
  return safeRead<string[]>(KEYS.BOOKMARKS, []);
}

export function saveBookmarks(ids: string[]): void {
  localStorage.setItem(KEYS.BOOKMARKS, JSON.stringify(ids));
}

export function loadWorks(): GeneratedWork[] {
  return safeRead<GeneratedWork[]>(KEYS.WORKS, []);
}

export function saveWorks(works: GeneratedWork[]): void {
  localStorage.setItem(KEYS.WORKS, JSON.stringify(works));
}
