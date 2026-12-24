import { appScale } from '../lib/scale';
import { type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, useEffect, useRef } from 'react';

// 끌기가 잡힌 뒤에는 브라우저가 스크롤을 시작해 끌기를 취소(pointercancel)하지 않게 막는다.
// iOS는 손가락이 닿은 뒤에 붙인 리스너의 preventDefault를 무시해서 처음부터 달아 둔다
let dragging = false;
if (typeof document !== 'undefined') {
  document.addEventListener('touchmove', (e) => dragging && e.cancelable && e.preventDefault(), { passive: false });
}

/**
 * 손을 뗄 때 오는 click 한 번을 막는다(다음 누름이 시작되면 그만둔다). 끌거나 길게 누른 뒤 그 자리의 버튼까지 눌리지 않게 한다.
 * iOS는 click을 처음 누른 자리에 보내므로 끈 요소가 아니라 문서 전체에서 막는다
 */
function swallowClick() {
  const stop = () => {
    document.removeEventListener('click', block, true);
    document.removeEventListener('pointerdown', stop, true);
  };
  const block = (e: MouseEvent) => {
    // 햅틱이 숨긴 스위치를 누르는 click(detail 0)은 그냥 둔다
    if (e.detail === 0) return;
    stop();
    e.stopPropagation();
    e.preventDefault();
  };
  document.addEventListener('click', block, true);
  document.addEventListener('pointerdown', stop, true);
}

type Pan = { id: number; scale: number; x: number; y: number; active: boolean; d: number; v: number; at: number };

/**
 * 한 방향 끌기. axis 쪽으로 slop을 넘게 움직이면 시작하고, 다른 쪽으로 먼저 움직이면 포기해 스크롤에 양보한다.
 * onEnd의 velocity는 px/s, canceled면 전화 등으로 끊긴 것이다. 돌려준 props를 요소에 펼쳐 넣는다
 */
export function usePan({
  axis,
  slop = 10,
  enabled = true,
  onMove,
  onEnd,
}: {
  axis: 'x' | 'y';
  slop?: number;
  enabled?: boolean;
  onMove: (distance: number) => void;
  onEnd: (distance: number, velocity: number, canceled: boolean) => void;
}) {
  const pan = useRef<Pan | null>(null);
  const end = (e: ReactPointerEvent) => {
    const p = pan.current;
    if (p?.id !== e.pointerId) return;
    pan.current = null;
    if (!p.active) return;
    dragging = false;
    // 멈췄다가 놓으면 튕긴 것이 아니다
    onEnd(p.d, e.timeStamp - p.at > 80 ? 0 : p.v, e.type === 'pointercancel');
  };
  if (!enabled) return {};
  return {
    style: { touchAction: axis === 'x' ? 'pan-y' : 'none' },
    onPointerDown: (e: ReactPointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      pan.current = { id: e.pointerId, scale: appScale(), x: e.clientX, y: e.clientY, active: false, d: 0, v: 0, at: e.timeStamp };
    },
    onPointerMove: (e: ReactPointerEvent) => {
      const p = pan.current;
      if (p?.id !== e.pointerId) return;
      const dx = (e.clientX - p.x) / p.scale;
      const dy = (e.clientY - p.y) / p.scale;
      const [main, cross] = axis === 'x' ? [dx, dy] : [dy, dx];
      if (!p.active) {
        if (Math.abs(cross) > slop && Math.abs(cross) > Math.abs(main)) {
          pan.current = null;
          return;
        }
        if (Math.abs(main) <= slop) return;
        p.active = true;
        dragging = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        swallowClick();
      }
      // 시작 기준만큼 뺀 거리라 끌기가 잡히는 순간 튀지 않는다
      const d = main - Math.sign(main) * slop;
      const ms = e.timeStamp - p.at;
      if (ms > 0) p.v = ((d - p.d) / ms) * 1000;
      p.d = d;
      p.at = e.timeStamp;
      onMove(d);
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
}

const LONG_PRESS_MS = 500;

/** 누르기와 길게 누르기. 길게 눌러 동작했으면 손을 뗄 때 누르기는 하지 않는다. 마우스는 오른쪽 버튼도 길게 누르기로 본다 */
export function useLongPress(onLongPress?: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const from = useRef({ x: 0, y: 0 });
  const cancel = () => clearTimeout(timer.current);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!onLongPress) return {};
  return {
    onPointerDown: (e: ReactPointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      from.current = { x: e.clientX, y: e.clientY };
      cancel();
      timer.current = setTimeout(() => {
        swallowClick();
        onLongPress();
      }, LONG_PRESS_MS);
    },
    onPointerMove: (e: ReactPointerEvent) => {
      if (Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) > 10) cancel();
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (e: ReactMouseEvent) => {
      e.preventDefault();
      // 터치의 contextmenu는 위 타이머와 겹친다
      if ((e.nativeEvent as PointerEvent).pointerType === 'mouse') onLongPress();
    },
  };
}
