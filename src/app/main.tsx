import '../../global.css';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Outlet, redirect, RouterProvider, useRouteError } from 'react-router';
import { normalizeHabitIcons } from '@/entities/habit';
import { loadTheme } from '@/features/theme';
import { WelcomePage } from '@/pages/welcome';
import { DbContext, getSetting, migrate, SQLiteDatabase } from '@/shared/db';
import { appScale, trackKeyboard } from '@/shared/lib';
import { ActionButton, BrandSplash, DialogHost, loadPhosphorIcons, ToastHost, UndoBar } from '@/shared/ui';
import { Shell } from './Shell';

const SPLASH_MS = 700;

const db = new SQLiteDatabase();
const ready = (async () => {
  await migrate(db);
  // 옛 습관 아이콘 값(옛 키·Gravity)을 Phosphor로 옮긴다. 이미 옮겼으면 바로 끝난다
  await normalizeHabitIcons(db);
  await loadTheme(db);
  await loadPhosphorIcons();
})();
const splashDone = Promise.allSettled([ready, new Promise((r) => setTimeout(r, SPLASH_MS))]);

/** DB를 열지 못했거나 화면을 그리다 난 오류. 빈 화면 대신 원인과 다시 시도를 보여 준다 */
function ErrorScreen() {
  const error = useRouteError();
  return (
    <main className="flex h-full flex-col justify-center gap-3 px-8 text-center">
      <h1 className="text-xl font-bold">앱을 열지 못했어요</h1>
      <p className="text-base text-muted">다른 탭이나 창에 Checkberry가 열려 있으면 닫고 다시 시도해 주세요. 저장된 데이터는 그대로예요.</p>
      <p className="text-sm text-muted">{error instanceof Error ? error.message : String(error)}</p>
      <ActionButton label="다시 시도" tone="plain" onClick={() => location.reload()} />
    </main>
  );
}

function Root() {
  return (
    <DbContext value={db}>
      <Outlet />
      <UndoBar />
      <ToastHost />
      <DialogHost />
    </DbContext>
  );
}

/** 저장소를 여는 동안, 적어도 0.7초 보여 주고 흐려진다 */
function Splash() {
  const [show, setShow] = useState(true);
  useEffect(() => {
    splashDone.then(() => setShow(false));
  }, []);
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="absolute inset-0 z-60" exit={{ opacity: 0 }} transition={{ duration: 0.24 }}>
          <BrandSplash />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const once = () => false;
const router = createBrowserRouter([
  {
    // 저장소가 준비된 뒤에 화면을 그린다
    loader: () => ready.then(() => null),
    shouldRevalidate: once,
    HydrateFallback: () => null,
    ErrorBoundary: ErrorScreen,
    Component: Root,
    children: [
      { path: '/welcome', Component: WelcomePage },
      {
        // 온보딩을 마치기 전에는 어느 주소로 열어도 환영 화면으로
        loader: async () => {
          await ready;
          return (await getSetting(db, 'onboarded')) === '1' ? null : redirect('/welcome');
        },
        shouldRevalidate: once,
        Component: Shell,
        // 화면은 Shell이 주소를 보고 그린다
        children: ['/', '/tasks', '/habits', '/calendar', '/settings', '/event', '/habits/new', '/habits/:id/edit'].map((path) => ({
          path,
          element: null,
        })),
      },
      { path: '*', loader: () => redirect('/') },
    ],
  },
]);

trackKeyboard();
// iOS는 터치 리스너가 하나라도 있어야 :active 스타일을 그린다
document.addEventListener('touchstart', () => {}, { passive: true });
// 브라우저 저장소가 데이터의 유일한 사본이라, 공간이 부족해도 지우지 말라고 요청한다(거절돼도 앱은 그대로 쓴다)
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && location.hostname !== 'localhost') {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'));
}

// 줄여 그린 화면에서도 목록 행이 제 거리만큼 미끄러지게 motion이 잰 화면 좌표를 앱 안 좌표로 바꾼다
const toAppPoint = (p: { x: number; y: number }) => {
  const scale = appScale();
  return { x: p.x / scale, y: p.y / scale };
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user" transformPagePoint={toAppPoint}>
      <RouterProvider router={router} />
      <Splash />
    </MotionConfig>
  </StrictMode>,
);
