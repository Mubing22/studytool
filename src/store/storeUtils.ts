import { usePathsStore } from './slices/pathsStore'
import { useLessonsStore } from './slices/lessonsStore'
import { useQAStore } from './slices/qaStore'
import { useProgressStore } from './slices/progressStore'
import { useSettingsStore } from './slices/settingsStore'
import { useUIStore } from './slices/uiStore'
import { AIProvider } from '@types/ai'
import type { APIKeyReference } from './slices/settingsStore'

/**
 * Store persistence utilities
 */

/**
 * Export all store data as JSON
 */
export const exportStoreData = () => {
  const paths = usePathsStore.getState()
  const lessons = useLessonsStore.getState()
  const qa = useQAStore.getState()
  const progress = useProgressStore.getState()
  const settings = useSettingsStore.getState()
  const ui = useUIStore.getState()

  return {
    paths: {
      currentPath: paths.currentPath,
      treeNodes: Array.from(paths.treeNodes.entries()),
      pathsList: paths.pathsList,
    },
    lessons: {
      lessons: Array.from(lessons.lessons.entries()),
      currentLessonId: lessons.currentLessonId,
      isStreaming: lessons.isStreaming,
    },
    qa: {
      messages: qa.messages,
      conversationHistory: Array.from(qa.conversationHistory.entries()),
      currentLessonId: qa.currentLessonId,
    },
    progress: {
      progressMap: Array.from(progress.progressMap.entries()),
      testResults: Array.from(progress.testResults.entries()),
    },
    settings: {
      selectedProvider: settings.selectedProvider,
      selectedModel: settings.selectedModel,
      enableWebSearch: settings.enableWebSearch,
      theme: settings.theme,
      fontSize: settings.fontSize,
      animationsEnabled: settings.animationsEnabled,
    },
    ui: {
      currentViewMode: ui.currentViewMode,
      selectedNodeId: ui.selectedNodeId,
      layoutSize: ui.layoutSize,
      sidebarCollapsed: ui.sidebarCollapsed,
    },
  }
}

/**
 * Import store data from JSON
 */
export const importStoreData = (data: any) => {
  try {
    if (data.paths) {
      usePathsStore.getState().setTreeNodes([])
      if (data.paths.currentPath) {
        usePathsStore.getState().setCurrentPath(data.paths.currentPath)
      }
      if (data.paths.pathsList) {
        data.paths.pathsList.forEach((path: any) => {
          usePathsStore.getState().addPath(path)
        })
      }
    }

    if (data.lessons) {
      if (data.lessons.currentLessonId) {
        useLessonsStore.getState().setCurrentLesson(data.lessons.currentLessonId)
      }
    }

    if (data.qa) {
      if (data.qa.messages) {
        useQAStore.getState().addMessages(data.qa.messages)
      }
      if (data.qa.currentLessonId) {
        useQAStore.getState().setCurrentLesson(data.qa.currentLessonId)
      }
    }

    if (data.settings) {
      if (data.settings.selectedProvider) {
        useSettingsStore.getState().setSelectedProvider(data.settings.selectedProvider)
      }
      if (data.settings.selectedModel) {
        useSettingsStore.getState().setSelectedModel(data.settings.selectedModel)
      }
      if (typeof data.settings.enableWebSearch !== 'undefined') {
        useSettingsStore.getState().setEnableWebSearch(data.settings.enableWebSearch)
      }
      if (data.settings.theme) {
        useSettingsStore.getState().setTheme(data.settings.theme)
      }
    }

    if (data.ui) {
      if (data.ui.currentViewMode) {
        useUIStore.getState().setViewMode(data.ui.currentViewMode)
      }
      if (data.ui.layoutSize) {
        useUIStore.getState().setLayoutSize(data.ui.layoutSize)
      }
      if (typeof data.ui.sidebarCollapsed !== 'undefined') {
        useUIStore.getState().setSidebarCollapsed(data.ui.sidebarCollapsed)
      }
    }

    return true
  } catch (error) {
    console.error('Failed to import store data:', error)
    return false
  }
}

/**
 * API Key Management utilities (Keychain integration)
 */

/**
 * Save API key reference to settings store
 * In production, the actual key would be stored in OS keychain
 */
export const saveAPIKeyReference = async (
  provider: AIProvider,
  keychainId: string
) => {
  const reference: APIKeyReference = {
    provider,
    keychainId,
    isEncrypted: true,
    lastValidated: undefined,
  }

  useSettingsStore.getState().setAPIKeyReference(provider, reference)

  // In a real implementation, you would:
  // 1. Call Tauri command to store key in OS keychain
  // 2. Get back a keychain reference ID
  // 3. Store that reference in the settings

  return reference
}

/**
 * Retrieve API key reference from settings
 * Returns the keychain reference, not the actual key
 */
export const getAPIKeyReference = (provider: AIProvider) => {
  return useSettingsStore.getState().getAPIKeyReference(provider)
}

/**
 * Remove API key reference from settings
 */
export const removeAPIKeyReference = (provider: AIProvider) => {
  useSettingsStore.getState().removeAPIKeyReference(provider)

  // In a real implementation, you would:
  // 1. Call Tauri command to remove key from OS keychain
  // 2. Verify successful deletion
}

/**
 * Validate if API key is configured for a provider
 */
export const isAPIKeyConfigured = (provider: AIProvider): boolean => {
  return useSettingsStore.getState().isAPIKeyConfigured(provider)
}

/**
 * Get current configuration status
 */
export const getConfigurationStatus = () => {
  return useSettingsStore.getState().getConfigurationStatus()
}

/**
 * Store subscriptions utilities
 */

/**
 * Subscribe to multiple store changes
 */
export const subscribeToStores = (
  callback: (state: any) => void
) => {
  const unsubscribers = [
    usePathsStore.subscribe(callback),
    useLessonsStore.subscribe(callback),
    useQAStore.subscribe(callback),
    useProgressStore.subscribe(callback),
    useSettingsStore.subscribe(callback),
    useUIStore.subscribe(callback),
  ]

  return () => {
    unsubscribers.forEach((unsub) => unsub())
  }
}

/**
 * Subscribe to specific slice changes
 */
export const subscribeToSlice = <T extends 'paths' | 'lessons' | 'qa' | 'progress' | 'settings' | 'ui'>(
  slice: T,
  callback: (state: any) => void
) => {
  const stores = {
    paths: usePathsStore,
    lessons: useLessonsStore,
    qa: useQAStore,
    progress: useProgressStore,
    settings: useSettingsStore,
    ui: useUIStore,
  }

  return stores[slice].subscribe(callback)
}
