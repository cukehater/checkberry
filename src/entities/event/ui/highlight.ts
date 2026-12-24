import { useSyncExternalStore } from 'react';

// FR-01: 방금 저장한 할 일을 그 할 일이 보이는 탭에서 잠시 강조한다
const SHOW_MS = 2500;

let current: { path: string; id: string } | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
const set = (v: typeof current) => {
  current = v;
  listeners.forEach((l) => l());
};

/** path 탭에서 이 할 일을 강조한다 */
export function showHighlight(path: string, id: string) {
  clearTimeout(timer);
  set({ path, id });
  timer = setTimeout(() => set(null), SHOW_MS);
}

/** 이 탭에서 강조할 할 일 id */
export const useHighlight = (path: string) => useSyncExternalStore(subscribe, () => (current?.path === path ? current.id : undefined));
