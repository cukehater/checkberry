import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  byManualOrder,
  deleteGroup,
  EVENT_SQL,
  type EventRow,
  type Group,
  matchesFilter,
  renameGroup,
  setOrder,
  type TaskFilter,
  TaskList,
  toggleTask,
  useHighlight,
} from '@/entities/event';
import { useDb, useQuery } from '@/shared/db';
import { reorderIds, restoreIds, useToday } from '@/shared/lib';
import {
  confirm,
  duration,
  EmptyState,
  haptic,
  Icon,
  LargeTitle,
  Lozenge,
  ReorderButton,
  SearchField,
  Segmented,
  showMenu,
  showUndo,
  TabScroll,
} from '@/shared/ui';
import { GroupCard } from './GroupCard';
import { RenameGroupDialog } from './RenameGroupDialog';

const FILTERS: (readonly [TaskFilter, string])[] = [
  ['all', '전체'],
  ['today', '오늘'],
  ['overdue', '지연'],
  ['nodate', '날짜 없음'],
  ['done', '완료'],
];

// 완료 탭은 최근에 끝낸 순서
const byCompletedDesc = (a: EventRow, b: EventRow) => (b.completed_at ?? '').localeCompare(a.completed_at ?? '');

// S03 할 일
export function TasksPage() {
  const db = useDb();
  const navigate = useNavigate();
  const today = useToday();
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState('');
  const [renaming, setRenaming] = useState<Group | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  // 순서 변경 모드인 그룹(한 번에 하나). 그 그룹 행에만 위·아래 화살표가 나온다. 완료 필터는 끝낸 순서라 옮기지 않는다.
  // before는 모드를 켰을 때의 그룹 전체 순서. 취소하면 이 순서로 되돌린다
  const [reorder, setReorder] = useState<{ id: string; before: string[] } | null>(null);
  // FR-01: 방금 저장한 할 일이 보이도록 필터·검색을 풀어 둔다(렌더 중 상태 조정). 접어 둔 그룹은 접힌 채로 둔다
  const highlight = useHighlight('/tasks');
  const [seen, setSeen] = useState<string | undefined>();
  if (highlight && highlight !== seen) {
    setSeen(highlight);
    setFilter('all');
    setQuery('');
  }
  const groups = useQuery<Group>(EVENT_SQL.groups);
  const q = query.trim().toLowerCase();
  const allEvents = useQuery<EventRow>(EVENT_SQL.events);
  // 제목 아래 상태 요약: 남은 할 일, 지연
  const remaining = allEvents.filter((e) => !e.completed_at).length;
  const overdueCount = allEvents.filter((e) => !e.completed_at && matchesFilter(e, 'overdue', today)).length;
  const events = allEvents.filter(
    // 할 일 탭에서는 완료하면 '완료' 필터로만 옮겨 간다
    (e) =>
      matchesFilter(e, filter, today) &&
      (filter === 'done' || !e.completed_at) &&
      (!q || e.title.toLowerCase().includes(q) || !!e.description?.toLowerCase().includes(q)),
  );

  const sections = [
    {
      id: 'none',
      // 화면 제목 '할 일'과 겹치지 않게. 시트의 그룹 칩 '없음'과 같은 뜻
      name: '그룹 없음',
      items: events.filter((e) => !e.group_id).sort(filter === 'done' ? byCompletedDesc : byManualOrder),
    },
    ...groups.map((g) => ({
      id: g.id,
      name: g.name,
      items: events.filter((e) => e.group_id === g.id).sort(filter === 'done' ? byCompletedDesc : byManualOrder),
    })),
  ].filter((sec) => sec.items.length > 0);

  // 옮긴 결과를 그 그룹 전체(필터·검색으로 숨은 항목 포함)에 적용한다. 숨은 항목끼리의 순서는 그대로다(E-11)
  const reorderIn = (groupId: string | null, visible: EventRow[], from: number, to: number) => {
    const full = allEvents.filter((e) => e.group_id === groupId).sort(byManualOrder);
    const ids = reorderIds(
      full.map((e) => e.id),
      visible.map((e) => e.id),
      from,
      to,
    );
    setOrder(db, ids);
  };
  // 완료해서 숨은 할 일의 자리도 그대로 돌아오게 sort_order만으로 줄 세운다
  const orderOf = (groupId: string | null) =>
    allEvents
      .filter((e) => e.group_id === groupId)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((e) => e.id);
  const cancelReorder = (groupId: string | null, before: string[]) => {
    setOrder(db, restoreIds(orderOf(groupId), before));
    setReorder(null);
  };

  // 그룹 머리 길게 누르기: 목록형 메뉴(이름 바꾸기·그룹 삭제). 삭제는 확인을 한 번 더 받고, 할 일은 그룹 없음으로 옮겨 남긴다
  const manageGroup = (g: Group, count: number) => {
    haptic.medium();
    showMenu({
      title: `${g.name} 그룹`,
      subtitle: `할 일 ${count}개`,
      items: [
        { icon: 'pencil', label: '이름 바꾸기', onPress: () => setRenaming(g) },
        { icon: 'trash', label: '그룹 삭제', destructive: true, onPress: () => removeGroup(g) },
      ],
    });
  };
  const removeGroup = async (g: Group) => {
    const ok = await confirm({
      title: '그룹을 삭제할까요?',
      message: `‘${g.name}’ 안의 할 일은 지우지 않고 그룹 없음으로 옮겨요.`,
      confirmLabel: '삭제',
      destructive: true,
    });
    if (!ok) return;
    haptic.warning();
    const { restore } = await deleteGroup(db, g.id);
    showUndo('그룹을 삭제했어요', restore);
  };

  return (
    <>
      <TabScroll path="/tasks" ref={scrollRef}>
        <LargeTitle
          title="할 일"
          chips={
            remaining > 0 && (
              <>
                <Lozenge size="lg" label={`남은 할 일 ${remaining}개`} />
                {overdueCount > 0 && <Lozenge size="lg" tone="danger" label={`지연 ${overdueCount}`} />}
              </>
            )
          }
        />
        {allEvents.length === 0 ? (
          // 할 일이 하나도 없으면 검색·필터를 숨기고 빈 상태 카드만
          <EmptyState
            art="tasks"
            title="할 일이 없어요"
            body={'할 일을 추가하면 그룹별로 모아\n오늘 해야 할 것부터 보여 줘요.'}
            action={{ label: '할 일 추가', tone: 'task', onClick: () => navigate('/event') }}
          />
        ) : (
          <div className="flex flex-col gap-3">
            <SearchField value={query} onValueChange={setQuery} placeholder="검색" aria-label="할 일 검색" />
            <Segmented options={FILTERS} value={filter} onChange={setFilter} label="할 일 필터" />
          </div>
        )}

        {allEvents.length > 0 && sections.length === 0 && (
          <div className="flex flex-col items-center gap-3 px-6 py-10">
            <span className="flex size-14 items-center justify-center rounded-full bg-default text-muted">
              <Icon name={q ? 'search' : 'tasks'} size={24} />
            </span>
            <p className="text-center text-lg font-semibold">
              {q ? '검색 결과가 없어요.' : filter === 'done' ? '아직 완료한 할 일이 없어요.' : '이 조건의 할 일이 없어요.'}
            </p>
          </div>
        )}
        {/* 묶음 카드가 생기고 빠질 때(필터, 그룹 삭제) 흐려진다. 화면을 처음 열 때는 바로 그린다 */}
        <AnimatePresence initial={false} mode="popLayout">
          {sections.map((sec) => {
            const open = !closed[sec.id];
            const group = groups.find((g) => g.id === sec.id);
            const groupId = group?.id ?? null;
            const reordering = reorder?.id === sec.id && filter !== 'done';
            return (
              <motion.div
                key={sec.id}
                className="mt-3"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: duration.color }}
              >
                <GroupCard
                  title={sec.name}
                  count={sec.items.length}
                  open={open}
                  onToggle={() => setClosed({ ...closed, [sec.id]: open })}
                  onLongPress={group && (() => manageGroup(group, sec.items.length))}
                  action={
                    // 펼친 그룹에 옮길 것이 둘 이상일 때만. 모드를 켠 채 줄어들어도 끝낼 수 있게 남겨 둔다
                    open &&
                    filter !== 'done' &&
                    (reordering || sec.items.length > 1) && (
                      <ReorderButton
                        section={sec.name}
                        on={reordering}
                        onClick={() => setReorder(reordering ? null : { id: sec.id, before: orderOf(groupId) })}
                        onCancel={() => reorder && cancelReorder(groupId, reorder.before)}
                      />
                    )
                  }
                >
                  <TaskList
                    flat
                    context={filter === 'today' ? 'sameDay' : 'list'}
                    tasks={sec.items}
                    today={today}
                    onToggle={(e) => toggleTask(db, e, today)}
                    onOpen={(e) => navigate(`/event?id=${e.id}`)}
                    // 접힌 그룹 안의 할 일로는 스크롤하지 않는다
                    highlight={open ? highlight : undefined}
                    scrollRef={scrollRef}
                    reordering={reordering}
                    onReorder={filter === 'done' ? undefined : (from, to) => reorderIn(groupId, sec.items, from, to)}
                  />
                </GroupCard>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </TabScroll>
      {renaming && (
        <RenameGroupDialog
          name={renaming.name}
          onClose={() => setRenaming(null)}
          onSave={(name) => {
            setRenaming(null);
            renameGroup(db, renaming.id, name);
          }}
        />
      )}
    </>
  );
}
