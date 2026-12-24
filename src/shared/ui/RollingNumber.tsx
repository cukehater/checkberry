import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/utils';
import { duration, easing } from './motion';

/**
 * 굴러가는 숫자. 값이 바뀌면 이전 값이 위로 빠지고 새 값이 아래에서 올라온다(220ms). 처음 그릴 때와 동작 줄이기면 바로 바뀐다.
 * 폭은 보이지 않는 현재 값이 잡고, 바뀌는 두 숫자는 그 위에 겹쳐 그린다. 나란히 두면 바뀌는 동안 두 숫자 폭만큼 늘어나
 * 감싼 알약(연속 기록 배지 등)이 순간 커진다
 */
export function RollingNumber({ value, className }: { value: number | string; className?: string }) {
  return (
    <span className={cn('relative block overflow-hidden tabular-nums', className)}>
      <span className="opacity-0">{value}</span>
      <AnimatePresence initial={false}>
        <motion.span
          key={value}
          aria-hidden
          className="absolute inset-0"
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '-100%', opacity: 0 }}
          transition={{ duration: duration.collapse, ease: easing.standard }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
