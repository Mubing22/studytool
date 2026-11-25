import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { MotionStyle } from 'framer-motion';
import './index.css';
import { generateTree, getConfig } from './lib/ai';
import type { Msg } from './lib/ai';
import { findNode, loadPaths, savePaths } from './lib/store';
import type { LessonState, Note, Path, UnderlineColor } from './lib/store';
import TreeView from './components/TreeView';
import Lesson from './components/Lesson';
import type { Anchor } from './components/Lesson';
import QAPanel from './components/QAPanel';
import Quiz from './components/Quiz';
import Settings from './components/Settings';
import { IconGear, IconPlus, IconSidebar } from './components/Icons';

interface QA { quote: string; context: string; anchor: Anchor; conversationId?: string }

export default function App() {
  const [page, setPage] = useState<'main' | 'settings'>('main');
  const [paths, setPaths] = useState<Path[]>(loadPaths);
  const [curId, setCurId] = useState<string | null>(null);
  const [nodeId, setNodeId] = useState<string | null>(null);
  const [topic, setTopic] = useState('');
  const [qa, setQa] = useState<QA | null>(null);
  const [quiz, setQuiz] = useState<string | null>(null);
  const [sideOpen, setSideOpen] = useState(true);

  useEffect(() => savePaths(paths), [paths]);

  const cur = paths.find((p) => p.id === curId) || null;
  const node = cur?.tree && nodeId ? findNode(cur.tree, nodeId) : null;
  const inLesson = !!node;

  const patch = (id: string, v: Partial<Path>) =>
    setPaths((ps) => ps.map((p) => (p.id === id ? { ...p, ...v } : p)));

  const create = async () => {
    const t = topic.trim();
    if (!t) return;
    if (!getConfig()) {
      setPage('settings');
      return;
    }
    const id = Date.now().toString();
    setPaths((ps) => [{ id, title: t, status: 'loading', stars: {} }, ...ps]);
    setCurId(id);
    setNodeId(null);
    setTopic('');
    try {
      const tree = await generateTree(t);
      patch(id, { tree, status: 'ready' });
    } catch (e) {
      patch(id, { status: 'error', error: e instanceof Error ? e.message : String(e) });
    }
  };

  const remove = (id: string) => {
    setPaths((ps) => ps.filter((p) => p.id !== id));
    if (curId === id) { setCurId(null); setNodeId(null); setQa(null); }
  };

  // 以下操作都作用于当前学习项目 cur 的当前节点 nodeId
  const updateCur = (fn: (p: Path) => Partial<Path>) =>
    curId && setPaths((ps) => ps.map((p) => (p.id === curId ? { ...p, ...fn(p) } : p)));

  const setNotes = (fn: (list: Note[]) => Note[]) =>
    nodeId && updateCur((p) => ({ notes: { ...(p.notes || {}), [nodeId]: fn(p.notes?.[nodeId] || []) } }));

  const saveLesson = (st: LessonState) =>
    nodeId && updateCur((p) => ({ lessons: { ...(p.lessons || {}), [nodeId]: st } }));

  const notes = nodeId ? cur?.notes?.[nodeId] : undefined;
  const qaNote = notes?.find((note) => note.id === qa?.conversationId);

  const openQa = (quote: string, context: string, anchor: Anchor, note?: Note) => {
    const conversation = note?.type === 'underline' ? note : notes?.find((item) =>
      item.type === 'underline' && item.start === anchor.start && item.end === anchor.end);
    setQa({ quote, context, anchor, conversationId: conversation?.id });
  };

  const saveQa = (msgs: Msg[], underlineColor: UnderlineColor) => {
    if (!qa || !msgs.length) return;
    const annotation = { type: 'underline' as const, color: underlineColor, underlineColor, msgs };
    const id = qa.conversationId || crypto.randomUUID();
    setNotes((list) => qa.conversationId
      ? list.map((item) => item.id === id ? { ...item, ...annotation } : item)
      : [...list, { ...qa.anchor, id, quote: qa.quote, ...annotation }]);
    setQa(null);
  };

  if (page === 'settings') return <Settings onBack={() => setPage('main')} />;

  const tree = cur?.status === 'ready' ? cur.tree : undefined;
  const backToTree = () => { setNodeId(null); setQa(null); setQuiz(null); };

  const treePane = (compact: boolean) =>
    tree && (
      <div style={compact ? s.thumb : s.full}>
        <TreeView
          tree={tree}
          stars={cur!.stars}
          selectedId={compact ? nodeId : null}
          compact={compact}
          onSelect={(n) => { setNodeId(n.id); setQa(null); }}
        />
      </div>
    );

  return (
    <div style={s.app}>
      {sideOpen ? (
        <aside style={{ ...s.side, width: inLesson ? 280 : 232 }}>
          {inLesson ? (
            <div key="thumb" style={s.col}>
              <div style={s.row}>
                <button type="button" className="icon-btn" style={s.back} onClick={backToTree}>← 全部关卡</button>
                <button className="icon-btn" title="收起侧栏" onClick={() => setSideOpen(false)}><IconSidebar /></button>
              </div>
              {treePane(true)}
            </div>
          ) : (
            <div key="list" style={s.col}>
              <div style={s.row}>
                <button className="icon-btn" title="收起侧栏" onClick={() => setSideOpen(false)}><IconSidebar /></button>
                <button className="icon-btn" title="新的学习" onClick={() => { setCurId(null); setNodeId(null); }}><IconPlus /></button>
              </div>
              <div style={s.list}>
                {paths.map((p) => (
                  <div
                    key={p.id}
                    style={{ ...s.item, ...(p.id === curId ? s.itemOn : {}) }}
                    onClick={() => { setCurId(p.id); setNodeId(null); }}
                    onContextMenu={(e) => { e.preventDefault(); if (window.confirm('删除“' + p.title + '”？')) remove(p.id); }}
                  >
                    {p.id === curId && <motion.span layoutId="active-pill" transition={{ type: 'spring', stiffness: 260, damping: 32 }} style={s.pill} />}
                    <span style={s.itemText}>{p.title}</span>
                  </div>
                ))}
              </div>
              <div style={s.row}>
                <button className="icon-btn" title="设置" onClick={() => setPage('settings')}><IconGear /></button>
              </div>
            </div>
          )}
        </aside>
      ) : (
        <button className="icon-btn" style={s.float} title="展开侧栏" onClick={() => setSideOpen(true)}>
          <IconSidebar />
        </button>
      )}

      <main style={s.main}>
        {!cur ? (
          <div style={s.center}>
            <h1 style={s.h1}>你想学习什么？</h1>
            <div style={s.inputWrap}>
              <textarea
                style={s.input}
                rows={2}
                value={topic}
                autoFocus
                onChange={(e) => setTopic(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); create(); }
                }}
              />
              <button style={{ ...s.send, opacity: topic.trim() ? 1 : 0.3 }} disabled={!topic.trim()} onClick={create}>↑</button>
            </div>
          </div>
        ) : cur.status === 'loading' ? (
          <div style={s.center}><span style={s.muted}>正在生成关卡…</span></div>
        ) : cur.status === 'error' || !tree ? (
          <div style={s.center}>
            <p style={{ color: '#d33', maxWidth: 480, wordBreak: 'break-all' }}>{cur.error || '生成失败'}</p>
            <button style={s.link} onClick={() => remove(cur.id)}>删除并重试</button>
          </div>
        ) : node ? (
          <motion.div key={node.id} style={s.lesson} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: 0.1 }}>
            <Lesson
              node={node}
              topic={cur.title}
              state={cur.lessons?.[node.id]}
              notes={notes || []}
              onState={saveLesson}
              onAsk={openQa}
              onAddNote={(note) => setNotes((list) => [...list, note])}
              onUpdateNote={(id, v) => setNotes((l) => l.map((n) => (n.id === id ? { ...n, ...v } : n)))}
              onDeleteNote={(id) => {
                setNotes((l) => l.filter((n) => n.id !== id));
                if (qa?.conversationId === id) setQa(null);
              }}
              onQuiz={(context) => setQuiz(context)}
            />
          </motion.div>
        ) : (
          treePane(false)
        )}
      </main>

      <AnimatePresence>
        {qa && inLesson && (
          <motion.div key="qa" style={s.qa} initial={{ width: 0 }} animate={{ width: 340 }} exit={{ width: 0 }} transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}>
            <QAPanel key={qa.conversationId || [qa.anchor.start, qa.anchor.end].join('-')} quote={qa.quote}
              context={qa.context} initial={qaNote?.msgs} initialColor={qaNote?.underlineColor ?? 'black'}
              onSave={saveQa} onClose={() => setQa(null)} />
          </motion.div>
        )}
      </AnimatePresence>

      {quiz !== null && cur && node && (
        <Quiz
          topic={cur.title}
          title={node.title}
          context={quiz}
          best={cur.stars[node.id] || 0}
          onPass={(n) => updateCur((p) => ({ stars: { ...p.stars, [node.id]: Math.max(p.stars[node.id] || 0, n) } }))}
          onClose={() => setQuiz(null)}
        />
      )}
    </div>
  );
}

