import { motionValue } from 'motion/react';
import { type RefObject, type UIEvent, useEffect, useRef } from 'react';
import { cn } from '../lib/utils';
import { duration, easing, glide } from './motion';

/**
 * 떠 있는 헤더와 탭 바가 숨은 정도(0 보임 ~ 1 숨음). 헤더는 위로, 탭 바는 아래로 이 값만큼 빠진다.
 * 스크롤 화면은 pages에, 헤더와 탭 바는 app에 있어서 모듈 값으로 잇는다
 */
export const chromeHidden = motionValue(0);
let current = 0;
const animateTo = (v: 0 | 1) => {
  current = v;
  glide(chromeHidden, v, { duration: duration.collapse, ease: easing.standard });
};
export const showChrome = () => animateTo(0);

// 스크롤이 이만큼 멈추면 어중간하게 걸친 헤더·탭 바를 가까운 쪽으로 붙인다
const REST_MS = 120;

/** 떠 있는 헤더(app/TabHeader) 높이(px) */
const headerHeight = () => document.getElementById('tab-header')!.offsetHeight;

/** 탭 화면 스크롤의 onScroll. 내린 거리만큼 헤더와 탭 바가 손가락을 따라 빠지고, 올리면 그만큼 바로 돌아온다 */
export function useChromeScroll() {
  const last = useRef(0);
  const range = useRef(0);
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  // 스크롤 화면이 사라지면(캘린더 날짜 패널 닫힘) 되돌릴 스크롤이 없으니 다시 보인다
  useEffect(
    () => () => {
      clearTimeout(rest.current);
      showChrome();
    },
    [],
  );
  return (e: UIEvent<HTMLElement>) => {
    const el = e.currentTarget;
    if (e.target !== el) return;
    range.current ||= headerHeight();
    // 끝에서 튕기는 구간은 자른다. 아래 끝에서 되돌아오는 움직임을 올린 것으로 읽지 않게
    const end = Math.max(0, el.scrollHeight - el.clientHeight);
    const y = Math.min(Math.max(el.scrollTop, 0), end);
    const dy = y - last.current;
    last.current = y;
    if (!dy) return;
    // 맨 위 근처에서는 스크롤한 만큼만 숨긴다. 헤더 자리로 비워 둔 빈칸이 드러나지 않게
    current = Math.min(Math.max(current + dy / range.current, 0), 1, y / range.current);
    chromeHidden.jump(current);
    clearTimeout(rest.current);
    // 맨 끝에서는 늘 숨긴다. 아래 여백이 탭 바보다 낮아 마지막 행이 가린다
    const hide = y >= end - 1 || (current > 0.5 && y >= range.current);
    rest.current = setTimeout(() => animateTo(hide ? 1 : 0), REST_MS);
  };
}

// 지금 보고 있는 탭을 다시 누름
const repress = new Set<(path: string) => void>();
export const emitTabRepress = (path: string) => repress.forEach((l) => l(path));

/** 이 탭을 보고 있을 때 탭 바에서 다시 누르면 부른다 */
export function useTabRepress(path: string, onRepress: () => void) {
  useEffect(() => {
    const listener = (p: string) => p === path && onRepress();
    repress.add(listener);
    return () => void repress.delete(listener);
  }, [path, onRepress]);
}

/** 탭 화면의 세로 스크롤. 떠 있는 헤더와 탭 바 자리를 비우고, 탭을 다시 누르면 맨 위로 간다 */
export function TabScroll({
  path,
  ref,
  className,
  children,
}: {
  path: string;
  ref: RefObject<HTMLDivElement | null>;
  className?: string;
  children: React.ReactNode;
}) {
  const onScroll = useChromeScroll();
  useEffect(() => {
    const top = (p: string) => p === path && ref.current?.scrollTo({ top: 0, behavior: 'smooth' });
    repress.add(top);
    return () => void repress.delete(top);
  }, [path, ref]);
  return (
    <div
      ref={ref}
      onScroll={onScroll}
      className={cn(
        'h-full scroll-pb-[calc(var(--keyboard)+16px)] overflow-y-auto px-4 pt-(--tab-content-top) pb-[max(var(--tab-bar-inset),calc(var(--keyboard)+16px))]',
        className,
      )}
    >
      {children}
    </div>
  );
}
