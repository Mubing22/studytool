import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { QAHistory } from '@types'

export interface QAMessage {
  id: string
  lessonId: string
  nodeId: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export interface QAState {
  // Data
  messages: QAMessage[]
  currentLessonId: string | null
  conversationHistory: Map<string, QAMessage[]>

  // Streaming state
  isStreaming: boolean
  streamingResponse: string

  // Context
  systemPrompt: string

  // Actions
  addMessage: (message: QAMessage) => void
  addMessages: (messages: QAMessage[]) => void
  setCurrentLesson: (lessonId: string | null) => void
  clearConversation: (lessonId: string) => void

  // Streaming actions
  startStreaming: () => void
  appendStreamingResponse: (content: string) => void
  finishStreaming: () => void
  resetStreamingResponse: () => void

  // Selectors
  getCurrentConversation: () => QAMessage[]
  getConversationByLesson: (lessonId: string) => QAMessage[]
  getLastUserMessage: () => QAMessage | undefined
  getLastAssistantMessage: () => QAMessage | undefined

  // Settings
  setSystemPrompt: (prompt: string) => void

  reset: () => void
}

export const useQAStore = create<QAState>()(
  persist(
    (set, get) => ({
      messages: [],
      currentLessonId: null,
      conversationHistory: new Map(),
      isStreaming: false,
      streamingResponse: '',
      systemPrompt: `You are a helpful AI learning assistant. Help the user understand the lesson content by answering their questions clearly and concisely. Provide explanations, examples, and additional context when needed.`,

      addMessage: (message) => {
        set((state) => {
          const newMessages = [...state.messages, message]
          // Also add to conversation history by lesson
          const history = new Map(state.conversationHistory)
          if (!history.has(message.lessonId)) {
            history.set(message.lessonId, [])
          }
          const lessonHistory = history.get(message.lessonId) || []
          history.set(message.lessonId, [...lessonHistory, message])
          return {
            messages: newMessages,
            conversationHistory: history,
          }
        })
      },

      addMessages: (messages) => {
        set((state) => {
          const newMessages = [...state.messages, ...messages]
          const history = new Map(state.conversationHistory)

          messages.forEach((msg) => {
            if (!history.has(msg.lessonId)) {
              history.set(msg.lessonId, [])
            }
            const lessonHistory = history.get(msg.lessonId) || []
            history.set(msg.lessonId, [...lessonHistory, msg])
          })

          return {
            messages: newMessages,
            conversationHistory: history,
          }
        })
      },

      setCurrentLesson: (lessonId) => set({ currentLessonId: lessonId }),

      clearConversation: (lessonId) => {
        set((state) => {
          const newMessages = state.messages.filter(
            (msg) => msg.lessonId !== lessonId
          )
          const history = new Map(state.conversationHistory)
          history.delete(lessonId)
          return {
            messages: newMessages,
            conversationHistory: history,
          }
        })
      },

      startStreaming: () => {
        set({
          isStreaming: true,
          streamingResponse: '',
        })
      },

      appendStreamingResponse: (content) => {
        set((state) => ({
          streamingResponse: state.streamingResponse + content,
        }))
      },

      finishStreaming: () => {
        set({
          isStreaming: false,
        })
      },

      resetStreamingResponse: () => {
        set({
          streamingResponse: '',
          isStreaming: false,
        })
      },

      getCurrentConversation: () => {
        const lessonId = get().currentLessonId
        if (!lessonId) return []
        return get().conversationHistory.get(lessonId) || []
      },

      getConversationByLesson: (lessonId) => {
        return get().conversationHistory.get(lessonId) || []
      },

      getLastUserMessage: () => {
        const messages = get().messages
        for (let i = messages.length - 1; i >= 0; i--) {
          if (messages[i].role === 'user') {
            return messages[i]
          }
        }
        return undefined
      },

      getLastAssistantMessage: () => {
        const messages = get().messages
        for (let i = messages.length - 1; i >= 0; i--) {
          if (messages[i].role === 'assistant') {
            return messages[i]
          }
        }
        return undefined
      },

      setSystemPrompt: (prompt) => set({ systemPrompt: prompt }),

      reset: () =>
        set({
          messages: [],
          currentLessonId: null,
          conversationHistory: new Map(),
          isStreaming: false,
          streamingResponse: '',
          systemPrompt: `You are a helpful AI learning assistant. Help the user understand the lesson content by answering their questions clearly and concisely. Provide explanations, examples, and additional context when needed.`,
        }),
    }),
    {
      name: 'studytool-qa',
      version: 1,
      serialize: (state) => ({
        state: {
          ...state.state,
          conversationHistory: Array.from(state.state.conversationHistory.entries()),
        },
        version: state.version,
      }),
      deserialize: (data: any) => ({
        ...data.state,
        conversationHistory: new Map(data.state.conversationHistory || []),
      }),
    }
  )
)
