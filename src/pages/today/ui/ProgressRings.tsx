import DONE_BERRY from '../../../../assets/lottie/done-berry.json';
import { Lottie, RollingNumber } from '@/shared/ui';

const SIZE = 128;
const CENTER = SIZE / 2;
const STROKE = 13;
const R_OUT = 56; // 습관
const R_IN = 38; // 할 일
// 모두 끝냈을 때 가운데 베리. 안쪽 링 빈 원(지름 2 × (38 − 13/2) = 63) 안에 들어가는 크기
const DONE_SIZE = 58;

/** 링 하나. 옅은 트랙 위에 비율만큼 600ms 동안 찬다. 0이면 둥근 선끝이 점으로 남지 않게 흐려진다 */
function Ring({ r, ratio, track, color }: { r: number; ratio: number; track: string; color: string }) {
  const circle = { cx: CENTER, cy: CENTER, r, fill: 'none', stroke: 'currentColor', strokeWidth: STROKE };
  return (
    <>
      <circle {...circle} className={track} />
      <circle
        {...circle}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray="1 1"
        className={`${color} transition-[stroke-dashoffset,opacity] duration-[600ms] ease-standard`}
        style={{ strokeDashoffset: 1 - ratio, opacity: ratio > 0 ? 1 : 0 }}
      />
    </>
  );
}

/**
 * 오늘 진행률 이중 링(128). 바깥은 습관(베리), 안쪽은 오늘 할 일(잎 초록), 가운데는 합친 완료율.
 * allDone이면 가운데 숫자 대신 베리 Lottie가 반복한다
 */
export function ProgressRings({
  habitsDone,
  habitsTotal,
  tasksDone,
  tasksTotal,
  allDone,
}: {
  habitsDone: number;
  habitsTotal: number;
  tasksDone: number;
  tasksTotal: number;
  allDone: boolean;
}) {
  const total = habitsTotal + tasksTotal;
  const done = habitsDone + tasksDone;
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div
      className="relative size-32 shrink-0"
      role="progressbar"
      aria-label={`오늘 ${total}개 중 ${done}개 완료. 습관 ${habitsTotal}개 중 ${habitsDone}개, 할 일 ${tasksTotal}개 중 ${tasksDone}개`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
    >
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="-rotate-90" aria-hidden>
        <Ring r={R_OUT} ratio={habitsTotal ? habitsDone / habitsTotal : 0} track="text-accent-soft" color="text-accent" />
        <Ring r={R_IN} ratio={tasksTotal ? tasksDone / tasksTotal : 0} track="text-success-soft" color="text-success" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {allDone ? (
          <Lottie data={DONE_BERRY} size={DONE_SIZE} loop />
        ) : (
          // 개수는 옆 범례가 보여 주므로 가운데는 퍼센트만. 바뀌면 숫자가 굴러간다
          <div className="flex items-baseline">
            <RollingNumber value={pct} className="text-2xl font-bold" />
            <span className="text-sm font-semibold">%</span>
          </div>
        )}
      </div>
    </div>
  );
}
