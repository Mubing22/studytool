import { z } from 'zod';
import { getEffortOptions } from './modelEffort.ts';

const provider = z.enum(['claude', 'openai', 'deepseek']);
const effort = z.enum(['default', 'low', 'medium', 'high', 'max']);
const model = z.object({ id: z.string().min(1), name: z.string() });
const group = z.object({
  id: z.string().min(1), name: z.string().min(1), provider,
  apiKey: z.string(), baseUrl: z.string(), models: z.array(model),
  webSearch: z.boolean(), retry: z.enum(['transient', 'none']),
});
const selection = z.object({ groupId: z.string(), modelId: z.string(), effort });
export const modelProfilesSchema = z.object({ groups: z.array(group), selection });

export type Provider = z.infer<typeof provider>;
export type ThinkingEffort = z.infer<typeof effort>;
export type ModelEntry = z.infer<typeof model>;
export type ModelGroup = z.infer<typeof group>;
export type ModelSelection = z.infer<typeof selection>;
export type ModelProfiles = z.infer<typeof modelProfilesSchema>;

const names: Record<Provider, string> = { deepseek: 'DeepSeek', openai: 'OpenAI', claude: 'Claude' };
const emptySelection: ModelSelection = { groupId: '', modelId: '', effort: 'default' };
const models: Record<Provider, Record<string, string>> = {
  deepseek: { 'deepseek-flash': 'DeepSeek-V4.1-Flash', 'deepseek-v4-pro': 'DeepSeek-V4-Pro' },
  openai: { 'gpt-4o': 'GPT-4o', 'gpt-5': 'GPT-5' },
  claude: { 'claude-sonnet-4-6': 'Claude Sonnet 4.6', 'claude-haiku-4-5': 'Claude Haiku 4.5' },
};

export function defaultModels(provider: Provider): ModelEntry[] {
  return Object.entries(models[provider]).map(([id, name]) => ({ id, name }));
}

export function createModelGroup(): ModelGroup {
  return { id: crypto.randomUUID(), name: '', provider: 'openai', models: [],
    apiKey: '', baseUrl: '', webSearch: false, retry: 'transient' };
}

export function validSelection(groups: ModelGroup[], selection: ModelSelection): ModelSelection {
  const group = groups.find(g => g.id === selection.groupId) ?? groups.find(g => g.apiKey && g.models.length) ?? groups[0];
  if (!group) return { ...emptySelection };
  const modelId = group.models.find(m => m.id === selection.modelId)?.id ?? group.models[0]?.id ?? '';
  const choices = getEffortOptions(group, modelId);
  const effort = choices.includes(selection.effort) ? selection.effort : 'default';
  return { groupId: group.id, modelId, effort };
}

export function initialProfiles(settings: Record<string, string> = {}): ModelProfiles {
  const groups: ModelGroup[] = [];
  const selection = { ...emptySelection };
  for (const p of provider.options) {
    const apiKey = settings['apiKey_' + p] || '';
    const baseUrl = settings['useBaseUrl_' + p] === '1' ? settings['baseUrl_' + p] || '' : '';
    const savedId = settings['model_' + p]?.trim();
    if (!(apiKey || baseUrl || savedId)) continue;
    const catalog = defaultModels(p);
    const group = { ...createModelGroup(), name: names[p], provider: p, apiKey, baseUrl,
      models: savedId ? [catalog.find(m => m.id === savedId) ?? { id: savedId, name: savedId }] : catalog,
      webSearch: p !== 'deepseek' && settings.webSearch === '1' };
    groups.push(group);
    if (p === settings.provider) selection.groupId = group.id;
  }
  return { groups, selection: validSelection(groups, selection) };
}

export function restoreProfiles(data: unknown): ModelProfiles {
  const profiles = modelProfilesSchema.safeParse(data).data;
  if (!profiles) throw new Error('模型配置格式无效，请检查 data/studytool.json');
  // Previous versions seeded one group per provider. Give edited seeds ordinary group IDs.
  const groups = profiles.groups.flatMap(g => {
    if (!Object.prototype.hasOwnProperty.call(names, g.id)) return [g];
    const defaults = defaultModels(g.provider);
    if (g.id === g.provider && g.name === names[g.provider] && !g.apiKey && !g.baseUrl && !g.webSearch
      && g.retry === 'transient' && g.models.length === defaults.length
      && g.models.every((m, i) => m.id === defaults[i].id && m.name === defaults[i].name)) return [];
    const id = crypto.randomUUID();
    if (profiles.selection.groupId === g.id) profiles.selection.groupId = id;
    return [{ ...g, id }];
  });
  return { groups, selection: validSelection(groups, profiles.selection) };
}
