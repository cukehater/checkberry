import { motion } from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  byTodayOrder,
  compareTasks,
  EVENT_SQL,
  type EventRow,
  matchesFilter,
  moveToToday,
  saveEvent,
  setOrder,
  TaskList,
  toggleTask,
  useHighlight,
} from '@/entities/event';
import {
  type Habit,
  habitDayState,
  habitForDay,
  HABIT_SQL,
  type HabitLog,
  habitTally,
  HabitTile,
  isMilestone,
  isScheduled,
  periodCaption,
  setHabitOrder,
  streak,
  STREAK_LOOKBACK_DAYS,
  StreakToastIcon,
  streakUnit,
  toggleHabitLog,
} from '@/entities/habit';
import { useDb, useQuery } from '@/shared/db';
import { addDays, reorderIds, restoreIds, toDateStr, useSettledOrder, useToday, weekday, WEEKDAY_KO } from '@/shared/lib';
import {
  duration,
  easing,
  EmptyState,
  haptic,
  LargeTitle,
  ListGroup,
  ListHeader,
  Lozenge,
  MoveButtons,
  ReorderButton,
  showToast,
  TabScroll,
} from '@/shared/ui';
import { QuickAddRow } from './QuickAddRow';
import { TodayProgressCard } from './TodayProgressCard';

const taskId = (e: EventRow) => e.id;
const taskDone = (e: EventRow) => !!e.completed_at;

