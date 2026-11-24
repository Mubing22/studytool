/**
 * Claude AI Provider Implementation
 * Supports: Claude Opus 5.5, Claude Sonnet, Claude Haiku
 */

import Anthropic from '@anthropic-ai/sdk'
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

export interface ClaudeConfig extends ProviderConfig {
  model?: 'opus-5-5' | 'sonnet' | 'haiku'
}

const CLAUDE_MODELS = {
  'opus-5-5': 'claude-opus-5-5',
  sonnet: 'claude-3-5-sonnet-20241022',
  haiku: 'claude-3-5-haiku-20241022',
}

// Pricing per million tokens (as of knowledge cutoff)
const CLAUDE_PRICING = {
  'opus-5-5': { input: 4, output: 20 },
  sonnet: { input: 3, output: 15 },
  haiku: { input: 0.8, output: 4 },
}

export class ClaudeProvider extends BaseAIProvider implements IAIProvider {
  private client: Anthropic
  private modelKey: 'opus-5-5' | 'sonnet' | 'haiku'

  constructor(config: ClaudeConfig) {
    super(config)
    this.modelKey = config.model || 'opus-5-5'
    this.client = new Anthropic({
      apiKey: config.apiKey,
    })
  }

  async validateApiKey(): Promise<boolean> {
    try {
      const response = await this.client.messages.create({
        model: CLAUDE_MODELS[this.modelKey],
        max_tokens: 10,
        messages: [
          {
            role: 'user',
            content: 'ping',
          },
        ],
      })
      return response.stop_reason === 'end_turn'
    } catch (error) {
      console.error('Claude API validation failed:', error)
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

      const response = await this.client.messages.create({
        model: CLAUDE_MODELS[this.modelKey],
        max_tokens: 4096,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      })

      const content = response.content[0]
      if (content.type !== 'text') {
        throw new Error('Unexpected response type from Claude')
      }

      // Track costs
      const pricing = CLAUDE_PRICING[this.modelKey]
      this.updateCostTracker(
        response.usage.input_tokens,
        response.usage.output_tokens,
        pricing.input,
        pricing.output
      )

      try {
        const data = JSON.parse(content.text)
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

    const stream = this.client.messages.stream({
      model: CLAUDE_MODELS[this.modelKey],
      max_tokens: 2048,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    })

    for await (const chunk of stream) {
      if (
        chunk.type === 'content_block_delta' &&
        chunk.delta.type === 'text_delta'
      ) {
        yield chunk.delta.text
      }

      if (chunk.type === 'message_delta' && chunk.usage) {
        const pricing = CLAUDE_PRICING[this.modelKey]
        this.updateCostTracker(
          0, // input tokens already counted in start event
          chunk.usage.output_tokens,
          pricing.input,
          pricing.output
        )
      }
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

    const stream = this.client.messages.stream({
      model: CLAUDE_MODELS[this.modelKey],
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    })

    for await (const chunk of stream) {
      if (
        chunk.type === 'content_block_delta' &&
        chunk.delta.type === 'text_delta'
      ) {
        yield chunk.delta.text
      }

      if (chunk.type === 'message_delta' && chunk.usage) {
        const pricing = CLAUDE_PRICING[this.modelKey]
        this.updateCostTracker(
          0,
          chunk.usage.output_tokens,
          pricing.input,
          pricing.output
        )
      }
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

      const response = await this.client.messages.create({
        model: CLAUDE_MODELS[this.modelKey],
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      })

      const content = response.content[0]
      if (content.type !== 'text') {
        throw new Error('Unexpected response type')
      }

      // Track costs
      const pricing = CLAUDE_PRICING[this.modelKey]
      this.updateCostTracker(
        response.usage.input_tokens,
        response.usage.output_tokens,
        pricing.input,
        pricing.output
      )

      try {
        const data = JSON.parse(content.text)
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

      const response = await this.client.messages.create({
        model: CLAUDE_MODELS[this.modelKey],
        max_tokens: 512,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      })

      const content = response.content[0]
      if (content.type !== 'text') {
        throw new Error('Unexpected response type')
      }

      // Track costs
      const pricing = CLAUDE_PRICING[this.modelKey]
      this.updateCostTracker(
        response.usage.input_tokens,
        response.usage.output_tokens,
        pricing.input,
        pricing.output
      )

      try {
        const data = JSON.parse(content.text)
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

export function createClaudeProvider(config: ClaudeConfig): ClaudeProvider {
  return new ClaudeProvider(config)
}
