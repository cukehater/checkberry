import { AnimatePresence } from 'motion/react';
import { Suspense, useEffect, useState } from 'react';
import {
  type Habit,
  HABIT_SQL,
  HabitChip,
  type HabitLog,
  habitRate30,
  HabitTile,
  ICON_PREFIX,
  parseWeekdays,
  restoreHabit,
  saveHabit,
  saveHabitTrimmingLogs,
  setHabitArchived,
  softDeleteHabit,
  STAGE_NAME,
  streak,
  StreakArt,
  streakStage,
  nextStageCopy,
  streakUnit,
} from '@/entities/habit';
import { useDb, useQuery } from '@/shared/db';
import { cn, fieldErrors, gwaWa, useFocusAfterTransition, useToday, WEEKDAY_KO } from '@/shared/lib';
import {
  ActionButton,
  confirm,
  FieldError,
  FormScreen,
  Icon,
  Input,
  ListGroup,
  PeriodNav,
  Section,
  Segmented,
  showToast,
  showUndo,
  useSheetGuard,
} from '@/shared/ui';
import { habitSchema, MAX_MONTHLY } from '../model/schema';
import { DateCard } from './DateCard';
import { IconPicker } from './IconPicker';

type Frequency = 'daily' | 'weekdays' | 'weekly' | 'monthly';
const FREQUENCIES = [
  ['daily', '매일'],
  ['weekdays', '요일 지정'],
  ['weekly', '주 N회'],
  ['monthly', '월 N회'],
] as const;
const TIMES = (['1', '2', '3', '4', '5', '6'] as const).map((n) => [n, `${n}회`] as const);

