/**
 * OpenAI Provider Implementation
 * Supports: GPT-4, GPT-4 Turbo, GPT-3.5
 */

import OpenAI from 'openai'
import { v4 as uuidv4 } from 'uuid'
import {
  BaseAIProvider,
  ProviderConfig,
  TreeStructure,
  LessonContext,
  Evaluation,
  IAIProvider,
} from './base'
import { TestQuestion, TreeNode } from '../../src/types'

export interface OpenAIConfig extends ProviderConfig {
  model?: 'gpt-4' | 'gpt-4-turbo' | 'gpt-3.5'
}

const OPENAI_MODELS = {
  'gpt-4': 'gpt-4',
  'gpt-4-turbo': 'gpt-4-turbo',
  'gpt-3.5': 'gpt-3.5-turbo',
}

// Pricing per million tokens (approximate)
const OPENAI_PRICING = {
  'gpt-4': { input: 30, output: 60 },
  'gpt-4-turbo': { input: 10, output: 30 },
  'gpt-3.5': { input: 0.5, output: 1.5 },
}

export class OpenAIProvider extends BaseAIProvider implements IAIProvider {
  private client: OpenAI
  private modelKey: 'gpt-4' | 'gpt-4-turbo' | 'gpt-3.5'

  constructor(config: OpenAIConfig) {
    super(config)
    this.modelKey = config.model || 'gpt-4'
    this.client = new OpenAI({
      apiKey: config.apiKey,
    })
  }

  async validateApiKey(): Promise<boolean> {
    try {
      const response = await this.client.chat.completions.create({
        model: OPENAI_MODELS[this.modelKey],
        max_tokens: 10,
        messages: [
          {
            role: 'user',
            content: 'ping',
          },
        ],
      })
      return response.choices[0].finish_reason === 'stop'
    } catch (error) {
      console.error('OpenAI API validation failed:', error)
      return false
    }
  }

  async generateTree(topic: string): Promise<TreeStructure> {
    return this.retry(async () => {
      const prompt = `You are an expert curriculum designer. Generate a comprehensive hierarchical learning path for: "${topic}"

Requirements:
- Create 3-5 root topics
- 2-4 subtopics under each root
- 2-3 lessons under each subtopic
- Provide clear, concise descriptions
- Each description should be 1-2 sentences

Return ONLY valid JSON (no markdown, no explanation):
{
  "nodes": [
    {
      "title": "Root Topic",
      "description": "...",
      "nodeType": "root",
      "depth": 0,
      "children": [
        {
          "title": "Subtopic",
          "description": "...",
          "nodeType": "topic",
          "depth": 1,
          "children": [
            {
              "title": "Lesson",
              "description": "...",
              "nodeType": "lesson",
              "depth": 2
            }
          ]
        }
      ]
    }
  ]
}`

      const response = await this.client.chat.completions.create({
        model: OPENAI_MODELS[this.modelKey],
        max_tokens: 4096,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      })

      const content = response.choices[0].message.content
      if (!content) {
        throw new Error('No content in response')
      }

      // Track costs
      const pricing = OPENAI_PRICING[this.modelKey]
      this.updateCostTracker(
        response.usage.prompt_tokens,
        response.usage.completion_tokens,
        pricing.input,
        pricing.output
      )

      try {
        const data = JSON.parse(content)
        const nodes = this.flattenTreeNodes(data.nodes, uuidv4(), 0)
        return { nodes }
      } catch (e) {
        throw new Error(`Failed to parse learning tree: ${e}`)
      }
    }, 'generateTree')
  }

  async *streamLesson(
    nodeId: string,
    context: LessonContext
  ): AsyncGenerator<string> {
    const prompt = `Teach me about: ${context.topic}

Context: ${context.description}

Structure your response as:
1. **Introduction** (2-3 sentences)
2. **Core Concepts** (key points with brief explanations)
3. **Practical Example** (real-world application)
4. **Key Takeaways** (3-5 bullet points)

Use clear, conversational language. Assume beginner knowledge level. Be engaging and informative.`

    const stream = await this.client.chat.completions.create({
      model: OPENAI_MODELS[this.modelKey],
      max_tokens: 2048,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      stream: true,
    })

    let inputTokens = 0
    let outputTokens = 0

    for await (const chunk of stream) {
      if (chunk.choices[0].delta.content) {
        yield chunk.choices[0].delta.content
      }

      if (chunk.usage) {
        inputTokens = chunk.usage.prompt_tokens
        outputTokens = chunk.usage.completion_tokens
      }
    }

    // Track costs after stream completes
    if (inputTokens > 0 || outputTokens > 0) {
      const pricing = OPENAI_PRICING[this.modelKey]
      this.updateCostTracker(inputTokens, outputTokens, pricing.input, pricing.output)
    }
  }

