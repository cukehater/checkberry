import { appScale } from './scale';

/** 입력칸 포커스를 풀어 화면 키보드를 내린다. iOS는 버튼을 눌러도 포커스가 입력칸에 남는다 */
export const dismissKeyboard = () => (document.activeElement as HTMLElement | null)?.blur();

/**
 * 화면 키보드가 가린 높이를 CSS 변수 --keyboard로 알린다. iOS는 키보드가 올라와도 화면 크기를 줄이지 않아서,
 * 스크롤 화면이 이만큼 아래를 더 비워야 마지막 입력칸까지 올려 볼 수 있다
 */
export function trackKeyboard() {
  const view = window.visualViewport;
  if (!view) return;
  const update = () => {
    const covered = Math.max(0, window.innerHeight - view.height - view.offsetTop);
    // 주소창이 접히고 펴지는 정도의 변화는 키보드로 보지 않는다
    document.documentElement.style.setProperty('--keyboard', `${covered > 100 ? Math.round(covered / appScale()) : 0}px`);
  };
  view.addEventListener('resize', () => {
    update();
    const el = document.activeElement;
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.scrollIntoView({ block: 'nearest' });
  });
  view.addEventListener('scroll', update);
}
