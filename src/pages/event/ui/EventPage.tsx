import { AnimatePresence } from 'motion/react';
import { lazy, Suspense, useEffect, useState } from 'react';
import {
  createGroup,
  EVENT_SQL,
  type EventRow,
  type Group,
  PRIORITY_NAME,
  PRIORITY_VALUE,
  priorityOf,
  type Repeat,
  restoreEvent,
  saveEvent,
  softDeleteEvent,
  showHighlight,
  toggleTask,
} from '@/entities/event';
import { useDb, useQuery } from '@/shared/db';
import { addDays, fieldErrors, formatDateTime, eulReul, formatMD, useFocusAfterTransition, useToday } from '@/shared/lib';
import {
  ActionButton,
  Chip,
  confirm,
  FieldError,
  FormScreen,
  IconButton,
  Input,
  Section,
  Segmented,
  showToast,
  showUndo,
  Toggle,
  useSheetGuard,
} from '@/shared/ui';
import { joinEmoji, splitEmoji } from '../model/emoji';
import { eventSchema } from '../model/schema';
import { DateRow } from './DateRow';

// 이모지 데이터(약 600KB)는 처음 누를 때 불러온다
const EmojiSheet = lazy(() => import('./EmojiSheet').then((m) => ({ default: m.EmojiSheet })));

const REPEATS = [
  ['none', '안 함'],
  ['daily', '매일'],
  ['weekly', '매주'],
  ['monthly', '매월'],
] as const;
const QUICK = [
  ['none', '없음'],
  ['today', '오늘'],
  ['tomorrow', '내일'],
] as const;
// 중요도 3단계. 저장 값 1·3·5
const PRIORITIES = (['low', 'normal', 'high'] as const).map((p) => [String(PRIORITY_VALUE[p]), PRIORITY_NAME[p]] as const);

