import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { AIProvider, ClaudeModel, OpenAIModel, DeepseekModel } from '@types/ai'

export type APIKeyReference = {
  provider: AIProvider
  keychainId: string
  isEncrypted: boolean
  lastValidated?: Date
  validationError?: string
}

export interface SettingsState {
  // AI Provider Settings
  selectedProvider: AIProvider
  selectedModel: string
  apiKeyReferences: Map<AIProvider, APIKeyReference>

  // Web Search
  enableWebSearch: boolean

  // Theme & UI
  theme: 'light' | 'dark' | 'system'
  fontSize: number // 12-18
  animationsEnabled: boolean

  // Preferences
  autoSaveEnabled: boolean
  autoSaveIntervalMs: number

  // Actions
  setSelectedProvider: (provider: AIProvider) => void
  setSelectedModel: (model: string) => void
  setAPIKeyReference: (provider: AIProvider, reference: APIKeyReference) => void
  getAPIKeyReference: (provider: AIProvider) => APIKeyReference | undefined
  removeAPIKeyReference: (provider: AIProvider) => void
  setEnableWebSearch: (enable: boolean) => void
  setTheme: (theme: 'light' | 'dark' | 'system') => void
  setFontSize: (size: number) => void
  setAnimationsEnabled: (enabled: boolean) => void
  setAutoSave: (enabled: boolean, intervalMs?: number) => void

  // Validation
  validateAPIKey: (provider: AIProvider, error?: string) => void
  clearValidationError: (provider: AIProvider) => void

  // Selectors
  getActiveProvider: () => AIProvider
  getActiveModel: () => string
  isAPIKeyConfigured: (provider: AIProvider) => boolean
  getConfigurationStatus: () => {
    provider: AIProvider
    model: string
    hasAPIKey: boolean
    isValidated: boolean
    error?: string
  }

  reset: () => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      selectedProvider: AIProvider.Claude,
      selectedModel: ClaudeModel.Claude35Sonnet,
      apiKeyReferences: new Map(),
      enableWebSearch: false,
      theme: 'system',
      fontSize: 14,
      animationsEnabled: true,
      autoSaveEnabled: true,
      autoSaveIntervalMs: 30000,

      setSelectedProvider: (provider) => set({ selectedProvider: provider }),

      setSelectedModel: (model) => set({ selectedModel: model }),

      setAPIKeyReference: (provider, reference) => {
        set((state) => {
          const newMap = new Map(state.apiKeyReferences)
          newMap.set(provider, reference)
          return { apiKeyReferences: newMap }
        })
      },

      getAPIKeyReference: (provider) => {
        return get().apiKeyReferences.get(provider)
      },

      removeAPIKeyReference: (provider) => {
        set((state) => {
          const newMap = new Map(state.apiKeyReferences)
          newMap.delete(provider)
          return { apiKeyReferences: newMap }
        })
      },

      setEnableWebSearch: (enable) => set({ enableWebSearch: enable }),

      setTheme: (theme) => set({ theme }),

      setFontSize: (size) => {
        const clamped = Math.max(12, Math.min(18, size))
        set({ fontSize: clamped })
      },

      setAnimationsEnabled: (enabled) => set({ animationsEnabled: enabled }),

      setAutoSave: (enabled, intervalMs) => {
        set({
          autoSaveEnabled: enabled,
          autoSaveIntervalMs: intervalMs || 30000,
        })
      },

      validateAPIKey: (provider, error) => {
        set((state) => {
          const newMap = new Map(state.apiKeyReferences)
          const ref = newMap.get(provider)
          if (ref) {
            newMap.set(provider, {
              ...ref,
              lastValidated: new Date(),
              validationError: error,
            })
          }
          return { apiKeyReferences: newMap }
        })
      },

      clearValidationError: (provider) => {
        set((state) => {
          const newMap = new Map(state.apiKeyReferences)
          const ref = newMap.get(provider)
          if (ref) {
            const { validationError, ...rest } = ref
            newMap.set(provider, rest)
          }
          return { apiKeyReferences: newMap }
        })
      },

      getActiveProvider: () => {
        return get().selectedProvider
      },

      getActiveModel: () => {
        return get().selectedModel
      },

      isAPIKeyConfigured: (provider) => {
        return get().apiKeyReferences.has(provider)
      },

      getConfigurationStatus: () => {
        const state = get()
        const reference = state.apiKeyReferences.get(state.selectedProvider)
        return {
          provider: state.selectedProvider,
          model: state.selectedModel,
          hasAPIKey: !!reference,
          isValidated: !reference?.validationError,
          error: reference?.validationError,
        }
      },

      reset: () =>
        set({
          selectedProvider: AIProvider.Claude,
          selectedModel: ClaudeModel.Claude35Sonnet,
          apiKeyReferences: new Map(),
          enableWebSearch: false,
          theme: 'system',
          fontSize: 14,
          animationsEnabled: true,
          autoSaveEnabled: true,
          autoSaveIntervalMs: 30000,
        }),
    }),
    {
      name: 'studytool-settings',
      version: 1,
      serialize: (state) => ({
        state: {
          ...state.state,
          apiKeyReferences: Array.from(state.state.apiKeyReferences.entries()),
        },
        version: state.version,
      }),
      deserialize: (data: any) => ({
        ...data.state,
        apiKeyReferences: new Map(data.state.apiKeyReferences || []),
      }),
    }
  )
)
