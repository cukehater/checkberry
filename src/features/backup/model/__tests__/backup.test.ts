import { parseBackup } from '../backup';

const valid = {
  format: 'justdoit-backup',
  schemaVersion: 4,
  appVersion: '1.0.0',
  exportedAt: '2026-12-23T00:00:00.000Z',
  tables: { settings: [], task_groups: [], habits: [], habit_logs: [], events: [{ id: 'a', title: '할 일' }] },
};
const parse = (over: object) => () => parseBackup(JSON.stringify({ ...valid, ...over }));

test('정상 백업은 그대로 읽는다', () => {
  expect(parse({})()).toEqual(valid);
});

test.each([
  ['tables가 null', { tables: null }],
  ['행이 null', { tables: { ...valid.tables, events: [null] } }],
  ['행이 배열', { tables: { ...valid.tables, habits: [[]] } }],
  ['백업 시각이 날짜가 아님', { exportedAt: 'x' }],
  ['백업 시각이 없음', { exportedAt: undefined }],
])('%s이면 한국어 안내로 막는다', (_, over) => {
  expect(parse(over)).toThrow(/백업 파일/);
});
