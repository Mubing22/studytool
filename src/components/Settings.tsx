import { useState, useSyncExternalStore } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { openConfigFile } from '../lib/configFile';
import {
  createModelGroup, deleteModelGroup, getModelProfiles, type ModelGroup,
} from '../lib/modelProfiles';
import {
  getAppearance, getTreeWheelMode, setAppearance, setTreeWheelMode, subscribe,
} from '../lib/userData';
import ConnectionStatus from './ConnectionStatus';
import ModelGroupEditor from './ModelGroupEditor';
import SettingsIcon from './SettingsIcon';
import { Squircle, SquircleControl } from './Squircle';
import './Settings.css';

const modelKeywords = '模型设置 分组 API 密钥 接口 协议 地址 model key 重试 模型目录 添加分组';
const desktopWheelShortcut = isTauri();
const appearanceChoices = [
  { value: 'light', label: '浅色' }, { value: 'dark', label: '深色' }, { value: 'system', label: '跟随系统' },
] as const;

function matches(text: string, terms: string[]) {
  return terms.every(term => text.toLowerCase().includes(term));
}

function matchesSearch(group: ModelGroup, terms: string[]) {
  const text = [
    group.name, group.provider, group.baseUrl, modelKeywords,
    ...group.models.flatMap(model => [model.id, model.name]),
    group.provider !== 'deepseek' ? '联网搜索 web search' : '',
  ].join(' ');
  return matches(text, terms);
}

export default function Settings({ onBack }: { onBack: () => void }) {
  const { groups } = useSyncExternalStore(subscribe, getModelProfiles);
  const [section, setSection] = useState<'models' | 'preferences'>('models');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState('');
  const [newGroup, setNewGroup] = useState<ModelGroup>();
  const [removing, setRemoving] = useState('');
  const [error, setError] = useState('');
  const searching = Boolean(query.trim());
  const terms = query.trim().toLowerCase().split(/\s+/);
  const shown = groups.filter(group => matchesSearch(group, terms));
  if (newGroup && !shown.some(group => group.id === newGroup.id)) shown.push(newGroup);
  const showAppearance = matches('偏好 外观 浅色 深色 跟随系统 主题 appearance theme', terms);
  const showWheel = matches('偏好 树视图的滚轮功能 缩放 上下滚动' + (desktopWheelShortcut ? ' Ctrl+滚轮' : ''), terms);
  const showModels = searching ? shown.length > 0 || matches(modelKeywords, terms) : section === 'models';
  const showPreferences = searching ? showAppearance || showWheel : section === 'preferences';

  function selectSection(next: typeof section) {
    setSection(next);
    setQuery('');
  }

  function editGroup(id: string) {
    setEditing(id);
    if (newGroup?.id !== id) setNewGroup(undefined);
    setRemoving('');
    setError('');
  }
  function addGroup() {
    const group = createModelGroup();
    selectSection('models');
    setNewGroup(group);
    setEditing(group.id);
    setRemoving('');
    setError('');
  }
  function closeGroup(id: string) {
    setEditing(current => current === id ? '' : current);
    setNewGroup(current => current?.id === id ? undefined : current);
  }
  async function removeGroup(id: string) {
    try {
      await deleteModelGroup(id);
      closeGroup(id);
      setRemoving('');
    } catch (e) { setError(e instanceof Error ? e.message : '删除失败。'); }
  }

  return (
    <Squircle radius={34} className="settings-page">
      <header className="settings-titlebar">
        <h1 id="settings-title">设置</h1>
        <Squircle as="button" type="button" className="settings-btn" onClick={() => {
          setError('');
          void openConfigFile().catch(e => setError(e instanceof Error ? e.message : '无法打开配置文件。'));
        }}>打开配置文件</Squircle>
        <Squircle as="button" type="button" className="icon-btn" aria-label="关闭设置" onClick={onBack}>
          <SettingsIcon name="close" size={14} />
        </Squircle>
      </header>
      <aside className="settings-dock">
        <Squircle as="label" data-sq-control="" className="settings-search"><SettingsIcon name="search" size={15} />
          <input type="search" aria-label="搜索设置" placeholder="搜索设置" value={query}
            onChange={e => setQuery(e.target.value)} />
        </Squircle>
        <nav aria-label="设置栏目">
          <Squircle as="button" type="button" className="sidebar-nav-item"
            aria-current={showModels && !showPreferences ? 'page' : undefined} onClick={() => selectSection('models')}>
            <SettingsIcon name="models" />模型
          </Squircle>
          <Squircle as="button" type="button" className="sidebar-nav-item"
            aria-current={showPreferences && !showModels ? 'page' : undefined} onClick={() => selectSection('preferences')}>
            <SettingsIcon name="preferences" />偏好
          </Squircle>
        </nav>
      </aside>
      <div className="settings-content">
        {error && <p role="alert" className="settings-error">{error}</p>}
        <section aria-label="模型设置" hidden={!showModels} className="settings-section">
          <h2>模型</h2>
          <div className="settings-group-list">
            {shown.map(group => {
              const isNew = newGroup?.id === group.id;
              const isEditing = editing === group.id;
              return (
                <Squircle as="article" radius={24} className="settings-card" key={group.id} aria-label={group.name || '新建分组'}>
                  <header className="settings-card-head">
                    <span className="settings-card-name">{group.name || '新建分组'}</span>
                    {!isNew && <ConnectionStatus provider={group.provider} apiKey={group.apiKey} baseUrl={group.baseUrl} />}
                    {!isNew && <div className="settings-card-actions">
                      {removing === group.id ? <>
                        <Squircle as="button" type="button" className="settings-btn" onClick={() => setRemoving('')}>取消</Squircle>
                        <Squircle as="button" type="button" className="settings-btn danger" onClick={() => void removeGroup(group.id)}>确认删除</Squircle>
                      </> : <>
                        <Squircle as="button" type="button" aria-expanded={isEditing} className="settings-btn"
                          onClick={() => editGroup(isEditing ? '' : group.id)}>编辑</Squircle>
                        <Squircle as="button" type="button" className="settings-btn danger"
                          onClick={() => setRemoving(group.id)}>删除</Squircle>
                      </>}
                    </div>}
                  </header>
                  {isEditing && <ModelGroupEditor group={group} isNew={isNew} onClose={() => closeGroup(group.id)} />}
                </Squircle>
              );
            })}
            {!newGroup && <Squircle as="button" type="button" className="settings-btn settings-add-group" onClick={addGroup}>
              <SettingsIcon name="plus" size={13} />添加分组
            </Squircle>}
          </div>
        </section>
        {showPreferences && <Preferences showAppearance={showAppearance} showWheel={showWheel} />}
        {!showModels && !showPreferences && <p role="status" className="settings-empty">没有找到匹配的设置</p>}
      </div>
    </Squircle>
  );
}

