/**
 * A rounded rectangle in local CSS pixels. Each corner fits one quadrant of a
 * Lamé superellipse with two mirrored cubic Béziers. The first three controls
 * are collinear at each straight edge (zero curvature). At the diagonal the
 * halves share their tangent and the superellipse's exact curvature.
 *
 * Radius is the distance along each edge occupied by the corner. An inset of
 * half the stroke width aligns the outside of the stroke with the box edges.
 */
export function squirclePath(width: number, height: number, radius: number, smoothing = 0.6, inset = 0): string {
  if (!Number.isFinite(width) || !Number.isFinite(height) || !Number.isFinite(inset)
      || width <= 0 || height <= 0 || width <= 2 * inset || height <= 2 * inset) return '';

  const left = inset, top = inset, right = width - inset, bottom = height - inset;
  const outerRadius = Math.min(Math.max(0, radius || 0), width / 2, height / 2);
  const r = Math.max(0, outerRadius - inset);
  if (r === 0) return `M ${left} ${top} H ${right} V ${bottom} H ${left} Z`;

  const exponent = 3 + Math.min(1, Math.max(0, smoothing));
  const a = 2 ** (-1 / exponent);
  const b = 1 - a;
  const flat = (a - b - 3 * (exponent - 1) * b * b / a) * r;
  const diagonal = (a - b) * r;
  const x = a * r, y = b * r;

  // Rotate the same corner clockwise around the box using local unit axes.
  function corner(startX: number, startY: number, dx: number, dy: number): string {
    const point = (u: number, v: number) => `${startX + dx * u - dy * v} ${startY + dy * u + dx * v}`;
    return `C ${point(flat, 0)} ${point(diagonal, 0)} ${point(x, y)} C ${point(r, 2 * y)} ${point(r, r - flat)} ${point(r, r)}`;
  }

  return [
    `M ${left + r} ${top} H ${right - r}`, corner(right - r, top, 1, 0),
    `V ${bottom - r}`, corner(right, bottom - r, 0, 1),
    `H ${left + r}`, corner(left + r, bottom, -1, 0),
    `V ${top + r}`, corner(left, top + r, 0, -1), 'Z',
  ].join(' ');
}

// CSS inline fragments and scrollbar thumbs cannot host child SVG elements.
// A nine-slice tile keeps fixed-size Bézier corners on those browser boxes.
export function squircleTile(radius: number, color: string) {
  const size = 2 * radius + 1;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><path fill="${color}" d="${squirclePath(size, size, radius)}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
