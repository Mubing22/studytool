import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, useIsPresent, useReducedMotion, type MotionStyle } from 'framer-motion';
import './index.css';
import { generateTree, getConfig } from './lib/ai';
import type { Msg } from './lib/ai';
import { completedNodeIds, findNode } from './lib/store';
import { getPaths, subscribe, updatePaths } from './lib/userData';
import type { LessonState, Note, Path, UnderlineColor } from './lib/store';
import TreeView from './components/TreeView';
import Lesson from './components/Lesson';
import { prepareMarkdown } from './components/Markdown';
import type { Anchor } from './components/Lesson';
import QAPanel from './components/QAPanel';
import ChatComposer from './components/ChatComposer';
import Settings from './components/Settings';
import { Squircle } from './components/Squircle';
import { UI_DURATION } from './lib/uiTokens';
import { IconGear, IconPlus, IconSidebar } from './components/Icons';

const TREE_SLIDE = 64;
const TREE_PHASE_DURATION = 0.2;
const LESSON_SIDEBAR_WIDTH = 280;
const NO_NOTES: Note[] = [];

interface QA { quote: string; context: string; anchor: Anchor; conversationId?: string }

interface NavigationViewProps {
  children: React.ReactNode;
  offset?: number;
  duration?: number;
  exitDuration?: number;
  style?: MotionStyle;
}

function NavigationView({ children, offset = 0, duration = UI_DURATION, exitDuration = duration, style }: NavigationViewProps) {
  const present = useIsPresent();
  const reducedMotion = useReducedMotion();
  const view = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = view.current!;
    el.inert = !present;
    if (!present && offset !== 0 && style?.width === undefined) {
      // Hold the exiting page in place while the side panels change width.
      el.style.width = getComputedStyle(el).width;
      el.style.left = 'auto';
      return () => { el.style.removeProperty('width'); el.style.removeProperty('left'); };
    }
  }, [present, offset, style?.width]);
  return (
    <motion.div ref={view} className="navigation-view"
      initial={{ '--view-opacity': 0, x: offset }} animate={{ '--view-opacity': 1, x: 0 }}
      exit={{ '--view-opacity': 0, x: offset, transition: { duration: reducedMotion ? 0 : exitDuration, ease: 'easeInOut' } }}
      transition={{ duration: reducedMotion ? 0 : duration, ease: 'easeInOut' }}
      style={{ ...style, zIndex: present ? 1 : 0 }}>
      {children}
    </motion.div>
  );
}

