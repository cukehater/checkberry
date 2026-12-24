import { useState } from 'react';
import { addDays, addMonths, type DateStr, daysInMonth, monthStart, weekday, WEEKDAY_KO, weekStart } from '../lib/dates';
import { useToday } from '../lib/useToday';
import { cn } from '../lib/utils';
import { IconButton } from './components';

/**
 * 카드 안에 펼치는 달력. 고른 날은 베리 원, 오늘은 베리 soft 원, range가 있으면 시작~종료를 연한 베리 띠로 잇는다. 일요일은 빨강
 */
export function DatePicker({
  value,
  fallback,
  min,
  range,
  onChange,
}: {
  value: DateStr;
  /** value가 비었을 때 처음 보여 줄 달 */
  fallback: DateStr;
  min?: DateStr;
  range?: { start: DateStr; end: DateStr };
  onChange: (d: DateStr) => void;
}) {
  const today = useToday();
  const [month, setMonth] = useState(monthStart(value || fallback));
  const [y, m] = month.split('-').map(Number);
  const cells = Math.ceil((weekday(month) + daysInMonth(month)) / 7) * 7;
  const days = Array.from({ length: cells }, (_, i) => addDays(weekStart(month), i));
  const band = range && range.start < range.end ? range : null;

  return (
    <div className="px-3 pb-3">
      <div className="flex items-center justify-between pb-1 pl-1">
        <p className="text-base font-semibold" aria-live="polite">{`${y}년 ${m}월`}</p>
        <div className="mr-0.5 flex gap-1">
          <IconButton name="chevron-left" size={16} onClick={() => setMonth(addMonths(month, -1))} label="이전 달" />
          <IconButton name="chevron-right" size={16} onClick={() => setMonth(addMonths(month, 1))} label="다음 달" />
        </div>
      </div>
      <div className="grid grid-cols-7 text-center">
        {WEEKDAY_KO.map((w, i) => (
          <span key={w} className={cn('h-6 text-xs font-semibold text-muted', i === 0 && 'text-danger-ink')} aria-hidden>
            {w}
          </span>
        ))}
        {days.map((d, i) => {
          if (monthStart(d) !== month) return <span key={d} className="h-10" />;
          const inBand = !!band && d >= band.start && d <= band.end;
          // 범위 양 끝은 둘 다 베리 원
          const on = d === value || (inBand && (d === band?.start || d === band?.end));
          const isToday = d === today;
          const n = Number(d.slice(8));
          return (
            <button
              key={d}
              type="button"
              disabled={!!min && d < min}
              onClick={() => onChange(d)}
              className="relative flex h-10 items-center justify-center disabled:opacity-30"
              aria-pressed={on}
              aria-label={`${m}월 ${n}일 ${WEEKDAY_KO[i % 7]}요일${isToday ? ', 오늘' : ''}`}
            >
              {inBand && (
                <span
                  className={cn(
                    'absolute inset-y-0.5 bg-accent-soft',
                    d === band?.start ? 'left-1/2' : 'left-0',
                    d === band?.end ? 'right-1/2' : 'right-0',
                  )}
                />
              )}
              <span
                className={cn(
                  'relative flex size-9 items-center justify-center rounded-full text-base tabular-nums',
                  i % 7 === 0 && 'text-danger-ink',
                  isToday && ['font-semibold text-accent-ink', !inBand && 'bg-accent-soft'],
                  on && 'bg-accent font-semibold text-white',
                )}
              >
                {n}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
