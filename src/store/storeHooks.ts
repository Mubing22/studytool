import { useCallback } from 'react'
import { usePathsStore } from './slices/pathsStore'
import { useLessonsStore } from './slices/lessonsStore'
import { useQAStore } from './slices/qaStore'
import { useProgressStore } from './slices/progressStore'
import { useSettingsStore } from './slices/settingsStore'
import { useUIStore } from './slices/uiStore'
import { TreeNode, Lesson, QAHistory } from '@types'

/**
 * Custom hooks for common store operations
 * These hooks provide convenient access patterns for components
 */

// ==================== Paths Hooks ====================

export const useCurrentPath = () => {
  return usePathsStore((state) => state.currentPath)
}

export const useTreeNodes = () => {
  return usePathsStore((state) => state.treeNodes)
}

export const usePathsList = () => {
  return usePathsStore((state) => state.pathsList)
}

export const useGetNodeById = () => {
  const getNodeById = usePathsStore((state) => state.getNodeById)
  return useCallback((nodeId: string) => getNodeById(nodeId), [getNodeById])
}

export const useGetChildNodes = () => {
  const getChildNodes = usePathsStore((state) => state.getChildNodes)
  return useCallback((parentId: string) => getChildNodes(parentId), [getChildNodes])
}

export const useGetNodeAncestors = () => {
  const getNodeAncestors = usePathsStore((state) => state.getNodeAncestors)
  return useCallback((nodeId: string) => getNodeAncestors(nodeId), [getNodeAncestors])
}

export const usePathsActions = () => {
  return usePathsStore((state) => ({
    setCurrentPath: state.setCurrentPath,
    setTreeNodes: state.setTreeNodes,
    addTreeNode: state.addTreeNode,
    updateTreeNode: state.updateTreeNode,
    deleteTreeNode: state.deleteTreeNode,
    addPath: state.addPath,
    removePath: state.removePath,
    updatePath: state.updatePath,
  }))
}

// ==================== Lessons Hooks ====================

export const useCurrentLesson = () => {
  const currentLessonId = useLessonsStore((state) => state.currentLessonId)
  const lessons = useLessonsStore((state) => state.lessons)
  return currentLessonId ? lessons.get(currentLessonId) : undefined
}

export const useIsStreaming = () => {
  return useLessonsStore((state) => state.isStreaming)
}

export const useStreamingContent = () => {
  return useLessonsStore((state) => state.streamingContent)
}

export const useLessonsActions = () => {
  return useLessonsStore((state) => ({
    addLesson: state.addLesson,
    setCurrentLesson: state.setCurrentLesson,
    getLesson: state.getLesson,
    updateLesson: state.updateLesson,
    deleteLesson: state.deleteLesson,
    startStreaming: state.startStreaming,
    appendStreamingContent: state.appendStreamingContent,
    finishStreaming: state.finishStreaming,
    resetStreamingContent: state.resetStreamingContent,
  }))
}

// ==================== QA Hooks ====================

export const useCurrentQAConversation = () => {
  return useQAStore((state) => state.getCurrentConversation())
}

export const useQAStreamingResponse = () => {
  return useQAStore((state) => state.streamingResponse)
}

export const useQAIsStreaming = () => {
  return useQAStore((state) => state.isStreaming)
}

export const useQASystemPrompt = () => {
  return useQAStore((state) => state.systemPrompt)
}

export const useQAActions = () => {
  return useQAStore((state) => ({
    addMessage: state.addMessage,
    addMessages: state.addMessages,
    setCurrentLesson: state.setCurrentLesson,
    clearConversation: state.clearConversation,
    startStreaming: state.startStreaming,
    appendStreamingResponse: state.appendStreamingResponse,
    finishStreaming: state.finishStreaming,
    resetStreamingResponse: state.resetStreamingResponse,
    setSystemPrompt: state.setSystemPrompt,
  }))
}

// ==================== Progress Hooks ====================

export const useGetNodeProgress = () => {
  const getProgress = useProgressStore((state) => state.getProgress)
  return useCallback((nodeId: string) => getProgress(nodeId), [getProgress])
}

export const useGetPathProgress = () => {
  const getPathProgress = useProgressStore((state) => state.getPathProgress)
  return useCallback((nodeIds: string[]) => getPathProgress(nodeIds), [getPathProgress])
}

export const useCompletedNodes = () => {
  return useProgressStore((state) => state.getCompletedNodes())
}

export const useProgressActions = () => {
  return useProgressStore((state) => ({
    updateProgress: state.updateProgress,
    getProgress: state.getProgress,
    addTestResult: state.addTestResult,
    getTestResults: state.getTestResults,
    setStars: state.setStars,
    addNote: state.addNote,
    recordTimeSpent: state.recordTimeSpent,
    getTimeSpent: state.getTimeSpent,
  }))
}

// ==================== Settings Hooks ====================

export const useSelectedProvider = () => {
  return useSettingsStore((state) => state.selectedProvider)
}

