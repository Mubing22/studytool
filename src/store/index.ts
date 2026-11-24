import { create, StoreApi, UseBoundStore } from 'zustand'
import { persist, PersistStorage, createJSONStorage } from 'zustand/middleware'
import { usePathsStore, PathsState } from './slices/pathsStore'
import { useLessonsStore, LessonsState } from './slices/lessonsStore'
import { useQAStore, QAState } from './slices/qaStore'
import { useProgressStore, ProgressState } from './slices/progressStore'
import { useSettingsStore, SettingsState } from './slices/settingsStore'
import { useUIStore, UIState } from './slices/uiStore'

/**
 * Root Store - Combines all slices
 */
export interface RootStore extends PathsState, LessonsState, QAState, ProgressState, SettingsState, UIState {}

/**
 * Combined root store hook
 * Access all slices through a single store instance
 */
export const useStore = (): RootStore => {
  const pathsStore = usePathsStore()
  const lessonsStore = useLessonsStore()
  const qaStore = useQAStore()
  const progressStore = useProgressStore()
  const settingsStore = useSettingsStore()
  const uiStore = useUIStore()

  return {
    // Paths slice
    ...pathsStore,

    // Lessons slice
    ...lessonsStore,

    // QA slice
    ...qaStore,

    // Progress slice
    ...progressStore,

    // Settings slice
    ...settingsStore,

    // UI slice
    ...uiStore,
  }
}

/**
 * Individual store exports for selective subscription
 */
export { usePathsStore } from './slices/pathsStore'
export type { PathsState } from './slices/pathsStore'

export { useLessonsStore } from './slices/lessonsStore'
export type { LessonsState } from './slices/lessonsStore'

export { useQAStore } from './slices/qaStore'
export type { QAState } from './slices/qaStore'

export { useProgressStore } from './slices/progressStore'
export type { ProgressState } from './slices/progressStore'

export { useSettingsStore } from './slices/settingsStore'
export type { SettingsState } from './slices/settingsStore'

export { useUIStore } from './slices/uiStore'
export type { UIState, UIStateSnapshot, ViewMode, LayoutSize } from './slices/uiStore'

/**
 * Store utilities
 */

/**
 * Reset all stores to their initial state
 */
export const resetAllStores = () => {
  usePathsStore.getState().reset()
  useLessonsStore.getState().reset()
  useQAStore.getState().reset()
  useProgressStore.getState().reset()
  useSettingsStore.getState().reset()
  useUIStore.getState().reset()
}

/**
 * Export store states for type definitions
 */
export type { RootStore }
