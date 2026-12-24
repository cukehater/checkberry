import type { DateStr } from '@/shared/lib';
import { type HabitLike, isPeriodic, periodProgress } from './habits';

/**
 * 오늘 진행 집계. 주·월 N회 습관이 이번 주·달 목표를 이미 채웠고 오늘은 안 했으면 오늘 분모에서 빼고 목표 달성으로 보여 준다.
 * 오늘 링과 캘린더 날짜 패널이 같은 함수를 써서 숫자가 어긋나지 않는다
 */
export type HabitForDay = {
  doneToday: boolean;
  /** 주·월 N회 습관만. 그 주·달에 한 횟수와 목표 */
  period?: { done: number; target: number };
};

export type HabitDayState = 'done' | 'todo' | 'goalDone';

/** 그날의 진행. doneDates에는 그날이 속한 주·달 전체 기록이 들어 있어야 한다 */
export const habitForDay = (habit: HabitLike, doneDates: Set<DateStr>, date: DateStr): HabitForDay => ({
  doneToday: doneDates.has(date),
  period: isPeriodic(habit) ? periodProgress(habit, doneDates, date) : undefined,
});

export function habitDayState(h: HabitForDay): HabitDayState {
  if (h.doneToday) return 'done';
  if (h.period && h.period.done >= h.period.target) return 'goalDone';
  return 'todo';
}

/** 주·월 N회 습관의 캡션: '이번 주 2/3', 채우면 '이번 달 3/3 완료' */
export function periodCaption(label: string, period: { done: number; target: number }): string {
  return `${label} ${period.done}/${period.target}${period.done >= period.target ? ' 완료' : ''}`;
}

export type Tally = { done: number; total: number };

export function habitTally(habits: HabitForDay[]): Tally {
  let done = 0;
  let total = 0;
  for (const h of habits) {
    const s = habitDayState(h);
    if (s === 'goalDone') continue;
    total++;
    if (s === 'done') done++;
  }
  return { done, total };
}
