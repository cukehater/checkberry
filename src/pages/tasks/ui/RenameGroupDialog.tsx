import { useState } from 'react';
import { FieldError, Input, Modal } from '@/shared/ui';

const BUTTON = 'h-11 rounded-full px-4 text-base font-semibold active:opacity-70';

/** 그룹 이름 입력 다이얼로그. showDialog는 입력칸을 받지 않아 따로 그린다(DialogHost와 같은 카드 모양) */
export function RenameGroupDialog({ name, onSave, onClose }: { name: string; onSave: (name: string) => void; onClose: () => void }) {
  const [value, setValue] = useState(name);
  const [tries, setTries] = useState(0);
  const invalid = tries > 0 && !value.trim();
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setTries(tries + 1);
    if (value.trim()) onSave(value.trim());
  };
  return (
    <Modal label="그룹 이름 바꾸기" onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">그룹 이름 바꾸기</h2>
        <Input
          value={value}
          onValueChange={setValue}
          placeholder="그룹 이름"
          onFocus={(e) => e.target.select()}
          enterKeyHint="done"
          invalid={invalid}
          shakeKey={tries}
          aria-label="그룹 이름"
        />
        <FieldError message={invalid ? '그룹 이름을 입력해 주세요.' : undefined} />
        <div className="mt-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={`${BUTTON} bg-default`}>
            취소
          </button>
          <button type="submit" className={`${BUTTON} bg-accent text-white`}>
            저장
          </button>
        </div>
      </form>
    </Modal>
  );
}
