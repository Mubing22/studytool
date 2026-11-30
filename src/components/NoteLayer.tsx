import { forwardRef, useCallback, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { Note } from '../lib/store';
import { NOTE_COLORS } from '../lib/store';

interface FragmentBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Mark {
  note: Note;
  fragments: FragmentBox[];
}

export interface NoteLayerHandle {
  noteAt(x: number, y: number): Note | null;
}

interface Props {
  notes: Note[];
  steps: string[];
}

export default forwardRef<NoteLayerHandle, Props>(function NoteLayer({ notes, steps }, ref) {
  const layer = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [hoveredId, setHoveredId] = useState<string>();

  useLayoutEffect(() => {
    const overlay = layer.current!;
    const root = overlay.parentElement!;
    if (!notes.length) {
      setMarks([]);
      return;
    }
    // Use the same line fragments for painting and picking. A Range spanning
    // different paragraphs would also include the intervening block boxes.
    const measure = () => {
      const origin = overlay.getBoundingClientRect();
      const result: Mark[] = notes.map(note => ({ note, fragments: [] }));
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      let offset = 0;
      for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
        const start = offset;
        offset += node.length;
        if (node.parentElement?.closest('.katex-mathml')) continue;
        const clip = node.parentElement?.closest('pre, .katex-display')?.getBoundingClientRect();
        for (const { note, fragments } of result) {
          if (note.end <= start || note.start >= offset) continue;
          range.setStart(node, Math.max(0, note.start - start));
          range.setEnd(node, Math.min(node.length, note.end - start));
          for (const rect of range.getClientRects()) {
            const left = Math.max(rect.left, clip?.left ?? rect.left);
            const right = Math.min(rect.right, clip?.right ?? rect.right);
            if (right > left && rect.height > 0) fragments.push({
              left: left - origin.left, top: rect.top - origin.top, width: right - left, height: rect.height,
            });
          }
        }
      }
      // The smallest enclosing note wins when several of the same kind overlap.
      setMarks(result.sort((a, b) => (a.note.end - a.note.start) - (b.note.end - b.note.start)));
    };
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

  const noteAt = useCallback((clientX: number, clientY: number) => {
    if (!marks.length || !layer.current) return null;
    const origin = layer.current.getBoundingClientRect();
    const x = clientX - origin.left, y = clientY - origin.top;
    let fallback: Note | null = null;
    for (const { note, fragments } of marks) {
      for (const box of fragments) {
        if (x < box.left || x >= box.left + box.width || y < box.top || y > box.top + box.height) continue;
        if ((y >= box.top + box.height * 0.7) === (note.type === 'underline')) return note;
        fallback ??= note;
      }
    }
    return fallback;
  }, [marks]);

  useImperativeHandle(ref, () => ({ noteAt }), [noteAt]);
  useLayoutEffect(() => {
    const root = layer.current!.parentElement!;
    const move = (e: PointerEvent) => setHoveredId(e.buttons || e.pointerType === 'touch' ? undefined : noteAt(e.clientX, e.clientY)?.id);
    const clear = () => setHoveredId(undefined);
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerleave', clear);
    root.addEventListener('pointerdown', clear);
    return () => {
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerleave', clear);
      root.removeEventListener('pointerdown', clear);
    };
  }, [noteAt]);

  return <div ref={layer} className="note-layer" aria-hidden="true">
    {marks.map(({ note, fragments }) => {
      const underline = note.type === 'underline';
      const color = underline ? 'var(--underline-' + (note.underlineColor ?? 'black') + ')' :
        'var(--highlight-shade-' + Math.max(0, NOTE_COLORS.indexOf(note.color)) + ')';
      return <div key={note.id} data-hovered={hoveredId === note.id} className={underline ? 'note-line' : 'note-highlight'} style={{ color }}>
        {fragments.map((box, i) => <span key={i} style={underline
          ? { left: box.left, top: box.top + box.height - 2, width: box.width }
          : box} />)}
      </div>;
    })}
  </div>;
});
