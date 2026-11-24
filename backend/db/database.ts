import Database from 'better-sqlite3'
import path from 'path'
import os from 'os'
import { SCHEMA } from './schema'

export class DatabaseService {
  private db: Database.Database

  constructor() {
    const dbDir = path.join(os.homedir(), '.studytool')
    const dbPath = path.join(dbDir, 'studytool.db')

    // Ensure directory exists
    if (!require('fs').existsSync(dbDir)) {
      require('fs').mkdirSync(dbDir, { recursive: true })
    }

    this.db = new Database(dbPath)
    this.db.pragma('journal_mode = WAL')
    this.initialize()
  }

  private initialize(): void {
    this.db.exec(SCHEMA)
  }

  // Learning Paths
  insertLearningPath(
    id: string,
    title: string,
    description: string,
    rootTopics: any
  ): void {
    const stmt = this.db.prepare(`
      INSERT INTO learning_paths (id, title, description, root_topics)
      VALUES (?, ?, ?, ?)
    `)
    stmt.run(id, title, description, JSON.stringify(rootTopics))
  }

  getLearningPath(id: string): any {
    const stmt = this.db.prepare('SELECT * FROM learning_paths WHERE id = ?')
    return stmt.get(id)
  }

  getAllLearningPaths(): any[] {
    const stmt = this.db.prepare('SELECT * FROM learning_paths')
    return stmt.all()
  }

  // Tree Nodes
  insertTreeNode(
    id: string,
    pathId: string,
    parentId: string | null,
    title: string,
    description: string,
    depth: number,
    orderIndex: number,
    nodeType: string,
    contentSummary: string,
    difficulty: number
  ): void {
    const stmt = this.db.prepare(`
      INSERT INTO tree_nodes 
      (id, path_id, parent_id, title, description, depth, order_index, node_type, content_summary, difficulty)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    stmt.run(
      id,
      pathId,
      parentId,
      title,
      description,
      depth,
      orderIndex,
      nodeType,
      contentSummary,
      difficulty
    )
  }

  getTreeNode(id: string): any {
    const stmt = this.db.prepare('SELECT * FROM tree_nodes WHERE id = ?')
    return stmt.get(id)
  }

  getTreeNodesByPath(pathId: string): any[] {
    const stmt = this.db.prepare(
      'SELECT * FROM tree_nodes WHERE path_id = ? ORDER BY depth, order_index'
    )
    return stmt.all(pathId)
  }

  getChildNodes(parentId: string): any[] {
    const stmt = this.db.prepare(
      'SELECT * FROM tree_nodes WHERE parent_id = ? ORDER BY order_index'
    )
    return stmt.all(parentId)
  }

  // Lessons
  insertLesson(
    id: string,
    nodeId: string,
    fullContent: string,
    generationModel: string,
    tokensUsed: number
  ): void {
    const stmt = this.db.prepare(`
      INSERT INTO lessons (id, node_id, full_content, generation_model, tokens_used)
      VALUES (?, ?, ?, ?, ?)
    `)
    stmt.run(id, nodeId, fullContent, generationModel, tokensUsed)
  }

  getLesson(nodeId: string): any {
    const stmt = this.db.prepare(
      'SELECT * FROM lessons WHERE node_id = ? ORDER BY generated_at DESC LIMIT 1'
    )
    return stmt.get(nodeId)
  }

  // Progress
  upsertProgress(
    nodeId: string,
    status: string,
    timeSpentMs: number
  ): void {
    const existing = this.db
      .prepare('SELECT id FROM progress WHERE node_id = ?')
      .get(nodeId)

    if (existing) {
      const stmt = this.db.prepare(`
        UPDATE progress 
        SET status = ?, time_spent_ms = ?, last_accessed = CURRENT_TIMESTAMP
        WHERE node_id = ?
      `)
      stmt.run(status, timeSpentMs, nodeId)
    } else {
      const id = `progress-${Date.now()}`
      const stmt = this.db.prepare(`
        INSERT INTO progress (id, node_id, status, time_spent_ms, last_accessed)
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
      `)
      stmt.run(id, nodeId, status, timeSpentMs)
    }
  }

  getProgress(nodeId: string): any {
    const stmt = this.db.prepare('SELECT * FROM progress WHERE node_id = ?')
    return stmt.get(nodeId)
  }

  // Q&A History
  insertQAHistory(
    nodeId: string,
    lessonId: string | null,
    question: string,
    answer: string
  ): void {
    const id = `qa-${Date.now()}`
    const stmt = this.db.prepare(`
      INSERT INTO qa_history (id, node_id, lesson_id, question, answer)
      VALUES (?, ?, ?, ?, ?)
    `)
    stmt.run(id, nodeId, lessonId, question, answer)
  }

  getQAHistory(nodeId: string, limit: number = 50): any[] {
    const stmt = this.db.prepare(
      'SELECT * FROM qa_history WHERE node_id = ? ORDER BY asked_at DESC LIMIT ?'
    )
    return stmt.all(nodeId, limit)
  }

  // Settings
  setSetting(key: string, value: string): void {
    const stmt = this.db.prepare(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)'
    )
    stmt.run(key, value)
  }

  getSetting(key: string): any {
    const stmt = this.db.prepare('SELECT value FROM settings WHERE key = ?')
    const result = stmt.get(key)
    return result?.value
  }

  close(): void {
    this.db.close()
  }
}

// Singleton instance
let dbInstance: DatabaseService | null = null

export function getDatabase(): DatabaseService {
  if (!dbInstance) {
    dbInstance = new DatabaseService()
  }
  return dbInstance
}
