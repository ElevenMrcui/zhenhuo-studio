import type { MediaAsset } from '../types';

const DB_NAME = 'zhenhuo_studio_media_v2';
const STORE_NAME = 'assets';
const DB_VERSION = 1;

interface StoredMediaRecord {
  id: string;
  storeId: string;
  name: string;
  kind: 'image' | 'video';
  mimeType: string;
  sizeBytes: number;
  createdAt: number;
  blob: Blob;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function listMediaAssets(): Promise<MediaAsset[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as StoredMediaRecord[]).sort(
          (a, b) => b.createdAt - a.createdAt,
        );
        resolve(
          rows.map((r) => ({
            id: r.id,
            storeId: r.storeId,
            name: r.name,
            kind: r.kind,
            mimeType: r.mimeType,
            sizeBytes: r.sizeBytes,
            createdAt: r.createdAt,
            objectUrl: URL.createObjectURL(r.blob),
          })),
        );
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveMediaFile(
  storeId: string,
  file: File,
): Promise<MediaAsset> {
  const kind: 'image' | 'video' = file.type.startsWith('video/')
    ? 'video'
    : 'image';
  const record: StoredMediaRecord = {
    id: `asset_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    storeId,
    name: file.name,
    kind,
    mimeType: file.type,
    sizeBytes: file.size,
    createdAt: Date.now(),
    blob: file,
  };

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Still return usable in-memory URL if IndexedDB is unavailable in private browsing
  }

  return {
    id: record.id,
    storeId: record.storeId,
    name: record.name,
    kind: record.kind,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
    createdAt: record.createdAt,
    objectUrl: URL.createObjectURL(file),
  };
}

export async function restoreMediaAsset(
  asset: MediaAsset,
): Promise<boolean> {
  try {
    const resp = await fetch(asset.objectUrl);
    const blob = await resp.blob();
    const db = await openDb();
    const record: StoredMediaRecord = {
      id: asset.id,
      storeId: asset.storeId,
      name: asset.name,
      kind: asset.kind,
      mimeType: asset.mimeType,
      sizeBytes: asset.sizeBytes,
      createdAt: asset.createdAt,
      blob,
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch {
    return false;
  }
}

export async function deleteMediaAsset(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage cleanup error
  }
}
