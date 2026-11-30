import { useEffect, useRef, useState } from 'react';
import { apiRoot, listModels, WEB_SEARCH } from '../lib/ai';
import {
  defaultModels, saveModelGroup, type ModelEntry, type ModelGroup, type Provider,
} from '../lib/modelProfiles';
import SettingsIcon from './SettingsIcon';
import { Squircle, SquircleControl } from './Squircle';

const protocolNames: Record<Provider, string> = {
  openai: 'OpenAI Chat Completions', claude: 'Anthropic Messages', deepseek: 'DeepSeek Chat Completions',
};
const editableModel = (model: ModelEntry) => ({ ...model, rowKey: crypto.randomUUID() });
const emptyModel = () => editableModel({ id: '', name: '' });

export default function ModelGroupEditor({ group, isNew, onClose }: {
  group: ModelGroup; isNew: boolean; onClose: () => void;
}) {
  const [draft, setDraft] = useState(group);
  const [rows, setRows] = useState(() => group.models.length ? group.models.map(editableModel) : [emptyModel()]);
  const [expanded, setExpanded] = useState(isNew);
  const [fetching, setFetching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [catalogError, setCatalogError] = useState('');
  const [dragOver, setDragOver] = useState('');
  const fetchingRef = useRef<AbortController>();
  const dragging = useRef('');

  useEffect(() => {
    setFetching(false);
    setCatalogError('');
    return () => fetchingRef.current?.abort();
  }, [draft.provider, draft.apiKey, draft.baseUrl]);

  function edit<K extends keyof ModelGroup>(key: K, value: ModelGroup[K]) {
    setDraft(current => ({ ...current, [key]: value }));
    setError('');
  }
  function editRow(rowKey: string, key: 'id' | 'name', value: string) {
    setRows(current => current.map(row => rowKey === row.rowKey ? { ...row, [key]: value } : row));
    setError('');
  }
  function reorder(rowKey: string, target: number) {
    setRows(current => {
      const from = current.findIndex(row => row.rowKey === rowKey);
      if (from < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      next.splice(target, 0, ...next.splice(from, 1));
      return next;
    });
  }
  async function fetchModels() {
    const controller = new AbortController();
    fetchingRef.current?.abort();
    fetchingRef.current = controller;
    setFetching(true);
    setCatalogError('');
    try {
      const ids = await listModels(draft.provider, draft.apiKey.trim(), draft.baseUrl.trim(), controller.signal);
      if (controller.signal.aborted) return;
      if (!ids.length) throw new Error('接口未返回可用模型，可手动添加。');
      setRows(current => {
        const filled = current.filter(row => row.id.trim() || row.name.trim());
        const existing = new Set(filled.map(row => row.id.trim()));
        const additions = [...new Set(ids)].filter(id => !existing.has(id));
        return [...filled, ...additions.map(id => editableModel({ id, name: id }))];
      });
      setError('');
    } catch (e) {
      if (!controller.signal.aborted) setCatalogError(e instanceof Error ? e.message : '获取模型失败');
    } finally {
      if (!controller.signal.aborted) setFetching(false);
    }
  }
  async function save() {
    const name = draft.name.trim();
    const models = rows.map(row => ({ id: row.id.trim(), name: row.name.trim() || row.id.trim() }));
    if (!name || !models.length || models.some(model => !model.id)) {
      setExpanded(true);
      setError(!name ? '请填写分组名称。' : '请为每个模型填写模型 ID。');
      return;
    }
    if (new Set(models.map(model => model.id)).size !== models.length) {
      setError('同一分组中的模型 ID 不能重复。');
      return;
    }
    const baseUrl = draft.baseUrl.trim();
    if (baseUrl) {
      try {
        if (!['https:', 'http:'].includes(new URL(baseUrl).protocol)) throw new Error();
      } catch {
        setError('请填写以 https:// 或 http:// 开头的有效 API 地址。');
        setExpanded(true);
        return;
      }
    }
    setSaving(true);
    try {
      await saveModelGroup({ ...draft, name, baseUrl, apiKey: draft.apiKey.trim(), models,
        webSearch: WEB_SEARCH[draft.provider] && draft.webSearch });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败，请重试。');
      setSaving(false);
    }
  }
  return (
    <Squircle as="form" radius={20} className="settings-editor" noValidate onSubmit={e => { e.preventDefault(); if (!saving && !fetching) void save(); }}>
      <h3>{group.name || '新建分组'}</h3>
      <label className="settings-field"><span>API 密钥</span>
        <SquircleControl className="settings-input-control">
          <input type="password" autoFocus={isNew} autoComplete="off" spellCheck={false} value={draft.apiKey}
            onChange={e => edit('apiKey', e.target.value)} />
        </SquircleControl>
      </label>
      {group.apiKey && group.apiKey === draft.apiKey && <p className="settings-key-saved">使用已保存的 API 密钥。</p>}
      <button type="button" className="settings-disclosure" aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}>
        <SettingsIcon name="next" size={10} />自定义设置
      </button>
      {expanded && <>
        <label className="settings-field"><span>显示名称</span>
          <SquircleControl className="settings-input-control">
            <input value={draft.name} placeholder="分组名称" onChange={e => edit('name', e.target.value)} />
          </SquircleControl>
        </label>
        <label className="settings-field"><span>API 地址</span>
          <SquircleControl className="settings-input-control">
            <input type="url" autoComplete="off" spellCheck={false} placeholder={apiRoot(draft.provider)}
              value={draft.baseUrl} onChange={e => edit('baseUrl', e.target.value)} />
          </SquircleControl>
        </label>
        <label className="settings-field"><span>API 协议</span>
          <SquircleControl className="settings-input-control settings-select-control">
            <select value={draft.provider} onChange={e => edit('provider', e.target.value as Provider)}>
              {Object.entries(protocolNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </SquircleControl>
        </label>
        <label className="settings-field"><span>重试策略</span>
          <SquircleControl className="settings-input-control settings-select-control">
            <select value={draft.retry} onChange={e => edit('retry', e.target.value as ModelGroup['retry'])}>
              <option value="transient">默认（仅临时错误）</option><option value="none">不重试</option>
            </select>
          </SquircleControl>
        </label>
        {WEB_SEARCH[draft.provider] && <label className="settings-check">
          <SquircleControl radius={5} className="settings-check-control">
            <input type="checkbox" checked={draft.webSearch} onChange={e => edit('webSearch', e.target.checked)} />
          </SquircleControl>联网搜索
        </label>}
        <section className="settings-catalog" aria-label="模型目录">
          <div className="settings-catalog-head">
            <h4 className="settings-catalog-title">模型目录</h4>
            <Squircle as="button" type="button" className="settings-btn subtle" disabled={fetching}
              onClick={() => { setRows(defaultModels(draft.provider).map(editableModel)); setError(''); setCatalogError(''); }}>恢复默认模型</Squircle>
            <Squircle as="button" type="button" className="settings-btn subtle" disabled={fetching || !draft.apiKey.trim()}
              onClick={fetchModels}>{fetching ? '正在获取…' : '获取可用模型'}</Squircle>
          </div>
          {catalogError && <p role="alert" className="settings-error">{catalogError}</p>}
          <div className="settings-model-rows">
            {rows.map((row, i) => (
              <Squircle as="div" radius={20} key={row.rowKey} className={'settings-model-row' + (dragOver === row.rowKey ? ' is-drop-target' : '')}
                onDragOver={e => { if (dragging.current) { e.preventDefault(); setDragOver(row.rowKey); } }}
                onDrop={e => {
                  if (!dragging.current) return;
                  e.preventDefault();
                  reorder(dragging.current, i);
                  dragging.current = ''; setDragOver('');
                }}>
                <Squircle as="button" type="button" className="settings-btn subtle settings-grip" draggable
                  aria-label={'调整第 ' + (i + 1) + ' 个模型的顺序'} title="拖动排序，或按上、下方向键"
                  onDragStart={e => { dragging.current = row.rowKey; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', row.rowKey); }}
                  onDragEnd={() => { dragging.current = ''; setDragOver(''); }}
                  onKeyDown={e => {
                    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                      e.preventDefault(); reorder(row.rowKey, i + (e.key === 'ArrowUp' ? -1 : 1));
                    }
                  }}><SettingsIcon name="grip" size={13} /></Squircle>
                <SquircleControl className="settings-input-control">
                  <input aria-label={'模型 ID ' + (i + 1)} placeholder="模型 ID" spellCheck={false}
                    value={row.id} onChange={e => editRow(row.rowKey, 'id', e.target.value)} />
                </SquircleControl>
                <SquircleControl className="settings-input-control">
                  <input aria-label={'模型显示名称 ' + (i + 1)} placeholder="显示名称"
                    value={row.name} onChange={e => editRow(row.rowKey, 'name', e.target.value)} />
                </SquircleControl>
                <Squircle as="button" type="button" className="settings-btn subtle" title="移除模型" aria-label={'移除模型 ' + (row.id || i + 1)}
                  onClick={() => setRows(current => current.filter(item => item.rowKey !== row.rowKey))}>
                  <SettingsIcon name="trash" size={14} />
                </Squircle>
              </Squircle>
            ))}
          </div>
          <Squircle as="button" type="button" className="settings-btn" onClick={() => setRows(current => [...current, emptyModel()])}>
            <SettingsIcon name="plus" size={13} />添加模型
          </Squircle>
        </section>
      </>}
      {error && <p role="alert" className="settings-error">{error}</p>}
      <div className="settings-footer">
        <Squircle as="button" type="button" className="settings-btn" disabled={saving} onClick={onClose}>取消</Squircle>
        <Squircle as="button" type="submit" className="settings-btn primary" disabled={saving || fetching}>{saving ? '保存中…' : '保存'}</Squircle>
      </div>
    </Squircle>
  );
}
