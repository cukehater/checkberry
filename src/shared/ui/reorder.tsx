import { IconButton } from './components';
import { haptic } from './motion';

/** 순서 변경 모드에서 행 오른쪽에 두는 위·아래 화살표. 한 번 누르면 한 칸 옮긴다. 더 갈 곳이 없는 쪽은 흐리게 두고 눌리지 않는다 */
export function MoveButtons({
  index,
  max,
  label,
  onReorder,
}: {
  index: number;
  /** 옮길 수 있는 마지막 인덱스(완료한 할 일처럼 뒤에 고정된 행 앞까지) */
  max: number;
  /** 읽기 라벨에 쓰는 항목 이름 */
  label: string;
  onReorder: (from: number, to: number) => void;
}) {
  const move = (to: number) => {
    haptic.select();
    onReorder(index, to);
  };
  return (
    // 행 가운데에 두고, 44px 버튼이 행 높이를 늘리지 않게 위아래 4px씩 여백에 겹친다. 누르는 폭을 36px로 줄여 원(32px) 사이를 4px로 두고, 오른쪽 2px은 원을 줄 끝에 맞춘다
    <div className="-my-1 -mr-0.5 flex self-center">
      <IconButton
        name="arrow-up"
        small
        size={13}
        className="w-9"
        disabled={index === 0}
        onClick={() => move(index - 1)}
        label={`${label} 위로 옮기기`}
      />
      <IconButton
        name="arrow-down"
        small
        size={13}
        className="w-9"
        disabled={index >= max}
        onClick={() => move(index + 1)}
        label={`${label} 아래로 옮기기`}
      />
    </div>
  );
}

/** 묶음 제목 오른쪽 끝의 순서 변경 모드 스위치(↑↓ 아이콘). 켜면 베리 체크로 바뀌고 왼쪽에 취소(X)가 나온다. section은 어느 묶음인지 읽어 주는 이름 */
export function ReorderButton({
  section,
  on,
  onClick,
  onCancel,
}: {
  section: string;
  on: boolean;
  onClick: () => void;
  /** 모드를 켜기 전 순서로 되돌리고 끈다 */
  onCancel: () => void;
}) {
  return (
    <div className="-my-1.5 -mr-1.5 flex">
      {on && <IconButton name="close" small size={14} onClick={onCancel} label={`${section} 순서 변경 취소`} />}
      <IconButton
        name={on ? 'check' : 'reorder'}
        tone={on ? 'accent' : 'neutral'}
        small
        size={14}
        onClick={onClick}
        label={`${section} 순서 변경${on ? ' 완료' : ''}`}
      />
    </div>
  );
}
