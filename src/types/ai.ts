/**
 * AI Provider Types and Configurations
 */

// Provider enum
export enum AIProvider {
  CLAUDE = 'claude',
  OPENAI = 'openai',
  DEEPSEEK = 'deepseek',
}

// Claude models
export enum ClaudeModel {
  OPUS_5_5 = 'claude-opus-5.5',
  SONNET = 'claude-sonnet',
  HAIKU = 'claude-haiku',
}

// OpenAI models
export enum OpenAIModel {
  GPT_4 = 'gpt-4',
  GPT_4_TURBO = 'gpt-4-turbo',
  GPT_3_5_TURBO = 'gpt-3.5-turbo',
}

// Deepseek models
export enum DeepseekModel {
  V3 = 'deepseek-v3',
  CHAT = 'deepseek-chat',
}

// Union type for all models
export type AIModel = ClaudeModel | OpenAIModel | DeepseekModel;

// Provider type alias
export type AIProviderType = 'claude' | 'openai' | 'deepseek';

// Model configuration interface
export interface ModelConfig {
  id: AIModel;
  provider: AIProviderType;
  name: string;
  contextWindow: number;
  maxOutputTokens: number;
  costPer1MInputTokens: number;
  costPer1MOutputTokens: number;
  supportedFeatures: ModelFeature[];
}

export enum ModelFeature {
  STREAMING = 'streaming',
  VISION = 'vision',
  FUNCTION_CALLING = 'function_calling',
  EXTENDED_THINKING = 'extended_thinking',
}

// Provider configuration
export interface ProviderConfig {
  provider: AIProviderType;
  apiKey?: string;
  baseURL?: string;
  models: AIModel[];
  isAvailable: boolean;
}

// Stream response types
export interface StreamResponse<T = string> {
  id: string;
  object: string;
  created: number;
  model: AIModel;
  choices: Array<{
    index: number;
    delta?: {
      role?: string;
      content?: T;
    };
    finish_reason?: string;
  }>;
}

export interface StreamChunk {
  type: 'content' | 'done' | 'error';
  content?: string;
  error?: string;
  tokensUsed?: number;
  model?: AIModel;
}

// API error response
export interface AIAPIError {
  status: number;
  message: string;
  code?: string;
  provider: AIProviderType;
}

// Token usage tracking
export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCost: number;
}

// AI generation metadata
export interface GenerationMetadata {
  model: AIModel;
  provider: AIProviderType;
  tokensUsed: TokenUsage;
  generatedAt: Date;
  generationTime: number; // milliseconds
  temperature?: number;
  topP?: number;
  maxTokens?: number;
}
