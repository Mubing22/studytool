export type Provider = 'claude' | 'openai' | 'deepseek';
export interface Msg { role: 'user' | 'assistant'; content: string }
export interface AIConfig { provider: Provider; apiKey: string; model: string; webSearch: boolean; baseUrl: string }

const OFFICIAL: Record<Provider, string> = {
  claude: 'https://api.anthropic.com',
  openai: 'https://api.openai.com',
  deepseek: 'https://api.deepseek.com',
};

/** 接口根地址：自定义地址优先；没写版本号时自动补 /v1 */
export function apiRoot(provider: Provider, baseUrl?: string) {
  const b = (baseUrl || OFFICIAL[provider]).trim().replace(/\/+$/, '');
  return /\/v\d+$/.test(b) ? b : b + '/v1';
}

export const WEB_SEARCH: Record<Provider, boolean> = { claude: true, openai: true, deepseek: false };

export const DEFAULT_MODELS: Record<Provider, string> = {
  claude: '',
  openai: 'gpt-4o',
  deepseek: 'deepseek-chat',
};

export function getConfig(): AIConfig | null {
  const provider = (localStorage.getItem('provider') || 'claude') as Provider;
  const apiKey = localStorage.getItem('apiKey_' + provider) || '';
  if (!apiKey) return null;
  return {
    provider,
    apiKey,
    model: localStorage.getItem('model_' + provider) || DEFAULT_MODELS[provider],
    webSearch: WEB_SEARCH[provider] && localStorage.getItem('webSearch') === '1',
    baseUrl: localStorage.getItem('useBaseUrl_' + provider) === '1' ? localStorage.getItem('baseUrl_' + provider) || '' : '',
  };
}

/** 用 API Key 拉取该厂商可用的模型列表 */
export async function listModels(provider: Provider, apiKey: string, baseUrl = ''): Promise<string[]> {
  const root = apiRoot(provider, baseUrl);
  const req =
    provider === 'claude'
      ? {
          url: root + '/models?limit=100',
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
          } as Record<string, string>,
        }
      : {
          url: root + '/models',
          headers: { authorization: 'Bearer ' + apiKey } as Record<string, string>,
        };
  const res = await fetch(req.url, { headers: req.headers });
  if (!res.ok) throw new Error('获取模型失败 (' + res.status + ')，请检查 API Key');
  const data = await res.json();
  let ids: string[] = (data.data || []).map((m: { id: string }) => m.id).filter(Boolean);
  if (provider === 'openai') {
    ids = ids
      .filter((id) => /^(gpt|o\d|chatgpt)/.test(id) && !/(audio|realtime|tts|transcribe|image|search|embedding)/.test(id))
      .sort();
  }
  return ids;
}

function buildRequest(cfg: AIConfig, system: string, messages: Msg[]) {
  if (cfg.provider === 'claude') {
    const body: Record<string, unknown> = {
      model: cfg.model,
      max_tokens: 4096,
      stream: true,
      system,
      messages,
    };
    if (cfg.webSearch) body.tools = [{ type: 'web_search_20250305', name: 'web_search' }];
    return {
      url: apiRoot('claude', cfg.baseUrl) + '/messages',
      headers: {
        'content-type': 'application/json',
        'x-api-key': cfg.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      } as Record<string, string>,
      body,
    };
  }
  const root = apiRoot(cfg.provider, cfg.baseUrl);
  const headers = {
    'content-type': 'application/json',
    authorization: 'Bearer ' + cfg.apiKey,
  } as Record<string, string>;
  // OpenAI 联网搜索走 Responses 接口
  if (cfg.provider === 'openai' && cfg.webSearch) {
    return {
      url: root + '/responses',
      headers,
      body: {
        model: cfg.model,
        stream: true,
        instructions: system,
        input: messages,
        tools: [{ type: 'web_search' }],
      },
    };
  }
  return {
    url: root + '/chat/completions',
    headers,
    body: {
      model: cfg.model,
      stream: true,
      messages: [{ role: 'system', content: system }, ...messages],
    },
  };
}

function extractText(data: any): string {
  if (data.type === 'content_block_delta') return data.delta?.type === 'text_delta' ? data.delta.text : '';
  if (data.type === 'response.output_text.delta') return data.delta || '';
  const c = data.choices?.[0];
  const v = c?.delta?.content ?? c?.message?.content ?? c?.text;
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map((x: any) => x?.text || '').join('');
  return '';
}

/** 非流式响应：整段 JSON 里取出文字 */
function extractWhole(data: any): string {
  if (Array.isArray(data.content)) return data.content.map((x: any) => x?.text || '').join('');
  if (typeof data.output_text === 'string') return data.output_text;
  if (Array.isArray(data.output)) {
    return data.output
      .flatMap((o: any) => (Array.isArray(o?.content) ? o.content : []))
      .map((x: any) => x?.text || '')
      .join('');
  }
  return extractText(data);
}

