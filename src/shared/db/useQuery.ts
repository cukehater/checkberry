import { createContext, use, useEffect, useState } from 'react';
import type { SQLiteBindValue, SQLiteDatabase } from './client';

/** SQL이 읽는 테이블 이름(FROM·JOIN 뒤). 이 테이블이 바뀔 때만 다시 읽는다 */
export function tablesOf(sql: string): Set<string> {
  return new Set([...sql.matchAll(/\b(?:FROM|JOIN)\s+([A-Za-z_][A-Za-z0-9_]*)/gi)].map((m) => m[1].toLowerCase()));
}

export const DbContext = createContext<SQLiteDatabase | null>(null);

export function useDb(): SQLiteDatabase {
  const db = use(DbContext);
  if (!db) throw new Error('DbContext 밖에서 useDb를 불렀어요.');
  return db;
}

/**
 * DB가 바뀌면 다시 읽는 조회 훅. 한 번에 많은 문장이 돌아도 한 틱에 한 번만 다시 읽는다.
 * 탭이 모두 마운트돼 있어 체크 한 번에 모든 조회가 깨어나므로, 읽는 테이블이 바뀔 때만 다시 읽고
 * 결과가 같으면 상태를 바꾸지 않아 리렌더를 막는다
 */
export function useQuery<T>(sql: string, params: SQLiteBindValue[] = []): T[] {
  const db = useDb();
  const [rows, setRows] = useState<T[]>([]);
  const key = JSON.stringify(params);

  useEffect(() => {
    let alive = true;
    let pending = false;
    let last = '';
    const tables = tablesOf(sql);
    const load = () => {
      pending = false;
      db.getAllAsync<T>(sql, JSON.parse(key) as SQLiteBindValue[]).then((r) => {
        const json = JSON.stringify(r);
        if (!alive || json === last) return;
        last = json;
        setRows(r);
      });
    };
    load();
    const stop = db.onChange((changed) => {
      if (pending || ![...tables].some((t) => changed.has(t))) return;
      pending = true;
      setTimeout(load, 0);
    });
    return () => {
      alive = false;
      stop();
    };
  }, [db, sql, key]);

  return rows;
}
