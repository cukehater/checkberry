import { useEffect, useRef, useState } from 'react';
import { cn } from '@/shared/lib';
import { CelebrationBurst, haptic, play, popFrames, RollingNumber } from '@/shared/ui';
import { ProgressRings } from './ProgressRings';

/** 베리 파편이 퍼지는 판 크기. 카드 위아래 밖까지 나간다 */
const BURST = 240;

/** 범례 한 줄: 점 + 이름 + 굴러가는 n/m, 아래에 링과 같은 색의 6px 막대 */
function LegendRow({ color, track, label, done, total }: { color: string; track: string; label: string; done: number; total: number }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className={cn('size-2 rounded-full', color)} />
        <span className="flex-1 text-sm font-medium text-muted">{label}</span>
        <span className="flex items-end text-base tabular-nums">
          <RollingNumber value={done} className="font-bold" />
          <span className="font-medium text-muted">/{total}</span>
        </span>
      </div>
      <div className={cn('h-1.5 overflow-hidden rounded-full', track)}>
        <div
          className={cn('h-full rounded-full transition-[width] duration-[600ms] ease-standard', color)}
          style={{ width: `${total ? (done / total) * 100 : 0}%` }}
        />
      </div>
    </div>
  );
}

/**
 * 오늘 화면 맨 위 카드: 진행을 말하는 제목(18 SemiBold) + 이중 링(128) + 범례.
 * 모두 끝내면 링 가운데가 베리 Lottie로 바뀐다. 이 화면에서 마지막 하나를 직접 끝낸 순간에만 카드가 튀며 베리가 퍼진다
 */
export function TodayProgressCard({
  title,
  habitsDone,
  habitsTotal,
  tasksDone,
  tasksTotal,
  allDone,
  finishing,
}: {
  title: string;
  habitsDone: number;
  habitsTotal: number;
  tasksDone: number;
  tasksTotal: number;
  allDone: boolean;
  finishing: boolean;
}) {
  const card = useRef<HTMLDivElement>(null);
  // 완료로 바뀐 순간을 렌더 중에 잡는다(이 화면에서 직접 끝냈을 때만 축하 회차를 올린다)
  const [prevDone, setPrevDone] = useState(allDone);
  const [burst, setBurst] = useState(0);
  if (allDone !== prevDone) {
    setPrevDone(allDone);
    if (allDone && finishing) setBurst(burst + 1);
  }
  useEffect(() => {
    if (!burst) return;
    haptic.allDone();
    play(card.current, popFrames(0.96, 1.02), 420);
  }, [burst]);

  return (
    // 파편이 카드 밖 위·아래 카드 위로 보이게 z-10
    <div ref={card} className="relative z-10">
      <div className="rounded-3xl bg-card px-4 pb-4 shadow-card">
        {/* 다른 카드의 ListHeader와 같은 52px 줄 */}
        <h2 className="truncate py-3.5 text-lg font-semibold">{title}</h2>
        <div className="flex items-center gap-5">
          <ProgressRings
            habitsDone={habitsDone}
            habitsTotal={habitsTotal}
            tasksDone={tasksDone}
            tasksTotal={tasksTotal}
            allDone={allDone}
          />
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <LegendRow color="bg-accent" track="bg-accent-soft" label="습관" done={habitsDone} total={habitsTotal} />
            <LegendRow color="bg-success" track="bg-success-soft" label="할 일" done={tasksDone} total={tasksTotal} />
          </div>
        </div>
      </div>
      {burst > 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <CelebrationBurst key={burst} size={BURST} />
        </div>
      )}
    </div>
  );
}
