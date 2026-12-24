import STREAK_1 from '../../../../assets/lottie/streak-1-ice.json';
import STREAK_2 from '../../../../assets/lottie/streak-2-drop.json';
import STREAK_3 from '../../../../assets/lottie/streak-3-ember.json';
import STREAK_4 from '../../../../assets/lottie/streak-4-flame.json';
import STREAK_5 from '../../../../assets/lottie/streak-5-blaze.json';
import { cn } from '@/shared/lib';
import { Lottie, RollingNumber } from '@/shared/ui';
import { STAGE_NAME, type StreakStage, streakStage, type StreakUnit } from '../model/stage';

// 단계 그림(Lottie 128 캔버스, 2초 반복). 얼음 → 물방울 → 불씨 → 불꽃 → 활활
const STAGE_LOTTIE: Record<StreakStage, object> = { 1: STREAK_1, 2: STREAK_2, 3: STREAK_3, 4: STREAK_4, 5: STREAK_5 };

// 단계 알약 바탕과 글자. 얼음 frost, 물방울 회색, 불씨 호박(ember), 불꽃 베리 soft, 활활 베리 채움. 벽돌(지연)은 쓰지 않는다
const STAGE_PILL: Record<StreakStage, string> = {
  1: 'bg-frost-soft text-frost-ink',
  2: 'bg-default text-foreground',
  3: 'bg-warning-soft text-warning-ink',
  4: 'bg-accent-soft text-accent-ink',
  5: 'bg-accent text-white',
};

/**
 * 단계 그림. 목록에서는 첫 프레임에 멈춰 두고 playKey가 바뀐 순간(체크)에만 한 번 재생한다. loop면 계속 돈다(습관 편집 단계 카드)
 */
export function StreakArt({ count, unit, ...props }: { count: number; unit: StreakUnit; size: number; playKey?: number; loop?: boolean }) {
  return <Lottie data={STAGE_LOTTIE[streakStage(count, unit)]} {...props} />;
}

/** 연속 기록 축하 토스트의 왼쪽 칩. 단계 알약 색 원 안에서 같은 단계 그림이 한 번 재생된다 */
export function StreakToastIcon({ count, unit }: { count: number; unit: StreakUnit }) {
  return (
    <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full', STAGE_PILL[streakStage(count, unit)])}>
      <StreakArt count={count} unit={unit} size={28} playKey={1} />
    </span>
  );
}

/**
 * 연속 기록 메달 배지. 알약(24px, 숫자 14 Bold + 단위 12 SemiBold) 왼쪽 끝에 메달 원(32)이 16px 밖, 4px 위로 겹친다.
 * 메달 원 바탕은 배지가 놓인 면 색(습관 타일 위면 tile, 흰 카드 위면 card)이라 그림이 면에서 떠 보인다. 0이면 그리지 않는다
 */
export function StreakBadge({
  count,
  unit,
  surface = 'tile',
  playKey,
}: {
  count: number;
  unit: StreakUnit;
  surface?: 'tile' | 'card';
  /** 바뀐 순간 메달 그림을 한 번 재생한다(체크한 순간) */
  playKey?: number;
}) {
  if (count <= 0) return null;
  const stage = streakStage(count, unit);
  return (
    <span
      className={cn('relative ml-4 flex h-6 shrink-0 items-center rounded-full pr-2 pl-5', STAGE_PILL[stage])}
      role="img"
      aria-label={`연속 ${count}${unit}, ${STAGE_NAME[stage]} 단계`}
    >
      <span
        className={cn(
          'absolute -top-1 -left-4 flex size-8 items-center justify-center rounded-full',
          surface === 'tile' ? 'bg-surface-secondary' : 'bg-card',
        )}
      >
        <StreakArt count={count} unit={unit} size={28} playKey={playKey} />
      </span>
      <RollingNumber value={count} className="text-sm font-bold" />
      {/* 숫자는 tabular-nums라 '1'도 넓게 잡혀서 단위를 바로 붙인다 */}
      <span className="text-xs font-semibold">{unit}</span>
    </span>
  );
}
