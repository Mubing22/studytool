import { invoke, isTauri } from '@tauri-apps/api/core';
import { restorePaths, type Path } from './store';
import { initialProfiles, restoreProfiles, type ModelProfiles } from './modelProfileData';

interface UserData {
  version: 1;
  revision: number;
  paths: Path[];
  settings: Record<string, string>;
  modelProfiles?: ModelProfiles;
}

export type Appearance = 'light' | 'dark' | 'system';
export type TreeWheelMode = 'zoom' | 'scroll';
const defaultPreferences = { appearance: 'system', treeWheelMode: 'zoom' } as const;

const endpoint = '/__studytool/user-data';
let current: UserData & { modelProfiles: ModelProfiles };
let dirty = false;
let saving: Promise<void> | undefined;
let saveError = '';
const listeners = new Set<() => void>();

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function notify() { listeners.forEach(listener => listener()); }
export const getPaths = () => current.paths;
export const getStoredModelProfiles = () => current.modelProfiles;
export const getSaveError = () => saveError;
export function getAppearance(): Appearance {
  const value = current.settings.appearance;
  return value === 'light' || value === 'dark' ? value : defaultPreferences.appearance;
}
export function getTreeWheelMode(): TreeWheelMode {
  return current.settings.treeWheelMode === 'scroll' ? 'scroll' : defaultPreferences.treeWheelMode;
}

async function request<T>(data?: UserData): Promise<T> {
  const args = data && { data, expectedRevision: data.revision };
  if (isTauri()) {
    return invoke<T>(data ? 'write_user_data' : 'read_user_data', args);
  }
  const response = await fetch(endpoint, {
    method: data ? 'PUT' : 'GET',
    headers: { 'X-StudyTool-Storage': '1', ...(data && { 'Content-Type': 'application/json' }) },
    body: args && JSON.stringify(args),
    cache: 'no-store',
  });
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('请通过桌面应用或本地 StudyTool 开发服务器打开');
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result?.error || '无法访问数据文件夹');
  return result;
}

export async function initializeUserData() {
  const file = await request<UserData | null>();
  if (file !== null) {
    const profiles = file.modelProfiles === undefined ? initialProfiles(file.settings) : restoreProfiles(file.modelProfiles);
    const settings = Object.fromEntries(Object.entries(file.settings).filter(([key]) =>
      !/^(provider|webSearch|(apiKey|model|baseUrl|useBaseUrl)_(claude|openai|deepseek))$/.test(key)));
    current = { ...file, paths: restorePaths(file.paths), settings, modelProfiles: profiles };
    return;
  }

  const first = { version: 1 as const, revision: 0, paths: [], settings: { ...defaultPreferences }, modelProfiles: initialProfiles() };
  const revision = await request<number>(first);
  current = { ...first, revision };
}

function warnBeforeClose(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = '';
}

export function flushUserData(): Promise<void> {
  if (saving) return saving;
  saving = (async () => {
    while (dirty) {
      const snapshot = current;
      const revision = await request<number>(snapshot);
      dirty = current !== snapshot;
      current = { ...current, revision };
    }
    saveError = '';
    window.removeEventListener('beforeunload', warnBeforeClose);
  })().catch((error) => {
    saveError = error instanceof Error ? error.message : String(error);
    throw error;
  }).finally(() => {
    saving = undefined;
    notify();
  });
  return saving;
}

function changed() {
  dirty = true;
  window.addEventListener('beforeunload', warnBeforeClose);
  notify();
  return flushUserData();
}

export function updatePaths(update: (paths: Path[]) => Path[]) {
  current = { ...current, paths: update(current.paths) };
  void changed().catch(() => { /* Reported via getSaveError. */ });
}

export function saveModelProfiles(modelProfiles: ModelProfiles) {
  current = { ...current, modelProfiles };
  return changed();
}

function setPreference(key: keyof typeof defaultPreferences, value: string) {
  if (current.settings[key] === value) return;
  current = { ...current, settings: { ...current.settings, [key]: value } };
  void changed().catch(() => { /* Reported via getSaveError. */ });
}
export const setAppearance = (value: Appearance) => setPreference('appearance', value);
export const setTreeWheelMode = (value: TreeWheelMode) => setPreference('treeWheelMode', value);
