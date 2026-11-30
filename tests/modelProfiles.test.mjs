import assert from 'node:assert/strict';
import test from 'node:test';
import { createModelGroup, defaultModels, initialProfiles, restoreProfiles, validSelection } from '../src/lib/modelProfileData.ts';

test('first launch and deleting the last group both produce a portable empty profile', () => {
  const empty = initialProfiles();
  assert.deepEqual(empty, { groups: [], selection: { groupId: '', modelId: '', effort: 'default' } });
  const stale = { groupId: 'gone', modelId: 'gone', effort: 'high' };
  assert.deepEqual(validSelection([], stale), empty.selection);
  assert.deepEqual(restoreProfiles({ groups: [], selection: stale }), empty);
});

test('old untouched groups disappear while user groups, edited presets and selection survive copying', () => {
  const preset = (id, name) => ({
    ...createModelGroup(), id, provider: id, name, models: defaultModels(id),
  });
  const openai = preset('openai', 'OpenAI');
  const renamed = { ...preset('claude', 'Claude'), name: 'Work' };
  const configured = { ...preset('deepseek', 'DeepSeek'), apiKey: 'test-key' };
  const custom = { ...openai, id: crypto.randomUUID() };
  const profiles = restoreProfiles({ groups: [openai, renamed, configured, custom], selection: {
    groupId: 'deepseek', modelId: configured.models[1].id, effort: 'high',
  } });
  const [first, second] = profiles.groups;
  assert.deepEqual(profiles.groups, [{ ...renamed, id: first.id }, { ...configured, id: second.id }, custom]);
  assert.deepEqual(profiles.selection, { groupId: second.id, modelId: configured.models[1].id, effort: 'high' });
  profiles.groups[1].apiKey = '';
  assert.deepEqual(restoreProfiles(JSON.parse(JSON.stringify(profiles))), profiles);
});

test('older single-model data creates a group only for a configured provider', () => {
  const { groups, selection } = initialProfiles({
    provider: 'openai', model_openai: 'my-model', apiKey_openai: 'test-key',
  });
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].models, [{ id: 'my-model', name: 'my-model' }]);
  assert.deepEqual(selection, { groupId: groups[0].id, modelId: 'my-model', effort: 'default' });
  const keyOnly = initialProfiles({ apiKey_openai: 'test-key' });
  assert.equal(keyOnly.groups.length, 1);
  assert.equal(keyOnly.selection.modelId, defaultModels('openai')[0].id);
});
