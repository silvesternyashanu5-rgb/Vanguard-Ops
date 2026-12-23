export interface CustomVoiceOverrideRecord {
  key: string;
  operatorId: string;
  lineKey: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  updatedAt: number;
  data: ArrayBuffer;
}

const DB_NAME = 'vanguard_custom_voices_v1';
const STORE_NAME = 'voice_overrides';
const DB_VERSION = 1;

export function buildVoiceSlotKey(operatorId: string, lineKey: string): string {
  return `${operatorId}__${lineKey}`;
}

function openVoiceDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open custom voice store.'));
  });
}

export async function getCustomVoiceOverride(
  operatorId: string,
  lineKey: string
): Promise<CustomVoiceOverrideRecord | null> {
  try {
    const db = await openVoiceDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(buildVoiceSlotKey(operatorId, lineKey));
      req.onsuccess = () => resolve((req.result as CustomVoiceOverrideRecord) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveCustomVoiceOverride(
  operatorId: string,
  lineKey: string,
  data: ArrayBuffer,
  mimeType: string,
  fileName: string
): Promise<CustomVoiceOverrideRecord> {
  const db = await openVoiceDb();
  const record: CustomVoiceOverrideRecord = {
    key: buildVoiceSlotKey(operatorId, lineKey),
    operatorId,
    lineKey,
    fileName: fileName.slice(0, 120) || `${operatorId}_${lineKey}.wav`,
    mimeType: mimeType || 'audio/wav',
    sizeBytes: data.byteLength,
    updatedAt: Date.now(),
    data,
  };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error || new Error('Failed to save custom audio clip.'));
  });
  return record;
}

export async function deleteCustomVoiceOverride(
  operatorId: string,
  lineKey: string
): Promise<void> {
  try {
    const db = await openVoiceDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(buildVoiceSlotKey(operatorId, lineKey));
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore delete failures
  }
}

export async function listCustomVoiceOverrides(): Promise<CustomVoiceOverrideRecord[]> {
  try {
    const db = await openVoiceDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as CustomVoiceOverrideRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}