export default function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const paths = useSyncExternalStore(subscribe, getPaths);
  const [curId, setCurId] = useState<string | null>(null);
  const [fadingPathId, setFadingPathId] = useState<string | null>(null);
  const [nodeId, setNodeId] = useState<string | null>(null);
  const [navigationDuration, setNavigationDuration] = useState(UI_DURATION);
  const [topic, setTopic] = useState('');
  const [qa, setQa] = useState<QA | null>(null);
  const [sideOpen, setSideOpen] = useState(() => window.matchMedia('(min-width: 600px)').matches);
  const reducedMotion = useReducedMotion();
  const panelTransition = { duration: reducedMotion ? 0 : UI_DURATION, ease: [0.4, 0, 0.2, 1] as const };

  const cur = paths.find((p) => p.id === curId) || null;
  const node = cur?.tree && nodeId ? findNode(cur.tree, nodeId) : null;
  const lessonSelected = !!node;
  const [lessonAtMidpoint, setLessonAtMidpoint] = useState(false);
  useLayoutEffect(() => {
    if (lessonSelected === lessonAtMidpoint) return;
    if (reducedMotion) {
      setLessonAtMidpoint(lessonSelected);
      return;
    }
    const timer = window.setTimeout(() => setLessonAtMidpoint(lessonSelected), TREE_PHASE_DURATION * 1000 / 2);
    return () => window.clearTimeout(timer);
  }, [lessonSelected, lessonAtMidpoint, reducedMotion]);
  const inLesson = lessonSelected && lessonAtMidpoint;
  const inOverview = !lessonSelected && !lessonAtMidpoint;
  const lessons = cur?.lessons;
  useEffect(() => {
    if (!lessons || inLesson) return;
    // During the first half of an entry, give the selected chapter priority.
    if (node) return prepareMarkdown(lessons[node.id]?.steps ?? []);
    function* savedSteps(chapters: LessonState[]) {
      for (const chapter of chapters) yield* chapter.steps;
    }
    return prepareMarkdown(savedSteps(Object.values(lessons)));
  }, [lessons, node, inLesson]);
  const sidebarWidth = inLesson ? LESSON_SIDEBAR_WIDTH : 232;
  const completedIds = useMemo(() => completedNodeIds(cur?.tree, cur?.lessons), [cur?.tree, cur?.lessons]);

  const patch = (id: string, v: Partial<Path>) =>
    updatePaths((ps) => ps.map((p) => (p.id === id ? { ...p, ...v } : p)));

  const create = async () => {
    const t = topic.trim();
    if (!t) return;
    if (!getConfig()) {
      setSettingsOpen(true);
      return;
    }
    const id = Date.now().toString();
    updatePaths((ps) => [{ id, title: t, status: 'loading' }, ...ps]);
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
    updatePaths((ps) => ps.filter((p) => p.id !== id));
    if (curId === id) { setCurId(null); setNodeId(null); setQa(null); }
  };

  // 以下操作都作用于当前学习项目 cur 的当前节点 nodeId
  const updateCur = (fn: (p: Path) => Partial<Path>) =>
    curId && updatePaths((ps) => ps.map((p) => (p.id === curId ? { ...p, ...fn(p) } : p)));

  const setNotes = (fn: (list: Note[]) => Note[]) =>
    nodeId && updateCur((p) => ({ notes: { ...(p.notes || {}), [nodeId]: fn(p.notes?.[nodeId] || []) } }));

  const saveLesson = (st: LessonState) =>
    nodeId && updateCur((p) => ({ lessons: { ...p.lessons, [nodeId]: { ...p.lessons?.[nodeId], ...st } } }));

  const toggleComplete = () => nodeId && updateCur((p) => {
    const lesson = p.lessons?.[nodeId];
    if (!lesson?.done) return {};
    return { lessons: { ...p.lessons, [nodeId]: { ...lesson, completed: !lesson.completed } } };
  });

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

  const tree = cur?.status === 'ready' ? cur.tree : undefined;
  const backToTree = () => { setNavigationDuration(TREE_PHASE_DURATION); setNodeId(null); setQa(null); };
  const toggleSidebar = () => { setNavigationDuration(UI_DURATION); setSideOpen(open => !open); };

  const treePane = (compact: boolean) => {
    if (!tree) return null;
    const view = <TreeView tree={tree} completedIds={completedIds} selectedId={compact ? nodeId : null}
      compact={compact} onSelect={n => {
        setNavigationDuration(compact ? UI_DURATION : TREE_PHASE_DURATION);
        setNodeId(n.id);
        setQa(null);
      }} />;
    return compact
      ? <Squircle radius={10} clipContent stroke="var(--divider)" strokeWidth={1} style={s.thumb}>{view}</Squircle>
      : <div style={s.full}>{view}</div>;
  };

  return (
    <div style={s.app}>
      <AnimatePresence initial={false}>
        {sideOpen && <motion.aside style={s.side} initial={{ width: 0 }} animate={{ width: sidebarWidth }}
          exit={{ width: 0, transition: panelTransition }} transition={{ ...panelTransition, duration: reducedMotion ? 0 : navigationDuration }}>
          <div style={{ ...s.col, width: sidebarWidth, height: '100%' }}>
            <div style={s.row}>
              {inLesson ? <>
                <Squircle as="button" type="button" className="icon-btn sidebar-back" onClick={backToTree}>← 全部关卡</Squircle>
                <Squircle as="button" className="icon-btn" title="收起侧栏" onClick={toggleSidebar}><IconSidebar /></Squircle>
              </> : <>
                <Squircle as="button" className="icon-btn" title="收起侧栏" onClick={toggleSidebar}><IconSidebar /></Squircle>
                <Squircle as="button" className="icon-btn" title="新的学习" onClick={() => {
                  if (curId) setFadingPathId(curId);
                  setCurId(null);
                  setNodeId(null);
                }}><IconPlus /></Squircle>
              </>}
            </div>
            <div style={{ ...s.col, ...s.full, position: 'relative' }}>
              <AnimatePresence initial={false}>
                {inLesson && <NavigationView key="compact-tree" offset={TREE_SLIDE} duration={TREE_PHASE_DURATION} style={{ width: LESSON_SIDEBAR_WIDTH }}>
                  {treePane(true)}
                </NavigationView>}
              </AnimatePresence>
              {!inLesson && <>
                <div className="tree-list">
                  {paths.map((p) => (
                    <Squircle as="button" type="button" className="sidebar-nav-item tree-list-item"
                      key={p.id}
                      aria-current={p.id === curId ? 'page' : undefined}
                      onClick={() => { setCurId(p.id); setNodeId(null); }}
                      onContextMenu={(e) => { e.preventDefault(); if (window.confirm('删除“' + p.title + '”？')) remove(p.id); }}
                    >
                      {p.id === curId ? (
                        <motion.span layoutId="active-pill" aria-hidden="true" className="tree-list-selection"
                          transition={reducedMotion ? { duration: 0 } : { type: 'spring', bounce: 0, duration: UI_DURATION }}><Squircle as="span" className="selection-paint" /></motion.span>
                      ) : !curId && p.id === fadingPathId && (
                        <span aria-hidden="true" className="tree-list-selection is-fading"
                          onAnimationEnd={() => setFadingPathId(null)}><Squircle as="span" className="selection-paint" /></span>
                      )}
                      <span style={s.itemText}>{p.title}</span>
                    </Squircle>
                  ))}
                </div>
                <div style={s.row}>
                  <Squircle as="button" className="icon-btn" title="设置" aria-haspopup="dialog" onClick={() => setSettingsOpen(true)}><IconGear /></Squircle>
                </div>
              </>}
            </div>
          </div>
        </motion.aside>}
      </AnimatePresence>
      {!sideOpen && (
        <Squircle as="button" className="icon-btn sidebar-expand" title="展开侧栏" onClick={toggleSidebar}>
          <IconSidebar />
        </Squircle>
      )}

      <main style={s.main}>
        <AnimatePresence initial={false}>
          {inLesson && node && cur && (
            <Fragment key="lesson">
              <NavigationView key={node.id} offset={24} duration={navigationDuration} exitDuration={TREE_PHASE_DURATION}
                style={sideOpen ? s.lessonWithSidebar : undefined}>
                <Lesson
                  node={node}
                  topic={cur.title}
                  state={cur.lessons?.[node.id]}
                  notes={notes ?? NO_NOTES}
                  onState={saveLesson}
                  onAsk={openQa}
                  onAddNote={(note) => setNotes((list) => [...list, note])}
                  onUpdateNote={(id, v) => setNotes((l) => l.map((n) => (n.id === id ? { ...n, ...v } : n)))}
                  onDeleteNote={(id) => {
                    setNotes((l) => l.filter((n) => n.id !== id));
                    if (qa?.conversationId === id) setQa(null);
                  }}
                  onToggleComplete={toggleComplete}
                />
              </NavigationView>
            </Fragment>
          )}
          {inOverview && <NavigationView key="overview" offset={-TREE_SLIDE} duration={TREE_PHASE_DURATION}>
            <AnimatePresence initial={false}>
              <NavigationView key={cur ? cur.id + '/' + cur.status : 'home'}>
                {!cur ? (
                  <div style={s.center}>
                    <h1 style={s.h1}>你想学习什么？</h1>
                    <div style={{ width: 'min(560px, 100%)' }}>
                      <ChatComposer value={topic} onChange={setTopic} onSend={create} autoFocus
                        label="学习主题" sendLabel="开始学习" onOpenSettings={() => setSettingsOpen(true)} />
                    </div>
                  </div>
                ) : cur.status === 'loading' ? (
                  <div style={s.center}><span style={s.muted}>正在生成关卡…</span></div>
                ) : cur.status === 'error' || !tree ? (
                  <div style={s.center}>
                    <p style={{ color: 'var(--danger)', maxWidth: 480, wordBreak: 'break-all' }}>{cur.error || '生成失败'}</p>
                    <button style={s.link} onClick={() => remove(cur.id)}>删除并重试</button>
                  </div>
                ) : treePane(false)}
              </NavigationView>
            </AnimatePresence>
          </NavigationView>}
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {qa && inLesson && (
          <motion.div key="qa" style={s.qa} initial={{ width: 0 }} animate={{ width: 340 }} exit={{ width: 0 }} transition={panelTransition}>
            <QAPanel key={qa.conversationId || [qa.anchor.start, qa.anchor.end].join('-')} quote={qa.quote}
              context={qa.context} initial={qaNote?.msgs} initialColor={qaNote?.underlineColor ?? 'black'}
              onSave={saveQa} onClose={() => setQa(null)} onOpenSettings={() => setSettingsOpen(true)} />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}
      </AnimatePresence>
    </div>
  );
}

function SettingsDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const backdropPressed = useRef(false);
  const reducedMotion = useReducedMotion();
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.focus({ preventScroll: true });
    return () => el.close();
  }, []);

  return (
    <motion.dialog ref={dialog} className="settings-dialog" aria-labelledby="settings-title"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0 : UI_DURATION, ease: 'easeInOut' }}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onPointerDown={(event) => { backdropPressed.current = event.target === event.currentTarget; }}
      onClick={(event) => { if (backdropPressed.current && event.target === event.currentTarget) onClose(); }}>
      <Settings onBack={onClose} />
    </motion.dialog>
  );
}

const s = {
  app: { display: 'flex', height: '100vh', overflow: 'hidden', position: 'relative', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', background: 'var(--surface)', color: 'var(--text)' },
  side: { flexShrink: 0, background: 'var(--sidebar)', borderRight: '1px solid var(--divider)', overflow: 'hidden', position: 'relative' },
  col: { display: 'flex', flexDirection: 'column' },
  row: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--sidebar-inset)', flexShrink: 0 },
  link: { border: 'none', background: 'transparent', textAlign: 'left', padding: '0.4rem 0.6rem', fontSize: '0.85rem', color: 'var(--secondary)', cursor: 'pointer', flexShrink: 0 },
  itemText: { position: 'relative', zIndex: 1, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  thumb: { flex: 1, margin: '0 0.5rem 0.5rem', minHeight: 0, border: '1px solid transparent' },
  full: { flex: 1, minHeight: 0 },
  main: { flex: 1, minWidth: 0, overflow: 'clip', display: 'flex', flexDirection: 'column', position: 'relative' },
  lessonWithSidebar: { maxWidth: `calc(100vw - ${LESSON_SIDEBAR_WIDTH}px)`, marginLeft: 'auto' },
  qa: { height: '100%', maxWidth: '100vw', display: 'flex', overflow: 'hidden', flexShrink: 0 },
  center: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem', padding: '2rem' },
  h1: { fontSize: '1.75rem', fontWeight: 600, margin: 0 },
  muted: { color: 'var(--subdued)', fontSize: '0.95rem' },
} satisfies Record<string, React.CSSProperties>;
