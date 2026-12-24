import { useIsPresent } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router';
import { showDialog } from './dialog';
import { showToast } from './toast';

// 라우터가 기록마다 붙이는 번호. 0이면 앱 안에서 연 화면이 아니다
const hasPrevious = () => (window.history.state?.idx ?? 0) > 0;

/** 이전 화면으로. 새로고침한 화면처럼 돌아갈 곳이 없으면 오늘 탭으로 바꾼다 */
export function useGoBack() {
  const navigate = useNavigate();
  return () => (hasPrevious() ? navigate(-1) : navigate('/', { replace: true }));
}

/**
 * 시트 닫기 보호. 폼 값(snapshot)이 처음과 달라졌으면 취소·뒤로 가기로 닫을 때 확인을 받는다.
 * ready는 편집할 값을 다 불러온 뒤 true로 준다(그때의 값이 기준이 된다). 저장·삭제 뒤에는 close()로 닫는다(next를 주면 그 화면으로).
 * 저장 함수는 once()로 감싼다: 저장하는 동안과 닫히는 동안 다시 눌러도 한 번만 저장하고, 실패하면 토스트로 알린다
 */
export function useSheetGuard(snapshot: string, ready: boolean) {
  const navigate = useNavigate();
  const goBack = useGoBack();
  const [base, setBase] = useState<string | null>(null);
  // 버리기로 닫혀 내려가는 중인 시트는 더 막지 않는다
  const present = useIsPresent();
  // 닫는 중이면 true, 닫은 뒤 이동할 화면이 있으면 그 주소
  const [closing, setClosing] = useState<string | boolean>(false);
  // 값을 다 불러온 첫 렌더에서 기준을 잡는다(렌더 중 상태 조정)
  if (ready && base === null) setBase(snapshot);
  const blocker = useBlocker(base !== null && snapshot !== base && !closing && present);
  // 보호가 꺼진 렌더 뒤에 한 번만 이동한다
  const left = useRef(false);
  useEffect(() => {
    if (!closing || left.current) return;
    left.current = true;
    const next = () => typeof closing === 'string' && navigate(closing, { replace: true });
    // 시트의 기록을 먼저 없앤 뒤 그 아래 탭을 바꾼다. 바로 바꾸면 할 일을 추가할 때마다 뒤로 갈 기록이 하나씩 쌓인다
    if (hasPrevious()) window.addEventListener('popstate', () => setTimeout(next), { once: true });
    goBack();
    if (!hasPrevious()) next();
  });
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    showDialog({
      title: '바꾼 내용을 버릴까요?',
      message: '저장하지 않으면 사라져요.',
      actions: [
        { label: '계속 편집', style: 'cancel', onPress: () => blocker.reset() },
        { label: '버리기', style: 'destructive', onPress: () => blocker.proceed() },
      ],
    });
  }, [blocker]);
  const phase = useRef<'idle' | 'saving' | 'closing'>('idle');
  const close = (next?: string) => {
    phase.current = 'closing';
    setClosing(next ?? true);
  };
  const once = (save: () => Promise<void>) => async () => {
    if (phase.current !== 'idle') return;
    phase.current = 'saving';
    try {
      await save();
    } catch {
      showToast({ message: '저장하지 못했어요. 다시 시도해 주세요.', tone: 'error' });
    }
    if (phase.current === 'saving') phase.current = 'idle';
  };
  return { close, once };
}

const PILL = 'hit-4 h-9 min-w-15 shrink-0 rounded-full px-4 text-sm font-semibold active:opacity-70';

/** 입력 폼 시트. 손잡이(36×5)와 [취소] 제목 [저장] 줄은 위에 고정하고 내용만 스크롤한다. 취소는 닫기 보호(useSheetGuard)를 거친다 */
export function FormScreen({ title, onSave, children }: { title: string; onSave: () => void; children: React.ReactNode }) {
  const goBack = useGoBack();
  return (
    <div data-sheet className="flex h-full flex-col bg-sheet pt-(--safe-top)">
      <div className="mt-[7px] h-[5px] w-9 shrink-0 self-center rounded-full bg-track" />
      <div className="mt-1 flex h-11 shrink-0 items-center px-4">
        <button type="button" onClick={goBack} className={`${PILL} bg-default`}>
          취소
        </button>
        <h1 className="min-w-0 flex-1 truncate text-center text-lg font-semibold">{title}</h1>
        <button type="button" onClick={onSave} className={`${PILL} bg-accent text-white`}>
          저장
        </button>
      </div>
      <div className="flex min-h-0 flex-1 scroll-pb-[calc(var(--keyboard)+16px)] flex-col gap-5 overflow-y-auto px-4 pt-3 pb-[calc(max(var(--safe-bottom),var(--keyboard))+48px)] *:shrink-0">
        {children}
      </div>
    </div>
  );
}
