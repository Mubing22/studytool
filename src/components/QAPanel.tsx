import { useEffect, useRef, useState } from 'react';
import { chat, getConfig } from '../lib/ai';
import type { Msg } from '../lib/ai';
import type { UnderlineColor } from '../lib/store';
import Markdown from './Markdown';
import NoteColors from './NoteColors';
import ChatComposer from './ChatComposer';
import { Squircle } from './Squircle';

const SYSTEM = '你是耐心的老师。学生正在学习下面的讲解内容，并针对其中一段文字提问。请用中文简洁地回答，必要时举例。';

interface Props {
  quote: string;
  context: string;
  initial?: Msg[];
  initialColor: UnderlineColor;
  onSave: (msgs: Msg[], color: UnderlineColor) => void;
  onClose: () => void;
  onOpenSettings: () => void;
}

export default function QAPanel({ quote, context, initial, initialColor, onSave, onClose, onOpenSettings }: Props) {
  const [msgs, setMsgs] = useState<Msg[]>(initial || []);
  const [color, setColor] = useState(initialColor);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [msgs]);

  const send = async () => {
    const q = text.trim();
    if (!q || busy) return;
    if (!getConfig()) {
      onOpenSettings();
      return;
    }
    setText('');
    setErr('');
    setBusy(true);
    const controller = new AbortController();
    request.current = controller;
    const history: Msg[] = [...msgs, { role: 'user', content: q }];
    setMsgs([...history, { role: 'assistant', content: '' }]);
    const system = SYSTEM + '\n\n【讲解内容】\n' + context + '\n\n【学生选中的文字】\n' + quote;
    try {
      const full = await chat(system, history, (_p, f) => {
        setMsgs([...history, { role: 'assistant', content: f }]);
      }, controller.signal);
      setMsgs([...history, { role: 'assistant', content: full }]);
    } catch (e) {
      if (controller.signal.aborted) return;
      setMsgs(history.slice(0, -1));
      setText(q);
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  };

  const close = () => {
    if (busy && !window.confirm('停止回答并关闭对话？')) return;
    if (!busy && (msgs.length > (initial?.length || 0) || color !== initialColor)) {
      if (window.confirm('是否保存这段对话？')) {
        onSave(msgs, color);
        return;
      }
    }
    request.current?.abort();
    onClose();
  };

  return (
    <div style={s.panel}>
      <div style={s.head}>
        <span style={s.title}>提问</span>
        <div style={s.tools}>
          {msgs.length > 0 && !busy && (
            <>
              <NoteColors kind="underline" value={color} onChange={setColor} />
              <Squircle as="button" fill="var(--hover)" type="button" style={s.save} onClick={() => onSave(msgs, color)}>保存</Squircle>
            </>
          )}
          <Squircle as="button" type="button" className="icon-btn" aria-label="关闭对话" title="关闭对话" onClick={close}>✕</Squircle>
        </div>
      </div>
      <Squircle radius={4} fill="var(--inset)" clipContent style={s.quote}>
        <span aria-hidden="true" style={s.quoteEdge} />
        {quote.length > 120 ? quote.slice(0, 120) + '…' : quote}
      </Squircle>
      <div style={s.list}>
        {msgs.map((m, i) => (
          m.role === 'user' ? (
            <Squircle key={i} fill="var(--strong)" style={s.user}>{m.content}</Squircle>
          ) : (
            <Squircle key={i} fill="var(--inset)" style={s.ai} clipContent>
              <div style={s.aiContent} className="md md-sm">{m.content ? <Markdown text={m.content} streaming={busy && i === msgs.length - 1} /> : '…'}</div>
            </Squircle>
          )
        ))}
        {err && <div style={s.err}>{err}</div>}
        <div ref={end} />
      </div>
      <div style={{ margin: '0 1rem 1rem' }}>
        <ChatComposer value={text} onChange={setText} onSend={send} busy={busy}
          label="输入你的问题" placeholder="输入你的问题" sendLabel="发送问题" onOpenSettings={onOpenSettings} />
      </div>
    </div>
  );
}

const s = {
  panel: { width: 'min(340px, 100vw)', flexShrink: 0, borderLeft: '1px solid var(--divider)', background: 'var(--surface)', display: 'flex', flexDirection: 'column', height: '100%' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.9rem 1rem', borderBottom: '1px solid var(--divider)' },
  title: { fontSize: '0.85rem', fontWeight: 600, color: 'var(--muted)' },
  tools: { display: 'flex', alignItems: 'center', gap: 6 },
  save: { border: 0, color: 'var(--chapter-text)', fontSize: '0.8rem', padding: '0.3rem 0.6rem', cursor: 'pointer' },
  quote: { margin: '0.75rem 1rem 0', padding: '0.5rem 0.75rem', fontSize: '0.8rem', color: 'var(--muted)', borderLeft: '3px solid transparent' },
  quoteEdge: { position: 'absolute', top: 0, bottom: 0, left: -3, width: 3, background: 'var(--border)' },
  list: { flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  user: { alignSelf: 'flex-end', maxWidth: '88%', color: 'var(--on-strong)', padding: '0.6rem 0.85rem', fontSize: '0.85rem', lineHeight: 1.6, whiteSpace: 'pre-wrap' },
  ai: { alignSelf: 'flex-start', maxWidth: '92%', minHeight: 0, display: 'flex', flexDirection: 'column' },
  aiContent: { padding: '0.6rem 0.85rem', overflowX: 'auto' },
  err: { color: 'var(--danger)', fontSize: '0.8rem', wordBreak: 'break-all' },
} satisfies Record<string, React.CSSProperties>;