async function chatRaw(
  system: string,
  messages: Msg[],
  onChunk: ((text: string, full: string) => void) | undefined,
  signal: AbortSignal | undefined,
  noSearch: boolean,
): Promise<string> {
  const base = getConfig();
  if (!base) throw new Error('请先在设置中填写 API Key');
  const cfg = noSearch ? { ...base, webSearch: false } : base;
  const req = buildRequest(cfg, system, messages);
  const res = await fetch(req.url, {
    method: 'POST',
    headers: req.headers,
    body: JSON.stringify(req.body),
    signal,
  });
  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => '');
    throw new Error('请求失败 (' + res.status + ') ' + detail.slice(0, 300));
  }
  // 中转站可能不按流式返回，直接给整段 JSON
  if ((res.headers.get('content-type') || '').includes('application/json')) {
    const raw = await res.text();
    let text = '';
    try {
      text = extractWhole(JSON.parse(raw));
    } catch {
      /* 下面统一报错 */
    }
    if (!text) throw new Error('接口没有返回文字内容。原始返回：' + raw.slice(0, 300));
    onChunk?.(text, text);
    return text;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';
  let raw = '';
  const handle = (line: string) => {
    const t = line.trim();
    if (!t.startsWith('data:')) return;
    const payload = t.slice(5).trim();
    if (!payload || payload === '[DONE]') return;
    try {
      const piece = extractText(JSON.parse(payload));
      if (piece) {
        full += piece;
        onChunk?.(piece, full);
      }
    } catch {
      /* 忽略不完整的数据行 */
    }
  };
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    if (raw.length < 600) raw += chunk;
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || '';
    lines.forEach(handle);
  }
  if (buffer) handle(buffer);
  if (!full) throw new Error('接口没有返回文字内容。原始返回：' + raw.slice(0, 300));
  return full;
}

/** 流式对话；返回完整文本。联网搜索不可用时自动退回普通请求。 */
export async function chat(
  system: string,
  messages: Msg[],
  onChunk?: (text: string, full: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const cfg = getConfig();
  const text = await chatRaw(system, messages, onChunk, signal, false);
  const looksUnavailable =
    text.length < 200 &&
    /web search|联网搜索|search tool/i.test(text) &&
    /unavailable|not (supported|available|enabled)|不可用|不支持/i.test(text);
  if (cfg?.webSearch && looksUnavailable) {
    return chatRaw(system, messages, onChunk, signal, true);
  }
  return text;
}

function parseJSON<T>(text: string): T {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end < 0) throw new Error('模型没有返回有效的 JSON。返回内容开头：' + text.slice(0, 200));
  try {
    return JSON.parse(text.slice(start, end + 1)) as T;
  } catch {
    throw new Error('返回的 JSON 无法解析。返回内容开头：' + text.slice(0, 200));
  }
}

export interface TreeNode {
  id: string;
  title: string;
  summary: string;
  children: TreeNode[];
}

/** 只生成树结构（标题 + 一句话简介），讲解内容在点进节点时再生成。 */
export async function generateTree(topic: string): Promise<TreeNode> {
  const system = '你是课程设计专家。只输出 JSON，不要任何其他文字。';
  const prompt =
    '用户想学习：' + topic + '\n请设计一棵由浅入深的学习关卡树。要求：根节点是主题本身；共 2 到 3 层；每个节点最多 5 个子节点；叶子节点是可以单独学习的“关卡”。' +
    '每个节点包含 id（简短唯一字符串）、title（3 到 12 字）、summary（一句话）、children（数组，叶子为空数组）。直接输出根节点 JSON。';
  const text = await chat(system, [{ role: 'user', content: prompt }]);
  return parseJSON<TreeNode>(text);
}

export interface QuizQ {
  type: 'choice' | 'short';
  q: string;
  options?: string[];
  answer?: number;
  explain?: string;
  reference?: string;
}

export const LEVELS = [
  { stars: 1, name: '听得懂' },
  { stars: 2, name: '基本掌握' },
  { stars: 3, name: '完全掌握' },
];

const QUIZ_SPEC: Record<number, string> = {
  1: '3 道单选题，考查是否听懂了本关的基本概念',
  2: '5 道单选题，考查能否在具体情境中运用本关知识',
  3: '3 道单选题和 2 道简答题，考查能否深入理解、分析并迁移本关知识',
};

export async function generateQuiz(topic: string, title: string, context: string, level: number): Promise<QuizQ[]> {
  const system = '你是严谨的出题老师。只输出 JSON，不要任何其他文字。';
  const prompt =
    '主题：' + topic + '\n关卡：' + title + '\n讲解内容：\n' + context + '\n\n请根据讲解内容出 ' + QUIZ_SPEC[level] + '。' +
    '输出格式：{"questions":[{"type":"choice","q":"题目","options":["A","B","C","D"],"answer":正确选项下标,"explain":"解析"},' +
    '{"type":"short","q":"题目","reference":"参考答案要点"}]}';
  const text = await chat(system, [{ role: 'user', content: prompt }]);
  const data = parseJSON<{ questions: QuizQ[] }>(text);
  if (!Array.isArray(data.questions) || data.questions.length === 0) throw new Error('题目生成失败');
  return data.questions;
}

export async function gradeShort(
  items: { q: string; reference: string; answer: string }[],
): Promise<{ score: number; feedback: string }[]> {
  const system = '你是公正的阅卷老师。只输出 JSON，不要任何其他文字。';
  const prompt =
    '请按参考答案要点给学生的简答题打分，score 取 0 到 1 之间的小数，feedback 用一两句话说明。\n' +
    items.map((it, i) => '第' + (i + 1) + '题：' + it.q + '\n参考要点：' + it.reference + '\n学生答案：' + (it.answer || '（未作答）')).join('\n\n') +
    '\n\n输出格式：{"results":[{"score":0.8,"feedback":"..."}]}，顺序与题目一致。';
  const text = await chat(system, [{ role: 'user', content: prompt }]);
  return parseJSON<{ results: { score: number; feedback: string }[] }>(text).results;
}
