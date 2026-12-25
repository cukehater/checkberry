import { motion } from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  dailyRate,
  type Habit,
  HABIT_SQL,
  HabitChip,
  type HabitLog,
  isPeriodic,
  isScheduled,
  periodCaption,
  periodProgress,
  setHabitOrder,
  streak,
  StreakArt,
  STREAK_LOOKBACK_DAYS,
  StreakBadge,
  streakUnit,
  toggleHabitLog,
} from '@/entities/habit';
import { useDb, useQuery } from '@/shared/db';
import {
  addDays,
  addMonths,
  cn,
  formatKo,
  formatMD,
  monthStart,
  reorderIds,
  restoreIds,
  useToday,
  WEEKDAY_KO,
  weekOfMonthLabel,
  weekStart,
} from '@/shared/lib';
import {
  duration,
  easing,
  EmptyState,
  haptic,
  Icon,
  LargeTitle,
  ListGroup,
  Lozenge,
  MoveButtons,
  PeriodNav,
  PillButton,
  play,
  popFrames,
  ReorderButton,
  RollingNumber,
  Separator,
  TabScroll,
} from '@/shared/ui';

// S04 습관: 행 = 습관, 열 = 이번 주 일~토(H-06)
export function HabitsPage() {
  const db = useDb();
  const navigate = useNavigate();
  const today = useToday();
  const scrollRef = useRef<HTMLDivElement>(null);
  // 순서 변경 모드: 습관마다 연속 기록 배지 자리에 위·아래 화살표가 나온다. 값은 모드를 켰을 때의 전체 순서이고, 취소하면 이 순서로 되돌린다
  const [orderBefore, setOrderBefore] = useState<string[] | null>(null);
  const reordering = !!orderBefore;
  const [start, setStart] = useState(weekStart(today));
  // 켜 둔 채 주가 바뀌면, 이번 주를 보던 중일 때만 새 주로 따라간다(렌더 중 상태 조정)
  const [seen, setSeen] = useState(today);
  if (seen !== today) {
    setSeen(today);
    if (start === weekStart(seen)) setStart(weekStart(today));
  }
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const allHabits = useQuery<Habit>(HABIT_SQL.allHabits);
  // 보관한 습관은 예정일이 없어도 남겨 둔다(편집 시트에서 보관 해제하는 길)
  const habits = allHabits.filter((h) => days.some((d) => isScheduled(h, d)) || (!!h.archived_on && h.start_date <= days[6]));
  // 이번 주에 안 보이는 습관까지 든 전체 순서에 적용한다(오늘 탭과 같은 순서)
  const reorder = (from: number, to: number) =>
    setHabitOrder(
      db,
      reorderIds(
        allHabits.map((h) => h.id),
        habits.map((h) => h.id),
        from,
        to,
      ),
    );
  const cancelReorder = (ids: string[]) => {
    setHabitOrder(
      db,
      restoreIds(
        allHabits.map((h) => h.id),
        ids,
      ),
    );
    setOrderBefore(null);
  };
  const thisWeek = start === weekStart(today);
  // 월 N회 진행을 셀 달. 이번 주를 보면 이번 달, 다른 주면 그 주 토요일이 속한 달
  const month = monthStart(thisWeek ? today : days[6]);
  const monthEnd = addDays(addMonths(month, 1), -1);
  const monthLabel = month === monthStart(today) ? '이번 달' : `${Number(month.slice(5, 7))}월`;
  // 지난주와 견주려고 한 주 앞까지, 월 N회 진행을 세려고 그달 전체를 읽는다
  const before = addDays(start, -7);
  const logs = useQuery<HabitLog>(HABIT_SQL.logsBetween, [before < month ? before : month, days[6] > monthEnd ? days[6] : monthEnd]);
  // 연속 기록은 보고 있는 주와 상관없이 오늘 기준. 전체 기록 대신 오늘 탭과 같은 기간만 읽는다
  const allLogs = useQuery<HabitLog>(HABIT_SQL.logsBetween, [addDays(today, -STREAK_LOOKBACK_DAYS), today]);
  // 습관별 기록 날짜. 습관마다 전체 기록을 다시 거르지 않게 한 번에 묶는다
  const datesByHabit = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const l of allLogs) {
      if (!m.has(l.habit_id)) m.set(l.habit_id, new Set());
      m.get(l.habit_id)!.add(l.log_date);
    }
    return m;
  }, [allLogs]);
  const datesOf = (habitId: string) => datesByHabit.get(habitId) ?? new Set<string>();
  // 제목 아래 상태 요약: 보관하지 않은 습관 수, 일 단위 습관 중 가장 긴 현재 연속
  const active = allHabits.filter((h) => !h.archived_on);
  const activeCount = active.length;
  const bestStreak = Math.max(0, ...active.filter((h) => !isPeriodic(h)).map((h) => streak(h, datesOf(h.id), today).current));

  const done = new Map<string, Set<string>>();
  for (const l of logs) done.set(l.habit_id, (done.get(l.habit_id) ?? new Set()).add(l.log_date));
  const isDone = (habitId: string, d: string) => !!done.get(habitId)?.has(d);

  // 오늘까지의 날마다 달성률 평균. 예정 습관이 없으면 null
  const avgRate = (ds: string[]) => {
    const rates = ds
      .filter((d) => d <= today)
      .map((d) => dailyRate(allHabits, (id) => isDone(id, d), d))
      .filter((r): r is number => r != null);
    return rates.length ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length) : null;
  };
  const weekRate = avgRate(days);
  const prevRate = avgRate(days.map((d) => addDays(d, -7)));

  return (
    <TabScroll path="/habits" ref={scrollRef} className="flex flex-col gap-3 *:shrink-0 *:first:mb-1">
      {/* 주 평균은 아래 요약 카드(WeekSummary)가 크게 보여 준다 */}
      <LargeTitle
        title="습관"
        chips={
          activeCount > 0 && (
            <>
              <Lozenge size="lg" label={`${activeCount}개 진행 중`} />
              {bestStreak > 0 && (
                // 최고 연속의 단계 그림(정지)을 칩 앞에
                <Lozenge size="lg" label={`최고 연속 ${bestStreak}일`} leading={<StreakArt count={bestStreak} unit="일" size={20} />} />
              )}
            </>
          )
        }
        accessory={
          <div className="flex gap-2">
            {!thisWeek && allHabits.length > 0 && <PillButton label="이번 주" onClick={() => setStart(weekStart(today))} />}
            {(reordering || habits.length > 1) && (
              <ReorderButton
                section="습관"
                on={reordering}
                onClick={() => setOrderBefore(reordering ? null : allHabits.map((h) => h.id))}
                onCancel={() => orderBefore && cancelReorder(orderBefore)}
              />
            )}
          </div>
        }
      />

      {allHabits.length === 0 ? (
        // 습관이 아예 없으면 기간 이동을 숨기고, 1단계 얼음으로 연속 기록 규칙을 미리 보여 준다
        <EmptyState
          art="habits"
          title="아직 습관이 없어요"
          body={'습관을 만들어 이어 가면\n얼음이 녹고 불꽃이 커져요.'}
          action={{ label: '습관 추가', tone: 'habit', onClick: () => navigate('/habits/new') }}
        />
      ) : (
        // 주차만 보인다. 날짜 범위는 화면 읽기 프로그램이 함께 읽는다
        <PeriodNav
          label={weekOfMonthLabel(start)}
          readLabel={`${weekOfMonthLabel(start)}, ${formatMD(days[0], today)}부터 ${formatMD(days[6], today)}까지`}
          onPrev={() => setStart(addDays(start, -7))}
          onNext={() => setStart(addDays(start, 7))}
          prevLabel="이전 주"
          nextLabel="다음 주"
        />
      )}

      {weekRate != null && (
        <WeekSummary
          rate={weekRate}
          delta={prevRate == null ? null : weekRate - prevRate}
          thisWeek={thisWeek}
          dayRates={days.map((d) => (d > today ? undefined : dailyRate(allHabits, (id) => isDone(id, d), d)))}
        />
      )}

      {allHabits.length > 0 && habits.length === 0 && (
        <ListGroup className="py-8 text-center text-sm text-muted">이 주에는 예정된 습관이 없어요.</ListGroup>
      )}

      {habits.length > 0 && (
        <ListGroup className="px-3 pt-3 pb-1">
          {/* 요일·날짜는 카드 맨 위에 한 번만. 아래 칸들은 이 열에 맞춰 선다. 오늘은 베리 채움(벽돌색은 지연에만 쓰니 일요일도 같은 색) */}
          <div className="flex gap-1 pb-2">
            {days.map((d, i) => {
              const isToday = d === today;
              return (
                <div key={d} className={cn('flex flex-1 flex-col items-center rounded-2xl py-1.5', isToday && 'bg-accent text-white')}>
                  <span className={cn('text-xs font-semibold', !isToday && 'text-muted')}>{WEEKDAY_KO[i]}</span>
                  <span className={cn('text-base tabular-nums', isToday ? 'font-bold' : 'font-medium')}>{Number(d.slice(8))}</span>
                </div>
              );
            })}
          </div>
          {habits.map((h, i) => {
            const period = isPeriodic(h);
            const monthly = h.frequency_type === 'monthly';
            const current = streak(h, datesOf(h.id), today).current;
            return (
              // 순서를 바꿀 때 선은 제자리에 있고 행만 미끄러진다
              <div key={h.id}>
                <Separator className="mx-1" />
                <motion.div layout="position" layoutDependency={i} transition={{ duration: duration.move, ease: easing.standard }}>
                  <div className={cn('flex flex-col gap-1 py-2', h.archived_on && 'opacity-50')}>
                    <div className="flex items-center px-1">
                      <button
                        type="button"
                        className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left active:opacity-60"
                        onClick={() => navigate(`/habits/${h.id}/edit`)}
                        disabled={reordering}
                        aria-label={`${h.name} 편집`}
                      >
                        <HabitChip iconKey={h.icon_key} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-base font-medium">{h.name}</span>
                          {/* 주·월 N회는 '이번 주 3/3 완료', '이번 달 4/10' */}
                          {period && (
                            <span className="block text-sm text-muted">
                              {periodCaption(
                                monthly ? monthLabel : '이번 주',
                                periodProgress(h, done.get(h.id) ?? new Set(), monthly ? month : start),
                              )}
                            </span>
                          )}
                        </span>
                        {h.archived_on && <Lozenge label="보관" />}
                        {/* 흰 카드 위라 메달 원 바탕은 card */}
                        {!reordering && <StreakBadge count={current} unit={streakUnit(h)} surface="card" />}
                      </button>
                      {reordering && <MoveButtons index={i} max={habits.length - 1} label={h.name} onReorder={reorder} />}
                    </div>
                    <div className="flex gap-1">
                      {days.map((d) => (
                        <Cell
                          key={d}
                          state={isDone(h.id, d) ? 'on' : isScheduled(h, d) ? 'off' : 'rest'}
                          isToday={d === today}
                          disabled={!isScheduled(h, d) || d > today}
                          onToggle={() => toggleHabitLog(db, h.id, d)}
                          label={`${h.name} ${formatKo(d)}`}
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              </div>
            );
          })}
        </ListGroup>
      )}
    </TabScroll>
  );
}

/**
 * 하루 칸. 한 날은 베리 원 + 체크, 할 날인데 안 한 날은 빈 원(오늘은 베리 테두리), 예정 아닌 날은 작은 점.
 * 누르면 원이 0.8배로 눌렸다가 살짝 넘쳐 돌아온다
 */
function Cell({
  state,
  isToday,
  disabled,
  onToggle,
  label,
}: {
  state: 'on' | 'off' | 'rest';
  isToday: boolean;
  disabled: boolean;
  onToggle: () => void;
  label: string;
}) {
  const circle = useRef<HTMLSpanElement>(null);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (state === 'on') haptic.light();
        else haptic.medium();
        play(circle.current, popFrames(0.8, 1.1), 420);
        onToggle();
      }}
      className={cn('flex h-11 min-w-0 flex-1 items-center justify-center rounded-2xl', isToday && 'bg-accent-soft')}
      role="checkbox"
      aria-checked={state === 'on'}
      aria-label={label}
    >
      <span
        ref={circle}
        className={cn(
          'flex items-center justify-center rounded-full',
          state === 'on' && 'size-8 bg-accent text-white transition-colors duration-[160ms]',
          state === 'off' && ['size-8', isToday ? 'border-2 border-accent' : 'border-[1.5px] border-track'],
          state === 'rest' && 'size-1.5 bg-track',
        )}
      >
        {state === 'on' && <Icon name="check" size={16} />}
      </span>
    </button>
  );
}

