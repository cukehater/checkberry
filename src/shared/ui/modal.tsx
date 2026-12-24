import { motion } from 'motion/react';
import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../lib/utils';
import { duration, easing } from './motion';

/**
 * 앱 화면 전체(최대 --app-width)를 덮는 창. 브라우저의 dialog라 뒤 화면은 눌리지도 읽히지도 않고, 닫으면 포커스가 원래 자리로 돌아간다.
 * 바깥을 누르거나 Esc·안드로이드 뒤로 가기면 onClose. sheet면 아래에서 올라온다(나갈 때도 내려가게 AnimatePresence로 감싼다),
 * 아니면 가운데 카드
 */
export function Modal({
  label,
  role,
  sheet,
  onClose,
  className,
  children,
}: {
  label: string;
  role?: 'alertdialog';
  sheet?: boolean;
  onClose: () => void;
  /** 안쪽 면 */
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const outside = (e: React.MouseEvent) => e.target === e.currentTarget && onClose();
  return createPortal(
    <dialog
      ref={ref}
      role={role}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={outside}
      className={cn(
        'fixed inset-0 mx-auto my-0 flex h-full max-h-none w-full max-w-(--app-width) flex-col items-center bg-transparent text-foreground backdrop:bg-transparent',
        sheet ? 'justify-end' : 'animate-fade justify-center bg-backdrop px-6 pb-(--keyboard)',
      )}
    >
      {sheet ? (
        <>
          <motion.div
            className="pointer-events-none absolute inset-0 bg-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: duration.color }}
          />
          <motion.div
            className={cn('relative w-full overflow-hidden rounded-t-3xl', className)}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: duration.panel, ease: easing.standard }}
          >
            {children}
          </motion.div>
        </>
      ) : (
        <div className={cn('w-full max-w-[340px] rounded-3xl bg-elevated p-5 shadow-overlay', className)}>{children}</div>
      )}
    </dialog>,
    document.body,
  );
}
