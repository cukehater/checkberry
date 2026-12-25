import { PhosphorIcon } from '@/shared/ui';
import { habitIconName } from '../model/icons';

/** 습관 아이콘(Phosphor fill). 옛 값(옛 키·gi:)도 Phosphor로 옮겨 그린다 */
export function HabitIcon({ iconKey, size = 22 }: { iconKey: string; size?: number }) {
  return <PhosphorIcon name={habitIconName(iconKey)} size={size} />;
}

/** 습관 유형 아이콘. 베리 soft 32px 원 위 16px 글리프(IconChip과 같은 모양) */
export function HabitChip({ iconKey }: { iconKey: string }) {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
      <HabitIcon iconKey={iconKey} size={16} />
    </span>
  );
}
