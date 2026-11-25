/** 选区在 root 全部文本中的起止位置（按文本节点顺序累计，与渲染方式无关） */
export function offsetsOf(root: HTMLElement, range: Range) {
  const pre = document.createRange();
  pre.selectNodeContents(root);
  pre.setEnd(range.startContainer, range.startOffset);
  const start = pre.toString().length;
  return { start, end: start + range.toString().length };
}

/** 把 [start, end) 的文本位置还原成 Range，可以跨段落、跨元素 */
export function rangeFor(root: HTMLElement, start: number, end: number): Range | null {
  if (end <= start) return null;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let pos = 0;
  let sn: Text | null = null;
  let so = 0;
  let node = walker.nextNode() as Text | null;
  while (node) {
    const len = node.data.length;
    if (!sn && start < pos + len) {
      sn = node;
      so = start - pos;
    }
    if (sn && end <= pos + len) {
      const r = document.createRange();
      r.setStart(sn, so);
      r.setEnd(node, end - pos);
      return r;
    }
    pos += len;
    node = walker.nextNode() as Text | null;
  }
  return null;
}

/** Find the character and its rendered bounds under the pointer. Caret APIs alone
 * snap to nearby text even when the pointer is over an empty part of the line. */
export function characterAt(root: HTMLElement, x: number, y: number) {
  const caret = document.caretPositionFromPoint?.(x, y);
  const fallback = caret ? null : document.caretRangeFromPoint?.(x, y);
  const node = caret?.offsetNode ?? fallback?.startContainer;
  const offset = caret?.offset ?? fallback?.startOffset;
  if (!(node instanceof Text) || offset == null || !root.contains(node)) return null;

  const glyph = document.createRange();
  for (const index of [offset, offset - 1]) {
    if (index < 0 || index >= node.length) continue;
    glyph.setStart(node, index);
    glyph.setEnd(node, index + 1);
    for (const rect of glyph.getClientRects()) {
      if (x >= rect.left && x < rect.right && y >= rect.top && y <= rect.bottom) {
        return { offset: offsetsOf(root, glyph).start, rect };
      }
    }
  }
  return null;
}
