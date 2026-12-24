import { writesOf } from '../client';

test('고치는 테이블만 고른다', () => {
  expect(writesOf('INSERT INTO settings (key) VALUES (?) ON CONFLICT(key) DO UPDATE SET value = 1')).toContain('settings');
  expect(writesOf('UPDATE events SET sort_order = o.k FROM json_each(?) AS o')).toEqual(['events']);
  expect(writesOf('DELETE FROM habit_logs WHERE habit_id = ?')).toEqual(['habit_logs']);
  expect(writesOf('SELECT * FROM events JOIN task_groups')).toEqual([]);
});
