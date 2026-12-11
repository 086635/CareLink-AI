import type { MeResponse } from '@carelink/shared-types';

export interface JournalEntry {
  id: string;
  scope: string;
  at: string;
  category: string;
  note: string;
  photo?: File;
}

export function journalScope(user: MeResponse, elderId: string) {
  return JSON.stringify([user.orgId, user.id, elderId]);
}

function openNotebook(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('carelink-personal-notebooks', 1);
    request.onupgradeneeded = () => {
      const entries = request.result.createObjectStore('entries', { keyPath: 'id' });
      entries.createIndex('scope', 'scope');
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

export async function readEntries(scope: string): Promise<JournalEntry[]> {
  const db = await openNotebook();
  try {
    return await new Promise<JournalEntry[]>((resolve, reject) => {
      const request = db.transaction('entries').objectStore('entries').index('scope').getAll(scope);
      request.onsuccess = () =>
        resolve((request.result as JournalEntry[]).sort((a, b) => b.at.localeCompare(a.at)));
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function saveEntry(entry: Omit<JournalEntry, 'id'>) {
  const db = await openNotebook();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('entries', 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      tx.objectStore('entries').add({ ...entry, id: crypto.randomUUID() });
    });
  } finally {
    db.close();
  }
}
