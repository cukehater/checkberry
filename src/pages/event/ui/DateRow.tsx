import { useState } from 'react';
import { cn, type DateStr, dismissKeyboard, formatKo } from '@/shared/lib';
import { DatePicker, Icon, IconChip } from '@/shared/ui';

/**
 * 날짜 카드의 한 행(56px). 중립 아이콘 칩 + 이름 + 값 + 28px 꼬리 칸(›, onClear가 있으면 ×). 꼬리 칸이 모든 행에 있어 값 오른쪽 끝이 맞는다.
 * 누르면 아래에 달력이 펼쳐진다. divider는 아이콘 뒤부터 긋는 윗줄
 */
export function DateRow({
  label,
  value,
  empty,
  fallback,
  min,
  range,
  onChange,
  onClear,
  divider,
}: {
  label: string;
  value: DateStr;
  empty: string;
  fallback: DateStr;
  min?: DateStr;
  /** 시작~종료 띠 */
  range?: { start: DateStr; end: DateStr };
  onChange: (d: DateStr) => void;
  /** 값을 지우는 × (종료일) */
  onClear?: () => void;
  divider?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="flex h-14 items-center gap-3 px-4">
        <IconChip name="calendar" tone="neutral" size={32} />
        <div className={cn('flex h-full min-w-0 flex-1 items-center gap-1.5', divider && 'border-t-[0.5px] border-separator')}>
          <button
            type="button"
            onClick={() => (dismissKeyboard(), setOpen(!open))}
            className="flex h-full min-w-0 flex-1 items-center justify-between text-base active:opacity-70"
            aria-expanded={open}
          >
            <span className="font-medium">{label}</span>
            <span className={cn(!value && 'text-muted')}>{value ? formatKo(value) : empty}</span>
          </button>
          {onClear ? (
            <button
              type="button"
              onClick={onClear}
              className="hit-8 -mr-1.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-default text-muted active:opacity-70"
              aria-label={`${label} 지우기`}
            >
              <Icon name="close" size={12} />
            </button>
          ) : (
            <span className="-mr-1.5 flex size-7 shrink-0 items-center justify-center text-muted">
              <Icon name="chevron-right" size={16} />
            </span>
          )}
        </div>
      </div>
      {open && (
        <DatePicker
          value={value}
          fallback={fallback}
          min={min}
          range={range}
          onChange={(d) => {
            setOpen(false);
            onChange(d);
          }}
        />
      )}
    </div>
  );
}
