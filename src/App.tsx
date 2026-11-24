import React, { useState, useEffect } from 'react';
import './index.css';

export default function App() {
  const [page, setPage] = useState('home');
  const [apiProvider, setApiProvider] = useState('claude');
  const [apiKey, setApiKey] = useState('');
  const [savedApiKey, setSavedApiKey] = useState('');

  // Load saved API key on mount
  useEffect(() => {
    const saved = localStorage.getItem(`apiKey_${apiProvider}`);
    if (saved) {
      setApiKey(saved);
      setSavedApiKey('***' + saved.slice(-4));
    } else {
      setApiKey('');
      setSavedApiKey('');
    }
  }, [apiProvider]);

  const handleSaveApiKey = () => {
    if (apiKey.trim()) {
      localStorage.setItem(`apiKey_${apiProvider}`, apiKey);
      setSavedApiKey('***' + apiKey.slice(-4));
      alert('API Key 已保存');
      setApiKey('');
    } else {
      alert('请输入 API Key');
    }
  };

  const handleGetStarted = () => {
    if (!savedApiKey) {
      alert('请先在设置中配置 API Key');
      setPage('settings');
      return;
    }
    alert('功能即将上线！');
  };

  // Settings page
  if (page === 'settings') {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <h1 style={styles.headerTitle}>设置</h1>
          <button onClick={() => setPage('home')} style={styles.backButton}>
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

            <button onClick={handleSaveApiKey} style={styles.saveButton}>
              保存
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Help page
  if (page === 'help') {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <h1 style={styles.headerTitle}>帮助</h1>
          <button onClick={() => setPage('home')} style={styles.backButton}>
            返回
          </button>
        </div>

        <div style={styles.content}>
          <div style={styles.helpItem}>
            <h3 style={styles.helpTitle}>什么是 StudyTool?</h3>
            <p style={styles.helpText}>AI 驱动的学习工具，帮助您快速掌握任何主题。</p>
          </div>

          <div style={styles.helpItem}>
            <h3 style={styles.helpTitle}>如何开始？</h3>
            <p style={styles.helpText}>1. 在设置中配置 API Key</p>
            <p style={styles.helpText}>2. 点击"开始学习"</p>
            <p style={styles.helpText}>3. 输入学习主题</p>
          </div>

          <div style={styles.helpItem}>
            <h3 style={styles.helpTitle}>支持的 AI 提供商</h3>
            <p style={styles.helpText}>• Claude (Anthropic)</p>
            <p style={styles.helpText}>• OpenAI (GPT-4)</p>
            <p style={styles.helpText}>• DeepSeek</p>
          </div>
        </div>
      </div>
    );
  }

  // Home page
  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.headerTitle}>StudyTool</h1>
        <div style={styles.headerButtons}>
          <button onClick={() => setPage('settings')} style={styles.headerButton}>
            设置
          </button>
          <button onClick={() => setPage('help')} style={styles.headerButton}>
            帮助
          </button>
        </div>
      </div>

      <div style={styles.content}>
        <div style={styles.hero}>
          <h2 style={styles.heroTitle}>AI 学习助手</h2>
        </div>

        <div style={styles.features}>
          <div style={styles.featureItem}>
            <div style={styles.featureIcon}>🌳</div>
            <div style={styles.featureTitle}>知识树</div>
          </div>
          <div style={styles.featureItem}>
            <div style={styles.featureIcon}>📚</div>
            <div style={styles.featureTitle}>流式讲解</div>
          </div>
          <div style={styles.featureItem}>
            <div style={styles.featureIcon}>⭐</div>
            <div style={styles.featureTitle}>智能测试</div>
          </div>
        </div>

        <button onClick={handleGetStarted} style={styles.ctaButton}>
          开始学习
        </button>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: '#fff',
    display: 'flex',
    flexDirection: 'column',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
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
  headerButtons: {
    display: 'flex',
    gap: '1rem',
  },
  headerButton: {
    fontSize: '0.875rem',
    color: '#666',
    cursor: 'pointer',
    border: 'none',
    background: 'transparent',
    padding: '0.5rem 0',
    transition: 'color 0.2s',
  },
  backButton: {
    fontSize: '0.875rem',
    color: '#0066ff',
    cursor: 'pointer',
    border: 'none',
    background: 'transparent',
    padding: '0.5rem 1rem',
    transition: 'opacity 0.2s',
  },
  content: {
    flex: 1,
    maxWidth: '600px',
    margin: '0 auto',
    padding: '2rem 1.5rem',
    width: '100%',
  },
  hero: {
    textAlign: 'center',
    marginBottom: '3rem',
  },
  heroTitle: {
    fontSize: '2rem',
    fontWeight: '700',
    margin: 0,
    color: '#000',
  },
  features: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '1rem',
    marginBottom: '2rem',
  },
  featureItem: {
    textAlign: 'center',
    padding: '1rem',
  },
  featureIcon: {
    fontSize: '2rem',
    marginBottom: '0.5rem',
  },
  featureTitle: {
    fontSize: '0.875rem',
    color: '#666',
    fontWeight: '500',
  },
  ctaButton: {
    width: '100%',
    padding: '1rem',
    fontSize: '1rem',
    fontWeight: '600',
    color: '#fff',
    background: '#000',
    border: 'none',
    borderRadius: '0.5rem',
    cursor: 'pointer',
    transition: 'opacity 0.2s',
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
    transition: 'opacity 0.2s',
  },
  helpItem: {
    marginBottom: '2rem',
  },
  helpTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    color: '#000',
    margin: '0 0 0.5rem 0',
  },
  helpText: {
    fontSize: '0.875rem',
    color: '#666',
    margin: '0.25rem 0',
    lineHeight: '1.5',
  },
};
