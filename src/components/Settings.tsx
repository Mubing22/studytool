import { useEffect, useState } from 'react';
import { listModels, WEB_SEARCH } from '../lib/ai';
import type { Provider } from '../lib/ai';

const PROVIDERS: { id: Provider; label: string }[] = [
  { id: 'claude', label: 'Claude' },
  { id: 'openai', label: 'OpenAI' },
  { id: 'deepseek', label: 'DeepSeek' },
];

const load = (p: Provider) => ({
  apiKey: localStorage.getItem('apiKey_' + p) || '',
  model: localStorage.getItem('model_' + p) || '',
  useBase: localStorage.getItem('useBaseUrl_' + p) === '1',
  baseUrl: localStorage.getItem('baseUrl_' + p) || '',
});

export default function Settings({ onBack }: { onBack: () => void }) {
  const initial = (localStorage.getItem('provider') as Provider) || 'claude';
  const [provider, setProvider] = useState<Provider>(initial);
  const [apiKey, setApiKey] = useState(() => load(initial).apiKey);
  const [model, setModel] = useState(() => load(initial).model);
  const [useBase, setUseBase] = useState(() => load(initial).useBase);
  const [baseUrl, setBaseUrl] = useState(() => load(initial).baseUrl);
  const [webSearch, setWebSearch] = useState(() => localStorage.getItem('webSearch') === '1');
  const [models, setModels] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [saved, setSaved] = useState(false);

  // 填好 Key（以及自定义地址）后自动拉取模型列表
  useEffect(() => {
    const key = apiKey.trim();
    const base = useBase ? baseUrl.trim() : '';
    setModels([]);
    setErr('');
    if (!key || (useBase && !base)) return;
    let alive = true;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const list = await listModels(provider, key, base);
        if (!alive) return;
        setModels(list);
        setModel((m) => (m && list.includes(m) ? m : list[0] || m));
      } catch (e) {
        if (alive) setErr(e instanceof Error ? e.message : String(e));
      } finally {
        if (alive) setLoading(false);
      }
    }, 500);
    return () => {
      alive = false;
      clearTimeout(t);
      setLoading(false);
    };
  }, [provider, apiKey, useBase, baseUrl]);

  const edit = <T,>(set: (v: T) => void) => (v: T) => { set(v); setSaved(false); };

  const switchProvider = (p: Provider) => {
    const v = load(p);
    setProvider(p);
    setApiKey(v.apiKey);
    setModel(v.model);
    setUseBase(v.useBase);
    setBaseUrl(v.baseUrl);
    setSaved(false);
  };

  const save = () => {
    localStorage.setItem('provider', provider);
    localStorage.setItem('apiKey_' + provider, apiKey.trim());
    localStorage.setItem('model_' + provider, model.trim());
    localStorage.setItem('useBaseUrl_' + provider, useBase ? '1' : '0');
    localStorage.setItem('baseUrl_' + provider, baseUrl.trim());
    localStorage.setItem('webSearch', webSearch ? '1' : '0');
    setSaved(true);
  };

  const canSave = !!apiKey.trim() && !!model.trim() && (!useBase || !!baseUrl.trim());

  return (
    <div style={s.page}>
      <div style={s.bar}>
        <button style={s.back} onClick={onBack}>← 返回</button>
        <span style={s.title}>设置</span>
        <span style={{ width: 60 }} />
      </div>
      <div style={s.body}>
        <label style={s.label}>模型厂商</label>
        <select style={s.field} value={provider} onChange={(e) => switchProvider(e.target.value as Provider)}>
          {PROVIDERS.map((p) => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
        </select>

        <label style={s.label}>API Key</label>
        <input style={s.field} type="password" value={apiKey} onChange={(e) => edit(setApiKey)(e.target.value)} />

        <label style={s.check}>
          <input type="checkbox" checked={useBase} onChange={(e) => edit(setUseBase)(e.target.checked)} />
          自定义接口地址
        </label>
        {useBase && (
          <input
            style={s.field}
            value={baseUrl}
            placeholder="https://example.com/v1"
            onChange={(e) => edit(setBaseUrl)(e.target.value)}
          />
        )}

        <label style={s.label}>模型</label>
        {models.length > 0 ? (
          <select style={s.field} value={model} onChange={(e) => edit(setModel)(e.target.value)}>
            {models.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        ) : (
          <input
            style={s.field}
            value={model}
            disabled={loading}
            placeholder={loading ? '正在获取模型…' : apiKey.trim() ? '未获取到列表，可手动填写' : '先填写 API Key'}
            onChange={(e) => edit(setModel)(e.target.value)}
          />
        )}
        {err && <div style={s.err}>{err}</div>}

        {WEB_SEARCH[provider] && (
          <label style={s.check}>
            <input type="checkbox" checked={webSearch} onChange={(e) => edit(setWebSearch)(e.target.checked)} />
            联网搜索
          </label>
        )}

        <button style={{ ...s.save, opacity: canSave ? 1 : 0.4 }} disabled={!canSave} onClick={save}>
          {saved ? '已保存' : '保存'}
        </button>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', background: '#fff' },
  bar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem', borderBottom: '1px solid #f0f0f0' },
  back: { border: 'none', background: 'transparent', color: '#555', cursor: 'pointer', fontSize: '0.875rem' },
  title: { fontSize: '1rem', fontWeight: 600 },
  body: { maxWidth: 480, margin: '0 auto', padding: '2rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  label: { fontSize: '0.8rem', fontWeight: 600, marginTop: '0.75rem' },
  field: { padding: '0.7rem', fontSize: '0.875rem', border: '1px solid #e0e0e0', borderRadius: 8, width: '100%' },
  err: { color: '#d33', fontSize: '0.8rem', wordBreak: 'break-all' },
  check: { display: 'flex', gap: 8, alignItems: 'center', fontSize: '0.875rem', marginTop: '0.75rem', cursor: 'pointer' },
  save: { marginTop: '1.5rem', padding: '0.75rem', fontSize: '0.875rem', fontWeight: 600, color: '#fff', background: '#000', border: 'none', borderRadius: 8, cursor: 'pointer' },
};