const s: Record<string, React.CSSProperties & MotionStyle> = {
  app: { display: 'flex', height: '100vh', overflow: 'hidden', position: 'relative', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', background: '#fff', color: '#111' },
  side: { flexShrink: 0, background: '#fafafa', borderRight: '1px solid #f0f0f0', overflow: 'hidden', position: 'relative' },
  col: { display: 'flex', flexDirection: 'column', height: '100%' },
  row: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.5rem', flexShrink: 0 },
  back: { width: 'auto', paddingInline: 8, fontSize: '0.85rem', whiteSpace: 'nowrap' },
  float: { position: 'absolute', top: 10, left: 10, zIndex: 30, background: '#fff' },
  link: { border: 'none', background: 'transparent', textAlign: 'left', padding: '0.4rem 0.6rem', fontSize: '0.85rem', color: '#555', cursor: 'pointer', flexShrink: 0 },
  list: { flex: 1, overflowY: 'auto', padding: '0 0.5rem' },
  item: { position: 'relative', padding: '0.6rem 0.75rem', borderRadius: 8, fontSize: '0.875rem', cursor: 'pointer' },
  itemOn: { fontWeight: 500 },
  pill: { position: 'absolute', inset: 0, background: '#e9e9e9', borderRadius: 8, zIndex: 0 },
  itemText: { position: 'relative', zIndex: 1, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  thumb: { flex: 1, margin: '0 0.5rem 0.5rem', borderRadius: 10, overflow: 'hidden', border: '1px solid #eee' },
  full: { flex: 1, minHeight: 0 },
  main: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', position: 'relative' },
  lesson: { flex: 1, minHeight: 0, display: 'flex' },
  qa: { height: '100%', display: 'flex', overflow: 'hidden', flexShrink: 0 },
  center: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem', padding: '2rem' },
  h1: { fontSize: '1.75rem', fontWeight: 600, margin: 0 },
  muted: { color: '#999', fontSize: '0.95rem' },
  inputWrap: { position: 'relative', width: 'min(560px, 90%)' },
  input: { width: '100%', boxSizing: 'border-box', resize: 'none', padding: '0.9rem 3rem 0.9rem 1rem', fontSize: '0.95rem', border: '1px solid #e0e0e0', borderRadius: 14, fontFamily: 'inherit', outline: 'none' },
  send: { position: 'absolute', right: 10, bottom: 12, width: 30, height: 30, borderRadius: 15, border: 'none', background: '#000', color: '#fff', cursor: 'pointer', fontSize: '1rem' },
};
