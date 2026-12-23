import { z } from 'zod';
import { isDateStr } from '@/shared/lib';
import { joinEmoji } from './emoji';

const date = z.string().refine(isDateStr, '날짜 형식이 맞지 않아요.');

export const eventSchema = z
  .object({
    emoji: z.string(),
    title: z.string().trim().min(1, '제목을 적어 주세요.'),
    start: date.or(z.literal('')),
    end: date.or(z.literal('')),
  })
  // 이모지와 제목은 한 칸(events.title, 200자)에 함께 저장된다
  .refine((v) => joinEmoji(v.emoji, v.title).length <= 200, { path: ['title'], message: '제목은 이모지를 포함해 200자까지 쓸 수 있어요.' })
  .refine((v) => v.end === '' || (v.start !== '' && v.end >= v.start), {
    path: ['end'],
    message: '종료일은 시작일보다 앞설 수 없어요.',
  });
