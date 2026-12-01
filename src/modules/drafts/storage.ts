"use client";
import { validateDraft, type LocalDraft } from "./contracts";
const DATABASE = "values-creator-drafts";
const STORE = "drafts";
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB)
      return reject(
        new Error(
          "This browser cannot store local drafts. Your files have not been uploaded.",
        ),
      );
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE))
        request.result.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onerror = () =>
      reject(
        new Error(
          "Draft storage could not be opened. Check browser privacy and storage settings.",
        ),
      );
    request.onblocked = () =>
      reject(new Error("Close other VALUES draft tabs and try again."));
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
  });
}
async function transaction<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = operation(tx.objectStore(STORE));
      let result: T;
      request.onsuccess = () => {
        result = request.result;
      };
      tx.oncomplete = () => resolve(result);
      tx.onerror = () =>
        reject(
          new Error(
            "The browser could not save this change. Storage may be full or unavailable. Your original files are unchanged.",
          ),
        );
      tx.onabort = () =>
        reject(new Error("Draft storage was interrupted. Please try again."));
    });
  } finally {
    db.close();
  }
}
export async function saveLocalDraft(draft: LocalDraft): Promise<void> {
  validateDraft(draft);
  await transaction("readwrite", (store) => store.put(draft));
}
export async function listLocalDrafts(): Promise<LocalDraft[]> {
  const records: unknown[] = await transaction("readonly", (store) =>
    store.getAll(),
  );
  return records
    .map((record) => {
      if (
        !record ||
        typeof record !== "object" ||
        !("files" in record) ||
        !Array.isArray(record.files)
      )
        throw new Error(
          "A stored draft needs recovery. Your stored data has not been deleted.",
        );
      // Structured-clone data comes from this origin; validate metadata and every blob again before use.
      const draft = record as LocalDraft;
      validateDraft(draft);
      return draft;
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
export async function deleteLocalDraft(id: string): Promise<void> {
  await transaction("readwrite", (store) => store.delete(id));
}
