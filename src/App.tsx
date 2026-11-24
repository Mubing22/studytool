import React, { useState, useEffect } from 'react';
import './index.css';

export default function App() {
  const [page, setPage] = useState('learn');
  const [paths, setPaths] = useState([]);
  const [currentPathId, setCurrentPathId] = useState(null);
  const [inputValue, setInputValue] = useState('');
  const [apiProvider, setApiProvider] = useState('claude');
  const [apiKey, setApiKey] = useState('');
  const [savedApiKey, setSavedApiKey] = useState('');

  // Load saved API key on mount
  useEffect(() => {
    const saved = localStorage.getItem(`apiKey_${apiProvider}`);
    if (saved) {
      setApiKey(saved);
      setSavedApiKey('***' + saved.slice(-4));
    }
  }, []);

  const handleCreatePath = () => {
    if (!inputValue.trim()) return;
    if (!savedApiKey) {
      alert('请先在设置中配置 API Key');
      setPage('settings');
      return;
    }

    const newPath = {
      id: Date.now(),
      name: inputValue,
      createdAt: new Date().toLocaleString(),
    };

    setPaths([newPath, ...paths]);
    setCurrentPathId(newPath.id);
    setInputValue('');
  };

  const handleDeletePath = (id) => {
    setPaths(paths.filter(p => p.id !== id));
    if (currentPathId === id) {
      setCurrentPathId(paths.length > 1 ? paths[0].id : null);
    }
  };

  if (page === 'settings') {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <h1 style={styles.headerTitle}>设置</h1>
          <button onClick={() => setPage('learn')} style={styles.backButton}>
            返回
          </button>
        </div>

        <div style={styles.content}>
          <div style={styles.settingsCard}>
            <div style={styles.settingGroup}>
              <label style={styles.label}>AI 提供商</label>
              <select
                value={apiProvider}
                onChange={(e) => {
                  setApiProvider(e.target.value);
                  setApiKey('');
                }}
                style={styles.select}
              >
                <option value="claude">Claude</option>
                <option value="openai">OpenAI</option>
                <option value="deepseek">DeepSeek</option>
              </select>
            </div>

            <div style={styles.settingGroup}>
              <label style={styles.label}>API Key</label>
              <input
                type="password"
                placeholder="输入您的 API Key"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                style={styles.input}
              />
              {savedApiKey && (
                <div style={styles.hint}>已保存的 Key: {savedApiKey}</div>
              )}
            </div>

            <button 
              onClick={() => {
                if (apiKey.trim()) {
                  localStorage.setItem(`apiKey_${apiProvider}`, apiKey);
                  setSavedApiKey('***' + apiKey.slice(-4));
                  alert('API Key 已保存');
                  setApiKey('');
                } else {
                  alert('请输入 API Key');
                }
              }} 
              style={styles.saveButton}
            >
              保存
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Learn page - main interface
  return (
    <div style={styles.learnContainer}>
      {/* Left sidebar - path list */}
      <div style={styles.sidebar}>
        <div style={styles.sidebarHeader}>
          <h2 style={styles.sidebarTitle}>学习项目</h2>
        </div>

        <div style={styles.pathList}>
          {paths.length === 0 ? (
            <div style={styles.emptyHint}>暂无项目</div>
          ) : (
            paths.map(path => (
              <div
                key={path.id}
                onClick={() => setCurrentPathId(path.id)}
                style={{
                  ...styles.pathItem,
                  ...(currentPathId === path.id ? styles.pathItemActive : {}),
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  if (window.confirm(`删除"${path.name}"？`)) {
                    handleDeletePath(path.id);
                  }
                }}
              >
                <div style={styles.pathName}>{path.name}</div>
              </div>
            ))
          )}
        </div>

        <button onClick={() => setPage('settings')} style={styles.settingsButton}>
          ⚙️ 设置
        </button>
      </div>

      {/* Main content area */}
      <div style={styles.mainArea}>
        {currentPathId === null ? (
          <div style={styles.emptyState}>
            <div style={styles.emptyStateContent}>
              <h2 style={styles.emptyStateTitle}>你想学习什么？</h2>
              <div style={styles.inputGroup}>
                <input
                  type="text"
                  placeholder="比如：Python 基础、机器学习、Web 开发..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleCreatePath();
                    }
                  }}
                  style={styles.learningInput}
                />
                <button onClick={handleCreatePath} style={styles.submitButton}>
                  开始
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div style={styles.learningContent}>
            <div style={styles.learningHeader}>
              <h2 style={styles.learningTitle}>
                {paths.find(p => p.id === currentPathId)?.name}
              </h2>
            </div>
            <div style={styles.learningBody}>
              <div style={styles.placeholder}>知识树生成中...</div>
            </div>
          </div>
        )}
      </div>

      {/* Right sidebar - Q&A */}
      <div style={styles.rightSidebar}>
        <div style={styles.qaHeader}>
          <h2 style={styles.qaTitle}>Q&A</h2>
        </div>
        <div style={styles.qaArea}>
          <div style={styles.qaPlaceholder}>暂无内容</div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  // Main container
  container: {
    minHeight: '100vh',
    background: '#fff',
    display: 'flex',
    flexDirection: 'column',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  learnContainer: {
    minHeight: '100vh',
    background: '#fff',
    display: 'flex',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },

  // Header & common
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1.5rem',
    borderBottom: '1px solid #f0f0f0',
  },
  headerTitle: {
    fontSize: '1.5rem',
    fontWeight: '600',
    margin: 0,
    color: '#000',
  },
  backButton: {
    fontSize: '0.875rem',
    color: '#0066ff',
    cursor: 'pointer',
    border: 'none',
    background: 'transparent',
    padding: '0.5rem 1rem',
  },

  // Settings
  content: {
    flex: 1,
    maxWidth: '600px',
    margin: '0 auto',
    padding: '2rem 1.5rem',
    width: '100%',
  },
  settingsCard: {
    background: '#f9f9f9',
    borderRadius: '0.5rem',
    padding: '1.5rem',
  },
  settingGroup: {
    marginBottom: '1.5rem',
  },
  label: {
    display: 'block',
    fontSize: '0.875rem',
    fontWeight: '600',
    marginBottom: '0.5rem',
    color: '#000',
  },
  select: {
    width: '100%',
    padding: '0.75rem',
    fontSize: '0.875rem',
    border: '1px solid #e0e0e0',
    borderRadius: '0.5rem',
    background: '#fff',
    cursor: 'pointer',
    boxSizing: 'border-box',
  },
  input: {
    width: '100%',
    padding: '0.75rem',
    fontSize: '0.875rem',
    border: '1px solid #e0e0e0',
    borderRadius: '0.5rem',
    boxSizing: 'border-box',
  },
  hint: {
    fontSize: '0.75rem',
    color: '#999',
    marginTop: '0.5rem',
  },
  saveButton: {
    width: '100%',
    padding: '0.75rem',
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#fff',
    background: '#000',
    border: 'none',
    borderRadius: '0.5rem',
    cursor: 'pointer',
  },

  // Sidebar
  sidebar: {
    width: '250px',
    borderRight: '1px solid #f0f0f0',
    display: 'flex',
    flexDirection: 'column',
    background: '#fafafa',
  },
  sidebarHeader: {
    padding: '1.5rem 1rem',
    borderBottom: '1px solid #f0f0f0',
  },
  sidebarTitle: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#666',
    margin: 0,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  pathList: {
    flex: 1,
    overflowY: 'auto',
    padding: '0.5rem',
  },
  emptyHint: {
    padding: '1rem',
    fontSize: '0.75rem',
    color: '#999',
    textAlign: 'center',
  },
  pathItem: {
    padding: '0.75rem 1rem',
    marginBottom: '0.25rem',
    borderRadius: '0.5rem',
    cursor: 'pointer',
    transition: 'all 0.2s',
    background: 'transparent',
    border: '1px solid transparent',
  },
  pathItemActive: {
    background: '#fff',
    border: '1px solid #e0e0e0',
    fontWeight: '500',
  },
  pathName: {
    fontSize: '0.875rem',
    color: '#000',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  settingsButton: {
    margin: '1rem 0.5rem 0.5rem 0.5rem',
    padding: '0.75rem 1rem',
    fontSize: '0.875rem',
    color: '#666',
    background: '#fff',
    border: '1px solid #e0e0e0',
    borderRadius: '0.5rem',
    cursor: 'pointer',
    width: 'calc(100% - 1rem)',
    boxSizing: 'border-box',
  },

  // Main area
  mainArea: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  emptyState: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem',
  },
  emptyStateContent: {
    textAlign: 'center',
    maxWidth: '500px',
  },
  emptyStateTitle: {
    fontSize: '2rem',
    fontWeight: '700',
    color: '#000',
    margin: '0 0 2rem 0',
  },
  inputGroup: {
    display: 'flex',
    gap: '1rem',
  },
  learningInput: {
    flex: 1,
    padding: '0.875rem 1rem',
    fontSize: '0.875rem',
    border: '1px solid #e0e0e0',
    borderRadius: '0.5rem',
    boxSizing: 'border-box',
  },
  submitButton: {
    padding: '0.875rem 1.5rem',
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#fff',
    background: '#000',
    border: 'none',
    borderRadius: '0.5rem',
    cursor: 'pointer',
  },
  learningContent: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
  },
  learningHeader: {
    padding: '1.5rem',
    borderBottom: '1px solid #f0f0f0',
  },
  learningTitle: {
    fontSize: '1.5rem',
    fontWeight: '600',
    color: '#000',
    margin: 0,
  },
  learningBody: {
    flex: 1,
    padding: '2rem',
    overflow: 'auto',
  },
  placeholder: {
    fontSize: '1rem',
    color: '#999',
  },

  // Right sidebar
  rightSidebar: {
    width: '300px',
    borderLeft: '1px solid #f0f0f0',
    display: 'flex',
    flexDirection: 'column',
    background: '#fafafa',
  },
  qaHeader: {
    padding: '1.5rem 1rem',
    borderBottom: '1px solid #f0f0f0',
  },
  qaTitle: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#666',
    margin: 0,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  qaArea: {
    flex: 1,
    padding: '1rem',
    overflowY: 'auto',
  },
  qaPlaceholder: {
    fontSize: '0.75rem',
    color: '#999',
    textAlign: 'center',
    paddingTop: '2rem',
  },
};
