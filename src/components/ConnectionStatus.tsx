import { useEffect, useState } from 'react';
import { listModels, type Provider } from '../lib/ai';
import { Squircle } from './Squircle';

interface Props {
  provider: Provider;
  apiKey: string;
  baseUrl: string;
}

export default function ConnectionStatus({ provider, apiKey, baseUrl }: Props) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ state: 'idle', message: '尚未填写 API 密钥' });
  useEffect(() => {
    if (!apiKey) {
      setResult({ state: 'idle', message: '尚未填写 API 密钥' });
      return;
    }
    const controller = new AbortController();
    setResult({ state: 'checking', message: '正在检测连接…' });
    listModels(provider, apiKey, baseUrl, controller.signal).then(() => {
      if (!controller.signal.aborted) setResult({ state: 'ok', message: '已连接，点击重新检测' });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        const reason = error instanceof Error ? error.message : '连接失败';
        setResult({ state: 'failed', message: reason + '，点击重新检测' });
      }
    });
    return () => controller.abort();
  }, [provider, apiKey, baseUrl, attempt]);

  return <Squircle as="button" type="button" className="settings-status" data-state={result.state}
    aria-label={result.message} title={result.message} disabled={!apiKey || result.state === 'checking'}
    onClick={() => setAttempt(value => value + 1)}>
    <Squircle as="span" circle className="settings-status-dot" />
  </Squircle>;
}