/**
 * 주 요약 카드: 큰 평균 % + 지난주 대비(▲ 잎 / ▼ 벽돌) + 요일마다 베리 한 알.
 * 베리는 그날 달성률만큼 아래에서부터 익는다(베리), 덜 익은 부분은 잎 soft. 아래 습관 카드의 요일 열과 같은 폭으로 선다
 */
function WeekSummary({
  rate,
  delta,
  thisWeek,
  dayRates,
}: {
  rate: number;
  delta: number | null;
  thisWeek: boolean;
  /** 날마다 달성률. undefined = 아직 안 온 날, null = 예정 습관 없음 */
  dayRates: (number | null | undefined)[];
}) {
  const up = delta != null && delta >= 1;
  const down = delta != null && delta <= -1;
  return (
    <ListGroup className="flex flex-col gap-3 px-3 py-4">
      <div
        className="flex items-center gap-2 px-1"
        role="img"
        aria-label={`${thisWeek ? '이번 주 ' : ''}평균 달성률 ${rate}%${up ? `, 지난주보다 ${delta}% 올랐어요` : down ? `, 지난주보다 ${-delta!}% 내렸어요` : ''}`}
      >
        <RollingNumber value={`${rate}%`} className="text-3xl font-bold" />
        <div className="text-xs">
          {(up || down) && (
            <p className={cn('font-semibold', up ? 'text-success-ink' : 'text-danger-ink')}>
              {up ? '▲' : '▼'} {Math.abs(delta!)}%
            </p>
          )}
          <p className="text-muted">{up || down ? '지난주보다' : thisWeek ? '이번 주 평균' : '주 평균'}</p>
        </div>
      </div>
      <div className="flex gap-1" aria-hidden>
        {dayRates.map((r, i) => (
          <div key={i} className="flex h-8 flex-1 flex-col items-center justify-end">
            <Berry rate={r} />
          </div>
        ))}
      </div>
    </ListGroup>
  );
}

// 베리 한 알. 달성률만큼 아래에서부터 베리로 찬다
function Berry({ rate }: { rate: number | null | undefined }) {
  // 예정 습관이 없던 날: 작은 점
  if (rate === null) return <span className="mb-[11px] size-1.5 rounded-full bg-track" />;
  const future = rate === undefined;
  return (
    <>
      {/* 꼭지 잎. 아직 안 온 날은 흐린 track */}
      <span className={cn('-mb-0.5 h-1.5 w-2.5 rounded-full', future ? 'bg-track' : 'bg-success')} />
      <span
        className={cn(
          'flex size-7 flex-col justify-end overflow-hidden rounded-full',
          future ? 'border-[1.5px] border-track' : 'bg-success-soft',
        )}
      >
        <span className="w-full bg-accent transition-[height] duration-[220ms] ease-standard" style={{ height: `${rate ?? 0}%` }} />
      </span>
    </>
  );
}
