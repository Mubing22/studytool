import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { chat } from '../lib/ai';
import type { TreeNode } from '../lib/ai';
import type { LessonState, Note } from '../lib/store';
import { NOTE_COLORS } from '../lib/store';
import { characterAt, offsetsOf, rangeFor } from '../lib/highlight';
import Markdown from './Markdown';
import NoteColors from './NoteColors';
import Underlines from './Underlines';

const SYSTEM = '你是耐心的老师，用中文一步一步讲解。每次只讲一小步（150到300字），讲完就停下，不要提前讲后面的内容，也不要问问题。可以使用 Markdown 排版，数学公式用 $...$（行内）或 $$...$$（独立成行）。如果这是最后一步，请在末尾单独一行写 [完成]。';
const DONE = '[完成]';

export interface Anchor { start: number; end: number }

interface NoteMenu {
  x: number;
  top: number;
  bottom: number;
  anchor: Anchor;
  quote: string;
  note?: Note;
}

function highlightName(note: Note) {
  return 'h' + Math.max(0, NOTE_COLORS.indexOf(note.color));
}

interface Props {
  node: TreeNode;
  topic: string;
  state?: LessonState;
  notes: Note[];
  onState: (s: LessonState) => void;
  onAsk: (quote: string, context: string, anchor: Anchor, note?: Note) => void;
  onAddNote: (note: Note) => void;
  onUpdateNote: (id: string, patch: Partial<Note>) => void;
  onDeleteNote: (id: string) => void;
  onQuiz: (context: string) => void;
}

