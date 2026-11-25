import { NOTE_COLORS, NOTE_COLOR_NAMES } from '../lib/store';
import type { UnderlineColor } from '../lib/store';
import './NoteColors.css';

type Props =
  | { kind: 'highlight'; value?: string; onChange: (color: string) => void }
  | { kind: 'underline'; value?: UnderlineColor; onChange: (color: UnderlineColor) => void };

const underlines = [
  { value: 'black', color: '#222', label: '黑色下划线' },
  { value: 'blue', color: '#4a90e2', label: '蓝色下划线' },
  { value: 'red', color: '#d33', label: '红色下划线' },
] as const;

export default function NoteColors(props: Props) {
  function swatch(color: string, label: string, selected: boolean, choose: () => void) {
    return (
      <button type="button" className="note-swatch" key={label} title={label}
        aria-label={label} aria-pressed={selected} onClick={choose}>
        <span style={{ backgroundColor: color }} />
      </button>
    );
  }
  return (
    <div className="note-colors" role="group" aria-label={props.kind === 'highlight' ? '高亮颜色' : '下划线颜色'}>
      {props.kind === 'highlight'
        ? NOTE_COLORS.map((color, i) => swatch(color, NOTE_COLOR_NAMES[i] + '色高亮', color === props.value, () => props.onChange(color)))
        : underlines.map(({ value, color, label }) => swatch(color, label, value === props.value, () => props.onChange(value)))}
    </div>
  );
}
