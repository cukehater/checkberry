import { View } from 'react-native';
import Animated, { FadeIn, FadeOut, LayoutAnimationConfig, ReduceMotion } from 'react-native-reanimated';
import { duration, ListGroup, MOVE_LAYOUT, MoveButtons, Separator, sortActions, Text } from '@/shared/ui';
import type { EventRow } from '../model/repo';
import { type RowContext, type ScrollRef, TaskRow } from './TaskRow';

// FR-12: 행과 그 위 구분선을 한 덩어리로 움직인다(완료한 할 일이 아래로 가는 자리 이동 포함, 300ms). 새 행은 흐려졌다 나타나고(처음 그릴 때는 바로), 빠지는 행은 흐려지며, 나머지는 자리를 옮긴다
const ENTER = FadeIn.duration(duration.enter).reduceMotion(ReduceMotion.System);
const EXIT = FadeOut.duration(160).reduceMotion(ReduceMotion.System);

/** 할 일 목록. 흰 카드 안에 행을 담고, 행 사이에는 글자 시작점부터 머리카락 선을 긋는다. 받은 할 일을 그대로(완료 항목은 체크된 채로) 보여 준다. */
export function TaskList({
  tasks,
  today,
  onToggle,
  onOpen,
  onReorder,
  reordering,
  empty,
  highlight,
  scrollRef,
  header,
  footer,
  flat,
  context,
}: {
  tasks: EventRow[];
  today: string;
  onToggle: (e: EventRow) => void;
  /** 행을 누르면 편집. 없으면 보기·완료만 한다 */
  onOpen?: (e: EventRow) => void;
  /** 순서를 바꾼다(tasks 인덱스). 미완료 행끼리만 옮길 수 있다 */
  onReorder?: (from: number, to: number) => void;
  /** 순서 변경 모드. 미완료 행 오른쪽에 위·아래 화살표를 두고 완료·편집·스와이프는 끈다 */
  reordering?: boolean;
  empty?: string;
  highlight?: string;
  scrollRef?: ScrollRef;
  /** 카드 안 첫 줄(묶음 제목) */
  header?: React.ReactNode;
  /** 카드 안 마지막 줄(바로 추가 입력칸) */
  footer?: React.ReactNode;
  /** 카드 없이 행만 그린다(이미 흰 면 위인 캘린더 하루 패널) */
  flat?: boolean;
  /** 날짜 줄 규칙(TaskRow). 오늘 탭·날짜 패널·'오늘' 필터는 sameDay */
  context?: RowContext;
}) {
  // 미완료 행은 앞에 모여 있다. 그 끝까지만 옮길 수 있다
  const firstDone = tasks.findIndex((e) => e.completed_at);
  const max = onReorder ? (firstDone < 0 ? tasks.length : firstDone) - 1 : -1;
  const Box = flat ? View : ListGroup;
  // 빈 카드가 남지 않게 한다
  if (tasks.length === 0 && !empty && !footer) return null;
  return (
    <Box>
      {header}
      {tasks.length === 0 && empty && <Text className="py-4 text-[15px] text-muted">{empty}</Text>}
      <LayoutAnimationConfig skipEntering>
        {tasks.map((e, i) => (
          <Animated.View key={e.id} layout={MOVE_LAYOUT} entering={ENTER} exiting={EXIT}>
            {/* 체크 상자(24) 오른쪽 글자 시작점(36)에 맞춘다 */}
            {i > 0 && <Separator className="ml-[38px]" />}
            <TaskRow
              task={e}
              today={today}
              onToggle={() => onToggle(e)}
              onPress={onOpen && (() => onOpen(e))}
              highlighted={e.id === highlight}
              scrollRef={scrollRef}
              locked={reordering}
              right={reordering && onReorder && i <= max && <MoveButtons index={i} max={max} label={e.title} onReorder={onReorder} />}
              context={context}
              moveActions={onReorder && sortActions(i, max, onReorder)}
            />
          </Animated.View>
        ))}
      </LayoutAnimationConfig>
      {footer}
    </Box>
  );
}