export default function Lesson(p: Props) {
  const [steps, setSteps] = useState<string[]>(p.state?.steps || []);
  const [done, setDone] = useState(!!p.state?.done);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [menu, setMenu] = useState<NoteMenu | null>(null);
  const [resizing, setResizing] = useState<string | null>(null);
  const [hovered, setHovered] = useState<Note | null>(null);
  const popup = useRef<HTMLDivElement>(null);
  const activeNote = menu?.note;
  // Recolor an existing highlight when the selection covers exactly the same text.
  const colorTarget = activeNote ?? (menu && p.notes.find(note =>
    note.type !== 'underline' && note.start === menu.anchor.start && note.end === menu.anchor.end));
  const history = useRef(p.state?.history || []);
  const started = useRef(false);
  const body = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const context = () => steps.join('\n\n');
  const closeMenu = () => {
    setMenu(null);
    window.getSelection()?.removeAllRanges();
  };

  const next = async () => {
    if (busy || done) return;
    setBusy(true);
    setErr('');
    const first = history.current.length === 0;
    const ask = first
      ? '请开始讲解「' + p.node.title + '」（' + p.node.summary + '）。所属主题：' + p.topic + '。'
      : '继续下一步。';
    const h = [...history.current, { role: 'user' as const, content: ask }];
    const base = steps;
    setSteps([...base, '']);
    try {
      const full = await chat(SYSTEM, h, (_c, f) => setSteps([...base, f.replace(DONE, '').trim()]));
      const clean = full.replace(DONE, '').trim();
      const fin = full.includes(DONE);
      history.current = [...h, { role: 'assistant', content: full }];
      const ns = [...base, clean];
      setSteps(ns);
      setDone(fin);
      p.onState({ steps: ns, history: history.current, done: fin });
    } catch (e) {
      setSteps(base);
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (steps.length === 0) next();
  }, []);

  useEffect(() => {
    if (!busy) return;
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [steps, busy]);

  // 容器宽度变化（如提问侧栏开关）导致文字重新换行时，让视口顶部那行文字保持原位，避免上下偏行
  useEffect(() => {
    const sc = scroller.current;
    if (!sc || !document.caretRangeFromPoint) return;
    let anchor: { range: Range; top: number } | null = null;
    const topOf = (r: Range) => r.getBoundingClientRect().top;
    const capture = () => {
      const box = sc.getBoundingClientRect();
      const r = document.caretRangeFromPoint(box.left + box.width / 2, box.top + 16);
      if (!r || !sc.contains(r.startContainer)) { anchor = null; return; }
      const t = r.startContainer;
      if (t.nodeType === Node.TEXT_NODE && r.startOffset < (t as Text).data.length) r.setEnd(t, r.startOffset + 1);
      const top = topOf(r);
      anchor = top ? { range: r, top } : null;
    };
    const restore = () => {
      if (anchor) {
        const delta = topOf(anchor.range) - anchor.top;
        if (Math.abs(delta) > 0.5) sc.scrollTop += delta;
      }
      capture();
    };
    capture();
    sc.addEventListener('scroll', capture, { passive: true });
    const ro = new ResizeObserver(restore);
    ro.observe(sc);
    return () => { sc.removeEventListener('scroll', capture); ro.disconnect(); };
  }, []);

  useLayoutEffect(() => {
    const root = body.current;
    if (!root || !CSS.highlights || typeof Highlight === 'undefined') return;
    const groups = new Map<string, Highlight>();
    for (const note of p.notes) {
      if (note.type === 'underline') continue;
      const range = rangeFor(root, note.start, note.end);
      if (!range) continue;
      const key = highlightName(note);
      const group = groups.get(key) || new Highlight();
      group.add(range);
      groups.set(key, group);
    }
    groups.forEach((group, key) => CSS.highlights.set(key, group));
    return () => groups.forEach((_, key) => CSS.highlights.delete(key));
  }, [p.notes, steps]);

  useLayoutEffect(() => {
    if (!hovered || hovered.type === 'underline' || !p.notes.includes(hovered) || !body.current || !CSS.highlights || typeof Highlight === 'undefined') return;
    const range = rangeFor(body.current, hovered.start, hovered.end);
    if (!range) return;
    const key = highlightName(hovered) + '-hover';
    const group = new Highlight(range);
    group.priority = 1;
    CSS.highlights.set(key, group);
    return () => { CSS.highlights.delete(key); };
  }, [hovered, p.notes, steps]);

  // Position the portal in viewport coordinates, including when the lesson is animated.
  useLayoutEffect(() => {
    if (!menu || !popup.current) return;
    const el = popup.current;
    const gap = 8;
    const left = Math.max(gap, Math.min(menu.x - el.offsetWidth / 2, window.innerWidth - el.offsetWidth - gap));
    const below = menu.bottom + gap;
    const top = below + el.offsetHeight <= window.innerHeight - gap
      ? below : Math.max(gap, menu.top - el.offsetHeight - gap);
    el.style.left = left + 'px';
    el.style.top = top + 'px';
  }, [menu]);

  useEffect(() => {
    if (!menu && !resizing) return;
    const outside = (event: PointerEvent) => {
      if (!popup.current?.contains(event.target as Node)) setMenu(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      closeMenu();
      setResizing(null);
    };
    const dismiss = () => setMenu(null);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    window.addEventListener('resize', dismiss);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('resize', dismiss);
    };
  }, [menu, resizing]);

  const noteAt = (event: React.MouseEvent) => {
    if (!body.current || !p.notes.length) return null;
    const hit = characterAt(body.current, event.clientX, event.clientY);
    if (!hit) return null;
    const { offset, rect } = hit;
    const matches: Partial<Record<'highlight' | 'underline', Note>> = {};
    for (const note of p.notes) {
      if (offset < note.start || offset >= note.end) continue;
      const type = note.type ?? 'highlight';
      const previous = matches[type];
      if (!previous || note.end - note.start < previous.end - previous.start) matches[type] = note;
    }
    const inUnderlineBand = event.clientY >= rect.bottom - rect.height * 0.3;
    return inUnderlineBand
      ? matches.underline ?? matches.highlight ?? null
      : matches.highlight ?? matches.underline ?? null;
  };

  const openMenu = (event: React.MouseEvent | React.KeyboardEvent) => {
    const root = body.current;
    const selection = window.getSelection();
    if (!root || !selection) return;
    const quote = selection.toString().trim();
    if (selection.rangeCount > 0 && quote) {
      const range = selection.getRangeAt(0);
      if (!root.contains(range.commonAncestorContainer)) return;
      const anchor = offsetsOf(root, range);
      if (resizing) {
        p.onUpdateNote(resizing, { ...anchor, quote });
        setResizing(null);
        closeMenu();
        return;
      }
      const rect = range.getBoundingClientRect();
      setMenu({ anchor, quote, x: rect.left + rect.width / 2, top: rect.top, bottom: rect.bottom });
      return;
    }
    if (resizing) {
      setResizing(null);
      return;
    }
    if ('clientX' in event && event.button === 0) {
      const note = noteAt(event);
      if (note) setMenu({ note, anchor: note, quote: note.quote, x: event.clientX, top: event.clientY, bottom: event.clientY });
    }
  };

  return (
    <div style={s.wrap}>
      <div ref={scroller} style={s.scroll} onScroll={() => setMenu(null)}>
        <div style={s.col}>
          <h1 style={s.h1}>{p.node.title}</h1>
          <div
            ref={body}
            className="lesson-text"
            onMouseUp={openMenu}
            onKeyUp={(event) => { if (event.key === 'Shift') openMenu(event); }}
            onMouseMove={(event) => setHovered(event.buttons ? null : noteAt(event))}
            onMouseLeave={() => setHovered(null)}
          >
            {steps.map((t, i) => (
              <div key={i} className='md' style={s.step}>
                {t ? <Markdown text={t} /> : '…'}
              </div>
            ))}
            <Underlines notes={p.notes} steps={steps} hovered={hovered} />
          </div>
          {err && <div style={s.err}>{err}</div>}
          <div style={s.actions}>
            {done ? (
              <button style={s.btn} onClick={() => p.onQuiz(context())}>开始考核</button>
            ) : (
              <button style={s.btn} disabled={busy} onClick={next}>
                {err ? '重试' : busy ? '讲解中…' : '继续'}
              </button>
            )}
          </div>
          <div ref={end} />
        </div>
      </div>

      {menu && createPortal(
        <div
          ref={popup}
          className="note-menu"
          role="group"
          aria-label="批注"
          onMouseDown={(event) => event.preventDefault()}
        >
          {colorTarget?.type === 'underline' ? (
            <NoteColors kind="underline" value={colorTarget.underlineColor} onChange={(underlineColor) => {
              p.onUpdateNote(colorTarget.id, { underlineColor, color: underlineColor });
              closeMenu();
            }} />
          ) : (
            <NoteColors kind="highlight" value={colorTarget?.color} onChange={(color) => {
              if (colorTarget) {
                p.onUpdateNote(colorTarget.id, { color });
              } else {
                p.onAddNote({
                  ...menu.anchor, id: crypto.randomUUID(), quote: menu.quote, msgs: [],
                  type: 'highlight', color,
                });
              }
              closeMenu();
            }} />
          )}
          <button className="note-action" onClick={() => {
            p.onAsk(menu.quote, context(), menu.anchor, activeNote);
            closeMenu();
          }}>{activeNote?.msgs.length ? '打开对话' : '进一步提问'}</button>
          {activeNote && <>
            <button className="note-action" onClick={() => {
              setResizing(activeNote.id);
              closeMenu();
            }}>调整范围</button>
            <button className="note-action note-delete" onClick={() => {
              const message = activeNote.msgs.length ? '删除这条批注和保存的对话？' : '删除这条批注？';
              if (window.confirm(message)) p.onDeleteNote(activeNote.id);
              closeMenu();
            }}>删除</button>
          </>}
        </div>,
        document.body
      )}
      {resizing && <div className="note-resize" role="status">重新选择标记范围
        <button className="note-action" onClick={() => setResizing(null)}>取消</button>
      </div>}
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  wrap: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', height: '100%' },
  scroll: { flex: 1, overflowY: 'auto', scrollbarGutter: 'stable', padding: '2rem 1.5rem' },
  col: { maxWidth: 680, margin: '0 auto' },
  h1: { fontSize: '1.5rem', fontWeight: 600, margin: '0 0 1.5rem' },
  step: { margin: '0 0 1.25rem' },
  err: { color: '#d33', fontSize: '0.85rem', margin: '0.5rem 0', wordBreak: 'break-all' },
  actions: { margin: '1rem 0 3rem' },
  btn: { padding: '0.6rem 1.4rem', fontSize: '0.875rem', fontWeight: 600, color: '#fff', background: '#000', border: 'none', borderRadius: 8, cursor: 'pointer' },
};
