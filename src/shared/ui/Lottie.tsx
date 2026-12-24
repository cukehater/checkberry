import type { AnimationItem } from 'lottie-web';
import { useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

const loadPlayer = () => import('lottie-web/build/player/lottie_light');

/**
 * Lottie 그림. loop면 계속 돌고, 아니면 첫 프레임에 멈춰 있다가 playKey가 바뀐 순간에만 한 번 재생한다.
 * 동작 줄이기면 늘 첫 프레임
 */
export function Lottie({ data, size, loop = false, playKey = 0 }: { data: object; size: number; loop?: boolean; playKey?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [anim, setAnim] = useState<AnimationItem | null>(null);
  useEffect(() => {
    let alive = true;
    let item: AnimationItem | undefined;
    loadPlayer().then(({ default: lottie }) => {
      if (!alive || !box.current) return;
      // 플레이어가 받은 데이터를 고쳐 쓰므로 사본을 준다
      item = lottie.loadAnimation({ container: box.current, renderer: 'svg', loop, autoplay: false, animationData: structuredClone(data) });
      setAnim(item);
    });
    return () => {
      alive = false;
      setAnim(null);
      item?.destroy();
    };
  }, [data, loop]);
  useEffect(() => {
    if (reduce || (!loop && !playKey)) anim?.goToAndStop(0, true);
    else anim?.goToAndPlay(0, true);
  }, [anim, playKey, loop, reduce]);
  return <div ref={box} className="shrink-0" style={{ width: size, height: size }} aria-hidden />;
}
