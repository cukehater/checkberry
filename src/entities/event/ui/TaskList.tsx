import { AnimatePresence, motion } from 'motion/react';
import type { RefObject } from 'react';
import { duration, easing, ListGroup, MoveButtons, Separator } from '@/shared/ui';
import type { EventRow } from '../model/repo';
import { type RowContext, TaskRow } from './TaskRow';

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
  /** 행을 누르면 편집 */
  onOpen: (e: EventRow) => void;
  /** 순서를 바꾼다(tasks 인덱스). 미완료 행끼리만 옮길 수 있다 */
  onReorder?: (from: number, to: number) => void;
  /** 순서 변경 모드. 미완료 행 오른쪽에 위·아래 화살표를 두고 완료·편집·스와이프는 끈다 */
  reordering?: boolean;
  empty?: string;
  highlight?: string;
  scrollRef?: RefObject<HTMLElement | null>;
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
  const Box = flat ? 'div' : ListGroup;
  // 빈 카드가 남지 않게 한다
  if (tasks.length === 0 && !empty && !footer) return null;
  return (
    <Box>
      {header}
      {tasks.length === 0 && empty && <p className="py-4 text-sm text-muted">{empty}</p>}
      {/* FR-12: 순서가 바뀐 행은 새 자리로 미끄러지고(300ms), 새 행은 흐려졌다 나타나고(처음 그릴 때는 바로), 빠지는 행은 흐려지며 접힌다 */}
      <AnimatePresence initial={false}>
        {tasks.map((e, i) => (
          // 스와이프 면이 카드 끝까지 닿게 카드 안쪽 여백(16)만큼 넓힌다
          <motion.div
            key={e.id}
            className="-mx-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
            transition={{ duration: duration.collapse }}
          >
            {/* 체크 상자(24) 오른쪽 글자 시작점에 맞춘다. 순서를 바꿀 때 선은 제자리에 있고 행만 미끄러진다 */}
            {i > 0 && <Separator className="mr-4 ml-13" />}
            <motion.div layout="position" layoutDependency={i} transition={{ duration: duration.move, ease: easing.standard }}>
              <TaskRow
                task={e}
                today={today}
                onToggle={() => onToggle(e)}
                onOpen={() => onOpen(e)}
                highlighted={e.id === highlight}
                scrollRef={scrollRef}
                locked={reordering}
                right={reordering && onReorder && i <= max && <MoveButtons index={i} max={max} label={e.title} onReorder={onReorder} />}
                context={context}
              />
            </motion.div>
          </motion.div>
        ))}
      </AnimatePresence>
      {footer}
    </Box>
  );
}
