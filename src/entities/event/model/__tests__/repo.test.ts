import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';
import { migrate } from '@/shared/db';
import { type EventInput, type EventRow, moveDates, saveEvent, setOrder, toggleEvent } from '../repo';

/** 실제 SQLite에 앱 마이그레이션을 모두 적용한 DB */
async function openDb() {
  const raw = new DatabaseSync(':memory:');
  const db = {
    execAsync: async (sql: string) => raw.exec(sql),
    runAsync: async (sql: string, ...args: SQLInputValue[]) => raw.prepare(sql).run(...args),
    getFirstAsync: async (sql: string, ...args: SQLInputValue[]) => raw.prepare(sql).get(...args) ?? null,
    withTransactionAsync: async (task: () => Promise<void>) => task(),
  } as unknown as SQLiteDatabase;
  await migrate(db);
  const get = async (id: string) => (await db.getFirstAsync<EventRow>('SELECT * FROM events WHERE id = ?', id))!;
  return { db, get };
}

const input = (over: Partial<EventInput>): EventInput => ({
  title: '할 일',
  description: null,
  start_date: null,
  end_date: null,
  priority: 3,
  group_id: null,
  completed: false,
  rrule: null,
  ...over,
});
const dates = (e: EventRow) => [e.start_date, e.end_date, e.planned_start, e.planned_end];

test('setOrder는 준 id만 그 순서로 다시 매긴다', async () => {
  const { db, get } = await openDb();
  const ids: string[] = [];
  for (let i = 0; i < 4; i++) ids.push(await saveEvent(db, null, input({ title: `할 일 ${i}` })));
  const [a, b, c, other] = ids;
  await setOrder(db, [c, a, b]);
  await setOrder(db, [b, c, a], 'today_order');
  expect(await Promise.all([a, b, c, other].map(async (id) => (await get(id)).sort_order))).toEqual([1, 2, 0, 3]);
  expect(await Promise.all([a, b, c, other].map(async (id) => (await get(id)).today_order))).toEqual([2, 0, 1, 3]);
});

describe('매월 반복 기준일', () => {
  test('31일은 짧은 달을 지나도 31일로 돌아온다', async () => {
    const { db, get } = await openDb();
    const id = await saveEvent(db, null, input({ start_date: '2027-01-31', rrule: 'monthly' }));
    const seen: (string | null)[] = [];
    for (let i = 0; i < 4; i++) {
      const e = await get(id);
      seen.push(await toggleEvent(db, e, e.start_date!));
    }
    expect(seen).toEqual(['2027-02-28', '2027-03-31', '2027-04-30', '2027-05-31']);
  });

  test('실행취소하면 날짜와 기준일이 함께 돌아온다', async () => {
    const { db, get } = await openDb();
    const id = await saveEvent(db, null, input({ start_date: '2027-01-31', rrule: 'monthly' }));
    await toggleEvent(db, await get(id), '2027-01-31');
    const feb = await get(id);
    await toggleEvent(db, feb, '2027-02-28');
    await moveDates(db, feb, feb.start_date!, feb.repeat_day);
    expect(await toggleEvent(db, await get(id), '2027-02-28')).toBe('2027-03-31');
  });

  test('다른 값만 고치면 기준일을 지키고, 날짜를 고치면 새 날짜가 기준이 된다', async () => {
    const { db, get } = await openDb();
    const id = await saveEvent(db, null, input({ start_date: '2027-01-31', rrule: 'monthly' }));
    await toggleEvent(db, await get(id), '2027-01-31');
    await saveEvent(db, await get(id), input({ title: '이름만', start_date: '2027-02-28', rrule: 'monthly' }));
    expect(await toggleEvent(db, await get(id), '2027-02-28')).toBe('2027-03-31');
    await saveEvent(db, await get(id), input({ start_date: '2027-03-28', rrule: 'monthly' }));
    expect(await toggleEvent(db, await get(id), '2027-03-28')).toBe('2027-04-28');
  });
});

describe('일찍 끝낸 할 일을 시트에서 고치기', () => {
  const early = async () => {
    const { db, get } = await openDb();
    const id = await saveEvent(db, null, input({ start_date: '2026-12-20', end_date: '2026-12-26' }));
    await toggleEvent(db, await get(id), '2026-12-23');
    return { db, id, get };
  };

  test('완료를 풀면 원래 기간으로 돌아온다', async () => {
    const { db, id, get } = await early();
    await saveEvent(db, await get(id), input({ start_date: '2026-12-20', end_date: '2026-12-23' }), '2026-12-23');
    expect(dates(await get(id))).toEqual(['2026-12-20', '2026-12-26', null, null]);
  });

  test('완료를 풀면서 날짜도 고치면 고친 날짜를 쓴다', async () => {
    const { db, id, get } = await early();
    await saveEvent(db, await get(id), input({ start_date: '2026-12-24' }), '2026-12-23');
    expect(dates(await get(id))).toEqual(['2026-12-24', '2026-12-24', null, null]);
  });

  test('완료 상태로 제목만 고치면 원래 기간 기록을 지키고, 날짜를 고치면 지운다', async () => {
    const { db, id, get } = await early();
    await saveEvent(db, await get(id), input({ title: '이름만', start_date: '2026-12-20', end_date: '2026-12-23', completed: true }));
    expect(dates(await get(id))).toEqual(['2026-12-20', '2026-12-23', '2026-12-20', '2026-12-26']);
    await saveEvent(db, await get(id), input({ start_date: '2026-12-21', end_date: '2026-12-22', completed: true }));
    expect(dates(await get(id))).toEqual(['2026-12-21', '2026-12-22', null, null]);
  });
});
