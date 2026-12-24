import { AnimatePresence, motion } from 'motion/react';
import { useSyncExternalStore } from 'react';
import { Icon, type IconName } from './components';
import { duration, easing } from './motion';

// E-02: 삭제 후 5초 동안 실행취소. 화면 전환(시트 닫힘)을 넘어 보여야 해서 루트에 한 번만 둔다
type Undo = { id: number; message: string; undo: () => void; icon: IconName };
let current: Undo | null = null;
let seq = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
const set = (u: Undo | null) => {
  current = u;
  listeners.forEach((l) => l());
};

/** icon은 왼쪽 베리 칩의 글리프. 삭제는 휴지통(기본), 반복 미루기는 repeat */
export function showUndo(message: string, undo: () => void, icon: IconName = 'trash') {
  clearTimeout(timer);
  set({ id: ++seq, message, undo, icon });
  timer = setTimeout(() => set(null), 5000);
}

/** 떠 있는 탭 바 위 14px. 키보드가 올라오면 키보드 8px 위로 따라 올라간다. 토스트처럼 면과 글자색을 뒤집는다 */
export function UndoBar() {
  const u = useSyncExternalStore(subscribe, () => current);
  return (
    <div
      className="pointer-events-none absolute inset-x-4 bottom-[max(calc(var(--tab-bar-bottom)+76px),calc(var(--keyboard)+8px))] z-40 grid"
      role="status"
    >
      <AnimatePresence>
        {u && (
          <motion.div
            key={u.id}
            className="pointer-events-auto col-start-1 row-start-1 flex min-w-0 items-center gap-3 rounded-3xl bg-foreground p-3 text-background shadow-overlay"
            initial={{ y: 25, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.16 } }}
            transition={{ duration: duration.panel, ease: easing.standard }}
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
              <Icon name={u.icon} size={16} />
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-medium">{u.message}</span>
            <button
              type="button"
              className="hit-4 h-9 shrink-0 rounded-full bg-background/15 px-4 text-sm font-semibold active:opacity-70"
              onClick={() => {
                u.undo();
                set(null);
              }}
            >
              실행취소
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
