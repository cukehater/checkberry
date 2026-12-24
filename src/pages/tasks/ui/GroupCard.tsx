import { cn } from '@/shared/lib';
import { Icon, ListGroup, RollingNumber, useLongPress } from '@/shared/ui';

/** 접히는 묶음 카드. 머리를 누르면 접고 펼친다. 접을 때만 높이가 움직이고(220ms) 펼칠 때는 바로 보인다. onLongPress가 있으면 길게 눌러 그룹을 관리한다. action은 머리 오른쪽 끝 버튼 */
export function GroupCard({
  title,
  count,
  open,
  onToggle,
  onLongPress,
  action,
  children,
}: {
  title: string;
  count: number;
  open: boolean;
  onToggle: () => void;
  onLongPress?: () => void;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const longPress = useLongPress(onLongPress);
  return (
    <ListGroup>
      <div className="flex items-center gap-2">
        <h2 className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onToggle}
            {...longPress}
            className="flex min-h-13 w-full items-center gap-2 text-left active:opacity-60"
            aria-expanded={open}
            aria-description={onLongPress && '길게 누르면 그룹 이름을 바꾸거나 삭제해요'}
          >
            <span className="text-lg font-semibold">{title}</span>
            <span className="flex min-h-6 min-w-7 shrink-0 items-center justify-center rounded-full bg-default px-2 text-sm font-semibold">
              <RollingNumber value={count} />
            </span>
            <Icon
              name="chevron-down"
              size={16}
              className={cn('text-muted transition-transform duration-[220ms] ease-standard', !open && '-rotate-90')}
            />
          </button>
        </h2>
        {action}
      </div>
      {/* 스와이프 행이 카드 끝까지 닿도록 -mx-4로 넓히고 안쪽 여백을 다시 준다. 행은 접혀도 남겨 두고 숨긴다 */}
      <div
        className={cn(
          '-mx-4 grid',
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] transition-[grid-template-rows] duration-[220ms] ease-standard',
        )}
        inert={!open}
      >
        <div className="min-h-0 overflow-hidden px-4">{children}</div>
      </div>
    </ListGroup>
  );
}
