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