export const useSelectedModel = () => {
  return useSettingsStore((state) => state.selectedModel)
}

export const useEnableWebSearch = () => {
  return useSettingsStore((state) => state.enableWebSearch)
}

export const useTheme = () => {
  return useSettingsStore((state) => state.theme)
}

export const useFontSize = () => {
  return useSettingsStore((state) => state.fontSize)
}

export const useAnimationsEnabled = () => {
  return useSettingsStore((state) => state.animationsEnabled)
}

export const useConfigurationStatus = () => {
  return useSettingsStore((state) => state.getConfigurationStatus())
}

export const useSettingsActions = () => {
  return useSettingsStore((state) => ({
    setSelectedProvider: state.setSelectedProvider,
    setSelectedModel: state.setSelectedModel,
    setAPIKeyReference: state.setAPIKeyReference,
    getAPIKeyReference: state.getAPIKeyReference,
    removeAPIKeyReference: state.removeAPIKeyReference,
    setEnableWebSearch: state.setEnableWebSearch,
    setTheme: state.setTheme,
    setFontSize: state.setFontSize,
    setAnimationsEnabled: state.setAnimationsEnabled,
    setAutoSave: state.setAutoSave,
    validateAPIKey: state.validateAPIKey,
    clearValidationError: state.clearValidationError,
  }))
}

// ==================== UI Hooks ====================

export const useCurrentViewMode = () => {
  return useUIStore((state) => state.currentViewMode)
}

export const useSelectedNodeId = () => {
  return useUIStore((state) => state.selectedNodeId)
}

export const useShowQAPanel = () => {
  return useUIStore((state) => state.showQAPanel)
}

export const useTreeTransform = () => {
  return useUIStore((state) => ({
    scale: state.treeScale,
    position: state.treePosition,
  }))
}

export const useLayoutSize = () => {
  return useUIStore((state) => state.layoutSize)
}

export const useSidebarCollapsed = () => {
  return useUIStore((state) => state.sidebarCollapsed)
}

export const useResponsiveInfo = () => {
  return useUIStore((state) => ({
    isMobile: state.isMobile(),
    isTablet: state.isTablet(),
    isDesktop: state.isDesktop(),
    layoutSize: state.layoutSize,
    windowWidth: state.windowWidth,
    windowHeight: state.windowHeight,
  }))
}

export const useUISnapshot = () => {
  return useUIStore((state) => state.getUISnapshot())
}

export const useUIActions = () => {
  return useUIStore((state) => ({
    setViewMode: state.setViewMode,
    setSelectedNode: state.setSelectedNode,
    setCurrentLesson: state.setCurrentLesson,
    setShowQAPanel: state.setShowQAPanel,
    setTreeScale: state.setTreeScale,
    setTreePosition: state.setTreePosition,
    updateTreeTransform: state.updateTreeTransform,
    resetTreeView: state.resetTreeView,
    setTreeAutoFit: state.setTreeAutoFit,
    setLayoutSize: state.setLayoutSize,
    setWindowDimensions: state.setWindowDimensions,
    setSidebarCollapsed: state.setSidebarCollapsed,
    toggleSidebar: state.toggleSidebar,
    setShowSettings: state.setShowSettings,
    setShowHelpPanel: state.setShowHelpPanel,
    setShowNotifications: state.setShowNotifications,
    startTransition: state.startTransition,
    endTransition: state.endTransition,
  }))
}

// ==================== Combined hooks ====================

/**
 * Hook for learning view that needs paths, lessons, and UI state
 */
export const useLearningView = () => {
  const currentPath = useCurrentPath()
  const currentLesson = useCurrentLesson()
  const selectedNodeId = useSelectedNodeId()
  const viewMode = useCurrentViewMode()
  const pathsActions = usePathsActions()
  const lessonsActions = useLessonsActions()
  const uiActions = useUIActions()

  return {
    currentPath,
    currentLesson,
    selectedNodeId,
    viewMode,
    pathsActions,
    lessonsActions,
    uiActions,
  }
}

/**
 * Hook for QA panel that needs lessons context and QA state
 */
export const useQAView = () => {
  const currentLesson = useCurrentLesson()
  const conversation = useCurrentQAConversation()
  const streamingResponse = useQAStreamingResponse()
  const isStreaming = useQAIsStreaming()
  const systemPrompt = useQASystemPrompt()
  const qaActions = useQAActions()

  return {
    currentLesson,
    conversation,
    streamingResponse,
    isStreaming,
    systemPrompt,
    qaActions,
  }
}

/**
 * Hook for progress tracking that needs nodes and progress state
 */
export const useProgressTracking = (nodeId: string | null) => {
  const progress = useGetNodeProgress()
  const getPathProgress = useGetPathProgress()
  const progressActions = useProgressActions()

  const nodeProgress = nodeId ? progress(nodeId) : undefined

  return {
    nodeProgress,
    getPathProgress,
    progressActions,
  }
}
