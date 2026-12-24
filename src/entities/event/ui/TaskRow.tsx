import { type RefObject, useEffect, useRef } from 'react';
import { useDb } from '@/shared/db';
import { appScale, cn, formatMD } from '@/shared/lib';
import { Check, Icon, Lozenge, SwipeRow } from '@/shared/ui';
import type { EventRow } from '../model/repo';
import { dday, PRIORITY_NAME, priorityOf } from '../model/tasks';
import { removeTask } from './toggleTask';

const REPEAT_LABEL = { daily: '매일', weekly: '매주', monthly: '매월' } as const;
// 중요도 배지(지라식 화살표): 높음 ↑ 베리, 보통 = 호박, 낮음 ↓ 서리(파랑). 벽돌은 지연 전용이라 쓰지 않는다
const PRIORITY_BADGE = {
  high: { tone: 'accent', icon: 'arrow-up' },
  normal: { tone: 'warning', icon: 'equal' },
  low: { tone: 'frost', icon: 'arrow-down' },
} as const;

/**
 * 날짜 줄을 보여 줄 범위. sameDay: 화면이 이미 그 날짜를 말하는 곳(오늘 탭, 캘린더 날짜 패널, 할 일 '오늘' 필터)이라
 * 지연(D+n)과 여러 날 범위만 보인다. list: 할 일 탭의 나머지 필터. 다 보인다
 */
export type RowContext = 'sameDay' | 'list';

export function TaskRow({
  task,
  today,
  onToggle,
  onOpen,
  right,
  locked,
  highlighted,
  scrollRef,
  context = 'list',
}: {
  task: EventRow;
  today: string;
  context?: RowContext;
  onToggle: () => void;
  /** 행(체크 상자 밖)을 누르면 편집 */
  onOpen: () => void;
  /** 행 오른쪽 끝(순서 변경 모드의 화살표). 있으면 중요도 배지 대신 보인다 */
  right?: React.ReactNode;
  /** 순서 변경 모드. 완료·편집·스와이프를 끈다 */
  locked?: boolean;
  /** 방금 저장한 항목이면 옅은 강조색 바탕으로 잠시 표시하고 화면 안으로 스크롤한다 */
  highlighted?: boolean;
  scrollRef?: RefObject<HTMLElement | null>;
}) {
  const db = useDb();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scroll = scrollRef?.current;
    if (!highlighted || !scroll || !ref.current) return;
    // 항목이 화면 위쪽 160px 아래에 오게 한다
    const gap = ref.current.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
    scroll.scrollBy({ top: gap / appScale() - 160 });
  }, [highlighted, scrollRef]);

  const d = dday(task, today);
  const done = !!task.completed_at;
  // 마감 칩은 중립 회색, 지남(D+n)만 벽돌색
  const overdue = !done && !!d?.overdue;
  const multiDay = !!task.end_date && task.end_date !== task.start_date;
  const showDate = context === 'list' || overdue || multiDay;
  const range =
    showDate &&
    task.start_date &&
    (multiDay ? `${formatMD(task.start_date, today)} – ${formatMD(task.end_date!, today)}` : formatMD(task.start_date, today));
  const level = priorityOf(task.priority);
  const badge = PRIORITY_BADGE[level];
  return (
    // 오른쪽으로 끌면 완료 토글(햅틱은 toggleTask), 왼쪽으로 끌면 삭제(확인 후)
    <SwipeRow
      right={locked ? undefined : { icon: 'check', tone: 'task', onAction: onToggle }}
      left={locked ? undefined : { icon: 'trash', tone: 'danger', onAction: () => removeTask(db, task) }}
    >
      {/* 방금 저장한 행의 옅은 강조색 바탕은 바로 켜고, 꺼질 때는 400ms 동안 걷힌다 */}
      <div ref={ref} className={cn('flex min-h-12 items-start px-4', highlighted ? 'bg-accent/12' : 'transition-colors duration-[400ms]')}>
        {/* 체크 상자(44px)를 누르면 완료 토글, 나머지를 누르면 편집 */}
        <Check done={done} onClick={onToggle} disabled={locked} label={`${task.title} 완료`} className="-ml-3 h-12 pl-1" />
        <button
          type="button"
          onClick={onOpen}
          disabled={locked}
          className="flex min-h-12 min-w-0 flex-1 items-start gap-3 py-3 pl-1 text-left"
        >
          {/* 체크하면 취소선이 줄마다 왼쪽부터 그어지고 행이 흐려진다(320ms) */}
          <span className={cn('min-w-0 flex-1 transition-opacity duration-[320ms] ease-standard', done && 'opacity-45')}>
            <span className="line-clamp-2 text-base font-medium">
              <span
                className="bg-linear-to-r from-current to-current bg-no-repeat transition-[background-size] duration-[320ms] ease-standard"
                style={{ backgroundPosition: '0 55%', backgroundSize: `${done ? 100 : 0}% 1.5px` }}
              >
                {task.title}
              </span>
            </span>
            {/* 끝낸 할 일은 날짜·반복·중요도를 숨긴다 */}
            {!done && (range || task.rrule) && (
              <span className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-muted">
                {d && showDate && (
                  <span className="text-foreground">
                    <Lozenge label={d.label} tone={overdue ? 'danger' : 'default'} size="sm" />
                  </span>
                )}
                {range && <span className={cn(overdue && 'text-danger-ink')}>{range}</span>}
                {task.rrule && (
                  <span className="flex items-center gap-1">
                    <Icon name="repeat" size={12} />
                    {REPEAT_LABEL[task.rrule]}
                  </span>
                )}
              </span>
            )}
          </span>
          {!done && !right && <Lozenge label={PRIORITY_NAME[level]} tone={badge.tone} icon={badge.icon} />}
        </button>
        {right}
      </div>
    </SwipeRow>
  );
}
