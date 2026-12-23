import { joinEmoji, splitEmoji } from '../emoji';

describe('제목 이모지', () => {
  test('맨 앞 이모지를 떼어 낸다', () => {
    expect(splitEmoji('🍎 장보기')).toEqual({ emoji: '🍎', rest: '장보기' });
    expect(splitEmoji('👍🏽장보기')).toEqual({ emoji: '👍🏽', rest: '장보기' });
    expect(splitEmoji('👨‍👩‍👧 가족 모임')).toEqual({ emoji: '👨‍👩‍👧', rest: '가족 모임' });
    expect(splitEmoji('🇰🇷 여행')).toEqual({ emoji: '🇰🇷', rest: '여행' });
    expect(splitEmoji('✈️ 출장')).toEqual({ emoji: '✈️', rest: '출장' });
  });
  test('이모지가 없거나 중간에 있으면 그대로 둔다', () => {
    expect(splitEmoji('장보기')).toEqual({ emoji: '', rest: '장보기' });
    expect(splitEmoji('장보기 🍎')).toEqual({ emoji: '', rest: '장보기 🍎' });
  });
  test('이모지만 있는 제목은 떼지 않는다(입력칸이 비면 다시 저장할 수 없다)', () => {
    expect(splitEmoji('🎂')).toEqual({ emoji: '', rest: '🎂' });
  });
  test('태그 문자로 된 국기를 쪼개지 않는다', () => {
    const england = '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}';
    expect(splitEmoji(`${england} 축구`)).toEqual({ emoji: england, rest: '축구' });
  });
  test('저장할 때 다시 붙인다', () => {
    expect(joinEmoji('🍎', '장보기')).toBe('🍎 장보기');
    expect(joinEmoji('', '장보기')).toBe('장보기');
  });
});
