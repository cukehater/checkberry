import { animate, type MotionValue, type ValueAnimationTransition } from 'motion/react';

/** 스크립트로 움직이는 곳의 시간(초, motion 라이브러리 단위). CSS 움직임은 클래스의 duration-*를 쓴다 */
export const duration = {
  press: 0.14, // 토스트 치우기
  color: 0.2, // 흐려졌다 나타남
  collapse: 0.22, // 숫자 굴리기, 헤더·탭 바 붙기
  panel: 0.25, // 시트, 캘린더 날짜 패널
  move: 0.3, // 순서가 바뀐 행의 자리 이동
} as const;

/** 곡선. global.css의 --ease-*와 같은 값 */
export const easing = {
  standard: [0.2, 0.8, 0.2, 1],
  exit: [0.4, 0, 1, 1],
} as const;

/** 살짝 넘쳤다가 붙는 움직임(토스트, 놓은 달력 되돌리기) */
export const spring = { type: 'spring', damping: 16, stiffness: 220 } as const;

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 요소를 한 번 움직인다(튀기, 흔들기). 끝나면 원래대로 돌아간다. 동작 줄이기면 아무것도 하지 않는다 */
export function play(el: Element | null, keyframes: Keyframe[], ms: number) {
  if (el && !reduced()) el.animate(keyframes, { duration: ms, easing: 'ease-out' });
}

/** motion 값을 움직인다. 동작 줄이기면 바로 그 값이 된다 */
export const glide = (value: MotionValue<number>, to: number, options: ValueAnimationTransition<number>) =>
  animate(value, to, reduced() ? { duration: 0, onComplete: options.onComplete } : options);

/** 눌렸다가 튀어 돌아온다 */
export const popFrames = (low: number, high: number): Keyframe[] => [
  { transform: 'scale(1)' },
  { transform: `scale(${low})`, offset: 0.18 },
  { transform: `scale(${high})`, offset: 0.48 },
  { transform: 'scale(0.98)', offset: 0.75 },
  { transform: 'scale(1)' },
];

/**
 * iOS Safari에는 navigator.vibrate가 없다. 스위치 모양 체크 상자를 누르면 기기가 진동하는 것을 이용해 숨긴 스위치를 누른다
 * (https://github.com/tijnjh/ios-haptics)
 */
function tapSwitch() {
  const label = document.createElement('label');
  label.ariaHidden = 'true';
  label.style.display = 'none';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.append(input);
  document.head.append(label);
  label.click();
  label.remove();
}

/** pattern은 안드로이드 진동(ms: 울림, 쉼, 울림 …), pulses는 iOS에서 120ms 간격으로 누르는 횟수 */
function buzz(pattern: number[], pulses = 1) {
  if ('vibrate' in navigator) {
    navigator.vibrate(pattern);
    return;
  }
  if (!matchMedia('(pointer: coarse)').matches) return;
  tapSwitch();
  for (let i = 1; i < pulses; i++) setTimeout(tapSwitch, i * 120);
}

/** 햅틱 */
export const haptic = {
  /** 고르기, 순서 한 칸 옮기기, 할 일 체크 */
  select: () => buzz([50]),
  /** 바로 추가, 체크 해제 */
  light: () => buzz([40]),
  /** 습관 체크, 스와이프 기준선, 길게 눌러 메뉴를 열 때 */
  medium: () => buzz([50]),
  /** 연속 기록 이정표 */
  success: () => buzz([40, 100, 40], 2),
  /** 삭제 확정, 입력 오류 흔들림 */
  warning: () => buzz([50, 100, 50], 2),
  /** 체크로 오늘 항목이 100%가 된 순간. 묵직한 탁 뒤 80ms에 성공 알림 */
  allDone: () => {
    buzz([60]);
    setTimeout(haptic.success, 80);
  },
};
