import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Lesson } from '@types'

export interface LessonsState {
  // Data
  lessons: Map<string, Lesson>
  currentLessonId: string | null

  // Streaming state
  isStreaming: boolean
  streamingContent: string
  streamingLessonId: string | null

  // Actions
  addLesson: (lesson: Lesson) => void
  getLesson: (lessonId: string) => Lesson | undefined
  updateLesson: (lessonId: string, updates: Partial<Lesson>) => void
  deleteLesson: (lessonId: string) => void
  setCurrentLesson: (lessonId: string | null) => void

  // Streaming actions
  startStreaming: (lessonId: string) => void
  appendStreamingContent: (content: string) => void
  finishStreaming: () => void
  resetStreamingContent: () => void

  // Selectors
  getCurrentLesson: () => Lesson | undefined
  getLessonsByNode: (nodeId: string) => Lesson[]

  reset: () => void
}

export const useLessonsStore = create<LessonsState>()(
  persist(
    (set, get) => ({
      lessons: new Map(),
      currentLessonId: null,
      isStreaming: false,
      streamingContent: '',
      streamingLessonId: null,

      addLesson: (lesson) => {
        set((state) => {
          const newMap = new Map(state.lessons)
          newMap.set(lesson.id, lesson)
          return { lessons: newMap }
        })
      },

      getLesson: (lessonId) => {
        return get().lessons.get(lessonId)
      },

      updateLesson: (lessonId, updates) => {
        set((state) => {
          const lesson = state.lessons.get(lessonId)
          if (!lesson) return state
          const newMap = new Map(state.lessons)
          newMap.set(lessonId, { ...lesson, ...updates })
          return { lessons: newMap }
        })
      },

      deleteLesson: (lessonId) => {
        set((state) => {
          const newMap = new Map(state.lessons)
          newMap.delete(lessonId)
          // If this was the current lesson, clear it
          const nextCurrentId = state.currentLessonId === lessonId ? null : state.currentLessonId
          return { lessons: newMap, currentLessonId: nextCurrentId }
        })
      },

      setCurrentLesson: (lessonId) => set({ currentLessonId: lessonId }),

      startStreaming: (lessonId) => {
        set({
          isStreaming: true,
          streamingContent: '',
          streamingLessonId: lessonId,
        })
      },

      appendStreamingContent: (content) => {
        set((state) => ({
          streamingContent: state.streamingContent + content,
        }))
      },

      finishStreaming: () => {
        set((state) => {
          // If streaming is complete, save the content to the lesson
          if (state.streamingLessonId) {
            const lesson = state.lessons.get(state.streamingLessonId)
            if (lesson) {
              const newMap = new Map(state.lessons)
              newMap.set(state.streamingLessonId, {
                ...lesson,
                fullContent: state.streamingContent,
              })
              return {
                lessons: newMap,
                isStreaming: false,
                streamingContent: '',
                streamingLessonId: null,
              }
            }
          }
          return {
            isStreaming: false,
            streamingContent: '',
            streamingLessonId: null,
          }
        })
      },

      resetStreamingContent: () => {
        set({
          streamingContent: '',
          isStreaming: false,
          streamingLessonId: null,
        })
      },

      getCurrentLesson: () => {
        const lessonId = get().currentLessonId
        if (!lessonId) return undefined
        return get().lessons.get(lessonId)
      },

      getLessonsByNode: (nodeId) => {
        return Array.from(get().lessons.values()).filter(
          (lesson) => lesson.nodeId === nodeId
        )
      },

      reset: () =>
        set({
          lessons: new Map(),
          currentLessonId: null,
          isStreaming: false,
          streamingContent: '',
          streamingLessonId: null,
        }),
    }),
    {
      name: 'studytool-lessons',
      version: 1,
      serialize: (state) => ({
        state: {
          ...state.state,
          lessons: Array.from(state.state.lessons.entries()),
        },
        version: state.version,
      }),
      deserialize: (data: any) => ({
        ...data.state,
        lessons: new Map(data.state.lessons || []),
      }),
    }
  )
)