  async *streamQA(
    question: string,
    context: LessonContext,
    history?: Array<{ q: string; a: string }>
  ): AsyncGenerator<string> {
    const historyText =
      history && history.length > 0
        ? `Previous Q&A:\n${history.map((h) => `Q: ${h.q}\nA: ${h.a}`).join('\n\n')}\n\n`
        : ''

    const prompt = `You are a helpful tutor explaining lesson content to a student.

Lesson Context:
Topic: ${context.topic}
${context.description}

${historyText}Student Question: ${question}

Provide a clear, concise answer that:
1. Directly answers the question
2. Uses examples from the lesson
3. Builds on previous Q&A if applicable
4. Suggests follow-up concepts to explore`

    const stream = await this.client.chat.completions.create({
      model: OPENAI_MODELS[this.modelKey],
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      stream: true,
    })

    let inputTokens = 0
    let outputTokens = 0

    for await (const chunk of stream) {
      if (chunk.choices[0].delta.content) {
        yield chunk.choices[0].delta.content
      }

      if (chunk.usage) {
        inputTokens = chunk.usage.prompt_tokens
        outputTokens = chunk.usage.completion_tokens
      }
    }

    // Track costs after stream completes
    if (inputTokens > 0 || outputTokens > 0) {
      const pricing = OPENAI_PRICING[this.modelKey]
      this.updateCostTracker(inputTokens, outputTokens, pricing.input, pricing.output)
    }
  }

  async generateTests(
    nodeId: string,
    difficulty: 1 | 2 | 3,
    topic: string
  ): Promise<TestQuestion[]> {
    return this.retry(async () => {
      const difficultyText =
        difficulty === 1 ? 'easy' : difficulty === 2 ? 'medium' : 'hard'

      const prompt = `Generate 3 ${difficultyText} test questions about: "${topic}"

Return ONLY valid JSON (no markdown, no explanation):
{
  "questions": [
    {
      "id": "q1",
      "question": "...",
      "type": "mcq",
      "options": ["option1", "option2", "option3", "option4"],
      "correctAnswer": 0
    }
  ]
}`

      const response = await this.client.chat.completions.create({
        model: OPENAI_MODELS[this.modelKey],
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      })

      const content = response.choices[0].message.content
      if (!content) {
        throw new Error('No content in response')
      }

      // Track costs
      const pricing = OPENAI_PRICING[this.modelKey]
      this.updateCostTracker(
        response.usage.prompt_tokens,
        response.usage.completion_tokens,
        pricing.input,
        pricing.output
      )

      try {
        const data = JSON.parse(content)
        return data.questions
      } catch (e) {
        throw new Error(`Failed to parse test questions: ${e}`)
      }
    }, 'generateTests')
  }

  async evaluateAnswer(
    question: TestQuestion,
    userAnswer: string | number
  ): Promise<Evaluation> {
    return this.retry(async () => {
      const prompt = `Evaluate this test answer:

Question: ${question.question}
Correct Answer: ${question.correctAnswer}
User Answer: ${userAnswer}

Return ONLY valid JSON (no explanation):
{
  "score": 0-100,
  "feedback": "...",
  "passed": true/false
}`

      const response = await this.client.chat.completions.create({
        model: OPENAI_MODELS[this.modelKey],
        max_tokens: 512,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      })

      const content = response.choices[0].message.content
      if (!content) {
        throw new Error('No content in response')
      }

      // Track costs
      const pricing = OPENAI_PRICING[this.modelKey]
      this.updateCostTracker(
        response.usage.prompt_tokens,
        response.usage.completion_tokens,
        pricing.input,
        pricing.output
      )

      try {
        const data = JSON.parse(content)
        return {
          score: data.score,
          feedback: data.feedback,
          passed: data.passed,
        }
      } catch (e) {
        throw new Error(`Failed to parse evaluation: ${e}`)
      }
    }, 'evaluateAnswer')
  }

  private flattenTreeNodes(
    nodes: any[],
    pathId: string,
    orderIndex: number,
    parentId: string | null = null,
    depth: number = 0
  ): TreeNode[] {
    const result: TreeNode[] = []
    let currentOrder = orderIndex

    nodes.forEach((node) => {
      const id = uuidv4()
      const treeNode: TreeNode = {
        id,
        pathId,
        parentId,
        title: node.title,
        description: node.description,
        depth,
        orderIndex: currentOrder++,
        nodeType: node.nodeType,
        contentSummary: node.description,
        difficulty: depth,
        createdAt: new Date(),
        children: node.children ? [] : undefined,
      }

      result.push(treeNode)

      if (node.children && node.children.length > 0) {
        const childNodes = this.flattenTreeNodes(
          node.children,
          pathId,
          0,
          id,
          depth + 1
        )
        result.push(...childNodes)
        treeNode.children = childNodes
      }
    })

    return result
  }
}

export function createOpenAIProvider(config: OpenAIConfig): OpenAIProvider {
  return new OpenAIProvider(config)
}
