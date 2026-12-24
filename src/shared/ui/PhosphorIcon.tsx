import { memo } from 'react';

// 전체 아이콘 경로(약 1500개, 약 550KB)는 따로 나눈 파일에 있다. 앱을 열 때 첫 화면을 그리기 전에 받아 둔다
let paths: Record<string, string | readonly string[]> = {};
export async function loadPhosphorIcons() {
  paths = (await import('./phosphor-icons.all')).PHOSPHOR_PATHS;
}

/** 아이콘 이름 → 검색 태그(영문). 아이콘 고르기 시트를 열 때만 받는다 */
export const loadPhosphorTags = async () => (await import('./phosphor-tags')).PHOSPHOR_TAGS;

/** 없는 이름이면 그리는 기본 아이콘 */
const PHOSPHOR_FALLBACK = 'sparkle';

/** Phosphor Icons fill 두께(256 격자). 습관 아이콘에 쓴다. 색은 글자색을 따른다 */
export const PhosphorIcon = memo(function PhosphorIcon({ name, size = 16 }: { name: string; size?: number }) {
  const d = paths[name] ?? paths[PHOSPHOR_FALLBACK] ?? [];
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill="currentColor" aria-hidden>
      {(typeof d === 'string' ? [d] : d).map((p, i) => (
        <path key={i} d={p} />
      ))}
    </svg>
  );
});