// S06 습관 등록·편집(3-2-1). 완료 체크형, 주기는 매일·요일 지정·주 N회·월 N회
export function HabitEditPage({ id }: { id?: string }) {
  const db = useDb();
  const today = useToday();
  const nameRef = useFocusAfterTransition(!id);
  const [habit, setHabit] = useState<Habit | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<string>(`${ICON_PREFIX}sparkle`);
  const [startDate, setStartDate] = useState(today);
  const [frequency, setFrequency] = useState<Frequency>('daily');
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [weeklyTarget, setWeeklyTarget] = useState(3);
  const [monthlyTarget, setMonthlyTarget] = useState(4);
  const logs = useQuery<HabitLog>(HABIT_SQL.logsOf, [id ?? '']);
  // 저장을 누른 횟수. 0보다 크면 오류를 보여 주고, 바뀔 때마다 오류 칸이 다시 흔들린다
  const [attempts, setAttempts] = useState(0);
  const [loaded, setLoaded] = useState(!id);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (!id) return;
    db.getFirstAsync<Habit>('SELECT * FROM habits WHERE id = ?', id).then((h) => {
      if (!h) return;
      setHabit(h);
      setName(h.name);
      setIcon(h.icon_key);
      setStartDate(h.start_date);
      setFrequency(h.frequency_type as Frequency);
      setWeekdays([...parseWeekdays(h.weekdays)]);
      if (h.frequency_type === 'monthly') setMonthlyTarget(h.weekly_target ?? 4);
      else setWeeklyTarget(h.weekly_target ?? 3);
      setLoaded(true);
    });
  }, [db, id]);

  const { close, once } = useSheetGuard(JSON.stringify([name, icon, startDate, frequency, weekdays, weeklyTarget, monthlyTarget]), loaded);
  // 통계는 저장된 습관 기준(편집 중인 값이 아니라). 단위는 배지와 같은 일·주·개월
  const stats = habit
    ? (() => {
        const done = new Set(logs.map((l) => l.log_date));
        const st = streak(habit, done, today);
        const unit = streakUnit(habit);
        const rate = habitRate30(habit, done, today);
        return {
          current: st.current,
          unit,
          cells: [
            ['현재 연속', `${st.current}${unit}`],
            ['최장 연속', `${st.longest}${unit}`],
            ['최근 30일', rate == null ? '-' : `${rate}%`],
          ] as const,
        };
      })()
    : null;
  const trimmed = name.trim();
  const errors = fieldErrors(habitSchema, { name, startDate, frequency, weekdays, weeklyTarget, monthlyTarget });
  const shown = attempts ? errors : {};

  const save = once(async () => {
    setAttempts(attempts + 1);
    const first = Object.values(errors)[0];
    if (first) {
      // 이름 오류는 칸 아래 문구로 알린다. 칸이 없는 오류만 토스트
      if (!errors.name) showToast({ message: first, tone: 'error' });
      return;
    }
    const input = {
      name: trimmed,
      icon_key: icon,
      icon_manual: true,
      start_date: startDate,
      frequency_type: frequency,
      weekdays: frequency === 'weekdays' ? [...weekdays].sort().join(',') : null,
      weekly_target: frequency === 'weekly' ? weeklyTarget : frequency === 'monthly' ? monthlyTarget : null,
    };
    // 시작일을 뒤로 옮겨 그 전 체크 기록이 남게 되면, 확인을 받고 지운다(5초 실행취소)
    const before = habit ? logs.filter((l) => l.log_date < startDate).length : 0;
    if (habit && before > 0) {
      const ok = await confirm({
        title: '시작일 이전 기록을 지울까요?',
        message: `${before}개의 체크 기록이 지워져요.`,
        confirmLabel: '지우기',
        destructive: true,
      });
      if (!ok) return;
      const { restore } = await saveHabitTrimmingLogs(db, habit.id, input, habit.start_date);
      close();
      showUndo('시작일 이전 기록을 지웠어요', restore);
      return;
    }
    await saveHabit(db, id ?? null, input);
    close();
  });

  const toggleArchive = () => {
    if (!habit) return;
    if (habit.archived_on) {
      setHabitArchived(db, habit.id, null).then(() => close());
      return;
    }
    confirm({
      title: '습관을 보관할까요?',
      message: '오늘부터 달성률 계산에서 빠져요. 지난 기록은 그대로 남아요.',
      confirmLabel: '보관',
    }).then((ok) => {
      if (ok) setHabitArchived(db, habit.id, today).then(() => close());
    });
  };

  const remove = () => {
    if (!habit) return;
    confirm({
      title: '습관을 삭제할까요?',
      message: `${gwaWa(`‘${habit.name}’`)} 지금까지의 기록이 모두 지워져요. 기록을 남기고 목록에서만 빼려면 보관을 고르세요.`,
      confirmLabel: '삭제',
      destructive: true,
    }).then(async (ok) => {
      if (!ok) return;
      await softDeleteHabit(db, habit.id);
      close();
      showUndo('습관을 삭제했어요', () => restoreHabit(db, habit.id));
    });
  };

  return (
    <FormScreen title={id ? '습관 편집' : '습관 추가'} onSave={save}>
      {stats ? (
        // 편집: 습관 이름 줄 + 통계 세 칸 + 지금 연속 기록 단계 카드
        <ListGroup className="flex flex-col gap-3 py-4">
          <div className="flex items-center gap-3">
            <HabitChip iconKey={icon} size={32} />
            <h2 className={cn('min-w-0 flex-1 truncate text-lg font-semibold', !trimmed && 'text-muted')}>{trimmed || '습관 이름'}</h2>
          </div>
          <dl className="flex">
            {stats.cells.map(([label, value]) => (
              <div key={label} className="flex flex-1 flex-col-reverse items-center px-1">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="text-xl font-bold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center gap-3 rounded-2xl bg-surface-secondary p-3">
            <StreakArt count={Math.max(stats.current, 1)} unit={stats.unit} size={48} loop />
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold">{STAGE_NAME[streakStage(stats.current, stats.unit)]} 단계</p>
              <p className="text-sm text-muted">{nextStageCopy(stats.current, stats.unit)}</p>
            </div>
          </div>
        </ListGroup>
      ) : (
        // 추가: 오늘 탭에 놓일 실제 타일 모양 그대로(키보드가 올라와도 아래 필드가 보이게 작게)
        <ListGroup className="py-4">
          <HabitTile
            name={trimmed || '습관 이름'}
            iconKey={icon}
            state="todo"
            accessory={<span className="shrink-0 text-xs text-muted">오늘 탭에 이렇게 보여요</span>}
          />
        </ListGroup>
      )}

      <Section title="이름">
        <Input
          value={name}
          onValueChange={setName}
          maxLength={40}
          placeholder="예: 책 20쪽 읽기"
          ref={nameRef}
          enterKeyHint="done"
          aria-label="습관 이름"
          invalid={!!shown.name}
          shakeKey={attempts}
        />
        <FieldError message={shown.name} />
      </Section>

      <button
        type="button"
        onClick={() => setPicking(true)}
        className="flex h-14 items-center gap-3 rounded-3xl bg-card px-4 text-left shadow-card active:opacity-70"
      >
        <HabitChip iconKey={icon} size={32} />
        <span className="flex-1 text-base font-medium">아이콘 고르기</span>
        <Icon name="chevron-right" size={16} className="text-muted" />
      </button>
      <Suspense>
        <AnimatePresence>{picking && <IconPicker value={icon} onPick={setIcon} onClose={() => setPicking(false)} />}</AnimatePresence>
      </Suspense>

      <Section title="주기">
        <Segmented label="주기" options={FREQUENCIES} value={frequency} onChange={setFrequency} />
      </Section>

      {frequency === 'weekdays' && (
        <Section title="요일">
          <div className="flex gap-1.5">
            {WEEKDAY_KO.map((w, i) => {
              const on = weekdays.includes(i);
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWeekdays(on ? weekdays.filter((x) => x !== i) : [...weekdays, i])}
                  // 그룹 칩과 같은 회색 원, 고르면 베리
                  className={cn(
                    'h-11 flex-1 rounded-full text-base font-semibold active:opacity-70',
                    on ? 'bg-accent text-white' : 'bg-default',
                  )}
                  role="checkbox"
                  aria-checked={on}
                  aria-label={`${w}요일`}
                >
                  {w}
                </button>
              );
            })}
          </div>
        </Section>
      )}

      {frequency === 'weekly' && (
        <Section title="주당 횟수">
          <Segmented label="주당 횟수" options={TIMES} value={String(weeklyTarget)} onChange={(n) => setWeeklyTarget(Number(n))} />
        </Section>
      )}

      {frequency === 'monthly' && (
        <Section title="월 횟수">
          <PeriodNav
            label={`${monthlyTarget}회`}
            onPrev={() => setMonthlyTarget(Math.max(1, monthlyTarget - 1))}
            onNext={() => setMonthlyTarget(Math.min(MAX_MONTHLY, monthlyTarget + 1))}
            prevLabel="한 번 줄이기"
            nextLabel="한 번 늘리기"
          />
        </Section>
      )}

      <DateCard label="시작일" value={startDate} onChange={setStartDate} />

      {habit && (
        <div className="flex flex-col gap-2">
          <ActionButton label={habit.archived_on ? '보관 해제' : '보관'} tone="plain" icon="archive" onClick={toggleArchive} />
          <ActionButton label="습관 삭제" tone="danger" icon="trash" onClick={remove} />
        </div>
      )}
    </FormScreen>
  );
}
