import type { Msg, TreeNode } from './ai';

export interface LessonState { steps: string[]; history: Msg[]; done: boolean; completed?: boolean }
export type UnderlineColor = 'black' | 'blue' | 'red';
export interface Note {
  id: string;
  step?: number;
  start: number;
  end: number;
  quote: string;
  msgs: Msg[];
  color: string;
  type?: 'highlight' | 'underline';
  underlineColor?: UnderlineColor;
}

export interface Path {
  id: string;
  title: string;
  tree?: TreeNode;
  status: 'loading' | 'ready' | 'error';
  error?: string;
  lessons?: Record<string, LessonState>;
  notes?: Record<string, Note[]>;
}

export const NOTE_COLORS = ['#fff1a8', '#c9f2c7', '#cfe3ff', '#ffd3e4', '#e3d5ff'];
export const NOTE_COLOR_NAMES = ['黄', '绿', '蓝', '粉', '紫'];

export function restorePaths(list: Path[]): Path[] {
  return list.map((path) => {
    if (typeof path?.id !== 'string' || typeof path.title !== 'string') {
      throw new Error('学习记录格式无效');
    }
    return path.status === 'loading'
      ? { ...path, status: 'error', error: '生成被中断，请删除后重试' }
      : path;
  });
}

export function findNode(tree: TreeNode, id: string): TreeNode | null {
  if (tree.id === id) return tree;
  for (const c of tree.children || []) {
    const r = findNode(c, id);
    if (r) return r;
  }
  return null;
}

export function completedNodeIds(tree?: TreeNode, lessons?: Path['lessons']) {
  const completed = new Set<string>();
  function visit(node: TreeNode) {
    const children = node.children || [];
    children.forEach(visit);
    if (lessons?.[node.id]?.completed || (children.length > 0 && children.every(c => completed.has(c.id)))) {
      completed.add(node.id);
    }
  }
  if (tree) visit(tree);
  return completed;
}
