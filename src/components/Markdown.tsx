import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import type { ReactNode } from 'react';
import 'katex/dist/katex.min.css';

/** 把 \( \) 和 \[ \] 形式的公式转成 remark-math 认识的 $ 写法 */
export function prep(s: string) {
  return s
    .replace(/\\\[([\s\S]+?)\\\]/g, (_m, x) => '\n$$\n' + x.trim() + '\n$$\n')
    .replace(/\\\(([\s\S]+?)\\\)/g, (_m, x) => '$' + x.trim() + '$')
    // 单行 $$...$$ 会被当成行内公式，这里改成独立成行的公式块
    .replace(/\$\$([^\n$]+?)\$\$/g, (_m, x) => '\n\n$$\n' + x.trim() + '\n$$\n\n');
}

const inlineComponents = {
  p: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
};

export default function Markdown({ text, inline }: { text: string; inline?: boolean }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={inline ? inlineComponents : undefined}
    >
      {prep(text)}
    </ReactMarkdown>
  );
}
