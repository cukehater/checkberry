import { useState } from 'react';
import { type DateStr, dismissKeyboard, formatKo } from '@/shared/lib';
import { DatePicker, Icon, IconChip } from '@/shared/ui';

/** 날짜 카드(56px). 중립 아이콘 칩 + 이름 + 값 + ›, 누르면 카드 안에 달력이 펼쳐진다 */
export function DateCard({ label, value, onChange }: { label: string; value: DateStr; onChange: (d: DateStr) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-3xl bg-card shadow-card">
      <button
        type="button"
        onClick={() => (dismissKeyboard(), setOpen(!open))}
        className="flex h-14 w-full items-center gap-3 px-4 text-left text-base active:opacity-70"
        aria-expanded={open}
      >
        <IconChip name="calendar" tone="neutral" size={32} />
        <span className="flex-1 font-medium">{label}</span>
        <span>{formatKo(value)}</span>
        <Icon name="chevron-right" size={16} className="text-muted" />
      </button>
      {open && (
        <DatePicker
          value={value}
          fallback={value}
          onChange={(d) => {
            setOpen(false);
            onChange(d);
          }}
        />
      )}
    </div>
  );
}
