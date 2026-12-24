import { memo } from 'react';
import { GRAVITY_ICONS, type GravityIconName, type IconPath } from './gravity-icons.data';

/** Gravity UI 아이콘(16 격자, 채운 모양). 색은 글자색을 따른다 */
export const GravityIcon = memo(function GravityIcon({
  name,
  size = 16,
  className,
}: {
  name: GravityIconName;
  size?: number;
  className?: string;
}) {
  const paths: readonly IconPath[] = GRAVITY_ICONS[name];
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden>
      {paths.map((p, i) => (
        <path key={i} d={p.d} fillRule={p.evenOdd ? 'evenodd' : undefined} clipRule={p.evenOdd ? 'evenodd' : undefined} />
      ))}
    </svg>
  );
});

export type { GravityIconName };
