import { getStoredModelProfiles, saveModelProfiles } from './userData';
import { validSelection, type ModelGroup, type ModelSelection } from './modelProfileData';

export * from './modelProfileData';
export { getEffortOptions } from './modelEffort';
export const getModelProfiles = getStoredModelProfiles;

export async function saveModelGroup(group: ModelGroup) {
  const current = getModelProfiles();
  const index = current.groups.findIndex(g => g.id === group.id);
  const groups = [...current.groups];
  if (index < 0) groups.push(group);
  else groups[index] = group;
  const active = groups.find(g => g.id === current.selection.groupId);
  const selection = (!active?.apiKey || !active.models.length) && group.apiKey && group.models.length
    ? { ...current.selection, groupId: group.id } : current.selection;
  await saveModelProfiles({ groups, selection: validSelection(groups, selection) });
}

export async function deleteModelGroup(id: string) {
  const current = getModelProfiles();
  const groups = current.groups.filter(g => g.id !== id);
  if (groups.length !== current.groups.length) {
    await saveModelProfiles({ groups, selection: validSelection(groups, current.selection) });
  }
}

export async function updateModelSelection(patch: Partial<ModelSelection>) {
  const current = getModelProfiles();
  await saveModelProfiles({ ...current, selection: validSelection(current.groups, { ...current.selection, ...patch }) });
}
