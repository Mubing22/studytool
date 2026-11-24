// SQLite schema initialization
export const SCHEMA = `
-- Learning paths
CREATE TABLE IF NOT EXISTS learning_paths (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  root_topics TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  metadata TEXT
);

-- Tree nodes
CREATE TABLE IF NOT EXISTS tree_nodes (
  id TEXT PRIMARY KEY,
  path_id TEXT NOT NULL,
  parent_id TEXT,
  title TEXT NOT NULL,
  description TEXT,
  depth INTEGER NOT NULL,
  order_index INTEGER,
  node_type TEXT CHECK(node_type IN ('root', 'topic', 'lesson')) NOT NULL,
  content_summary TEXT,
  difficulty INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (path_id) REFERENCES learning_paths(id)
);

-- Lessons
CREATE TABLE IF NOT EXISTS lessons (
  id TEXT PRIMARY KEY,
  node_id TEXT NOT NULL,
  full_content TEXT,
  generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  generation_model TEXT,
  tokens_used INTEGER,
  FOREIGN KEY (node_id) REFERENCES tree_nodes(id)
);

-- Progress tracking
CREATE TABLE IF NOT EXISTS progress (
  id TEXT PRIMARY KEY,
  node_id TEXT NOT NULL,
  status TEXT CHECK(status IN ('not_started', 'in_progress', 'completed')) DEFAULT 'not_started',
  time_spent_ms INTEGER DEFAULT 0,
  last_accessed DATETIME,
  FOREIGN KEY (node_id) REFERENCES tree_nodes(id)
);

-- Tests
CREATE TABLE IF NOT EXISTS tests (
  id TEXT PRIMARY KEY,
  node_id TEXT NOT NULL,
  questions TEXT NOT NULL,
  generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (node_id) REFERENCES tree_nodes(id)
);

-- Test results
CREATE TABLE IF NOT EXISTS test_results (
  id TEXT PRIMARY KEY,
  test_id TEXT NOT NULL,
  node_id TEXT NOT NULL,
  user_answers TEXT,
  scores TEXT,
  difficulty_chosen INTEGER,
  completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  passed BOOLEAN,
  FOREIGN KEY (test_id) REFERENCES tests(id),
  FOREIGN KEY (node_id) REFERENCES tree_nodes(id)
);

-- Q&A history
CREATE TABLE IF NOT EXISTS qa_history (
  id TEXT PRIMARY KEY,
  lesson_id TEXT,
  node_id TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT,
  asked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id),
  FOREIGN KEY (node_id) REFERENCES tree_nodes(id)
);

-- Settings
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_tree_nodes_path_id ON tree_nodes(path_id);
CREATE INDEX IF NOT EXISTS idx_tree_nodes_parent_id ON tree_nodes(parent_id);
CREATE INDEX IF NOT EXISTS idx_lessons_node_id ON lessons(node_id);
CREATE INDEX IF NOT EXISTS idx_progress_node_id ON progress(node_id);
CREATE INDEX IF NOT EXISTS idx_tests_node_id ON tests(node_id);
CREATE INDEX IF NOT EXISTS idx_qa_history_node_id ON qa_history(node_id);
`
