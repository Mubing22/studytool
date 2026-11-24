/**
 * AI Provider abstraction layer - Main exports
 */

export {
  IAIProvider,
  BaseAIProvider,
  ProviderConfig,
  TreeStructure,
  LessonContext,
  Evaluation,
  CostTracker,
} from './base'

export { ClaudeProvider, createClaudeProvider, type ClaudeConfig } from './claude'

export { OpenAIProvider, createOpenAIProvider, type OpenAIConfig } from './openai'

export {
  DeepseekProvider,
  createDeepseekProvider,
  type DeepseekConfig,
} from './deepseek'

export {
  AIClientFactory,
  PROVIDER_PRESETS,
  PROVIDER_CAPABILITIES,
  type ProviderType,
  type ProviderFactoryConfig,
} from './factory'

// Re-export factory as default
export { default } from './factory'
