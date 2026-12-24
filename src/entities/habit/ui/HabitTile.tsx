import { useRef, useState } from 'react';
import { cn } from '@/shared/lib';
import { CheckGlyph, haptic, play, popFrames, useLongPress } from '@/shared/ui';
import type { StreakUnit } from '../model/stage';
import type { HabitDayState } from '../model/today';
import { HabitIcon } from './HabitIcon';
import { StreakBadge } from './StreakBadge';

const SHARDS = 6;

/** 체크한 원 둘레로 베리 파편 6개가 짧게 퍼진다 */
function Shards() {
  return (
    <span className="pointer-events-none absolute inset-0 motion-reduce:hidden">
      {Array.from({ length: SHARDS }, (_, i) => {
        const angle = (i / SHARDS) * Math.PI * 2 - Math.PI / 2;
        return (
          <span
            key={i}
            className="absolute top-1/2 left-1/2 -m-0.75 size-1.5 animate-shard rounded-full bg-accent"
            style={
              {
                '--dx': `${Math.cos(angle) * 28}px`,
                '--dy': `${Math.sin(angle) * 28}px`,
                '--from': 0.5,
                '--scale-from': 1,
                '--scale-to': 0.5,
              } as React.CSSProperties
            }
          />
        );
      })}
    </span>
  );
}

/**
 * 오늘 화면 습관 타일. 한 줄에 하나씩 전체 폭(60px, 모서리 16). [원 36][이름 / 캡션][연속 메달 배지].
 * todo: 베리 soft 원 + 아이콘 / done: 베리 원이 튀며 차고 흰 체크가 그려진다 /
 * goalDone: 주·월 N회 목표를 이번 주·달에 채운 날(오늘 분모에서 빠짐). 베리 soft 원 + 1.5px 베리 테두리 + 베리 ink 체크
 */
export function HabitTile({
  name,
  iconKey,
  state,
  caption,
  streak,
  accessory,
  onToggle,
  onLongPress,
}: {
  name: string;
  iconKey: string;
  state: HabitDayState;
  /** 이름 아래 14px 글자. 주·월 N회 습관의 '이번 주 2/3' */
  caption?: string;
  /** 연속 기록 메달 배지. 0이면 그리지 않는다 */
  streak?: { count: number; unit: StreakUnit };
  /** 배지 자리에 대신 둘 요소(습관 추가 시트 미리보기의 안내 글자, 순서 변경 모드의 화살표) */
  accessory?: React.ReactNode;
  /** 없으면 누를 수 없는 면으로 그린다(미리보기, 순서 변경 모드) */
  onToggle?: () => void;
  /** 길게 누르면(편집) */
  onLongPress?: () => void;
}) {
  const done = state === 'done';
  const circle = useRef<HTMLSpanElement>(null);
  const meta = useRef<HTMLSpanElement>(null);
  const longPress = useLongPress(onLongPress);
  // 체크할 때마다 새 key로 파편을 다시 그린다
  const [burst, setBurst] = useState(0);
  const toggle = () => {
    if (done) haptic.light();
    else {
      haptic.medium();
      setBurst(burst + 1);
      play(circle.current, popFrames(0.8, 1.12), 420);
      play(meta.current, popFrames(1, 1.2), 420);
    }
    onToggle?.();
  };

  const body = (
    <>
      <span className="relative shrink-0">
        <span
          ref={circle}
          className={cn(
            'flex size-9 items-center justify-center rounded-full bg-accent-soft text-accent-ink transition-colors duration-200',
            state === 'goalDone' && 'border-[1.5px] border-accent',
            done && 'bg-accent text-white',
          )}
        >
          {state === 'todo' ? <HabitIcon iconKey={iconKey} size={18} /> : <CheckGlyph size={18} />}
        </span>
        {burst > 0 && <Shards key={burst} />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-base font-medium">{name}</span>
        {caption && <span className="text-sm text-muted">{caption}</span>}
      </span>
      {accessory ??
        (streak && (
          <span ref={meta}>
            <StreakBadge count={streak.count} unit={streak.unit} playKey={burst} />
          </span>
        ))}
    </>
  );
  const className = 'flex min-h-15 w-full items-center gap-3 rounded-2xl bg-surface-secondary px-3 py-2 text-left';
  if (!onToggle) return <div className={className}>{body}</div>;
  return (
    <button
      type="button"
      onClick={toggle}
      {...longPress}
      className={cn(className, 'transition-transform duration-[140ms] ease-standard active:scale-96')}
      role="checkbox"
      aria-checked={state !== 'todo'}
      aria-label={`${name}, 오늘 ${done ? '완료' : state === 'goalDone' ? '목표 달성' : '미완료'}${streak?.count ? `, ${streak.count}${streak.unit} 연속` : ''}${caption ? `, ${caption}` : ''}`}
    >
      {body}
    </button>
  );
}