// S07 일정·할 일 편집 시트. 날짜를 비우면 '날짜 없는 할 일'(E-01)
export function EventPage({ id, date }: { id?: string; date?: string }) {
  const db = useDb();
  const today = useToday();
  const tomorrow = addDays(today, 1);
  const titleRef = useFocusAfterTransition(!id);
  const groups = useQuery<Group>(EVENT_SQL.groups);

  const [ev, setEv] = useState<EventRow | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [emoji, setEmoji] = useState('');
  const [title, setTitle] = useState('');
  const [start, setStart] = useState(date ?? '');
  const [end, setEnd] = useState('');
  const [priority, setPriority] = useState(3);
  const [groupId, setGroupId] = useState<string | null>(null);
  const [newGroup, setNewGroup] = useState('');
  const [description, setDescription] = useState('');
  const [completed, setCompleted] = useState(false);
  const [rrule, setRrule] = useState<Repeat | null>(null);
  // 저장을 누른 횟수. 0보다 크면 오류를 보여 주고, 바뀔 때마다 오류 칸이 다시 흔들린다
  const [attempts, setAttempts] = useState(0);
  const [loaded, setLoaded] = useState(!id);
  const [addingGroup, setAddingGroup] = useState(false);

  useEffect(() => {
    if (!id) return;
    db.getFirstAsync<EventRow>('SELECT * FROM events WHERE id = ?', id).then((e) => {
      if (!e) return;
      setEv(e);
      const parts = splitEmoji(e.title);
      setEmoji(parts.emoji);
      setTitle(parts.rest);
      setStart(e.start_date ?? '');
      setEnd(e.end_date && e.end_date !== e.start_date ? e.end_date : '');
      // 예전 5단계 값(2·4)은 가까운 단계로 맞춘다
      setPriority(PRIORITY_VALUE[priorityOf(e.priority)]);
      setGroupId(e.group_id);
      setDescription(e.description ?? '');
      setCompleted(!!e.completed_at);
      setRrule(e.rrule);
      setLoaded(true);
    });
  }, [db, id]);

  const { close, once } = useSheetGuard(
    JSON.stringify([emoji, title, start, end, priority, groupId, newGroup, description, completed, rrule]),
    loaded,
  );

  const errors = fieldErrors(eventSchema, { emoji, title, start, end });
  const shown = attempts ? errors : {};

  const save = once(async () => {
    setAttempts(attempts + 1);
    const first = Object.values(errors)[0];
    if (first) {
      // 제목 오류는 칸 아래 문구로 알린다. 칸이 없는 오류만 토스트
      if (!errors.title) showToast({ message: first, tone: 'error' });
      return;
    }
    // 반복 할 일을 지금 완료로 바꿨으면 목록에서 체크할 때처럼 다음 날짜로 넘긴다
    const advance = !!ev && !ev.completed_at && completed && !!rrule && !!start;
    let savedId = '';
    // 저장이 실패하면 새 그룹도 남기지 않는다
    await db.withTransactionAsync(async () => {
      const gid = newGroup.trim() ? await createGroup(db, newGroup.trim()) : groupId;
      savedId = await saveEvent(
        db,
        ev,
        {
          title: joinEmoji(emoji, title.trim()),
          description: description.trim() || null,
          start_date: start || null,
          end_date: start && end ? end : null,
          priority,
          group_id: gid,
          completed: completed && !advance,
          rrule,
        },
        today,
      );
    });
    if (advance) {
      const saved = await db.getFirstAsync<EventRow>('SELECT * FROM events WHERE id = ?', savedId);
      if (saved) await toggleTask(db, saved, today);
    }
    if (ev) return close();
    // FR-01: 새 할 일은 그 할 일이 보이는 탭으로 옮겨 잠시 강조한다. 오늘에 걸치면 오늘 탭, 아니면 할 일 탭
    const onToday = !!start && start <= today && (end || start) >= today;
    const path = onToday ? '/' : '/tasks';
    showHighlight(path, savedId);
    close(path);
  });

  const remove = () => {
    if (!ev) return;
    confirm({
      title: `${eulReul(ev.title)} 삭제할까요?`,
      confirmLabel: '삭제',
      destructive: true,
    }).then(async (ok) => {
      if (!ok) return;
      await softDeleteEvent(db, ev.id);
      close();
      showUndo('할 일을 삭제했어요', () => restoreEvent(db, ev.id));
    });
  };

  return (
    <FormScreen title={id ? '할 일 편집' : '할 일 추가'} onSave={save}>
      <Section title="제목">
        <div className="flex items-center gap-1.5">
          <IconButton
            name="smile"
            glyph={emoji || undefined}
            onClick={() => setEmojiOpen(true)}
            className="-ml-0.5"
            label={emoji ? `이모지 ${emoji}, 바꾸기` : '이모지 고르기'}
          />
          <div className="min-w-0 flex-1">
            <Input
              value={title}
              onValueChange={setTitle}
              maxLength={200}
              placeholder="무엇을 할까요?"
              ref={titleRef}
              enterKeyHint="done"
              aria-label="제목"
              invalid={!!shown.title}
              shakeKey={attempts}
            />
          </div>
        </div>
        <FieldError message={shown.title} />
        <Suspense>
          <AnimatePresence>
            {emojiOpen && <EmojiSheet emoji={emoji} onSelect={setEmoji} onClose={() => setEmojiOpen(false)} />}
          </AnimatePresence>
        </Suspense>
      </Section>

      <Section title="날짜">
        <Segmented
          label="날짜"
          options={QUICK}
          // 오늘·내일이 아닌 날짜면 고른 칸을 두지 않는다(실제 날짜와 다른 칸이 선택돼 보이지 않게)
          value={start === '' ? 'none' : start === today ? 'today' : start === tomorrow ? 'tomorrow' : null}
          onChange={(q) => {
            if (q === 'none') return (setStart(''), setEnd(''), setRrule(null));
            const d = q === 'today' ? today : tomorrow;
            setStart(d);
            if (end && end < d) setEnd('');
          }}
        />
        <div className="rounded-3xl bg-card shadow-card">
          <DateRow
            label="시작일"
            value={start}
            empty="없음"
            fallback={today}
            range={end ? { start, end } : undefined}
            onChange={(d) => {
              setStart(d);
              if (end && end < d) setEnd('');
            }}
          />
          {start !== '' && (
            <DateRow
              label="종료일"
              value={end}
              empty="여러 날일 때"
              fallback={start}
              min={start}
              range={end ? { start, end } : undefined}
              onChange={setEnd}
              onClear={end !== '' ? () => setEnd('') : undefined}
              divider
            />
          )}
        </div>
      </Section>

      {start !== '' && (
        <Section title="반복">
          <Segmented label="반복" options={REPEATS} value={rrule ?? 'none'} onChange={(r) => setRrule(r === 'none' ? null : r)} />
        </Section>
      )}

      {/* FR-10: 중요도·그룹·메모는 처음부터 보인다 */}
      <Section title="중요도">
        <Segmented label="중요도" options={PRIORITIES} value={String(priority)} onChange={(v) => setPriority(Number(v))} />
      </Section>

      <Section title="그룹">
        <div className="flex flex-wrap gap-2">
          <Chip label="없음" on={!groupId && !newGroup} onClick={() => (setGroupId(null), setNewGroup(''), setAddingGroup(false))} />
          {groups.map((g) => (
            <Chip
              key={g.id}
              label={g.name}
              on={groupId === g.id && !newGroup}
              onClick={() => (setGroupId(g.id), setNewGroup(''), setAddingGroup(false))}
            />
          ))}
          {!addingGroup && !newGroup && <Chip label="새 그룹" outline icon="plus" onClick={() => setAddingGroup(true)} />}
        </div>
        {(addingGroup || !!newGroup) && (
          <Input
            value={newGroup}
            onValueChange={setNewGroup}
            placeholder="새 그룹 이름"
            autoFocus
            enterKeyHint="done"
            aria-label="새 그룹 이름"
          />
        )}
      </Section>

      <Section title="메모">
        <Input multiline value={description} onValueChange={setDescription} placeholder="메모를 남겨 보세요" aria-label="메모" />
      </Section>

      {ev && (
        <div className="flex min-h-14 items-center rounded-3xl bg-card px-4 py-2 shadow-card">
          <div className="min-w-0 flex-1">
            <p className="text-base font-medium">완료</p>
            {/* FR-03: 완료 시각과, 일찍 끝내서 줄어든 경우 원래 예정 기간 */}
            {ev.completed_at && (
              <p className="text-sm text-muted">
                {formatDateTime(ev.completed_at, today)}에 완료했어요
                {ev.planned_start && ev.planned_end
                  ? ` · 원래 기간 ${formatMD(ev.planned_start, today)} – ${formatMD(ev.planned_end, today)}`
                  : ''}
              </p>
            )}
          </div>
          <Toggle value={completed} onValueChange={setCompleted} label="완료" />
        </div>
      )}

      {ev && <ActionButton label="할 일 삭제" tone="danger" icon="trash" onClick={remove} />}
    </FormScreen>
  );
}
