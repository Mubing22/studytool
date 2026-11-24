import Anthropic from '@anthropic-ai/sdk'
import { TreeNode, Lesson, TestQuestion } from '../../src/types'
import { v4 as uuidv4 } from 'uuid'

export class ClaudeService {
  private client: Anthropic
  private model: string = 'claude-opus-5.5'
  private enableWebSearch: boolean = false

  constructor(apiKey: string, enableWebSearch: boolean = false) {
    this.client = new Anthropic({ apiKey })
    this.enableWebSearch = enableWebSearch
  }

  setModel(model: string): void {
    this.model = model
  }

  setEnableWebSearch(enable: boolean): void {
    this.enableWebSearch = enable
  }

  /**
   * Generate hierarchical learning path from user input
   */
  async generateLearningPath(topic: string): Promise<TreeNode[]> {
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
      model: this.model,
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

    try {
      const data = JSON.parse(content.text)
      return this.flattenTreeNodes(data.nodes, uuidv4(), 0)
    } catch (e) {
      console.error('Failed to parse learning path:', e)
      throw new Error('Failed to generate learning path')
    }
  }

  /**
   * Stream lesson content for a topic
   */
  async *streamLesson(topic: string, description: string): AsyncGenerator<string> {
    const prompt = `Teach me about: ${topic}

Context: ${description}

Structure your response as:
1. **Introduction** (2-3 sentences)
2. **Core Concepts** (key points with brief explanations)
3. **Practical Example** (real-world application)
4. **Key Takeaways** (3-5 bullet points)

Use clear, conversational language. Assume beginner knowledge level. Be engaging and informative.`

    const stream = this.client.messages.stream({
      model: this.model,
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
    }
  }

  /**
   * Answer Q&A during learning
   */
  async *streamQA(
    question: string,
    lessonContent: string,
    qaHistory: Array<{ q: string; a: string }>
  ): AsyncGenerator<string> {
    const historyText =
      qaHistory.length > 0
        ? `Previous Q&A:\n${qaHistory.map((h) => `Q: ${h.q}\nA: ${h.a}`).join('\n\n')}\n\n`
        : ''

    const prompt = `You are a helpful tutor explaining lesson content to a student.

Lesson Context:
${lessonContent}

${historyText}Student Question: ${question}

Provide a clear, concise answer that:
1. Directly answers the question
2. Uses examples from the lesson
3. Builds on previous Q&A if applicable
4. Suggests follow-up concepts to explore`

    const stream = this.client.messages.stream({
      model: this.model,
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
    }
  }

  /**
   * Generate test questions
   */
  async generateTest(
    topic: string,
    difficulty: 1 | 2 | 3
  ): Promise<TestQuestion[]> {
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
      model: this.model,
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

    try {
      const data = JSON.parse(content.text)
      return data.questions
    } catch (e) {
      console.error('Failed to parse test:', e)
      throw new Error('Failed to generate test')
    }
  }

  /**
   * Evaluate test answers
   */
  async evaluateAnswers(
    questions: TestQuestion[],
    answers: (number | string)[]
  ): Promise<Record<string, number>> {
    const questionsText = questions
      .map(
        (q, i) =>
          `Q${i + 1}: ${q.question}\nCorrect: ${q.correctAnswer}\nUser answered: ${answers[i]}`
      )
      .join('\n\n')

    const prompt = `Evaluate these test answers on a scale of 0-100 per question:

${questionsText}

Return ONLY valid JSON (no explanation):
{
  "scores": {
    "q1": 100,
    "q2": 75,
    "q3": 50
  },
  "feedback": "..."
}`

    const response = await this.client.messages.create({
      model: this.model,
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

    try {
      const data = JSON.parse(content.text)
      return data.scores
    } catch (e) {
      console.error('Failed to parse evaluation:', e)
      throw new Error('Failed to evaluate answers')
    }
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
        difficulty: depth, // difficulty increases with depth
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

export function createClaudeService(
  apiKey: string,
  enableWebSearch: boolean = false
): ClaudeService {
  return new ClaudeService(apiKey, enableWebSearch)
}
