import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import type { TreeNode } from '../lib/ai';
import { squirclePath } from '../lib/squircle';
import { SMALL_CONTROL_RADIUS } from '../lib/uiTokens';
import { getTreeWheelMode } from '../lib/userData';

const NODE_WIDTH = 176;
const NODE_HEIGHT = 38;
const NODE_SHAPE = squirclePath(NODE_WIDTH, NODE_HEIGHT, SMALL_CONTROL_RADIUS);
const INDENT = 24;
const ROW_HEIGHT = 50;

interface Placed { node: TreeNode; x: number; y: number }

// A parent and each of its descendants get their own row in reading order.
function layout(root: TreeNode) {
  const nodes: Placed[] = [];
  const links: string[] = [];
  let width = NODE_WIDTH;

  function place(node: TreeNode, depth: number): Placed {
    const x = depth * INDENT;
    const y = nodes.length * ROW_HEIGHT;
    const row = { node, x, y };
    nodes.push(row);
    width = Math.max(width, x + NODE_WIDTH);

    const children = (node.children || []).map((child) => place(child, depth + 1));
    if (children.length) {
      const branchX = x + INDENT / 2;
      const last = children[children.length - 1];
      links.push(`M ${branchX} ${y + NODE_HEIGHT} V ${last.y + NODE_HEIGHT / 2}`);
      for (const child of children) {
        links.push(`M ${branchX} ${child.y + NODE_HEIGHT / 2} H ${child.x}`);
      }
    }
    return row;
  }

  place(root, 0);
  return { nodes, links, width, height: nodes[nodes.length - 1].y + NODE_HEIGHT };
}

interface Props {
  tree: TreeNode;
  completedIds: ReadonlySet<string>;
  selectedId?: string | null;
  compact?: boolean;
  onSelect: (node: TreeNode) => void;
}

export default function TreeView({ tree, completedIds, selectedId, compact, onSelect }: Props) {
  const diagram = useMemo(() => layout(tree), [tree]);
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const drag = useRef<{ pointerId: number; sx: number; sy: number; vx: number; vy: number } | null>(null);
  const moved = useRef(false);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    let lastWidth = 0, lastHeight = 0;
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h || (w === lastWidth && h === lastHeight)) return;
      lastWidth = w;
      lastHeight = h;
      const pad = compact ? 12 : 32;
      const k = compact ? 0.92 : 1;
      const selected = compact ? diagram.nodes.find((n) => n.node.id === selectedId) : undefined;
      const x = (w - diagram.width * k) / 2;
      let y = compact ? pad : Math.max(pad, (h - diagram.height * k) / 2);
      if (selected && y + (selected.y + NODE_HEIGHT) * k > h - pad) {
        // A long tree can extend below the sidebar. Keep the selected lesson visible.
        const centered = h / 2 - (selected.y + NODE_HEIGHT / 2) * k;
        y = Math.max(h - pad - diagram.height * k, centered);
      }
      setView({
        k,
        x: selected && x < pad ? (w - NODE_WIDTH * k) / 2 - selected.x * k : Math.max(pad, x),
        y,
      });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [diagram, compact, selectedId]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const { deltaMode, deltaY } = e;
      if (!deltaY || (e.ctrlKey && !isTauri())) return;
      e.preventDefault();
      const wheelMode = getTreeWheelMode();
      const scroll = e.ctrlKey ? wheelMode === 'zoom' : wheelMode === 'scroll';
      if (scroll) {
        let distance = deltaY;
        if (deltaMode === WheelEvent.DOM_DELTA_LINE) distance *= 16;
        if (deltaMode === WheelEvent.DOM_DELTA_PAGE) distance *= el.clientHeight;
        setView(v => ({ ...v, y: v.y - distance }));
        return;
      }
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      setView((v) => {
        const k = Math.min(3, Math.max(0.2, v.k * (deltaY > 0 ? 0.92 : 1.08)));
        const f = k / v.k;
        return { k, x: px - (px - v.x) * f, y: py - (py - v.y) * f };
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0) return;
    moved.current = false;
    drag.current = { pointerId: e.pointerId, sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y };
  };
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointerId) return;
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!moved.current && Math.abs(dx) + Math.abs(dy) < 4) return;
    if (!moved.current) e.currentTarget.setPointerCapture(e.pointerId);
    moved.current = true;
    setView((v) => ({ ...v, x: d.vx + dx, y: d.vy + dy }));
  };
  const up = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId === drag.current?.pointerId) drag.current = null;
  };

  return (
    <div
      ref={box}
      style={{ width: '100%', height: '100%', overflow: 'clip', cursor: 'grab', touchAction: 'none', userSelect: 'none', background: 'var(--sidebar)' }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={(e) => { if (!moved.current) up(e); }}
    >
      <svg width="100%" height="100%" style={{ display: 'block' }} aria-label="知识树">
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          {diagram.links.map((d, i) => (
            <path key={i} d={d} stroke="var(--node-border)" strokeWidth={1.5} fill="none" pointerEvents="none" />
          ))}
          {diagram.nodes.map(({ node, x, y }) => {
            const selected = node.id === selectedId;
            const complete = completedIds.has(node.id);
            return (
              <g
                key={node.id}
                className="tree-node"
                data-completed={complete || undefined}
                role="button"
                tabIndex={0}
                aria-label={node.title}
                aria-description={complete ? '已完成' : undefined}
                aria-current={selected ? 'step' : undefined}
                style={{ cursor: 'pointer' }}
                onClick={(e) => { if (e.detail === 0 || !moved.current) onSelect(node); }}
                onFocus={(e) => {
                  const el = box.current;
                  if (!el || !e.currentTarget.matches(':focus-visible')) return;
                  const left = view.x + x * view.k, top = view.y + y * view.k;
                  const dx = Math.min(0, el.clientWidth - 6 - left - NODE_WIDTH * view.k) + Math.max(0, 6 - left);
                  const dy = Math.min(0, el.clientHeight - 6 - top - NODE_HEIGHT * view.k) + Math.max(0, 6 - top);
                  if (dx || dy) setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!e.repeat) onSelect(node);
                  }
                }}
              >
                <title>{node.title}</title>
                <path d={NODE_SHAPE} transform={`translate(${x} ${y})`}
                  fill="var(--panel)" stroke="var(--node-border)" />
                <text x={x + NODE_WIDTH / 2} y={y + NODE_HEIGHT / 2} textAnchor="middle" dy="0.35em"
                  fontSize={13} fill="var(--chapter-text)" pointerEvents="none">
                  {node.title.length > 12 ? node.title.slice(0, 11) + '…' : node.title}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
