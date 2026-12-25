import { exportBackup, exportHabitsCsv, exportTasksCsv, pickAndRestore } from '@/features/backup';
import { loadTheme, saveTheme, type ThemeMode } from '@/features/theme';
import { useDb, useQuery } from '@/shared/db';
import { cn, diffDays, formatAgo, toDateStr, useToday } from '@/shared/lib';
import {
  ActionButton,
  confirm,
  Icon,
  IconChip,
  type IconName,
  LargeTitle,
  ListGroup,
  Section,
  Segmented,
  Separator,
  showToast,
  useGoBack,
} from '@/shared/ui';

function Item({ label, desc, dot, icon, onClick }: { label: string; desc?: string; dot?: string; icon: IconName; onClick: () => void }) {
  return (
    // 카드 안 행: 유형 아이콘 칩, 제목·설명, 오른쪽 화살표
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 text-left active:opacity-60">
      {/* 장식이라 베리를 쓰지 않고 회색 원 + 보조 글자색 */}
      <IconChip name={icon} tone="neutral" />
      <span className={cn('flex min-w-0 flex-1 items-center gap-2 py-3', !desc && 'min-h-14')}>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-base font-medium">{label}</span>
          {desc && (
            <span className="flex items-center gap-1.5 text-sm text-muted">
              {dot && <span className={cn('size-2 rounded-full', dot)} />}
              {desc}
            </span>
          )}
        </span>
        <Icon name="chevron-right" size={16} className="text-muted" />
      </span>
    </button>
  );
}

const run = (fn: () => Promise<unknown>) => () => fn().catch(() => showToast({ message: '작업을 마치지 못했어요', tone: 'error' }));

const THEMES = [
  ['system', '시스템'],
  ['light', '라이트'],
  ['dark', '다크'],
] as const;

// S10 설정. 시간대는 기기 설정, 주 시작은 일요일 고정(MVP)
export function SettingsPage() {
  const db = useDb();
  const goBack = useGoBack();
  const today = useToday();
  const last = useQuery<{ value: string }>("SELECT value FROM settings WHERE key = 'last_backup_at'")[0]?.value;
  const theme = useQuery<{ value: ThemeMode }>("SELECT value FROM settings WHERE key = 'theme'")[0]?.value ?? 'system';
  // 백업 상태 점: 7일 이내 잎, 넘으면 warning, 없으면 muted
  const backupDot = !last ? 'bg-muted' : diffDays(toDateStr(new Date(last)), today) <= 7 ? 'bg-success' : 'bg-warning';

  const wipe = run(async () => {
    const ok = await confirm({
      title: '모든 데이터를 지울까요?',
      message: '습관, 습관 기록, 할 일이 모두 지워져요.',
      hint: '앱에서는 되돌릴 수 없어요. 필요하면 먼저 백업 파일을 만들어 두세요.',
      confirmLabel: '모두 지우기',
      destructive: true,
    });
    if (!ok) return;
    await db.withTransactionAsync(async () => {
      for (const t of ['events', 'habit_logs', 'habits', 'task_groups']) await db.runAsync(`DELETE FROM ${t}`);
      // 화면 모드는 데이터가 아니라 기기 취향이라 남긴다
      await db.runAsync("DELETE FROM settings WHERE key NOT IN ('onboarded', 'theme')");
    });
  });

  return (
    <div className="h-full overflow-y-auto bg-background px-4 pt-(--status-bar) pb-[calc(var(--safe-bottom)+48px)]">
      {/* 탭 화면 헤더(60)와 같은 줄, 큰 제목도 탭 화면과 같은 자리(--tab-content-top) */}
      <div className="mb-5.5 flex h-15 items-center">
        <button
          type="button"
          onClick={goBack}
          className="hit-4 flex h-9 items-center gap-1 rounded-full bg-default pr-4 pl-3 text-sm font-semibold active:opacity-70"
        >
          <Icon name="chevron-left" size={16} />
          뒤로
        </button>
      </div>
      <LargeTitle title="설정" />

      <div className="flex flex-col gap-5">
        <Section title="화면 모드">
          <Segmented label="화면 모드" options={THEMES} value={theme} onChange={(m) => saveTheme(db, m)} />
        </Section>

        <Section title="백업">
          <ListGroup>
            <Item
              icon="upload"
              label="백업 파일 만들기"
              desc={last ? `마지막 백업 ${formatAgo(last)}` : '아직 백업한 적이 없어요'}
              dot={backupDot}
              onClick={run(() => exportBackup(db))}
            />
            <Separator className="ml-11" />
            <Item
              icon="download"
              label="백업 파일로 복원"
              onClick={run(async () => {
                if (!(await pickAndRestore(db))) return;
                await loadTheme(db); // 백업에 담긴 화면 모드
                showToast({ message: '복원했어요', tone: 'success' });
              })}
            />
          </ListGroup>
          <p className="px-1 text-sm text-muted">데이터는 이 기기에만 저장돼요. 기기를 바꾸기 전에 백업 파일을 만들어 두세요.</p>
        </Section>

        <Section title="내보내기">
          <ListGroup>
            <Item icon="export" label="할 일 목록" desc="CSV 파일로 내보내요" onClick={run(() => exportTasksCsv(db))} />
            <Separator className="ml-11" />
            <Item icon="export" label="습관 기록" desc="CSV 파일로 내보내요" onClick={run(() => exportHabitsCsv(db))} />
          </ListGroup>
        </Section>

        <ActionButton label="모든 데이터 삭제" tone="danger" icon="trash" onClick={wipe} />
      </div>
    </div>
  );
}
