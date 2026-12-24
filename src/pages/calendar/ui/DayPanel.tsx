import { motion, useMotionValue } from 'motion/react';
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { type EventRow, TaskList, toggleTask } from '@/entities/event';
import { type Habit, habitDayState, habitForDay, HABIT_SQL, type HabitLog, habitTally, isScheduled } from '@/entities/habit';
import { useDb, useQuery } from '@/shared/db';
import { appScale, addDays, addMonths, cn, type DateStr, formatKo, monthStart, weekStart } from '@/shared/lib';
import { duration, easing, glide, Icon, useChromeScroll, usePan } from '@/shared/ui';

// 핸들을 패널 높이의 30% 넘게 내리거나 빠르게 튕기면 닫는다
const CLOSE_RATIO = 0.3;
const CLOSE_VELOCITY = 800;
const MAX_DOTS = 5;
const MOVE = { duration: duration.panel, ease: easing.standard };

/**
 * 캘린더에서 고른 날의 할 일 패널. 처음 나타날 때만 아래에서 올라오고, 날짜만 바뀌면 내용만 바꾼다.
 * closing이 true가 되면 내려간 뒤 onClosed를 부른다. 핸들을 아래로 끌면 onRequestClose로 닫기를 요청한다
 */
export function DayPanel({
  date,
  today,
  tasks,
  closing,
  onRequestClose,
  onClosed,
}: {
  date: DateStr;
  today: DateStr;
  tasks: EventRow[];
  closing: boolean;
  onRequestClose: () => void;
  onClosed: () => void;
}) {
  const db = useDb();
  const navigate = useNavigate();
  const onScroll = useChromeScroll();
  const panel = useRef<HTMLElement>(null);
  const y = useMotionValue(window.innerHeight / appScale());

  // 열기(마운트)와 닫기 모두 이 효과 하나로 움직인다. 닫는 중에 다른 날짜를 누르면 closing이 false로 돌아와 다시 올라온다
  useEffect(() => {
    const move = glide(y, closing ? window.innerHeight / appScale() : 0, { ...MOVE, onComplete: closing ? onClosed : undefined });
    return () => move.stop();
  }, [closing, y, onClosed]);

  const drag = usePan({
    axis: 'y',
    onMove: (d) => y.set(Math.max(0, d)),
    onEnd: (d, v, canceled) => {
      if (!canceled && (d > (panel.current?.offsetHeight ?? 0) * CLOSE_RATIO || v > CLOSE_VELOCITY)) onRequestClose();
      else glide(y, 0, MOVE);
    },
  });

  // 그날 습관 수는 오늘 링과 같은 규칙(habitTally): 주·월 N회 습관이 그 주·달 목표를 이미 채웠고 그날 안 했으면 뺀다.
  // 그래서 그날이 속한 주와 달의 기록을 모두 읽는다
  const ws = weekStart(date);
  const we = addDays(ws, 6);
  const ms = monthStart(date);
  const me = addDays(addMonths(ms, 1), -1);
  const habits = useQuery<Habit>(HABIT_SQL.allHabits).filter((h) => isScheduled(h, date));
  const logs = useQuery<HabitLog>(HABIT_SQL.logsBetween, [ws < ms ? ws : ms, we > me ? we : me]);
  const days = habits.map((h) => habitForDay(h, new Set(logs.filter((l) => l.habit_id === h.id).map((l) => l.log_date)), date));
  const tally = habitTally(days);
  const counted = days.filter((d) => habitDayState(d) !== 'goalDone');
  const future = date > today;
  const label = date === today ? `오늘 · ${formatKo(date, today)}` : formatKo(date, today);

  return (
    <motion.section
      ref={panel}
      className="flex h-full flex-col rounded-t-3xl bg-card shadow-panel"
      style={{ y }}
      aria-label={`${formatKo(date, today)} 할 일`}
    >
      {/* 머리(핸들·날짜·습관 점)는 고정하고, 끌어서 닫기도 여기서만 받는다. 목록의 세로 끌기는 스크롤로 쓴다 */}
      <div {...drag} className="shrink-0 px-4 pb-2">
        <div className="flex h-[22px] items-center justify-center">
          <div className="h-[5px] w-9 rounded-full bg-track" />
        </div>
        <div className="flex min-h-9 items-center gap-3 pt-1">
          <h2 className="min-w-0 flex-1 text-lg font-semibold">{label}</h2>
          {tally.total > 0 &&
            (future ? (
              // 미래: 예정 수만
              <div className="flex h-7 items-center gap-1 rounded-full bg-default px-3 text-sm font-semibold">
                <Icon name="habits" size={12} filled className="text-accent-ink" />
                습관 {tally.total}개 예정
              </div>
            ) : (
              // 지난 날·오늘: 습관마다 점 하나(●●○○). 점은 5개까지, '습관'·개수는 읽기 라벨에만
              <div
                role="img"
                aria-label={`습관 ${tally.total}개 중 ${tally.done}개 완료`}
                className="flex h-7 items-center gap-1 rounded-full bg-default px-3"
              >
                {[...counted]
                  .sort((a, b) => Number(b.doneToday) - Number(a.doneToday))
                  .slice(0, MAX_DOTS)
                  .map((d, i) => (
                    // 한 것은 호박, 안 한 것은 흐린 호박(35%). 옅은 호박 면은 다크의 회색 칩에 묻힌다
                    <span key={i} className={cn('size-2 rounded-full bg-warning', !d.doneToday && 'opacity-35')} />
                  ))}
              </div>
            ))}
        </div>
      </div>
      {/* 패널이 이미 흰 면이라 카드 없이 행을 바로 그린다. 날짜를 바꾸면 목록이 옅게 바뀐다 */}
      <div onScroll={onScroll} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pb-(--tab-bar-inset)">
        <div key={date} className="animate-fade">
          <TaskList
            flat
            context="sameDay"
            tasks={tasks}
            today={today}
            onToggle={(e) => toggleTask(db, e, today)}
            onOpen={(e) => navigate(`/event?id=${e.id}`)}
            empty="이날은 할 일이 없어요."
          />
        </div>
      </div>
    </motion.section>
  );
}
