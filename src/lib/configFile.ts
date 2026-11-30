import { invoke, isTauri } from '@tauri-apps/api/core';
import { flushUserData } from './userData';

export async function openConfigFile(): Promise<void> {
  await flushUserData();
  if (isTauri()) return invoke('open_config_file');
  const response = await fetch('/__studytool/open-config', {
    method: 'POST', headers: { 'X-StudyTool-Storage': '1' },
  });
  if (!response.ok) throw new Error('无法打开配置文件，请在数据目录中打开 studytool.json');
}
