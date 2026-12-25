import { motion, useMotionValue, useReducedMotion } from 'motion/react';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { compareTasks, EVENT_SQL, type EventRow, overlaps } from '@/entities/event';
import { useQuery } from '@/shared/db';
import {
  addDays,
  addMonths,
  cn,
  type DateStr,
  daysInMonth,
  formatKo,
  monthStart,
  useToday,
  weekday,
  WEEKDAY_KO,
  weekStart,
} from '@/shared/lib';
import {
  duration,
  easing,
  glide,
  LargeTitle,
  PeriodNav,
  PillButton,
  Separator,
  spring,
  useChromeScroll,
  usePan,
  useTabRepress,
} from '@/shared/ui';
import { DayPanel } from './DayPanel';

// 달력을 폭의 25% 넘게 밀거나 빠르게 튕기면 이전/다음 달로 넘긴다
const PAGE_RATIO = 0.25;
const PAGE_VELOCITY = 600;

// S02 캘린더: 월간(E-04). 주 시작은 일요일. 칸에는 할 일이 있는 날의 점만, 목록은 날짜 패널에서 본다
export function CalendarPage() {
  const today = useToday();
  const [anchor, setAnchor] = useState<DateStr>(today);
  // 날짜를 누르면 그날 패널이 올라오고 달력은 날짜 숫자만 남긴 채 납작해진다. 같은 날짜를 다시 누르거나,
  // 핸들을 끌어내리거나, 달을 옮기면 닫힌다. closing은 패널이 내려가는 중(끝나면 선택을 지운다)
  const [selected, setSelected] = useState<DateStr | null>(null);
  const [closing, setClosing] = useState(false);
  const open = selected !== null;
  // 켜 둔 채 달이 바뀌면, 이번 달을 보던 중일 때만 새 달로 따라간다(렌더 중 상태 조정). 날짜 패널을 보고 있으면 그대로 둔다
  const [seen, setSeen] = useState(today);
  if (seen !== today) {
    setSeen(today);
    if (!open && monthStart(anchor) === monthStart(seen)) setAnchor(today);
  }
  const close = () => open && setClosing(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const toTop = () => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  const onClosed = useCallback(() => {
    setSelected(null);
    setClosing(false);
  }, []);
  // 닫는 중에 다른 날짜를 누르면 다시 연다(마지막 입력이 이긴다)
  const tapDay = (d: DateStr) => {
    if (d === selected && !closing) return setClosing(true);
    setSelected(d);
    setClosing(false);
  };

  // 탭을 다시 누르면: 패널이 열려 있으면 닫고, 닫혀 있으면 오늘이 있는 달로 돌아가 맨 위로
  useTabRepress('/calendar', () => {
    if (open) return setClosing(true);
    setAnchor(today);
    toTop();
  });
  const onScroll = useChromeScroll();

  const expanded = !open || closing;
  const events = useQuery<EventRow>(EVENT_SQL.events).filter((e) => e.start_date);

  const first = weekStart(monthStart(anchor));
  const weeks = Math.ceil((weekday(monthStart(anchor)) + daysInMonth(anchor)) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(first, i));
  const onDay = (d: DateStr) => events.filter((e) => overlaps(e, d, d)).sort(compareTasks);

  const move = (n: number) => {
    close();
    setAnchor(addMonths(anchor, n));
  };
  const [y, m] = anchor.split('-').map(Number);

  // 달력 카드를 좌우로 밀면 손가락을 따라 움직이고, 넘기면 밀어낸 쪽으로 나간 뒤 새 달이 반대쪽에서 들어온다
  const reduceMotion = useReducedMotion();
  const pageX = useMotionValue(0);
  const slideIn = useRef(0);
  // 새 달을 화면 밖(나간 쪽의 반대)에 놓고 미끄러져 들어오게 한다
  useLayoutEffect(() => {
    const dir = slideIn.current;
    if (!dir) return;
    slideIn.current = 0;
    pageX.jump(dir * scrollRef.current!.offsetWidth);
    glide(pageX, 0, { duration: duration.collapse, ease: easing.standard });
  }, [anchor, pageX]);
  const pan = usePan({
    axis: 'x',
    slop: 14,
    onMove: (d) => pageX.set(d),
    onEnd: (d, v, canceled) => {
      const width = scrollRef.current!.offsetWidth;
      // 왼쪽으로 밀면 다음, 오른쪽으로 밀면 이전
      const dir = d < -width * PAGE_RATIO || v < -PAGE_VELOCITY ? 1 : d > width * PAGE_RATIO || v > PAGE_VELOCITY ? -1 : 0;
      if (canceled || !dir) return void glide(pageX, 0, spring);
      if (reduceMotion) {
        pageX.jump(0);
        return move(dir);
      }
      glide(pageX, -dir * width, {
        duration: duration.press,
        ease: easing.exit,
        onComplete: () => {
          slideIn.current = dir;
          move(dir);
        },
      });
    },
  });

  return (
    <div className="flex h-full flex-col overflow-hidden pt-(--tab-content-top)">
      {/* 제목은 다른 탭처럼 '캘린더' 34px(보이는 달에 오늘이 없으면 오른쪽에 '오늘' 알약), 아래에 기간 이동 줄 */}
      <div className="mb-3 shrink-0 px-4">
        <LargeTitle
          title="캘린더"
          accessory={!days.includes(today) && <PillButton label="오늘" readLabel="이번 달로" onClick={() => (close(), setAnchor(today))} />}
        />
        <PeriodNav label={`${y}년 ${m}월`} onPrev={() => move(-1)} onNext={() => move(1)} prevLabel="이전 달" nextLabel="다음 달" />
      </div>
      {/* 패널이 열리면 달력 높이만 차지하고 스크롤을 멈추며, 남은 자리를 패널이 채운다(패널 목록만 스크롤) */}
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className={open ? 'shrink-0' : 'min-h-0 flex-1 overflow-x-hidden overflow-y-auto pb-(--tab-bar-inset)'}
      >
        {/* 밀어서 움직이는 면이라 ListGroup 대신 같은 카드 모양을 직접 그린다. 7열은 습관 탭 요일 열과 같은 자리(안쪽 12, 칸 사이 4) */}
        <motion.div {...pan} style={{ ...pan.style, x: pageX }} className="mx-4 rounded-3xl bg-card px-3 py-2 shadow-card">
          {/* 요일 머리. 벽돌색은 지연에만 쓰니 일요일도 같은 색 */}
          <div className="flex h-6 items-center gap-1 text-center text-xs font-semibold text-muted" aria-hidden>
            {WEEKDAY_KO.map((w) => (
              <span key={w} className="flex-1">
                {w}
              </span>
            ))}
          </div>

          {Array.from({ length: weeks }, (_, wi) => (
            // 주 행. 접히면 날짜 숫자와 점만 남는다. 패널과 같은 시간·곡선으로 움직인다
            <div
              key={wi}
              className={cn(
                'relative flex gap-1 overflow-hidden transition-[height] duration-[250ms] ease-standard',
                expanded ? 'h-21' : 'h-12',
              )}
            >
              {wi > 0 && <Separator className="absolute inset-x-1 top-0" />}
              {days.slice(wi * 7, wi * 7 + 7).map((d) => {
                const isToday = d === today;
                const isSelected = d === selected;
                // 완료 포함 그날 걸친 할 일 수(여러 날 할 일은 걸친 날마다 하나)
                const count = onDay(d).length;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => tapDay(d)}
                    className={cn(
                      'relative flex min-w-0 flex-1 flex-col items-center pt-1 -outline-offset-2!',
                      d.slice(0, 7) !== anchor.slice(0, 7) && 'opacity-35',
                    )}
                    aria-pressed={isSelected}
                    aria-label={`${formatKo(d)}, 할 일 ${count}개`}
                    aria-description={isSelected ? '다시 누르면 패널을 닫아요' : undefined}
                  >
                    {/* 고른 날은 베리 원(커지며 나타남), 오늘은 옅은 베리 원 */}
                    <span
                      className={cn(
                        'relative flex size-8 items-center justify-center rounded-full text-sm font-medium tabular-nums',
                        (isSelected || isToday) && 'font-bold',
                        isSelected ? 'text-white' : isToday && 'bg-accent-soft text-accent-ink',
                      )}
                    >
                      {isSelected && <span className="absolute inset-0 animate-grow rounded-full bg-accent" />}
                      <span className="relative">{Number(d.slice(8))}</span>
                    </span>
                    {/* 할 일이 있는 날: 숫자 원 아래 6px 잎 초록 점(펼침·접힘 같은 자리). 개수와 목록은 날짜 패널에서 본다 */}
                    {count > 0 && <span className="absolute top-[38px] size-1.5 rounded-full bg-success" />}
                  </button>
                );
              })}
            </div>
          ))}
        </motion.div>
      </div>
      {open && (
        <div className="mt-3 min-h-0 flex-1">
          <DayPanel
            date={selected}
            today={today}
            tasks={onDay(selected)}
            closing={closing}
            onRequestClose={() => setClosing(true)}
            onClosed={onClosed}
          />
        </div>
      )}
    </div>
  );
}
