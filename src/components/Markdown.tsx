import ReactMarkdown, { MarkdownAsync, type Options } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { memo, type ReactElement, type ReactNode } from 'react';
import type { Components } from 'react-markdown';
import type { Parent, Root } from 'mdast';
import type { Plugin } from 'unified';
import 'katex/dist/katex.min.css';

/** 把 \( \) 和 \[ \] 形式的公式转成 remark-math 认识的 $ 写法 */
export function prep(s: string) {
  return s
    .replace(/\\\[([\s\S]+?)\\\]/g, (_m, x) => '\n$$\n' + x.trim() + '\n$$\n')
    .replace(/\\\(([\s\S]+?)\\\)/g, (_m, x) => '$' + x.trim() + '$')
    // 单行 $$...$$ 会被当成行内公式，这里改成独立成行的公式块
    .replace(/\$\$([^\n$]+?)\$\$/g, (_m, x) => '\n\n$$\n' + x.trim() + '\n$$\n\n');
}

// Markdown implicitly closes fenced blocks at EOF. During streaming that EOF
// is temporary, so wait for the actual closing fence before invoking KaTeX.
const waitForMathFence: Plugin<[], Root> = () => (tree, file) => {
  let parent: Parent = tree;
  while (parent.children.length) {
    const last = parent.children[parent.children.length - 1];
    if ('children' in last) {
      parent = last;
      continue;
    }
    if ((last.type === 'math' || (last.type === 'code' && last.lang === 'math')) && last.position) {
      const { start, end } = last.position;
      const block = String(file.value).slice(start.offset, end.offset);
      const opening = block.match(/^(\${2,}|`{3,}|~{3,})/)?.[0];
      const closing = block.match(/[\r\n][\t >]*(\$+|`+|~+)[\t ]*$/)?.[1];
      if (opening && !closing?.startsWith(opening)) parent.children.pop();
    }
    break;
  }
};

const inlineComponents: Components = {
  p: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
};

const options: Options = {
  remarkPlugins: [remarkGfm, remarkMath],
  rehypePlugins: [[rehypeKatex, { errorColor: 'currentColor' }]],
};
const prepared = new Map<string, ReactElement>();
const MAX_PREPARED_STEPS = 64;

// Prepare at most one new step per idle turn. An immediate click can always
// render synchronously, even if the browser hasn't prepared that step yet.
export function prepareMarkdown(steps: Iterable<string>) {
  const iterator = steps[Symbol.iterator]();
  let stopped = false;
  let cancel: (() => void) | undefined;
  let remaining = MAX_PREPARED_STEPS;
  async function next() {
    while (!stopped && remaining-- > 0) {
      const item = iterator.next();
      if (item.done) return;
      if (prepared.has(item.value)) continue;
      let result: ReactElement;
      try {
        result = await MarkdownAsync({ ...options, children: prep(item.value) });
      } catch {
        // Speculative preparation must not surface errors from an unopened chapter.
        continue;
      }
      if (stopped) return;
      if (prepared.size >= MAX_PREPARED_STEPS) prepared.delete(prepared.keys().next().value!);
      prepared.set(item.value, result);
      schedule();
      return;
    }
  }
  function schedule() {
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => { void next(); });
      cancel = () => window.cancelIdleCallback(id);
    } else {
      const id = window.setTimeout(() => { void next(); }, 16);
      cancel = () => window.clearTimeout(id);
    }
  }
  schedule();
  return () => { stopped = true; cancel?.(); };
}

export default memo(function Markdown({ text, inline, streaming }: { text: string; inline?: boolean; streaming?: boolean }) {
  const cached = !streaming && !inline && prepared.get(text);
  return cached || <ReactMarkdown {...options}
    remarkPlugins={streaming ? [remarkGfm, remarkMath, waitForMathFence] : options.remarkPlugins}
    components={inline ? inlineComponents : undefined}>{prep(text)}</ReactMarkdown>;
});
