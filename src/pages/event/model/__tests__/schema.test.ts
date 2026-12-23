import { fieldErrors } from '@/shared/lib';
import { eventSchema } from '../schema';

describe('eventSchema', () => {
  test('일정: 제목 필수, 종료일은 시작일 이후', () => {
    expect(fieldErrors(eventSchema, { emoji: '', title: ' ', start: '', end: '' })).toEqual({ title: '제목을 적어 주세요.' });
    expect(fieldErrors(eventSchema, { emoji: '', title: 'a', start: '2026-11-20', end: '2026-11-19' })).toEqual({
      end: '종료일은 시작일보다 앞설 수 없어요.',
    });
    expect(fieldErrors(eventSchema, { emoji: '', title: 'a', start: '', end: '' })).toEqual({});
  });
  test('제목은 이모지를 합쳐 200자까지', () => {
    const tooLong = { title: '제목은 이모지를 포함해 200자까지 쓸 수 있어요.' };
    expect(fieldErrors(eventSchema, { emoji: '', title: '가'.repeat(200), start: '', end: '' })).toEqual({});
    expect(fieldErrors(eventSchema, { emoji: '🍎', title: '가'.repeat(197), start: '', end: '' })).toEqual({});
    expect(fieldErrors(eventSchema, { emoji: '🍎', title: '가'.repeat(198), start: '', end: '' })).toEqual(tooLong);
  });
});
