import { getEffortOptions, getModelProfiles, type ModelGroup, type Provider, type ThinkingEffort } from './modelProfiles';

export type { Provider } from './modelProfiles';
export interface Msg { role: 'user' | 'assistant'; content: string }
type AIConfig = Pick<ModelGroup, 'provider' | 'apiKey' | 'webSearch' | 'baseUrl' | 'retry'> & {
  model: string;
  effort: ThinkingEffort;
};

const OFFICIAL: Record<Provider, string> = {
  claude: 'https://api.anthropic.com',
  openai: 'https://api.openai.com',
  deepseek: 'https://api.deepseek.com',
};

/** 接口根地址：自定义地址优先；没写版本号时自动补 /v1 */
export function apiRoot(provider: Provider, baseUrl?: string) {
  const b = (baseUrl || OFFICIAL[provider]).trim().replace(/\/+$/, '');
  return /\/v\d+(?:alpha|beta)?(?:\/|$)/i.test(b) ? b : b + '/v1';
}

export const WEB_SEARCH: Record<Provider, boolean> = { claude: true, openai: true, deepseek: false };

export function getConfig(): AIConfig | null {
  const { groups, selection } = getModelProfiles();
  const group = groups.find(g => g.id === selection.groupId);
  if (!group?.apiKey.trim() || !group.models.some(m => m.id === selection.modelId)) return null;
  return {
    provider: group.provider,
    apiKey: group.apiKey.trim(),
    model: selection.modelId,
    webSearch: WEB_SEARCH[group.provider] && group.webSearch,
    baseUrl: group.baseUrl.trim(),
    retry: group.retry,
    effort: getEffortOptions(group, selection.modelId).includes(selection.effort) ? selection.effort : 'default',
  };
}

/** 用 API Key 拉取该厂商可用的模型列表 */
export async function listModels(provider: Provider, apiKey: string, baseUrl = '', signal?: AbortSignal): Promise<string[]> {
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
  const controller = new AbortController();
  const abort = () => controller.abort(signal?.reason);
  if (signal?.aborted) abort();
  else signal?.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(() => controller.abort(new Error('获取模型超时，请检查接口地址和网络连接')), 12_000);
  try {
    const res = await fetch(req.url, { headers: req.headers, signal: controller.signal, cache: 'no-store' });
    if (!res.ok) throw new Error('获取模型失败 (' + res.status + ')，请检查接口地址和 API Key');
    const data = await res.json();
    if (!Array.isArray(data?.data) || data.data.some((model: { id?: unknown } | null) =>
      typeof model?.id !== 'string' || !model.id.trim())) {
      throw new Error('接口没有返回有效的模型目录');
    }
    const ids = [...new Set<string>(data.data.map((model: { id: string }) => model.id.trim()))];
    if (provider === 'openai' && root === apiRoot('openai')) {
      return ids.filter(id => /^(gpt|o\d|chatgpt)/.test(id) &&
        !/(audio|realtime|tts|transcribe|image|embedding)/.test(id)).sort();
    }
    return ids;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
  }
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
    if (cfg.effort !== 'default' && cfg.effort !== 'max') {
      // Claude 3.7 through 4.5 take a token budget; later models use adaptive thinking.
      if (/claude-(?:3-7|(?:sonnet|opus|haiku)-4(?:$|-20|-0?[1-5](?:-|$)))/i.test(cfg.model)) {
        const budget = { low: 1024, medium: 4096, high: 8192 }[cfg.effort];
        body.thinking = { type: 'enabled', budget_tokens: budget };
        body.max_tokens = budget + 4096;
      } else {
        body.thinking = { type: 'adaptive' };
        body.output_config = { effort: cfg.effort };
      }
    }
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
        ...(cfg.effort !== 'default' && { reasoning: { effort: cfg.effort } }),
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
      ...(cfg.effort !== 'default' && { reasoning_effort: cfg.effort }),
      ...(cfg.effort !== 'default' && cfg.provider === 'deepseek' && { thinking: { type: 'enabled' } }),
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
  cfg: AIConfig,
  system: string,
  messages: Msg[],
  onChunk: ((text: string, full: string) => void) | undefined,
  signal: AbortSignal | undefined,
): Promise<string> {
  const req = buildRequest(cfg, system, messages);
  const res = await fetch(req.url, {
    method: 'POST',
    headers: req.headers,
    body: JSON.stringify(req.body),
    signal,
  });
  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => '');
    if ([408, 429, 500, 502, 503, 504, 529].includes(res.status)) {
      throw new TemporaryRequestError('请求失败 (' + res.status + ') ' + detail.slice(0, 300));
    }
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
    let event;
    try { event = JSON.parse(payload); } catch { return; }
    if (event?.error || event?.type === 'response.failed') {
      const error = event.error ?? event.response?.error;
      const message = error?.message || '模型回复中断';
      if (['overloaded_error', 'rate_limit_error', 'server_error'].includes(error?.type || error?.code)) {
        throw new TemporaryRequestError(message);
      }
      throw new Error(message);
    }
    const piece = extractText(event);
    if (piece) {
      full += piece;
      onChunk?.(piece, full);
    }
  };
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      if (raw.length < 600) raw += chunk.slice(0, 600 - raw.length);
      buffer += chunk;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';
      lines.forEach(handle);
    }
    if (buffer) handle(buffer + decoder.decode());
  } catch (error) {
    void reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
  if (!full) throw new Error('接口没有返回文字内容。原始返回：' + raw.slice(0, 300));
  return full;
}

class TemporaryRequestError extends Error {}

function waitForRetry(signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, 500);
    if (signal?.aborted) abort();
    else signal?.addEventListener('abort', abort, { once: true });
  });
}

/** 流式对话；返回完整文本。联网搜索不可用时自动退回普通请求。 */
export async function chat(
  system: string,
  messages: Msg[],
  onChunk?: (text: string, full: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const cfg = getConfig();
  if (!cfg) throw new Error('请在模型设置中填写 API 密钥并选择可用模型');
  let received = false;
  const receive = (piece: string, full: string) => {
    received = true;
    onChunk?.(piece, full);
  };
  const request = (config: AIConfig) => chatRaw(config, system, messages, receive, signal);
  let text: string;
  try {
    text = await request(cfg);
  } catch (error) {
    if (signal?.aborted || cfg.retry === 'none' || received ||
        !(error instanceof TemporaryRequestError || error instanceof TypeError)) throw error;
    await waitForRetry(signal);
    text = await request(cfg);
  }
  const looksUnavailable =
    text.length < 200 &&
    /web search|联网搜索|search tool/i.test(text) &&
    /unavailable|not (supported|available|enabled)|不可用|不支持/i.test(text);
  if (cfg.webSearch && looksUnavailable) {
    return request({ ...cfg, webSearch: false });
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
