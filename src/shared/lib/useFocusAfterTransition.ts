import { useEffect, useRef } from 'react';

// 시트가 올라오는 시간(app/Shell의 SheetFrame)보다 조금 길게
const SHEET_MS = 300;

/** 시트가 다 올라온 뒤 입력칸에 포커스한다. 올라오는 도중에 포커스하면 브라우저가 입력칸을 보이게 하려고 화면을 밀어 올린다 */
export function useFocusAfterTransition(enabled: boolean) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!enabled) return;
    const id = setTimeout(() => ref.current?.focus(), SHEET_MS);
    return () => clearTimeout(id);
  }, [enabled]);
  return ref;
}
