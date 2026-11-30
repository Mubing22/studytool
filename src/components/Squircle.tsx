import { forwardRef, useId, useLayoutEffect, useRef } from 'react';
import type { ComponentPropsWithRef, CSSProperties, ForwardedRef, HTMLAttributes, ReactElement } from 'react';
import { squirclePath } from '../lib/squircle';
import { SMALL_CONTROL_RADIUS } from '../lib/uiTokens';
import './Squircle.css';

type SurfaceStyle = CSSProperties & { [key: `--sq-${string}`]: string | number };
type Shape = {
  radius?: number;
  smoothing?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  circle?: boolean;
  clipContent?: boolean;
  style?: SurfaceStyle;
};
type Tag = Extract<keyof HTMLElementTagNameMap, keyof React.JSX.IntrinsicElements>;
type Props<T extends Tag> = Shape & { as?: T } & Omit<ComponentPropsWithRef<T>, keyof Shape | 'as'>;

type Measure = (entry?: ResizeObserverEntry) => void;
const measures = new Map<Element, Measure>();
let observer: ResizeObserver | undefined;

function watch(node: Element, measure: Measure) {
  observer ??= new ResizeObserver(entries => {
    for (const entry of entries) measures.get(entry.target)?.(entry);
  });
  measures.set(node, measure);
  observer.observe(node, { box: 'border-box' });
  measure();
  return () => { observer!.unobserve(node); measures.delete(node); };
}

function ellipse(width: number, height: number, inset: number) {
  const x = width / 2 - inset, y = height / 2 - inset;
  if (x <= 0 || y <= 0) return '';
  return `M ${inset} ${height / 2} a ${x} ${y} 0 1 0 ${2 * x} 0 a ${x} ${y} 0 1 0 ${-2 * x} 0 Z`;
}

function Surface({ radius = SMALL_CONTROL_RADIUS, smoothing = 0.6, circle, strokeWidth, id }: Shape & { id: string }) {
  const layer = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const svg = layer.current!;
    const host = svg.parentElement!;
    const outline = svg.querySelector('clipPath path')!;
    const stroke = svg.querySelector('.sq-stroke')!;
    const focus = svg.querySelector('.sq-focus')!;
    function measure(entry?: ResizeObserverEntry) {
      const css = getComputedStyle(host);
      const number = (name: string) => parseFloat(css.getPropertyValue(name)) || 0;
      // The observer reports untransformed, fractional layout pixels. During
      // mount the computed border box also avoids measuring a running animation.
      const box = entry?.borderBoxSize?.[0];
      const horizontal = css.writingMode === 'horizontal-tb';
      const w = box ? (horizontal ? box.inlineSize : box.blockSize) : parseFloat(css.width) || host.offsetWidth;
      const h = box ? (horizontal ? box.blockSize : box.inlineSize) : parseFloat(css.height) || host.offsetHeight;
      const corner = parseFloat(css.getPropertyValue('--sq-radius'));
      const path = (inset: number) => circle ? ellipse(w, h, inset) :
        squirclePath(w, h, Number.isFinite(corner) ? corner : radius, smoothing, inset);
      svg.setAttribute('width', String(w));
      svg.setAttribute('height', String(h));
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.style.left = -number('border-left-width') + 'px';
      svg.style.top = -number('border-top-width') + 'px';
      const border = number('--sq-stroke-width'), ring = number('--sq-focus-width');
      const edge = path(0);
      outline.setAttribute('d', edge);
      stroke.setAttribute('d', border ? path(border / 2) : '');
      focus.setAttribute('d', ring ? path(-number('--sq-focus-offset') - ring / 2) : '');
    }
    // Focus/outline metrics can change without any change to the border box.
    const refresh = () => measure();
    host.addEventListener('focusin', refresh);
    host.addEventListener('focusout', refresh);
    const stop = watch(host, measure);
    return () => {
      stop();
      host.removeEventListener('focusin', refresh);
      host.removeEventListener('focusout', refresh);
    };
  }, [radius, smoothing, circle, strokeWidth, id]);
  return <svg className="sq-surface" ref={layer} aria-hidden="true" focusable="false" width="0" height="0">
    <defs><clipPath id={id} clipPathUnits="userSpaceOnUse"><path /></clipPath></defs>
    <g className="sq-paint">
      <rect className="sq-fill" width="100%" height="100%" clipPath={`url(#${id})`} />
      <path className="sq-stroke" fill="none" />
    </g>
    <path className="sq-focus" fill="none" />
  </svg>;
}

function ShapeHost({ as: Element = 'div', radius, smoothing, circle, clipContent, fill, stroke, strokeWidth, style,
  children, ...props }: Shape & HTMLAttributes<HTMLElement> & { as?: Tag }, ref: ForwardedRef<HTMLElement>) {
  const id = 'sq-' + useId().replace(/:/g, '');
  const paint: SurfaceStyle = { ...style };
  if (fill !== undefined) paint['--sq-fill'] = fill;
  if (stroke !== undefined) paint['--sq-stroke'] = stroke;
  if (strokeWidth !== undefined) paint['--sq-stroke-width'] = strokeWidth + 'px';
  if (clipContent) paint.clipPath = `url(#${id})`;
  const Host = Element as React.ElementType;
  return <Host {...props} ref={ref} data-squircle="" style={paint}>
    <Surface {...{ radius, smoothing, circle, strokeWidth, id }} />
    {children}
  </Host>;
}

/** Keeps the original HTML tag, layout, accessible name and event target. */
export const Squircle = forwardRef(ShapeHost) as <T extends Tag = 'div'>(props: Props<T>) => ReactElement;

/** Native inputs and selects cannot contain an SVG surface. */
export function SquircleControl(props: Omit<Props<'span'>, 'ref' | 'as'>) {
  return <Squircle as="span" data-sq-control="" {...props} />;
}
