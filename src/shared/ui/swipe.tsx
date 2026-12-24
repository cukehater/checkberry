import { motion, useMotionValue } from 'motion/react';
import { useRef, useState } from 'react';
import { cn } from '../lib/utils';
import { Icon, type IconName } from './components';
import { usePan } from './gestures';
import { duration, easing, glide, haptic } from './motion';

// 행 너비의 이만큼 끌면 실행된다(넓은 화면에서도 엄지 한 번이면 되게 최대 120px)
const RATIO = 0.3;
const MAX_THRESHOLD = 120;

const TONE = { task: 'bg-task text-task-foreground', danger: 'bg-danger text-white' };

type Action = { icon: IconName; tone: keyof typeof TONE; onAction: () => void };

/**
 * 끌어서 실행하는 행. 오른쪽으로 끌면 right, 왼쪽으로 끌면 left 동작. 끄는 동안 뒤에서 동작 색 면과 아이콘이 드러나고,
 * 기준선을 넘는 순간 햅틱과 함께 아이콘이 커진다. 놓으면 제자리로 돌아오며 동작을 실행한다.
 * 세로 스크롤이 먼저 움직이면 포기한다. 동작이 하나도 없으면(순서 변경 모드) 끌리지 않는다
 */
export function SwipeRow({
  children,
  right,
  left,
  className,
}: {
  children: React.ReactNode;
  right?: Action;
  left?: Action;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  // 끌리는 쪽(1 오른쪽, -1 왼쪽)과 기준선을 넘었는지
  const [side, setSide] = useState(0);
  const [armed, setArmed] = useState(false);
  const action = side > 0 ? right : side < 0 ? left : undefined;
  const over = (d: number) => !!(d > 0 ? right : left) && Math.abs(d) >= Math.min((box.current?.offsetWidth ?? 0) * RATIO, MAX_THRESHOLD);

  const pan = usePan({
    axis: 'x',
    enabled: !!(right || left),
    onMove: (d) => {
      // 동작이 없는 쪽으로는 고무줄처럼 조금만 끌린다
      x.set((d > 0 ? right : left) ? d : d * 0.15);
      setSide(Math.sign(d));
      if (over(d) === armed) return;
      setArmed(!armed);
      if (armed) haptic.select();
      else haptic.medium();
    },
    onEnd: (d, _, canceled) => {
      setArmed(false);
      glide(x, 0, { duration: duration.panel, ease: easing.standard, onComplete: () => setSide(0) });
      if (!canceled && over(d)) (d > 0 ? right : left)?.onAction();
    },
  });

  return (
    <div ref={box} className={cn('relative overflow-hidden', className)}>
      {action && (
        <div className={cn('absolute inset-0 flex items-center px-6', side < 0 && 'justify-end', TONE[action.tone])} aria-hidden>
          <Icon name={action.icon} size={20} className={cn('transition-transform duration-[140ms]', armed ? 'scale-120' : 'scale-90')} />
        </div>
      )}
      {/* 앞면은 끄는 동안만 카드 색으로 뒤의 동작 면을 가린다 */}
      <motion.div {...pan} style={{ ...pan.style, x }} className={cn('relative', side !== 0 && 'bg-card')}>
        {children}
      </motion.div>
    </div>
  );
}
