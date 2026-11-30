import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { subscribe } from '../lib/userData';
import { Squircle } from './Squircle';
import { getEffortOptions, getModelProfiles, updateModelSelection, type ModelSelection, type ThinkingEffort } from '../lib/modelProfiles';
import './ChatComposer.css';

type Choice = { id: string; label: string };
const effortLabels: Record<ThinkingEffort, string> = { default: '默认', low: '低', medium: '中', high: '高', max: '最高' };

interface PickerRowProps {
  label: string;
  value: string;
  choices: Choice[];
  onChange: (value: string) => void;
  onConfigure?: () => void;
}

function Chevron({ down = false }: { down?: boolean }) {
  return (
    <svg className="composer-chevron" width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d={down ? 'M2 4l4 4 4-4' : 'M4 2l4 4-4 4'}
        stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PickerRow({ label, value, choices, onChange, onConfigure }: PickerRowProps) {
  const row = (
    <>
      <span className="composer-option-label">{label}</span>
      <span className="composer-option-value" aria-hidden="true">
        {choices.find((choice) => choice.id === value)?.label ?? '前往设置'}
      </span>
      <Chevron />
    </>
  );
  if (choices.length === 0) {
    return <Squircle as="button" data-sq-control="" type="button" className="composer-option" onClick={onConfigure} aria-label={label + '，前往设置'}>{row}</Squircle>;
  }
  return (
    <Squircle as="label" data-sq-control="" className="composer-option">
      {row}
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {choices.map((choice) => <option key={choice.id} value={choice.id}>{choice.label}</option>)}
      </select>
    </Squircle>
  );
}

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onOpenSettings: () => void;
  label: string;
  sendLabel: string;
  placeholder?: string;
  busy?: boolean;
  autoFocus?: boolean;
}

export default function ChatComposer({ value, onChange, onSend, onOpenSettings, label, sendLabel, placeholder, busy, autoFocus }: Props) {
  const { groups, selection } = useSyncExternalStore(subscribe, getModelProfiles);
  const group = groups.find((g) => g.id === selection.groupId);
  const model = group?.models.find((m) => m.id === selection.modelId);
  const modelLabel = model?.name || model?.id || '选择模型';
  const select = (patch: Partial<ModelSelection>) => {
    void updateModelSelection(patch).catch(() => { /* SaveError provides the retry action. */ });
  };
  const [open, setOpen] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const optionsId = useId();
  const canSend = !busy && !!value.trim();

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!picker.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const openSettings = () => {
    setOpen(false);
    onOpenSettings();
  };

  return (
    <Squircle as="form" data-sq-control="" radius={34} className="chat-composer" onSubmit={(e) => { e.preventDefault(); if (canSend) onSend(); }}>
      <textarea rows={2} value={value} placeholder={placeholder} aria-label={label} autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229) {
            e.preventDefault();
            if (canSend) onSend();
          }
        }} />
      <div className="composer-toolbar">
        <div ref={picker} className="composer-picker"
          onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
          onKeyDown={(e) => {
            if (open && e.key === 'Escape') {
              e.preventDefault();
              setOpen(false);
              trigger.current?.focus();
            }
          }}>
          <Squircle as="button" data-sq-control="" ref={trigger} type="button" className="composer-trigger" aria-label={group ? '选择模型，' + modelLabel : '选择模型，前往设置'}
            aria-expanded={group ? open : undefined} aria-controls={group && open ? optionsId : undefined}
            onClick={group ? () => setOpen(!open) : openSettings}>
            <span className="composer-model-name">{modelLabel}</span>
            {model && <span className="composer-effort">{effortLabels[selection.effort]}</span>}
            <Chevron down />
          </Squircle>
          {open && group && (
            <Squircle radius={18} id={optionsId} className="composer-options" role="group" aria-label="模型选项">
              <PickerRow label="分组" value={group.id} choices={groups.map(g => ({ id: g.id, label: g.name }))}
                onChange={groupId => select({ groupId })} />
              <PickerRow label="模型" value={selection.modelId} choices={group.models.map(m => ({ id: m.id, label: m.name || m.id }))}
                onChange={modelId => select({ modelId })} onConfigure={openSettings} />
              <PickerRow label="思考强度" value={selection.effort} choices={getEffortOptions(group, selection.modelId).map(id => ({ id, label: effortLabels[id] }))}
                onChange={effort => select({ effort: effort as ThinkingEffort })} />
            </Squircle>
          )}
        </div>
        <Squircle as="button" circle className="composer-send" type="submit" aria-label={sendLabel} disabled={!canSend}>
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M10 17V3M3.5 9.5 10 3l6.5 6.5" stroke="currentColor" strokeWidth="2.15"
              strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Squircle>
      </div>
    </Squircle>
  );
}
