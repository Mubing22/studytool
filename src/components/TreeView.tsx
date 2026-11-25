import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { TreeNode } from '../lib/ai';

const NODE_WIDTH = 176;
const NODE_HEIGHT = 38;
const INDENT = 24;
const ROW_HEIGHT = 66;
const STAR_SPACE = 17;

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
  return { nodes, links, width, height: nodes[nodes.length - 1].y + NODE_HEIGHT + STAR_SPACE };
}

interface Props {
  tree: TreeNode;
  stars: Record<string, number>;
  selectedId?: string | null;
  compact?: boolean;
  onSelect: (node: TreeNode) => void;
}

export default function TreeView({ tree, stars, selectedId, compact, onSelect }: Props) {
  const diagram = useMemo(() => layout(tree), [tree]);
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const drag = useRef<{ pointerId: number; sx: number; sy: number; vx: number; vy: number } | null>(null);
  const moved = useRef(false);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      const pad = compact ? 12 : 32;
      const k = compact ? 0.92 : 1;
      const selected = compact ? diagram.nodes.find((n) => n.node.id === selectedId) : undefined;
      const x = (w - diagram.width * k) / 2;
      let y = compact ? pad : Math.max(pad, (h - diagram.height * k) / 2);
      if (selected && y + (selected.y + NODE_HEIGHT + STAR_SPACE) * k > h - pad) {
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
      if (!e.deltaY) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      setView((v) => {
        const k = Math.min(3, Math.max(0.2, v.k * (e.deltaY > 0 ? 0.92 : 1.08)));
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
      style={{ width: '100%', height: '100%', overflow: 'clip', cursor: 'grab', touchAction: 'none', userSelect: 'none', background: '#fafafa' }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={(e) => { if (!moved.current) up(e); }}
    >
      <svg width="100%" height="100%" style={{ display: 'block' }} aria-label="知识树">
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          {diagram.links.map((d, i) => (
            <path key={i} d={d} stroke="#d8d8d8" strokeWidth={1.5} fill="none" pointerEvents="none" />
          ))}
          {diagram.nodes.map(({ node, x, y }) => {
            const selected = node.id === selectedId;
            const count = stars[node.id] || 0;
            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={node.title}
                aria-current={selected ? 'step' : undefined}
                style={{ cursor: 'pointer' }}
                onClick={(e) => { if (e.detail === 0 || !moved.current) onSelect(node); }}
                onFocus={(e) => {
                  const el = box.current;
                  if (!el || !e.currentTarget.matches(':focus-visible')) return;
                  const left = view.x + x * view.k, top = view.y + y * view.k;
                  const dx = Math.min(0, el.clientWidth - 6 - left - NODE_WIDTH * view.k) + Math.max(0, 6 - left);
                  const dy = Math.min(0, el.clientHeight - 6 - top - (NODE_HEIGHT + STAR_SPACE) * view.k) + Math.max(0, 6 - top);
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
                <rect x={x} y={y} width={NODE_WIDTH} height={NODE_HEIGHT} rx={8}
                  fill={selected ? '#222' : '#fff'} stroke={selected ? '#222' : '#d8d8d8'} />
                <text x={x + NODE_WIDTH / 2} y={y + NODE_HEIGHT / 2} textAnchor="middle" dy="0.35em"
                  fontSize={13} fill={selected ? '#fff' : '#222'} pointerEvents="none">
                  {node.title.length > 12 ? node.title.slice(0, 11) + '…' : node.title}
                </text>
                {count > 0 && (
                  <text x={x + NODE_WIDTH / 2} y={y + NODE_HEIGHT + 13} textAnchor="middle"
                    fontSize={11} fill="#aa741d" pointerEvents="none">
                    {'★'.repeat(count) + '☆'.repeat(3 - count)}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
