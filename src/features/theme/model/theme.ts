import { getSetting, setSetting, type SQLiteDatabase } from '@/shared/db';

export type ThemeMode = 'system' | 'light' | 'dark';

const isMode = (v: string | null): v is ThemeMode => v === 'system' || v === 'light' || v === 'dark';

const device = matchMedia('(prefers-color-scheme: dark)');
let mode: ThemeMode = 'system';

function apply() {
  const dark = mode === 'dark' || (mode === 'system' && device.matches);
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.classList.toggle('light', !dark);
  // 홈 화면 앱의 상태 바 색은 기기가 아니라 설정의 화면 모드를 따라야 한다
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', getComputedStyle(root).getPropertyValue('--background').trim());
}
device.addEventListener('change', apply);
apply();

/** 저장된 화면 모드를 적용한다. 앱 시작, 백업 복원 뒤 */
export async function loadTheme(db: SQLiteDatabase) {
  const v = await getSetting(db, 'theme');
  mode = isMode(v) ? v : 'system';
  apply();
}

export async function saveTheme(db: SQLiteDatabase, next: ThemeMode) {
  mode = next;
  apply();
  await setSetting(db, 'theme', next);
}