function Preferences({ showAppearance, showWheel }: { showAppearance: boolean; showWheel: boolean }) {
  const appearance = useSyncExternalStore(subscribe, getAppearance);
  const wheelMode = useSyncExternalStore(subscribe, getTreeWheelMode);
  return (
    <section className="settings-section" aria-label="偏好">
      {showAppearance && <fieldset className="appearance-field">
        <legend>外观</legend>
        <div className="appearance-choices">
          {appearanceChoices.map(({ value, label }) => (
            <Squircle as="label" key={value} radius={20} className="appearance-choice">
              <input type="radio" name="appearance" value={value} checked={appearance === value}
                onChange={() => setAppearance(value)} />
              <SettingsIcon name={value} />
              {label}
            </Squircle>
          ))}
        </div>
      </fieldset>}
      {showWheel && <div className="preference-row">
        <div>
          <label htmlFor="tree-wheel-mode">树视图的滚轮功能</label>
          {desktopWheelShortcut && <p id="tree-wheel-hint">Ctrl+滚轮可进行{wheelMode === 'zoom' ? '上下滚动' : '缩放'}</p>}
        </div>
        <SquircleControl className="preference-select">
          <select id="tree-wheel-mode" aria-describedby={desktopWheelShortcut ? 'tree-wheel-hint' : undefined} value={wheelMode}
            onChange={e => setTreeWheelMode(e.target.value === 'scroll' ? 'scroll' : 'zoom')}>
            <option value="zoom">缩放</option>
            <option value="scroll">上下滚动</option>
          </select>
          <SettingsIcon name="down" size={13} />
        </SquircleControl>
      </div>}
    </section>
  );
}
