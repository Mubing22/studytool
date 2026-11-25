import { useEffect, useRef, useState } from 'react';
import { chat } from '../lib/ai';
import type { Msg } from '../lib/ai';
import type { UnderlineColor } from '../lib/store';
import Markdown from './Markdown';
import NoteColors from './NoteColors';

const SYSTEM = '你是耐心的老师。学生正在学习下面的讲解内容，并针对其中一段文字提问。请用中文简洁地回答，必要时举例。';

interface Props {
  quote: string;
  context: string;
  initial?: Msg[];
  initialColor: UnderlineColor;
  onSave: (msgs: Msg[], color: UnderlineColor) => void;
  onClose: () => void;
}

export default function QAPanel({ quote, context, initial, initialColor, onSave, onClose }: Props) {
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
              <button type="button" style={s.save} onClick={() => onSave(msgs, color)}>保存</button>
            </>
          )}
          <button type="button" className="icon-btn" aria-label="关闭对话" title="关闭对话" onClick={close}>✕</button>
        </div>
      </div>
      <div style={s.quote}>{quote.length > 120 ? quote.slice(0, 120) + '…' : quote}</div>
      <div style={s.list}>
        {msgs.map((m, i) => (
          m.role === 'user' ? (
            <div key={i} style={s.user}>{m.content}</div>
          ) : (
            <div key={i} style={s.ai} className='md md-sm'>{m.content ? <Markdown text={m.content} /> : '…'}</div>
          )
        ))}
        {err && <div style={s.err}>{err}</div>}
        <div ref={end} />
      </div>
      <div style={s.inputWrap}>
        <textarea
          style={s.input}
          rows={2}
          value={text}
          placeholder='输入你的问题'
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
        />
        <button aria-label="发送问题" style={{ ...s.send, opacity: text.trim() && !busy ? 1 : 0.3 }} disabled={!text.trim() || busy} onClick={send}>↑</button>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  panel: { width: 340, flexShrink: 0, borderLeft: '1px solid #f0f0f0', background: '#fff', display: 'flex', flexDirection: 'column', height: '100%' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.9rem 1rem', borderBottom: '1px solid #f0f0f0' },
  title: { fontSize: '0.85rem', fontWeight: 600, color: '#666' },
  tools: { display: 'flex', alignItems: 'center', gap: 6 },
  save: { border: 0, borderRadius: 6, background: '#f2f2f2', color: '#222', fontSize: '0.8rem', padding: '0.3rem 0.6rem', cursor: 'pointer' },
  quote: { margin: '0.75rem 1rem 0', padding: '0.5rem 0.75rem', fontSize: '0.8rem', color: '#666', background: '#f7f7f7', borderLeft: '3px solid #ddd', borderRadius: 4 },
  list: { flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  user: { alignSelf: 'flex-end', maxWidth: '88%', background: '#000', color: '#fff', padding: '0.6rem 0.85rem', borderRadius: 14, fontSize: '0.85rem', lineHeight: 1.6, whiteSpace: 'pre-wrap' },
  ai: { alignSelf: 'flex-start', maxWidth: '92%', background: '#f3f3f3', color: '#222', padding: '0.6rem 0.85rem', borderRadius: 14, fontSize: '0.85rem', lineHeight: 1.7, overflowX: 'auto' },
  err: { color: '#d33', fontSize: '0.8rem', wordBreak: 'break-all' },
  inputWrap: { position: 'relative', margin: '0 1rem 1rem' },
  input: { width: '100%', boxSizing: 'border-box', resize: 'none', padding: '0.7rem 2.6rem 0.7rem 0.8rem', fontSize: '0.875rem', border: '1px solid #e0e0e0', borderRadius: 12, fontFamily: 'inherit', outline: 'none' },
  send: { position: 'absolute', right: 8, bottom: 10, width: 28, height: 28, borderRadius: 14, border: 'none', background: '#000', color: '#fff', cursor: 'pointer', fontSize: '0.95rem' },
};
