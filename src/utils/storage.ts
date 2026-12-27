import type {
  AssetItem,
  EditorSettings,
  ExtensionItem,
  Project,
  ProjectFolder,
  ProjectSnapshot,
  ProjectTemplate,
} from '../types/ide';

const DB_NAME = 'forgeflow_studio_db';
const DB_VERSION = 1;
const SETTINGS_KEY = 'forgeflow_settings_v2';

export const DEFAULT_SETTINGS: EditorSettings = {
  theme: 'dark',
  fontSize: 13,
  fontFamily: 'JetBrains Mono',
  tabSize: 2,
  wordWrap: true,
  lineNumbers: true,
  minimap: true,
  autoSave: true,
  autoSaveDelay: 1200,
  previewAutoRefresh: true,
  previewShowFrame: true,
  terminalFontSize: 12,
  notifications: true,
  showRightPanel: false,
  showBottomPanel: true,
  showExplorer: true,
  sidebarWidth: 216,
  bottomPanelHeight: 200,
  rightPanelWidth: 248,
  splitRatio: 50,
};

export function loadSettings(): EditorSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: EditorSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore quota errors for settings
  }
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('projects')) {
        db.createObjectStore('projects', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('folders')) {
        db.createObjectStore('folders', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('snapshots')) {
        db.createObjectStore('snapshots', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('assets')) {
        db.createObjectStore('assets', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('customTemplates')) {
        db.createObjectStore('customTemplates', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('extensions')) {
        db.createObjectStore('extensions', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getAll<T>(storeName: string): Promise<T[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

async function putItem<T>(storeName: string, item: T): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore storage errors gracefully
  }
}

async function deleteItem(storeName: string, id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore storage errors gracefully
  }
}

async function replaceAll<T>(storeName: string, items: T[]): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore storage errors gracefully
  }
}

export const db = {
  getProjects: () => getAll<Project>('projects'),
  saveProject: (project: Project) => putItem('projects', project),
  deleteProject: (id: string) => deleteItem('projects', id),
  saveAllProjects: (projects: Project[]) => replaceAll('projects', projects),

  getFolders: () => getAll<ProjectFolder>('folders'),
  saveFolder: (folder: ProjectFolder) => putItem('folders', folder),
  deleteFolder: (id: string) => deleteItem('folders', id),

  getSnapshots: () => getAll<ProjectSnapshot>('snapshots'),
  saveSnapshot: (snapshot: ProjectSnapshot) => putItem('snapshots', snapshot),
  deleteSnapshot: (id: string) => deleteItem('snapshots', id),

  getAssets: () => getAll<AssetItem>('assets'),
  saveAsset: (asset: AssetItem) => putItem('assets', asset),
  deleteAsset: (id: string) => deleteItem('assets', id),

  getCustomTemplates: () => getAll<ProjectTemplate>('customTemplates'),
  saveCustomTemplate: (tpl: ProjectTemplate) => putItem('customTemplates', tpl),
  deleteCustomTemplate: (id: string) => deleteItem('customTemplates', id),

  getExtensions: () => getAll<ExtensionItem>('extensions'),
  saveAllExtensions: (exts: ExtensionItem[]) => replaceAll('extensions', exts),
};
