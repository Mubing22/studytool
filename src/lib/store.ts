import type { Msg, TreeNode } from './ai';

export interface LessonState { steps: string[]; history: Msg[]; done: boolean }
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
  stars: Record<string, number>;
  lessons?: Record<string, LessonState>;
  notes?: Record<string, Note[]>;
}

export const NOTE_COLORS = ['#fff1a8', '#c9f2c7', '#cfe3ff', '#ffd3e4', '#e3d5ff'];
export const NOTE_COLOR_NAMES = ['黄', '绿', '蓝', '粉', '紫'];

// Match old colors to the closest available shade when switching palettes.
const legacyHighlights: Record<string, string> = {
  black: NOTE_COLORS[0], blue: NOTE_COLORS[2], red: NOTE_COLORS[3],
  '#ffe680': NOTE_COLORS[0], '#a8e6a1': NOTE_COLORS[1], '#a8d4ff': NOTE_COLORS[2],
  '#ffc4e0': NOTE_COLORS[3], '#d4c4f7': NOTE_COLORS[4],
};

function restoreNote(note: Note): Note {
  const oldColor = note.underlineColor ?? note.color;
  const highlight = legacyHighlights[oldColor] ?? oldColor;
  if (note.msgs?.length) {
    let color: UnderlineColor = 'black';
    if (highlight === NOTE_COLORS[2]) color = 'blue';
    if (highlight === NOTE_COLORS[3]) color = 'red';
    return { ...note, type: 'underline', color, underlineColor: color };
  }
  const color = NOTE_COLORS.includes(highlight) ? highlight : NOTE_COLORS[0];
  return { ...note, type: 'highlight', color, underlineColor: undefined };
}

const KEY = 'studytool_paths';

export function loadPaths(): Path[] {
  try {
    const list: Path[] = JSON.parse(localStorage.getItem(KEY) || '[]');
    return list.map((path) => {
      if (path.notes) {
        for (const [nodeId, notes] of Object.entries(path.notes)) {
          path.notes[nodeId] = notes.map(restoreNote);
        }
      }
      return path.status === 'loading'
        ? { ...path, status: 'error', error: '生成被中断，请删除后重试' }
        : path;
    });
  } catch {
    return [];
  }
}

export function savePaths(paths: Path[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(paths));
  } catch {
    /* 存储失败时忽略 */
  }
}

export function findNode(tree: TreeNode, id: string): TreeNode | null {
  if (tree.id === id) return tree;
  for (const c of tree.children || []) {
    const r = findNode(c, id);
    if (r) return r;
  }
  return null;
}

export function isLeaf(n: TreeNode) {
  return !n.children || n.children.length === 0;
}
