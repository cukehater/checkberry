import { useSyncExternalStore } from 'react';
import { cn } from '../lib/utils';
import { Icon, type IconName } from './components';
import { Modal } from './modal';

// 앱 모달. showDialog·confirm·notify로 어디서나(모델 코드 포함) 부르고, 루트의 DialogHost 하나가 그린다
type Action = { label: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };
// 동작 메뉴의 목록 행(아이콘 + 글자). destructive면 오류 글자색. tint는 아이콘 글자색 클래스(중요도 화살표처럼 항목마다 다른 색)
type MenuItem = { icon: IconName; label: string; destructive?: boolean; tint?: string; onPress: () => void };
type Dialog = { title: string; message?: string; hint?: string; actions: Action[]; menu?: MenuItem[]; menuRow?: boolean };

let current: Dialog | null = null;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));

export function showDialog(d: Dialog | null) {
  current = d;
  listeners.forEach((l) => l());
}

/** 확인·취소 두 버튼. 확인을 누르면 true. hint는 설명 아래 작은 둘째 문장(되돌리는 방법 등) */
export function confirm(o: {
  title: string;
  message?: string;
  hint?: string;
  confirmLabel?: string;
  destructive?: boolean;
}): Promise<boolean> {
  return new Promise((resolve) =>
    showDialog({
      title: o.title,
      message: o.message,
      hint: o.hint,
      actions: [
        { label: '취소', style: 'cancel', onPress: () => resolve(false) },
        { label: o.confirmLabel ?? '확인', style: o.destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
    }),
  );
}

/**
 * 동작 메뉴(그룹 메뉴 등): 제목 + 부제 + 목록 행(48px) + 전체 폭 취소. 채운 버튼이 없어 삭제 확인처럼 보이지 않는다.
 * 삭제 같은 행은 고른 뒤 confirm()으로 한 번 더 묻는다. row면 항목을 한 줄에 같은 폭 버튼으로 나란히 둔다(중요도처럼 고르는 값이 몇 개일 때)
 */
export function showMenu(o: { title: string; subtitle?: string; items: MenuItem[]; row?: boolean }) {
  showDialog({ title: o.title, message: o.subtitle, menu: o.items, menuRow: o.row, actions: [{ label: '취소', style: 'cancel' }] });
}

/** 확인 버튼 하나짜리 안내 */
export function notify(title: string, message?: string) {
  showDialog({ title, message, actions: [{ label: '확인' }] });
}

// 취소는 회색, 되돌릴 수 없는 동작만 벽돌색, 나머지(확인)는 강조색으로 채운다
const BUTTON = {
  cancel: 'bg-default',
  destructive: 'bg-danger text-white',
  default: 'bg-accent text-white',
} as const;

/**
 * 카드 다이얼로그: 왼쪽 정렬 제목·설명, 오른쪽 아래 44px 알약 버튼. 되돌릴 수 없는 동작이면 위에 휴지통 칩을 두고 그 버튼만 벽돌색으로 채운다.
 * 메뉴면 목록 행 + 전체 폭 취소. 바깥을 누르면 취소(취소 버튼이 없으면 닫기만)
 */
export function DialogHost() {
  const dialog = useSyncExternalStore(subscribe, () => current);
  if (!dialog) return null;
  const close = (then?: () => void) => {
    showDialog(null);
    then?.();
  };
  const cancel = dialog.actions.find((a) => a.style === 'cancel');
  return (
    <Modal label={dialog.title} role="alertdialog" onClose={() => close(cancel?.onPress)}>
      {dialog.actions.some((a) => a.style === 'destructive') && (
        <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-danger-soft text-danger-ink">
          <Icon name="trash" />
        </div>
      )}
      <h2 className="text-lg font-semibold">{dialog.title}</h2>
      {dialog.message && <p className="mt-1 text-sm whitespace-pre-line text-muted">{dialog.message}</p>}
      {dialog.hint && <p className="mt-1 text-sm text-muted">{dialog.hint}</p>}
      {dialog.menu ? (
        <>
          <div className={dialog.menuRow ? 'mt-4 flex gap-2' : 'mt-3'}>
            {dialog.menu.map((m, i) => (
              <button
                key={m.label}
                type="button"
                onClick={() => close(m.onPress)}
                className={cn(
                  'flex items-center',
                  dialog.menuRow
                    ? 'h-18 flex-1 flex-col justify-center gap-1.5 rounded-2xl bg-default text-base font-semibold active:opacity-70'
                    : ['h-12 w-full gap-3 text-base font-medium active:opacity-60', i > 0 && 'border-t-[0.5px] border-separator'],
                  m.destructive && 'text-danger-ink',
                )}
              >
                <Icon name={m.icon} className={m.tint} />
                {m.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => close(cancel?.onPress)}
            // 고르는 버튼(회색 면)과 색으로 구분되게 취소는 삭제 확인 버튼과 같은 벽돌색 채움
            className="mt-3 h-11 w-full rounded-full bg-danger text-base font-semibold text-white active:opacity-70"
          >
            취소
          </button>
        </>
      ) : (
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          {dialog.actions.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => close(a.onPress)}
              className={cn('h-11 rounded-full px-4 text-base font-semibold active:opacity-70', BUTTON[a.style ?? 'default'])}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}
