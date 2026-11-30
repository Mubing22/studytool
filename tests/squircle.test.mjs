import assert from 'node:assert/strict';
import test from 'node:test';
import { squirclePath } from '../src/lib/squircle.ts';

// Read the emitted SVG itself so that a misplaced control or reversed corner
// is covered by the same checks as the mathematical fit.
function cubics(path) {
  const tokens = path.trim().split(/\s+/);
  const segments = [];
  let point;
  for (let i = 0; i < tokens.length;) {
    const command = tokens[i++];
    const xy = () => [Number(tokens[i++]), Number(tokens[i++])];
    switch (command) {
      case 'M': point = xy(); break;
      case 'H': point = [Number(tokens[i++]), point[1]]; break;
      case 'V': point = [point[0], Number(tokens[i++])]; break;
      case 'C': {
        const segment = [point, xy(), xy(), xy()];
        segments.push(segment);
        point = segment[3];
        break;
      }
      case 'Z': break;
      default: assert.fail('Unexpected SVG command ' + command);
    }
  }
  return segments;
}

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} differs from ${b}`);

function startGeometry([p, q, r]) {
  const vx = 3 * (q[0] - p[0]), vy = 3 * (q[1] - p[1]);
  const ax = 6 * (r[0] - 2 * q[0] + p[0]), ay = 6 * (r[1] - 2 * q[1] + p[1]);
  const speed = Math.hypot(vx, vy);
  return { x: vx / speed, y: vy / speed, curvature: (vx * ay - vy * ax) / speed ** 3 };
}

test('all four corners meet straight edges and the diagonal with G2 continuity', () => {
  for (const smoothing of [0, 0.6, 1]) {
    for (const [w, h, r, inset] of [[180, 36, 8, 0.5], [22.5, 22.5, Infinity, 0], [36, 100, 10, -2]]) {
      const segments = cubics(squirclePath(w, h, r, smoothing, inset));
      assert.equal(segments.length, 8);
      const axes = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      for (let i = 0; i < 4; i++) {
        const enter = segments[2 * i], leave = segments[2 * i + 1];
        const start = startGeometry(enter), endBackwards = startGeometry([...leave].reverse());
        near(start.x, axes[i][0]);
        near(start.y, axes[i][1]);
        near(start.curvature, 0);
        near(-endBackwards.x, axes[(i + 1) % 4][0]);
        near(-endBackwards.y, axes[(i + 1) % 4][1]);
        near(endBackwards.curvature, 0);

        const incomingBackwards = startGeometry([...enter].reverse()), outgoing = startGeometry(leave);
        near(-incomingBackwards.x, outgoing.x);
        near(-incomingBackwards.y, outgoing.y);
        near(-incomingBackwards.curvature, outgoing.curvature);
        const n = 3 + smoothing, radius = Math.min(r, w / 2, h / 2) - inset;
        near(outgoing.curvature, (n - 1) / (Math.SQRT2 * 2 ** (-1 / n) * radius));
      }
    }
  }
});

test('coordinates stay in pixels at different sizes and the stroke inset is symmetric', () => {
  for (const [w, h] of [[40, 36], [400, 36], [40, 360]]) {
    const segments = cubics(squirclePath(w, h, 8, 0.6, 0.5));
    assert.deepEqual(segments[0][0], [w - 8, 0.5]);
    assert.deepEqual(segments[1][3], [w - 0.5, 8]);
    assert.deepEqual(segments[5][3], [0.5, h - 8]);
  }
  assert.equal(squirclePath(10, 10, 0), 'M 0 0 H 10 V 10 H 0 Z');
  assert.equal(squirclePath(0, 1, 4), '');
  assert.equal(squirclePath(1, 40, 4, 1, 0.5), '');
  assert.equal(squirclePath(22, 10, Infinity), squirclePath(22, 10, 5));
});

test('wide and tall boxes keep both halves of every corner exact diagonal reflections', () => {
  for (const [width, height] of [[800, 684], [730.5, 33], [33, 730.5]]) {
    for (const inset of [0, 0.5]) {
      const segments = cubics(squirclePath(width, height, 34, 0.6, inset));
      const vertices = [[width - inset, inset], [width - inset, height - inset],
        [inset, height - inset], [inset, inset]];
      vertices.forEach(([x, y], i) => {
        const entering = segments[i * 2], leaving = segments[i * 2 + 1];
        entering.forEach(([px, py], j) => {
          const [qx, qy] = leaving[3 - j];
          near(Math.abs(px - x), Math.abs(qy - y));
          near(Math.abs(py - y), Math.abs(qx - x));
        });
      });
    }
  }
});
