import { useState } from 'react';
import { generateQuiz, gradeShort, LEVELS } from '../lib/ai';
import type { QuizQ } from '../lib/ai';
import Markdown from './Markdown';

const PASS = 0.8;

interface Props {
  topic: string;
  title: string;
  context: string;
  best: number;
  onPass: (stars: number) => void;
  onClose: () => void;
}

type Phase =
  | { k: 'pick' }
  | { k: 'loading' }
  | { k: 'answer'; level: number; qs: QuizQ[] }
  | { k: 'grading'; level: number; qs: QuizQ[] }
  | { k: 'result'; level: number; qs: QuizQ[]; scores: number[]; feedback: string[] };

export default function Quiz({ topic, title, context, best, onPass, onClose }: Props) {
  const [phase, setPhase] = useState<Phase>({ k: 'pick' });
  const [answers, setAnswers] = useState<(number | string | undefined)[]>([]);
  const [err, setErr] = useState('');

  const start = async (level: number) => {
    setErr('');
    setAnswers([]);
    setPhase({ k: 'loading' });
    try {
      const qs = await generateQuiz(topic, title, context, level);
      setPhase({ k: 'answer', level, qs });
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setPhase({ k: 'pick' });
    }
  };

  const submit = async (level: number, qs: QuizQ[]) => {
    setErr('');
    setPhase({ k: 'grading', level, qs });
    const scores: number[] = [];
    const feedback: string[] = [];
    const shortIdx: number[] = [];
    qs.forEach((q, i) => {
      if (q.type === 'choice') {
        const ok = answers[i] === q.answer;
        scores[i] = ok ? 1 : 0;
        feedback[i] = q.explain || '';
      } else shortIdx.push(i);
    });
    try {
      if (shortIdx.length) {
        const res = await gradeShort(
          shortIdx.map((i) => ({ q: qs[i].q, reference: qs[i].reference || '', answer: String(answers[i] || '') })),
        );
        shortIdx.forEach((qi, j) => {
          scores[qi] = Math.max(0, Math.min(1, Number(res[j]?.score) || 0));
          feedback[qi] = res[j]?.feedback || '';
        });
      }
      const rate = scores.reduce((a, b) => a + b, 0) / qs.length;
      if (rate >= PASS) onPass(level);
      setPhase({ k: 'result', level, qs, scores, feedback });
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setPhase({ k: 'answer', level, qs });
    }
  };

  const body = () => {
    if (phase.k === 'pick')
      return (
        <div style={s.levels}>
          {LEVELS.map((l) => (
            <button key={l.stars} style={s.level} onClick={() => start(l.stars)}>
              <span style={s.stars}>{'★'.repeat(l.stars) + '☆'.repeat(3 - l.stars)}</span>
              <span style={s.levelName}>{l.name}</span>
              {best >= l.stars && <span style={s.got}>已通过</span>}
            </button>
          ))}
        </div>
      );
    if (phase.k === 'loading') return <p style={s.muted}>正在出题…</p>;

    const { level, qs } = phase;
    const result = phase.k === 'result' ? phase : null;
    const filled = qs.every((q, i) => (q.type === 'choice' ? answers[i] !== undefined : String(answers[i] || '').trim()));
    return (
      <>
        {result && (() => {
          const rate = result.scores.reduce((a, b) => a + b, 0) / qs.length;
          const pass = rate >= PASS;
          return (
            <div style={{ ...s.summary, background: pass ? '#eefaf0' : '#fdf1f1' }}>
              <b>{pass ? '通过' : '未通过'}</b>　得分 {Math.round(rate * 100)}%（需 {PASS * 100}%）
              {pass && <span style={s.stars}>　{'★'.repeat(level)}</span>}
            </div>
          );
        })()}
        {qs.map((q, i) => (
          <div key={i} style={s.q}>
            <div style={s.qText}>{i + 1}. <Markdown text={q.q} inline /></div>
            {q.type === 'choice' ? (
              (q.options || []).map((o, j) => {
                const picked = answers[i] === j;
                const right = result && j === q.answer;
                const wrong = result && picked && j !== q.answer;
                return (
                  <label key={j} style={{ ...s.opt, borderColor: right ? '#3a3' : wrong ? '#d33' : picked ? '#000' : '#e6e6e6' }}>
                    <input
                      type="radio"
                      disabled={!!result || phase.k === 'grading'}
                      checked={picked}
                      onChange={() => setAnswers((a) => { const n = [...a]; n[i] = j; return n; })}
                    />
                    <Markdown text={o} inline />
                  </label>
                );
              })
            ) : (
              <textarea
                style={s.ta}
                rows={3}
                disabled={!!result || phase.k === 'grading'}
                value={String(answers[i] || '')}
                onChange={(e) => setAnswers((a) => { const n = [...a]; n[i] = e.target.value; return n; })}
              />
            )}
            {result && result.feedback[i] && <div style={s.fb}><Markdown text={result.feedback[i]} inline /></div>}
          </div>
        ))}
        <div style={s.row}>
          {result ? (
            <>
              <button style={s.ghost} onClick={() => setPhase({ k: 'pick' })}>换个难度</button>
              <button style={s.btn} onClick={onClose}>完成</button>
            </>
          ) : (
            <button style={{ ...s.btn, opacity: filled ? 1 : 0.4 }} disabled={!filled || phase.k === 'grading'} onClick={() => submit(level, qs)}>
              {phase.k === 'grading' ? '评分中…' : '提交'}
            </button>
          )}
        </div>
      </>
    );
  };

  return (
    <div style={s.mask} onMouseDown={onClose}>
      <div style={s.card} onMouseDown={(e) => e.stopPropagation()}>
        <div style={s.head}>
          <span style={s.title}>{title}</span>
          <button style={s.x} onClick={onClose}>✕</button>
        </div>
        <div style={s.body}>
          {body()}
          {err && <p style={s.err}>{err}</p>}
        </div>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  mask: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  card: { width: 'min(600px, 92vw)', maxHeight: '86vh', background: '#fff', borderRadius: 14, display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', borderBottom: '1px solid #f0f0f0' },
  title: { fontWeight: 600 },
  x: { border: 'none', background: 'transparent', cursor: 'pointer', color: '#999', fontSize: '1rem' },
  body: { padding: '1.25rem', overflowY: 'auto' },
  levels: { display: 'flex', flexDirection: 'column', gap: '0.6rem' },
  level: { display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.9rem 1rem', border: '1px solid #e6e6e6', borderRadius: 10, background: '#fff', cursor: 'pointer', textAlign: 'left', fontSize: '0.95rem' },
  stars: { color: '#f5a623', letterSpacing: 1 },
  levelName: { flex: 1 },
  got: { fontSize: '0.75rem', color: '#3a3' },
  muted: { color: '#999' },
  summary: { padding: '0.75rem 1rem', borderRadius: 10, marginBottom: '1rem', fontSize: '0.9rem' },
  q: { marginBottom: '1.25rem' },
  qText: { fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '0.5rem' },
  opt: { display: 'flex', gap: 8, alignItems: 'flex-start', padding: '0.55rem 0.75rem', border: '1px solid #e6e6e6', borderRadius: 8, marginBottom: 6, fontSize: '0.9rem', cursor: 'pointer', lineHeight: 1.5 },
  ta: { width: '100%', boxSizing: 'border-box', resize: 'vertical', padding: '0.6rem', fontSize: '0.9rem', border: '1px solid #e0e0e0', borderRadius: 8, fontFamily: 'inherit' },
  fb: { fontSize: '0.8rem', color: '#666', marginTop: 6, lineHeight: 1.6 },
  row: { display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' },
  btn: { padding: '0.6rem 1.4rem', fontSize: '0.875rem', fontWeight: 600, color: '#fff', background: '#000', border: 'none', borderRadius: 8, cursor: 'pointer' },
  ghost: { padding: '0.6rem 1.2rem', fontSize: '0.875rem', color: '#333', background: '#fff', border: '1px solid #e0e0e0', borderRadius: 8, cursor: 'pointer' },
  err: { color: '#d33', fontSize: '0.85rem', wordBreak: 'break-all' },
};