// '11월 21일 토요일'
const longDate = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일 ${WEEKDAY_KO[weekday(d)]}요일`;

// S01 오늘. 노션 대시보드 'JUST DO IT.' 대체(L-01)
export function TodayPage() {
  const db = useDb();
  const navigate = useNavigate();
  const today = useToday();
  // 순서를 옮길 때 보관한 습관까지 든 전체 순서에 적용한다(습관 탭과 같은 순서)
  const allHabits = useQuery<Habit>(HABIT_SQL.allHabits);
  const habits = allHabits.filter((h) => !h.archived_on && isScheduled(h, today));
  // streak 계산용 최근 1년치(3-2 규칙 6)
  const logs = useQuery<HabitLog>(HABIT_SQL.logsBetween, [addDays(today, -STREAK_LOOKBACK_DAYS), today]);
  const events = useQuery<EventRow>(EVENT_SQL.events);
  const highlight = useHighlight('/');
  const scrollRef = useRef<HTMLDivElement>(null);
  // 순서 변경 모드인 카드(한 번에 하나). 그 카드의 습관 타일이나 '오늘 할 일' 행에만 위·아래 화살표가 나온다.
  // before는 모드를 켰을 때의 전체 순서. 취소하면 이 순서로 되돌린다
  const [reorder, setReorder] = useState<{ key: 'habits' | 'tasks'; before: string[] } | null>(null);
  const reordering = reorder?.key;

  const doneByHabit = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const l of logs) {
      if (!m.has(l.habit_id)) m.set(l.habit_id, new Set());
      m.get(l.habit_id)!.add(l.log_date);
    }
    return m;
  }, [logs]);
  const isDone = (id: string) => !!doneByHabit.get(id)?.has(today);
  // 주·월 N회 습관은 이번 주·달 진행을 함께 본다. 목표를 채운 날은 오늘 분모에서 빠진다
  const dayOf = (h: Habit) => habitForDay(h, doneByHabit.get(h.id) ?? new Set(), today);

  // 오늘 끝낸 할 일은 하루 동안 체크된 채로 목록에 남긴다. 잘못 체크해도 바로 되돌릴 수 있다
  const openOrDoneToday = (e: EventRow) => !e.completed_at || toDateStr(new Date(e.completed_at)) === today;
  // '오늘 할 일'은 오늘 탭에서 정한 순서(today_order). 지연은 날짜·중요도 순
  const todays = events.filter((e) => matchesFilter(e, 'today', today)).sort(byTodayOrder);
  const overdue = events.filter((e) => !!e.start_date && (e.end_date ?? e.start_date) < today && openOrDoneToday(e)).sort(compareTasks);
  const overdueOpen = overdue.filter((e) => !e.completed_at);
  // 방금 체크한 할 일은 0.9초 제자리에 머문 뒤 아래로 간다
  const settledTodays = useSettledOrder(todays, taskId, taskDone);
  const settledOverdue = useSettledOrder(overdue, taskId, taskDone);

  const habitCount = habitTally(habits.map(dayOf));
  // FR-09: 할 일 진행률은 오늘 날짜에 걸친 할 일만 센다(지연 제외)
  const tasksAll = todays.length;
  const tasksDone = todays.filter((e) => e.completed_at).length;
  const itemsDone = habitCount.done + tasksDone;
  const itemsAll = habitCount.total + tasksAll;

  // 지연된 할 일이 남아 있으면 '모두 완료'라고 하지 않는다(진행률 분모에는 지연이 없다)
  const allDone = itemsAll > 0 && itemsDone === itemsAll && overdueOpen.length === 0;
  // 마지막 하나를 이 화면에서 직접 끝낸 순간에만 베리가 퍼진다. 화면을 열 때 이미 다 끝나 있으면 연출 없이 보여 준다
  const [finishing, setFinishing] = useState(false);
  const finishesDay = itemsDone + 1 === itemsAll && overdueOpen.length === 0;
  const check = (h: Habit) => {
    // 이번 주·달 목표를 채운 습관은 분모에 없어서 오늘 체크해도 남은 개수가 줄지 않는다
    const finishes = habitDayState(dayOf(h)) === 'todo' && finishesDay;
    setFinishing(finishes);
    if (!isDone(h.id)) {
      // 이 체크로 연속 기록이 이정표(3·7·14·30·100)에 닿으면 축하. 모두 완료와 겹치면 햅틱은 모두 완료 쪽만
      const dates = doneByHabit.get(h.id) ?? new Set<string>();
      const before = streak(h, dates, today).current;
      const after = streak(h, new Set(dates).add(today), today).current;
      const unit = streakUnit(h);
      if (after > before && isMilestone(after)) {
        if (!finishes) haptic.success();
        showToast({
          message: `${h.name} ${after}${unit} 연속이에요`,
          tone: 'success',
          leading: <StreakToastIcon count={after} unit={unit} />,
        });
      }
    }
    toggleHabitLog(db, h.id, today);
  };
  const toggle = (e: EventRow, hold: (id: string) => void) => {
    setFinishing(!e.completed_at && !e.rrule && todays.includes(e) && finishesDay);
    hold(e.id);
    toggleTask(db, e, today);
  };
  const quickAdd = (title: string, priority: number) =>
    saveEvent(db, null, {
      title,
      description: null,
      start_date: today,
      end_date: today,
      priority,
      group_id: null,
      completed: false,
      rrule: null,
    });
  const reorderHabits = (from: number, to: number) =>
    setHabitOrder(
      db,
      reorderIds(
        allHabits.map((h) => h.id),
        habits.map((h) => h.id),
        from,
        to,
      ),
    );
  const edit = (id: string) => navigate(`/habits/${id}/edit`);
  const openEvent = (e: EventRow) => navigate(`/event?id=${e.id}`);
  const list = (
    settled: ReturnType<typeof useSettledOrder<EventRow>>,
    empty: string | undefined,
    header: React.ReactNode,
    footer?: React.ReactNode,
    reorderable?: boolean,
  ) => (
    <div className="mt-3">
      <TaskList
        context="sameDay"
        header={header}
        footer={footer}
        tasks={settled.ordered}
        today={today}
        onToggle={(e) => toggle(e, settled.hold)}
        onOpen={openEvent}
        reordering={reorderable && reordering === 'tasks'}
        onReorder={
          reorderable
            ? (from, to) => {
                const ids = settled.ordered.map((e) => e.id);
                setOrder(db, reorderIds(ids, ids, from, to), 'today_order');
              }
            : undefined
        }
        empty={empty}
        highlight={highlight}
        scrollRef={scrollRef}
      />
    </div>
  );

  // 진행 카드 제목: 남은 개수, 다 하면 인사. 링이 다 찼어도 지연이 남으면 그것을 말한다
  const title = allDone
    ? '오늘 하루도 수고했어요'
    : itemsAll === 0
      ? '오늘 딸 체크베리가 아직 없어요'
      : itemsDone < itemsAll
        ? `체크베리 ${itemsAll - itemsDone}개 남았어요`
        : `지연된 할 일 ${overdueOpen.length}개가 남았어요`;
  // 오늘 할 습관도, 오늘·지연 할 일도 없으면 빈 상태 카드와 바로 추가 카드만
  const nothingToday = habits.length === 0 && todays.length === 0 && overdue.length === 0;

  // 완료한 할 일의 자리도 그대로 돌아오게 완료 여부는 보지 않고 줄 세운다
  const orderOf = (key: 'habits' | 'tasks') =>
    key === 'habits'
      ? allHabits.map((h) => h.id)
      : [...todays].sort((a, b) => a.today_order - b.today_order || a.sort_order - b.sort_order).map((e) => e.id);
  const cancelReorder = (key: 'habits' | 'tasks', before: string[]) => {
    const ids = restoreIds(orderOf(key), before);
    if (key === 'habits') setHabitOrder(db, ids);
    else setOrder(db, ids, 'today_order');
    setReorder(null);
  };
  // 옮길 것이 둘 이상일 때만. 모드를 켠 채 줄어들어도 끝낼 수 있게 남겨 둔다
  const reorderButton = (key: 'habits' | 'tasks', section: string, movable: number) => {
    const on = reordering === key;
    return (
      (on || movable > 1) && (
        <ReorderButton
          section={section}
          on={on}
          onClick={() => setReorder(on ? null : { key, before: orderOf(key) })}
          onCancel={() => reorder && cancelReorder(key, reorder.before)}
        />
      )
    );
  };
  const textLink = (label: string, onClick: () => void) => (
    <button type="button" onClick={onClick} className="hit-8 min-h-9 text-sm font-semibold text-accent-ink active:opacity-60">
      {label}
    </button>
  );

  return (
    <TabScroll path="/" ref={scrollRef}>
      <LargeTitle
        title="오늘"
        chips={
          <>
            <Lozenge size="lg" label={longDate(today)} />
            {overdueOpen.length > 0 && <Lozenge size="lg" tone="danger" label={`지연 ${overdueOpen.length}`} />}
          </>
        }
      />

      {nothingToday ? (
        <EmptyState
          art="today"
          title="오늘 딸 체크베리가 아직 없어요"
          body={'습관을 만들면 매일 여기서 체크해요.\n할 일은 아래에 바로 적을 수 있어요.'}
          action={{ label: '습관 추가', tone: 'habit', onClick: () => navigate('/habits/new') }}
        />
      ) : (
        <>
          <TodayProgressCard
            title={title}
            habitsDone={habitCount.done}
            habitsTotal={habitCount.total}
            tasksDone={tasksDone}
            tasksTotal={tasksAll}
            allDone={allDone}
            finishing={finishing}
          />

          <ListGroup className="mt-3 pb-4">
            <ListHeader
              title="습관"
              count={habits.length ? `${habitCount.done}/${habitCount.total}` : undefined}
              action={reorderButton('habits', '습관', habits.length)}
            />
            {habits.length === 0 ? (
              <div className="flex min-h-11 items-center justify-between">
                <span className="text-sm text-muted">오늘 할 습관이 없어요.</span>
                {textLink('습관 추가', () => navigate('/habits/new'))}
              </div>
            ) : (
              // 누르면 체크, 길게 누르면 편집. 오른쪽 연속 기록 메달, 주·월 N회는 이번 주·달 진행 캡션. 순서 변경 모드에서는 화살표만 눌린다
              <div className="flex flex-col gap-2">
                {habits.map((h, i) => {
                  const day = dayOf(h);
                  return (
                    <motion.div
                      key={h.id}
                      layout="position"
                      layoutDependency={i}
                      transition={{ duration: duration.move, ease: easing.standard }}
                    >
                      <HabitTile
                        name={h.name}
                        iconKey={h.icon_key}
                        state={habitDayState(day)}
                        caption={day.period && periodCaption(h.frequency_type === 'monthly' ? '이번 달' : '이번 주', day.period)}
                        streak={{ count: streak(h, doneByHabit.get(h.id) ?? new Set<string>(), today).current, unit: streakUnit(h) }}
                        accessory={
                          reordering === 'habits' ? (
                            <MoveButtons index={i} max={habits.length - 1} label={h.name} onReorder={reorderHabits} />
                          ) : undefined
                        }
                        onToggle={reordering === 'habits' ? undefined : () => check(h)}
                        onLongPress={() => edit(h.id)}
                      />
                    </motion.div>
                  );
                })}
              </div>
            )}
          </ListGroup>
        </>
      )}

      {overdue.length > 0 &&
        list(
          settledOverdue,
          undefined,
          <ListHeader
            title="지연"
            count={String(overdueOpen.length)}
            danger
            action={overdueOpen.length > 1 ? textLink('모두 오늘로 옮기기', () => moveToToday(db, overdueOpen, today)) : undefined}
          />,
        )}

      {list(
        settledTodays,
        undefined,
        <ListHeader
          title="오늘 할 일"
          count={todays.length ? `${tasksDone}/${tasksAll}` : undefined}
          action={reorderButton('tasks', '오늘 할 일', tasksAll - tasksDone)}
        />,
        <QuickAddRow onAdd={quickAdd} />,
        true,
      )}
    </TabScroll>
  );
}
