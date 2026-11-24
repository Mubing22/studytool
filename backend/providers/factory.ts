/**
 * AI Provider Factory
 * Creates and manages AI provider instances
 */

import { IAIProvider, ProviderConfig } from './base'
import { ClaudeProvider, ClaudeConfig, createClaudeProvider } from './claude'
import { OpenAIProvider, OpenAIConfig, createOpenAIProvider } from './openai'
import { DeepseekProvider, DeepseekConfig, createDeepseekProvider } from './deepseek'

export type ProviderType = 'claude' | 'openai' | 'deepseek'

export interface ProviderFactoryConfig {
  type: ProviderType
  config: ProviderConfig
}

/**
 * Factory for creating AI provider instances
 */
export class AIClientFactory {
  private static instances: Map<string, IAIProvider> = new Map()

  /**
   * Create an AI provider instance
   * @param type Provider type: 'claude' | 'openai' | 'deepseek'
   * @param config Provider-specific configuration
   * @returns IAIProvider instance
   */
  static create(type: ProviderType, config: ProviderConfig): IAIProvider {
    // Validate required configuration
    if (!config.apiKey) {
      throw new Error(`API key is required for ${type} provider`)
    }

    // Create appropriate provider instance
    switch (type) {
      case 'claude':
        return createClaudeProvider(config as ClaudeConfig)
      case 'openai':
        return createOpenAIProvider(config as OpenAIConfig)
      case 'deepseek':
        return createDeepseekProvider(config as DeepseekConfig)
      default:
        throw new Error(`Unknown provider type: ${type}`)
    }
  }

  /**
   * Create and cache a provider instance
   * @param key Cache key (e.g., provider-model combination)
   * @param type Provider type
   * @param config Provider configuration
   * @returns Cached IAIProvider instance
   */
  static getOrCreate(
    key: string,
    type: ProviderType,
    config: ProviderConfig
  ): IAIProvider {
    if (!this.instances.has(key)) {
      const provider = this.create(type, config)
      this.instances.set(key, provider)
    }

    return this.instances.get(key)!
  }

  /**
   * Clear cached provider instance
   */
  static clearCache(key?: string): void {
    if (key) {
      this.instances.delete(key)
    } else {
      this.instances.clear()
    }
  }

  /**
   * Get all cached providers
   */
  static getCachedProviders(): Map<string, IAIProvider> {
    return new Map(this.instances)
  }

  /**
   * Validate provider configuration
   */
  static async validateProvider(
    type: ProviderType,
    config: ProviderConfig
  ): Promise<boolean> {
    try {
      const provider = this.create(type, config)
      return await provider.validateApiKey()
    } catch (error) {
      console.error(`Provider validation failed for ${type}:`, error)
      return false
    }
  }
}

/**
 * Provider configuration presets
 */
export const PROVIDER_PRESETS = {
  claude: {
    'opus-5-5': { model: 'opus-5-5' as const },
    sonnet: { model: 'sonnet' as const },
    haiku: { model: 'haiku' as const },
  },
  openai: {
    'gpt-4': { model: 'gpt-4' as const },
    'gpt-4-turbo': { model: 'gpt-4-turbo' as const },
    'gpt-3.5': { model: 'gpt-3.5' as const },
  },
  deepseek: {
    v3: { model: 'v3' as const },
    chat: { model: 'chat' as const },
  },
}

/**
 * Provider capabilities metadata
 */
export const PROVIDER_CAPABILITIES = {
  claude: {
    name: 'Claude',
    models: ['opus-5-5', 'sonnet', 'haiku'],
    supportsStreaming: true,
    supportsVision: true,
    tokenLimit: 1000000,
  },
  openai: {
    name: 'OpenAI',
    models: ['gpt-4', 'gpt-4-turbo', 'gpt-3.5'],
    supportsStreaming: true,
    supportsVision: true,
    tokenLimit: 128000,
  },
  deepseek: {
    name: 'Deepseek',
    models: ['v3', 'chat'],
    supportsStreaming: true,
    supportsVision: false,
    tokenLimit: 128000,
  },
}

export default AIClientFactory
