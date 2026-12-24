import { useEffect, useRef } from 'react';
import { cn } from '../lib/utils';
import { GravityIcon } from './GravityIcon';
import { haptic, play } from './motion';

const SHAKE = [0, -6, 6, -6, 6, -3, 0].map((x) => ({ transform: `translateX(${x}px)` }));

type Shared = {
  value: string;
  onValueChange: (value: string) => void;
  invalid?: boolean;
  shakeKey?: number | string;
  className?: string;
};

/**
 * 입력칸. 48px 흰 칸, 모서리 16. 입력 중이면 1.5px 강조색 테두리, invalid면 1.5px 오류 테두리(아래에 FieldError).
 * invalid인 채로 shakeKey가 바뀔 때(저장을 누를 때마다) 좌우로 3번 흔들리고(240ms) 경고 햅틱이 울린다. 동작 줄이기면 햅틱만.
 * multiline이면 여러 줄 칸(메모). className은 입력칸에 붙는다
 */
export function Input({
  value,
  onValueChange,
  invalid,
  shakeKey,
  className,
  multiline,
  ...props
}: Shared & { multiline?: boolean } & Omit<React.ComponentProps<'input'>, 'value' | 'onChange'>) {
  const box = useRef<HTMLDivElement>(null);
  // invalid가 켜지는 것만으로는 흔들지 않는다. iOS 한글 입력은 첫 글자를 조합할 때마다 지웠다 다시 넣어서 그때마다 빈 값이 된다
  const shaken = useRef(shakeKey);
  useEffect(() => {
    const pressed = shaken.current !== shakeKey;
    shaken.current = shakeKey;
    if (!pressed || !invalid) return;
    haptic.warning();
    play(box.current, SHAKE, 240);
  }, [invalid, shakeKey]);
  const shared = {
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onValueChange(e.target.value),
    // 키보드의 완료를 누르면 키보드를 내린다. 폼 안에서는 제출이 맡는다
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !multiline && !e.nativeEvent.isComposing && !e.currentTarget.form) e.currentTarget.blur();
    },
    'aria-invalid': invalid || undefined,
    className: cn(
      'block min-h-12 w-full rounded-2xl border border-field-border bg-field px-4 text-base focus:border-[1.5px] focus:border-accent',
      invalid && 'border-[1.5px] border-danger-line focus:border-danger-line',
      multiline && 'min-h-24 py-3',
      className,
    ),
  };
  return (
    // 흔들림은 바깥 상자에 준다. iOS는 입력칸 자체의 transform이 바뀔 때마다 안의 글자를 조금씩 아래로 밀어 칸 밖으로 떨어뜨린다
    <div ref={box}>
      {multiline ? <textarea {...(props as React.ComponentProps<'textarea'>)} {...shared} /> : <input {...props} {...shared} />}
    </div>
  );
}

/** 입력칸 아래 오류 문구. 원 느낌표 16 + 14 SemiBold, 오류 글자색 */
export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="flex items-center gap-1.5 px-1 text-sm font-semibold text-danger-ink" role="alert">
      <GravityIcon name="circle-exclamation" size={16} />
      {message}
    </p>
  );
}
