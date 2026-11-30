import type { ModelGroup, ThinkingEffort } from './modelProfileData';

export function getEffortOptions(group: Pick<ModelGroup, 'provider' | 'baseUrl'>, modelId: string): ThinkingEffort[] {
  const model = modelId.toLowerCase();
  if (!model || /^(gpt-4|gpt-3|chatgpt|o1-(mini|preview)|claude-(instant|[12]|3-(sonnet|opus|haiku)|3-5))/.test(model)) {
    return ['default'];
  }
  if (group.provider === 'deepseek') {
    if (/^deepseek-(chat|reasoner)$/.test(model)) return ['default'];
    return ['default', 'low', 'high', 'max'];
  }
  if (group.baseUrl || group.provider === 'claude' || /^(gpt-[5-9]|o\d)/.test(model)) {
    return ['default', 'low', 'medium', 'high'];
  }
  return ['default'];
}
