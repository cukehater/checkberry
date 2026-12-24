import { useMemo } from 'react';
import { setSetting } from './settings';
import { useDb, useQuery } from './useQuery';

const MAX = 8;

/** 최근에 고른 값 8개(아이콘, 이모지). settings의 key에 JSON 배열로 저장한다 */
export function useRecent(key: string) {
  const db = useDb();
  const value = useQuery<{ value: string | null }>('SELECT value FROM settings WHERE key = ?', [key])[0]?.value;
  const recent = useMemo(() => {
    try {
      const list: unknown = JSON.parse(value ?? '[]');
      return Array.isArray(list) ? list.filter((v): v is string => typeof v === 'string').slice(0, MAX) : [];
    } catch {
      return [];
    }
  }, [value]);
  const add = (v: string) => setSetting(db, key, JSON.stringify([v, ...recent.filter((r) => r !== v)].slice(0, MAX)));
  return [recent, add] as const;
}
