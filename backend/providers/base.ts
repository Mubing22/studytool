/**
 * Base interface for AI provider abstraction layer
 * Supports Claude, OpenAI, and Deepseek
 */

import { TreeNode, TestQuestion } from '../../src/types'

export interface TreeStructure {
  nodes: TreeNode[]
}

export interface LessonContext {
  topic: string
  description: string
  nodeId: string
}

export interface Evaluation {
  score: number
  feedback: string
  passed: boolean
}

export interface ProviderConfig {
  apiKey: string
  model?: string
  endpoint?: string
  timeout?: number
  retryAttempts?: number
  retryDelayMs?: number
}

export interface CostTracker {
  inputTokens: number
  outputTokens: number
  estimatedCost: number
}

/**
 * Base interface that all AI providers must implement
 */
export interface IAIProvider {
  /**
   * Generate hierarchical learning tree from topic
   */
  generateTree(topic: string): Promise<TreeStructure>

  /**
   * Stream lesson content for a topic
   */
  streamLesson(nodeId: string, context: LessonContext): AsyncGenerator<string>

  /**
   * Stream Q&A response based on question and lesson context
   */
  streamQA(
    question: string,
    context: LessonContext,
    history?: Array<{ q: string; a: string }>
  ): AsyncGenerator<string>

  /**
   * Generate test questions for a topic
   */
  generateTests(
    nodeId: string,
    difficulty: 1 | 2 | 3,
    topic: string
  ): Promise<TestQuestion[]>

  /**
   * Evaluate user's answer to a test question
   */
  evaluateAnswer(
    question: TestQuestion,
    userAnswer: string | number
  ): Promise<Evaluation>

  /**
   * Validate API key
   */
  validateApiKey(): Promise<boolean>

  /**
   * Get cost tracking information
   */
  getCostTracker(): CostTracker

  /**
   * Reset cost tracker
   */
  resetCostTracker(): void
}

/**
 * Base class with common retry and error handling logic
 */
export abstract class BaseAIProvider implements IAIProvider {
  protected config: ProviderConfig
  protected costTracker: CostTracker = {
    inputTokens: 0,
    outputTokens: 0,
    estimatedCost: 0,
  }

  constructor(config: ProviderConfig) {
    this.config = {
      timeout: 30000,
      retryAttempts: 3,
      retryDelayMs: 1000,
      ...config,
    }
  }

  /**
   * Retry logic for API calls
   */
  protected async retry<T>(
    fn: () => Promise<T>,
    context: string
  ): Promise<T> {
    let lastError: Error | null = null

    for (let attempt = 1; attempt <= (this.config.retryAttempts || 3); attempt++) {
      try {
        return await fn()
      } catch (error) {
        lastError = error as Error
        console.error(
          `[${context}] Attempt ${attempt} failed: ${lastError.message}`
        )

        if (attempt < (this.config.retryAttempts || 3)) {
          const delayMs = (this.config.retryDelayMs || 1000) * Math.pow(2, attempt - 1)
          await new Promise((resolve) => setTimeout(resolve, delayMs))
        }
      }
    }

    throw new Error(
      `[${context}] Failed after ${this.config.retryAttempts || 3} attempts: ${lastError?.message}`
    )
  }

  /**
   * Track token usage for cost calculation
   */
  protected updateCostTracker(
    inputTokens: number,
    outputTokens: number,
    costPerInputMillion: number,
    costPerOutputMillion: number
  ): void {
    this.costTracker.inputTokens += inputTokens
    this.costTracker.outputTokens += outputTokens
    this.costTracker.estimatedCost +=
      (inputTokens / 1000000) * costPerInputMillion +
      (outputTokens / 1000000) * costPerOutputMillion
  }

  abstract generateTree(topic: string): Promise<TreeStructure>
  abstract streamLesson(
    nodeId: string,
    context: LessonContext
  ): AsyncGenerator<string>
  abstract streamQA(
    question: string,
    context: LessonContext,
    history?: Array<{ q: string; a: string }>
  ): AsyncGenerator<string>
  abstract generateTests(
    nodeId: string,
    difficulty: 1 | 2 | 3,
    topic: string
  ): Promise<TestQuestion[]>
  abstract evaluateAnswer(
    question: TestQuestion,
    userAnswer: string | number
  ): Promise<Evaluation>
  abstract validateApiKey(): Promise<boolean>

  getCostTracker(): CostTracker {
    return { ...this.costTracker }
  }

  resetCostTracker(): void {
    this.costTracker = {
      inputTokens: 0,
      outputTokens: 0,
      estimatedCost: 0,
    }
  }
}
