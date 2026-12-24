import { useState } from 'react';
import { PRIORITY_NAME, PRIORITY_VALUE } from '@/entities/event';
import { haptic, Icon, showMenu, showToast } from '@/shared/ui';

const PLACEHOLDER = '오늘 할 일 바로 추가';

/**
 * 오늘 할 일 카드 맨 아래 바로 추가 입력칸. 추가 버튼이나 키보드 완료를 누르면 중요도 메뉴(높음·보통·낮음)가 뜨고,
 * 고르는 즉시 추가된다. 취소하거나 저장에 실패하면 적은 글자는 그대로 남는다. 추가 뒤에는 입력칸으로 돌아와 연달아 적을 수 있다
 */
export function QuickAddRow({ onAdd }: { onAdd: (title: string, priority: number) => Promise<unknown> }) {
  const [text, setText] = useState('');
  const trimmed = text.trim();

  const add = (priority: number) => {
    haptic.light();
    setText('');
    onAdd(trimmed, priority).catch(() => {
      setText(trimmed);
      showToast({ message: '추가하지 못했어요. 다시 시도해 주세요.', tone: 'error' });
    });
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed) return;
    showMenu({
      title: '중요도를 골라 주세요',
      subtitle: trimmed,
      row: true,
      // 화살표 색은 목록 중요도 배지와 같다(높음 포인트, 보통 호박, 낮음 서리)
      items: [
        { icon: 'arrow-up', label: PRIORITY_NAME.high, tint: 'text-accent-ink', onPress: () => add(PRIORITY_VALUE.high) },
        { icon: 'equal', label: PRIORITY_NAME.normal, tint: 'text-warning-ink', onPress: () => add(PRIORITY_VALUE.normal) },
        { icon: 'arrow-down', label: PRIORITY_NAME.low, tint: 'text-frost-ink', onPress: () => add(PRIORITY_VALUE.low) },
      ],
    });
  };

  return (
    <form onSubmit={submit} className="flex items-center gap-3">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-dashed border-border-strong text-muted">
        <Icon name="plus" size={12} />
      </span>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={200}
        placeholder={PLACEHOLDER}
        enterKeyHint="done"
        aria-label={PLACEHOLDER}
        className="h-12 min-w-0 flex-1 scroll-mb-4 border-t-[0.5px] border-separator bg-transparent text-base"
      />
      {trimmed && (
        <button
          type="submit"
          className="hit-4 h-9 shrink-0 animate-fade rounded-full bg-accent px-4 text-sm font-semibold text-white active:opacity-70"
        >
          추가
        </button>
      )}
    </form>
  );
}
