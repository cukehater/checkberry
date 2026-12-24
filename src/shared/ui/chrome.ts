import { useEffect, useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { makeMutable, withTiming } from 'react-native-reanimated';
import { EASE, useTabHeaderHeight } from './components';
import { duration } from './motion';

/**
 * 떠 있는 헤더와 탭 바가 숨은 정도(0 보임 ~ 1 숨음). 헤더는 위로, 탭 바는 아래로 이 값만큼 빠진다.
 * 스크롤 화면은 pages에, 헤더와 탭 바는 app 레이아웃에 있어서 모듈 값으로 잇는다
 */
export const chromeHidden = makeMutable(0);
let current = 0;
const animateTo = (v: 0 | 1) => {
  current = v;
  chromeHidden.set(withTiming(v, { duration: duration.collapse, easing: EASE }));
};
export const showChrome = () => animateTo(0);

// 스크롤이 이만큼 멈추면 어중간하게 걸친 헤더·탭 바를 가까운 쪽으로 붙인다
const REST_MS = 120;

/** 탭 화면 스크롤에 펼쳐 넣는다. 내린 거리만큼 헤더와 탭 바가 손가락을 따라 빠지고, 올리면 그만큼 바로 돌아온다 */
export function useChromeScroll() {
  const range = useTabHeaderHeight();
  const last = useRef(0);
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  // 스크롤 화면이 사라지면(캘린더 날짜 패널 닫힘) 되돌릴 스크롤이 없으니 다시 보인다
  useEffect(
    () => () => {
      clearTimeout(rest.current);
      showChrome();
    },
    [],
  );
  return {
    scrollEventThrottle: 16,
    onScroll: ({ nativeEvent: e }: NativeSyntheticEvent<NativeScrollEvent>) => {
      // 시트가 떠 있는 동안 웹은 뒤 화면을 숨겨 높이가 0이다
      if (!e.layoutMeasurement.height) return;
      // 끝에서 튕기는 구간은 자른다. 아래 끝에서 되돌아오는 움직임을 올린 것으로 읽지 않게
      const y = Math.min(Math.max(e.contentOffset.y, 0), Math.max(0, e.contentSize.height - e.layoutMeasurement.height));
      const dy = y - last.current;
      last.current = y;
      if (!dy) return;
      // 맨 위 근처에서는 스크롤한 만큼만 숨긴다. 헤더 자리로 비워 둔 빈칸이 드러나지 않게
      current = Math.min(Math.max(current + dy / range, 0), 1, y / range);
      chromeHidden.set(current);
      clearTimeout(rest.current);
      rest.current = setTimeout(() => animateTo(current > 0.5 && y >= range ? 1 : 0), REST_MS);
    },
  };
}
