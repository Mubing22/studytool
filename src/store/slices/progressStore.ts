import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Progress, TestResult } from '@types'

export interface NodeProgress extends Progress {
  testResults?: TestResult[]
  stars?: number
  notes?: string
}

export interface PathProgressStats {
  totalNodes: number
  completedNodes: number
  inProgressNodes: number
  averageTimePerNode: number
  totalTimeSpent: number
  completionPercentage: number
  averageDifficulty: number
}

export interface ProgressState {
  // Data
  progressMap: Map<string, NodeProgress>
  testResults: Map<string, TestResult[]>

  // Actions
  updateProgress: (nodeId: string, progress: NodeProgress) => void
  getProgress: (nodeId: string) => NodeProgress | undefined
  addTestResult: (nodeId: string, result: TestResult) => void
  getTestResults: (nodeId: string) => TestResult[]
  setStars: (nodeId: string, stars: number) => void
  addNote: (nodeId: string, note: string) => void

  // Time tracking
  recordTimeSpent: (nodeId: string, milliseconds: number) => void
  getTimeSpent: (nodeId: string) => number

  // Selectors
  getPathProgress: (nodeIds: string[]) => PathProgressStats
  getCompletedNodes: () => NodeProgress[]
  getInProgressNodes: () => NodeProgress[]
  getNotStartedNodes: (allNodeIds: string[]) => string[]

  reset: () => void
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      progressMap: new Map(),
      testResults: new Map(),

      updateProgress: (nodeId, progress) => {
        set((state) => {
          const newMap = new Map(state.progressMap)
          const existing = newMap.get(nodeId) || {}
          newMap.set(nodeId, { ...existing, ...progress })
          return { progressMap: newMap }
        })
      },

      getProgress: (nodeId) => {
        return get().progressMap.get(nodeId)
      },

      addTestResult: (nodeId, result) => {
        set((state) => {
          const newResults = new Map(state.testResults)
          const existing = newResults.get(nodeId) || []
          newResults.set(nodeId, [...existing, result])

          // Also update progress with test result
          const newProgress = new Map(state.progressMap)
          const progress = newProgress.get(nodeId) || { id: `${nodeId}-progress`, nodeId, status: 'completed', timeSpentMs: 0, lastAccessed: new Date() }
          progress.testResults = [...(progress.testResults || []), result]
          newProgress.set(nodeId, progress)

          return {
            testResults: newResults,
            progressMap: newProgress,
          }
        })
      },

      getTestResults: (nodeId) => {
        return get().testResults.get(nodeId) || []
      },

      setStars: (nodeId, stars) => {
        set((state) => {
          const newMap = new Map(state.progressMap)
          const progress = newMap.get(nodeId) || { id: `${nodeId}-progress`, nodeId, status: 'not_started', timeSpentMs: 0, lastAccessed: new Date() }
          progress.stars = Math.max(0, Math.min(5, stars))
          newMap.set(nodeId, progress)
          return { progressMap: newMap }
        })
      },

      addNote: (nodeId, note) => {
        set((state) => {
          const newMap = new Map(state.progressMap)
          const progress = newMap.get(nodeId) || { id: `${nodeId}-progress`, nodeId, status: 'not_started', timeSpentMs: 0, lastAccessed: new Date() }
          progress.notes = (progress.notes || '') + '\n' + note
          newMap.set(nodeId, progress)
          return { progressMap: newMap }
        })
      },

      recordTimeSpent: (nodeId, milliseconds) => {
        set((state) => {
          const newMap = new Map(state.progressMap)
          const progress = newMap.get(nodeId) || { id: `${nodeId}-progress`, nodeId, status: 'in_progress', timeSpentMs: 0, lastAccessed: new Date() }
          progress.timeSpentMs = (progress.timeSpentMs || 0) + milliseconds
          progress.lastAccessed = new Date()
          newMap.set(nodeId, progress)
          return { progressMap: newMap }
        })
      },

      getTimeSpent: (nodeId) => {
        const progress = get().progressMap.get(nodeId)
        return progress?.timeSpentMs || 0
      },

      getPathProgress: (nodeIds) => {
        const progressMap = get().progressMap
        const progressData = nodeIds.map((id) => progressMap.get(id)).filter(Boolean) as NodeProgress[]

        const completedCount = progressData.filter((p) => p.status === 'completed').length
        const inProgressCount = progressData.filter((p) => p.status === 'in_progress').length
        const totalTimeSpent = progressData.reduce((sum, p) => sum + (p.timeSpentMs || 0), 0)
        const avgTime = progressData.length > 0 ? totalTimeSpent / progressData.length : 0

        return {
          totalNodes: nodeIds.length,
          completedNodes: completedCount,
          inProgressNodes: inProgressCount,
          averageTimePerNode: avgTime,
          totalTimeSpent,
          completionPercentage: nodeIds.length > 0 ? (completedCount / nodeIds.length) * 100 : 0,
          averageDifficulty: 0, // Will be calculated from node data
        }
      },

      getCompletedNodes: () => {
        return Array.from(get().progressMap.values()).filter((p) => p.status === 'completed')
      },

      getInProgressNodes: () => {
        return Array.from(get().progressMap.values()).filter((p) => p.status === 'in_progress')
      },

      getNotStartedNodes: (allNodeIds) => {
        const progressMap = get().progressMap
        return allNodeIds.filter((id) => !progressMap.has(id))
      },

      reset: () =>
        set({
          progressMap: new Map(),
          testResults: new Map(),
        }),
    }),
    {
      name: 'studytool-progress',
      version: 1,
      serialize: (state) => ({
        state: {
          ...state.state,
          progressMap: Array.from(state.state.progressMap.entries()),
          testResults: Array.from(state.state.testResults.entries()),
        },
        version: state.version,
      }),
      deserialize: (data: any) => ({
        ...data.state,
        progressMap: new Map(data.state.progressMap || []),
        testResults: new Map(data.state.testResults || []),
      }),
    }
  )
)
