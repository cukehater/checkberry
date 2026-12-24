import * as Haptics from 'expo-haptics';
import { type AccessibilityActionEvent, Pressable, View } from 'react-native';
import { LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { cn } from '../lib/utils';
import { IconButton } from './components';
import { duration } from './motion';
import { Text } from './primitives';

// 스크롤 화면 안의 제스처에는 touchAction: 'pan-y'를 준다. 웹의 gesture-handler는 기본으로 touch-action: none을 걸어 그 위에서 시작한 세로 스크롤을 막는다.
// GestureDetector의 touchAction prop은 다시 그릴 때 지워져서(3.3.0) 제스처 설정에 적는다. 설정 타입에는 없지만 웹 구현이 읽는 값이다

// 웹 전용: 행은 pan-y라 세로 스크롤은 브라우저가 맡는다. 끌기가 잡힌 뒤에는 브라우저가 스크롤을 시작해 끌기를 취소(pointercancel)하지 않게 막는다.
// iOS는 손가락이 닿은 뒤에 붙인 리스너의 preventDefault를 무시해서 처음부터 달아 둔다
let dragging = false;
if (process.env.EXPO_OS === 'web') {
  document.addEventListener('touchmove', (e) => dragging && e.cancelable && e.preventDefault(), { passive: false });
  for (const end of ['touchend', 'touchcancel']) document.addEventListener(end, () => (dragging = false), true);
}

/**
 * 웹 전용: 끌기 제스처가 잡히면 부른다. 손을 뗄 때까지 브라우저 스크롤을 막고, 손을 뗄 때 오는 click 한 번을 막는다(다음 누름이 시작되면 그만둔다).
 * 웹의 gesture-handler는 안쪽 Pressable의 onPress를 취소하지 못해, 끌고 놓으면 행을 누른 것으로도 처리된다(편집 시트가 같이 열린다).
 * iOS는 click을 처음 누른 자리에 보내므로 끈 행이 아니라 문서 전체에서 막는다
 */
export function swallowClickAfterDrag() {
  if (process.env.EXPO_OS !== 'web') return;
  dragging = true;
  const stop = () => {
    document.removeEventListener('click', block, true);
    document.removeEventListener('pointerdown', stop, true);
  };
  const block = (e: MouseEvent) => {
    // expo-haptics 웹은 숨긴 label을 click()해서 진동을 낸다(detail 0). 손으로 누른 click만 막는다
    if (e.detail === 0) return;
    stop();
    e.stopPropagation();
    e.preventDefault();
  };
  document.addEventListener('click', block, true);
  document.addEventListener('pointerdown', stop, true);
}

/** 순서가 바뀐 행이 새 자리로 미끄러지는 전환(300ms). 행을 감싼 Animated.View의 layout에 준다 */
export const MOVE_LAYOUT = LinearTransition.duration(duration.move).reduceMotion(ReduceMotion.System);

export type A11yAction = { name: string; label: string; onAction: () => void };

/** VoiceOver로 한 칸씩 옮기기. 순서 변경 모드가 아니어도 쓸 수 있다. 옮길 수 있는 행(max까지)에만 위·아래 동작을 준다 */
export function sortActions(index: number, max: number, onReorder: (from: number, to: number) => void): A11yAction[] {
  if (index > max) return [];
  return [
    ...(index > 0 ? [{ name: 'up', label: '위로 옮기기', onAction: () => onReorder(index, index - 1) }] : []),
    ...(index < max ? [{ name: 'down', label: '아래로 옮기기', onAction: () => onReorder(index, index + 1) }] : []),
  ];
}

/** 동작 목록을 접근성 props로 */
export function a11yActionProps(actions: A11yAction[]) {
  return {
    accessibilityActions: actions.map((a) => ({ name: a.name, label: a.label })),
    onAccessibilityAction: (e: AccessibilityActionEvent) => actions.find((a) => a.name === e.nativeEvent.actionName)?.onAction(),
  };
}

/** 순서 변경 모드에서 행 오른쪽에 두는 위·아래 화살표. 한 번 누르면 한 칸 옮긴다. 더 갈 곳이 없는 쪽은 흐리게 두고 눌리지 않는다 */
export function MoveButtons({
  index,
  max,
  label,
  onReorder,
}: {
  index: number;
  /** 옮길 수 있는 마지막 인덱스(완료한 할 일처럼 뒤에 고정된 행 앞까지) */
  max: number;
  /** 읽기 라벨에 쓰는 항목 이름 */
  label: string;
  onReorder: (from: number, to: number) => void;
}) {
  const move = (to: number) => {
    void Haptics.selectionAsync();
    onReorder(index, to);
  };
  return (
    <View className="flex-row">
      <IconButton
        name="arrow-up"
        size={16}
        disabled={index === 0}
        className={cn(index === 0 && 'opacity-30')}
        onPress={() => move(index - 1)}
        accessibilityLabel={`${label} 위로 옮기기`}
      />
      <IconButton
        name="arrow-down"
        size={16}
        disabled={index >= max}
        className={cn(index >= max && 'opacity-30')}
        onPress={() => move(index + 1)}
        accessibilityLabel={`${label} 아래로 옮기기`}
      />
    </View>
  );
}

/** 큰 제목 오른쪽의 순서 변경 모드 스위치. 켜면 베리 '완료' 알약으로 바뀐다 */
export function ReorderButton({ on, onPress }: { on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      className={cn('h-9 justify-center rounded-full px-3.5 active:opacity-60', on ? 'bg-accent' : 'bg-default')}
      accessibilityRole="button"
      accessibilityLabel={on ? '순서 변경 끝내기' : '순서 변경'}
    >
      <Text className={cn('text-[14px] font-semibold', on && 'text-accent-foreground')}>{on ? '완료' : '순서 변경'}</Text>
    </Pressable>
  );
}
