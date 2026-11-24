import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ViewMode = 'tree' | 'lesson' | 'test' | 'qa' | 'dashboard'
export type LayoutSize = 'mobile' | 'tablet' | 'desktop'

export interface UIStateSnapshot {
  currentViewMode: ViewMode
  selectedNodeId: string | null
  currentLessonId: string | null
  showQAPanel: boolean
  treeScale: number
  treePosition: { x: number; y: number }
  layoutSize: LayoutSize
  sidebarCollapsed: boolean
  showSettings: boolean
  showHelpPanel: boolean
}

export interface UIState {
  // Current View State
  currentViewMode: ViewMode
  selectedNodeId: string | null
  currentLessonId: string | null
  showQAPanel: boolean

  // Tree View State
  treeScale: number
  treePosition: { x: number; y: number }
  treeAutoFit: boolean

  // Responsive State
  layoutSize: LayoutSize
  windowWidth: number
  windowHeight: number
  sidebarCollapsed: boolean

  // Modal/Panel State
  showSettings: boolean
  showHelpPanel: boolean
  showNotifications: boolean

  // Transitional states
  isTransitioning: boolean
  transitionDuration: number

  // Actions - View Management
  setViewMode: (mode: ViewMode) => void
  setSelectedNode: (nodeId: string | null) => void
  setCurrentLesson: (lessonId: string | null) => void
  setShowQAPanel: (show: boolean) => void

  // Actions - Tree Transform
  setTreeScale: (scale: number) => void
  setTreePosition: (position: { x: number; y: number }) => void
  updateTreeTransform: (scale: number, position: { x: number; y: number }) => void
  resetTreeView: () => void
  setTreeAutoFit: (enabled: boolean) => void

  // Actions - Responsive
  setLayoutSize: (size: LayoutSize) => void
  setWindowDimensions: (width: number, height: number) => void
  setSidebarCollapsed: (collapsed: boolean) => void
  toggleSidebar: () => void

  // Actions - Modals/Panels
  setShowSettings: (show: boolean) => void
  setShowHelpPanel: (show: boolean) => void
  setShowNotifications: (show: boolean) => void

  // Actions - Transitions
  startTransition: (duration?: number) => void
  endTransition: () => void

  // Selectors
  getUISnapshot: () => UIStateSnapshot
  isMobile: () => boolean
  isTablet: () => boolean
  isDesktop: () => boolean

  reset: () => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      currentViewMode: 'tree',
      selectedNodeId: null,
      currentLessonId: null,
      showQAPanel: false,
      treeScale: 1,
      treePosition: { x: 0, y: 0 },
      treeAutoFit: true,
      layoutSize: 'desktop',
      windowWidth: 1024,
      windowHeight: 768,
      sidebarCollapsed: false,
      showSettings: false,
      showHelpPanel: false,
      showNotifications: true,
      isTransitioning: false,
      transitionDuration: 300,

      setViewMode: (mode) => set({ currentViewMode: mode }),

      setSelectedNode: (nodeId) => set({ selectedNodeId: nodeId }),

      setCurrentLesson: (lessonId) => set({ currentLessonId: lessonId }),

      setShowQAPanel: (show) => set({ showQAPanel: show }),

      setTreeScale: (scale) => {
        const clamped = Math.max(0.1, Math.min(5, scale))
        set({ treeScale: clamped, treeAutoFit: false })
      },

      setTreePosition: (position) => {
        set({ treePosition: position, treeAutoFit: false })
      },

      updateTreeTransform: (scale, position) => {
        set({
          treeScale: Math.max(0.1, Math.min(5, scale)),
          treePosition: position,
          treeAutoFit: false,
        })
      },

      resetTreeView: () => {
        set({
          treeScale: 1,
          treePosition: { x: 0, y: 0 },
          treeAutoFit: true,
        })
      },

      setTreeAutoFit: (enabled) => set({ treeAutoFit: enabled }),

      setLayoutSize: (size) => set({ layoutSize: size }),

      setWindowDimensions: (width, height) => {
        set({ windowWidth: width, windowHeight: height })

        // Auto-detect layout size based on width
        let newSize: LayoutSize = 'desktop'
        if (width < 768) {
          newSize = 'mobile'
        } else if (width < 1024) {
          newSize = 'tablet'
        }
        set({ layoutSize: newSize })
      },

      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

      toggleSidebar: () => {
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed }))
      },

      setShowSettings: (show) => set({ showSettings: show }),

      setShowHelpPanel: (show) => set({ showHelpPanel: show }),

      setShowNotifications: (show) => set({ showNotifications: show }),

      startTransition: (duration) => {
        set({
          isTransitioning: true,
          transitionDuration: duration || 300,
        })
      },

      endTransition: () => {
        set({ isTransitioning: false })
      },

      getUISnapshot: () => {
        const state = get()
        return {
          currentViewMode: state.currentViewMode,
          selectedNodeId: state.selectedNodeId,
          currentLessonId: state.currentLessonId,
          showQAPanel: state.showQAPanel,
          treeScale: state.treeScale,
          treePosition: state.treePosition,
          layoutSize: state.layoutSize,
          sidebarCollapsed: state.sidebarCollapsed,
          showSettings: state.showSettings,
          showHelpPanel: state.showHelpPanel,
        }
      },

      isMobile: () => get().layoutSize === 'mobile',

      isTablet: () => get().layoutSize === 'tablet',

      isDesktop: () => get().layoutSize === 'desktop',

      reset: () =>
        set({
          currentViewMode: 'tree',
          selectedNodeId: null,
          currentLessonId: null,
          showQAPanel: false,
          treeScale: 1,
          treePosition: { x: 0, y: 0 },
          treeAutoFit: true,
          layoutSize: 'desktop',
          windowWidth: 1024,
          windowHeight: 768,
          sidebarCollapsed: false,
          showSettings: false,
          showHelpPanel: false,
          showNotifications: true,
          isTransitioning: false,
          transitionDuration: 300,
        }),
    }),
    {
      name: 'studytool-ui',
      version: 1,
    }
  )
)
