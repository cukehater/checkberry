import { AnimatePresence, motion, useMotionValue } from 'motion/react';
import { useSyncExternalStore } from 'react';
import { cn } from '../lib/utils';
import { Icon, type IconName } from './components';
import { usePan } from './gestures';
import { duration, easing, glide, spring } from './motion';

// 짧은 안내(저장 오류, 완료 알림). 화면 위쪽에서 내려와 2.4초 뒤 사라진다. 위로 밀면 바로 닫힌다.
// 면은 글자색, 글자는 바탕색으로 뒤집어(다크는 밝은 면) 흰 카드 목록 위에서도 바로 보이게 한다
type Tone = 'error' | 'success' | 'info';
// leading: 왼쪽 칩 대신 그릴 요소(연속 기록 불꽃처럼 shared가 모르는 그림). 32px 칸에 맞춰 넘긴다
type ToastInput = { message: string; tone: Tone; icon?: IconName; leading?: React.ReactNode };
type Toast = ToastInput & { id: number };

const SHOW_MS = 2400;
// 시트 머리 아래(안전 영역 + 68px)에서도 화면 밖에서 시작하는 거리
const HIDDEN_Y = -200;
// 왼쪽 아이콘 칩과 글리프 기본값. error 벽돌, success 잎, info 베리
const CHIP = {
  error: { color: 'bg-danger-soft text-danger-ink', icon: 'alert' },
  success: { color: 'bg-success-soft text-success-ink', icon: 'check' },
  info: { color: 'bg-accent-soft text-accent-ink', icon: 'sparkles' },
} as const;

let current: Toast | null = null;
let seq = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
const set = (t: Toast | null) => {
  current = t;
  listeners.forEach((l) => l());
};
const hide = (id: number) => current?.id === id && set(null);

/** 토스트를 띄운다. 이미 떠 있으면 새 것으로 바꾼다 */
export function showToast(t: ToastInput) {
  clearTimeout(timer);
  const id = ++seq;
  set({ ...t, id });
  timer = setTimeout(() => hide(id), SHOW_MS);
}

function ToastCard({ toast }: { toast: Toast }) {
  const y = useMotionValue(0);
  // 위로만 끌리고(아래로는 고무줄), 30px 넘게 올리거나 빠르게 튕기면 닫힌다
  const pan = usePan({
    axis: 'y',
    slop: 4,
    onMove: (d) => y.set(d < 0 ? d : d * 0.2),
    onEnd: (d, v) => {
      if (d < -30 || v < -500) glide(y, HIDDEN_Y, { duration: duration.press, ease: easing.exit, onComplete: () => hide(toast.id) });
      else glide(y, 0, spring);
    },
  });
  const chip = CHIP[toast.tone];
  return (
    <motion.div {...pan} style={{ ...pan.style, y }} className="pointer-events-auto max-w-full">
      <div className="flex items-center gap-3 rounded-full bg-foreground py-2 pr-5 pl-2 text-background shadow-overlay">
        {toast.leading ?? (
          <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full', chip.color)}>
            <Icon name={toast.icon ?? chip.icon} size={16} />
          </span>
        )}
        <span className="truncate text-sm font-medium">{toast.message}</span>
      </div>
    </motion.div>
  );
}

/** 루트에 하나만 둔다. 안전 영역 아래 8px, 입력 시트(FormScreen)가 떠 있으면 취소·저장을 가리지 않게 시트 머리(60px) 아래 8px */
export function ToastHost() {
  const toast = useSyncExternalStore(subscribe, () => current);
  return (
    <div
      className="pointer-events-none absolute inset-x-4 top-[calc(var(--safe-top)+8px)] z-50 grid justify-items-center [:has([data-sheet])>&]:top-[calc(var(--safe-top)+68px)]"
      role="status"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className="col-start-1 row-start-1 flex max-w-full"
            initial={{ y: HIDDEN_Y }}
            animate={{ y: 0, transition: spring }}
            exit={{ opacity: 0, transition: { duration: 0.16 } }}
          >
            <ToastCard toast={toast} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
