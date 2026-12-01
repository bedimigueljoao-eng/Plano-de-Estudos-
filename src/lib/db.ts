import { ActiveTimerState, WorkspaceData } from '../types/study';

const DB_NAME = 'trilhafoco-db';
const DB_VERSION = 1;
const STORE_WORKSPACE = 'workspace';
const STORE_PDFS = 'pdfs';
const WORKSPACE_KEY = 'main';
const TIMER_STORAGE_KEY = 'trilhafoco_active_timer_v1';
const THEME_STORAGE_KEY = 'trilhafoco_theme_v1';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível neste navegador.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_WORKSPACE)) {
        db.createObjectStore(STORE_WORKSPACE);
      }
      if (!db.objectStoreNames.contains(STORE_PDFS)) {
        db.createObjectStore(STORE_PDFS);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Falha ao abrir banco local.'));
  });
}

export async function loadWorkspace(): Promise<WorkspaceData | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_WORKSPACE, 'readonly');
      const store = tx.objectStore(STORE_WORKSPACE);
      const req = store.get(WORKSPACE_KEY);
      req.onsuccess = () => resolve((req.result as WorkspaceData) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    const fallback = localStorage.getItem('trilhafoco_workspace_fallback');
    return fallback ? (JSON.parse(fallback) as WorkspaceData) : null;
  }
}

export async function saveWorkspace(data: WorkspaceData): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_WORKSPACE, 'readwrite');
      const store = tx.objectStore(STORE_WORKSPACE);
      const req = store.put(data, WORKSPACE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    localStorage.setItem('trilhafoco_workspace_fallback', JSON.stringify(data));
  }
}

export async function savePdfBlob(blobId: string, blob: Blob): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PDFS, 'readwrite');
    const store = tx.objectStore(STORE_PDFS);
    const req = store.put(blob, blobId);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function loadPdfBlob(blobId: string): Promise<Blob | null> {
  const db = await openDB();
  return await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PDFS, 'readonly');
    const store = tx.objectStore(STORE_PDFS);
    const req = store.get(blobId);
    req.onsuccess = () => resolve((req.result as Blob) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function deletePdfBlob(blobId: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PDFS, 'readwrite');
    const store = tx.objectStore(STORE_PDFS);
    const req = store.delete(blobId);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function clearAllPdfs(): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PDFS, 'readwrite');
    const store = tx.objectStore(STORE_PDFS);
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export interface ExportBundle {
  app: 'TrilhaFoco';
  exportedAt: number;
  workspace: WorkspaceData;
  pdfs: Record<string, { base64: string; type: string }>;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64: string, type = 'application/pdf'): Blob {
  const byteChars = atob(base64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  return new Blob([new Uint8Array(byteNumbers)], { type });
}

export async function exportWorkspaceBundle(workspace: WorkspaceData): Promise<ExportBundle> {
  const pdfs: Record<string, { base64: string; type: string }> = {};
  for (const mat of workspace.materials) {
    if (mat.type === 'pdf' && mat.pdfBlobId) {
      try {
        const blob = await loadPdfBlob(mat.pdfBlobId);
        if (blob && blob.size <= 15 * 1024 * 1024) {
          const base64 = await blobToBase64(blob);
          pdfs[mat.pdfBlobId] = { base64, type: blob.type || 'application/pdf' };
        }
      } catch {
        // Ignore missing blob on export
      }
    }
  }
  return {
    app: 'TrilhaFoco',
    exportedAt: Date.now(),
    workspace,
    pdfs,
  };
}

export async function importWorkspaceBundle(bundle: ExportBundle): Promise<WorkspaceData> {
  if (!bundle || bundle.app !== 'TrilhaFoco' || !bundle.workspace) {
    throw new Error('Arquivo de backup inválido para o TrilhaFoco.');
  }
  if (bundle.pdfs) {
    for (const [blobId, entry] of Object.entries(bundle.pdfs)) {
      if (entry?.base64) {
        const blob = base64ToBlob(entry.base64, entry.type || 'application/pdf');
        await savePdfBlob(blobId, blob);
      }
    }
  }
  await saveWorkspace(bundle.workspace);
  return bundle.workspace;
}

export function loadActiveTimer(): ActiveTimerState | null {
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ActiveTimerState) : null;
  } catch {
    return null;
  }
}

export function saveActiveTimer(state: ActiveTimerState | null): void {
  try {
    if (!state) {
      localStorage.removeItem(TIMER_STORAGE_KEY);
    } else {
      localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadThemePreference(): 'light' | 'dark' {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Default light
  }
  return 'light';
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore
  }
}
