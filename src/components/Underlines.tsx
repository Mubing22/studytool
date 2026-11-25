import { useLayoutEffect, useRef, useState } from 'react';
import type { Note } from '../lib/store';

interface Stroke {
  key: string;
  note: Note;
  left: number;
  top: number;
  width: number;
}

interface Props {
  notes: Note[];
  steps: string[];
  hovered: Note | null;
}

export default function Underlines({ notes, steps, hovered }: Props) {
  const layer = useRef<HTMLDivElement>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);

  useLayoutEffect(() => {
    const overlay = layer.current;
    const root = overlay?.parentElement;
    if (!root || !overlay) return;
    const underlines = notes.filter(note => note.type === 'underline');
    // Measure text nodes individually. A cross-paragraph Range also contains block boxes.
    const measure = () => {
      const origin = overlay.getBoundingClientRect();
      const result: Stroke[] = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const fragment = document.createRange();
      let offset = 0;
      for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
        const start = offset;
        offset += node.length;
        if (node.parentElement?.closest('.katex-mathml')) continue;
        for (const note of underlines) {
          if (note.end <= start || note.start >= offset) continue;
          fragment.setStart(node, Math.max(0, note.start - start));
          fragment.setEnd(node, Math.min(node.length, note.end - start));
          const clip = node.parentElement?.closest('pre, .katex-display')?.getBoundingClientRect();
          let index = 0;
          for (const rect of fragment.getClientRects()) {
            const key = [note.id, start, index++].join('-');
            const left = Math.max(rect.left, clip?.left ?? rect.left);
            const right = Math.min(rect.right, clip?.right ?? rect.right);
            if (right > left && rect.height > 0) {
              result.push({ key, note, left: left - origin.left,
                top: rect.bottom - origin.top - 2, width: right - left });
            }
          }
        }
      }
      setStrokes(result);
    };
    if (!underlines.length) {
      setStrokes([]);
      return;
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    root.addEventListener('scroll', measure, true);
    document.fonts.addEventListener('loadingdone', measure);
    return () => {
      observer.disconnect();
      root.removeEventListener('scroll', measure, true);
      document.fonts.removeEventListener('loadingdone', measure);
    };
  }, [notes, steps]);

  return <div ref={layer} className="note-underlines" aria-hidden="true">
    {strokes.map(({ key, note, left, top, width }) => (
      <span key={key} className="note-stroke" data-hovered={hovered === note}
        style={{ left, top, width, backgroundColor: 'var(--underline-' + (note.underlineColor ?? 'black') + ')' }} />
    ))}
  </div>;
}
