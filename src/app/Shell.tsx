import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { matchPath, useLocation } from 'react-router';
import { CalendarPage } from '@/pages/calendar';
import { EventPage } from '@/pages/event';
import { HabitEditPage } from '@/pages/habit-edit';
import { HabitsPage } from '@/pages/habits';
import { SettingsPage } from '@/pages/settings';
import { TasksPage } from '@/pages/tasks';
import { TodayPage } from '@/pages/today';
import { cn } from '@/shared/lib';
import { duration, easing } from '@/shared/ui';
import { TabBar } from './TabBar';
import { TabHeader } from './TabHeader';

const PAGES = { '/': <TodayPage />, '/tasks': <TasksPage />, '/habits': <HabitsPage />, '/calendar': <CalendarPage /> };
type Tab = keyof typeof PAGES;
const isTab = (path: string): path is Tab => path in PAGES;

/** 탭 위에 덮는 화면. 값은 주소에서 읽어 props로 넘긴다(닫히며 내려가는 시트가 바뀐 주소를 읽지 않게) */
function overlayOf(pathname: string, search: string) {
  const params = new URLSearchParams(search);
  if (pathname === '/settings') return { from: { x: '100%' }, page: <SettingsPage /> };
  if (pathname === '/event')
    return { from: { y: '100%' }, page: <EventPage id={params.get('id') ?? undefined} date={params.get('date') ?? undefined} /> };
  if (pathname === '/habits/new') return { from: { y: '100%' }, page: <HabitEditPage /> };
  const id = matchPath('/habits/:id/edit', pathname)?.params.id;
  return id ? { from: { y: '100%' }, page: <HabitEditPage id={id} /> } : null;
}

/**
 * 탭 네 개와 그 위에 덮이는 화면. 탭은 모두 그려 둔 채 고른 것만 보이고(스크롤 위치와 펼침 상태가 남는다),
 * 설정은 오른쪽에서, 입력 시트는 아래에서 덮는다
 */
export function Shell() {
  const { pathname, search, key } = useLocation();
  // 시트를 여는 동안에도 아래에 있던 탭을 그대로 둔다(렌더 중 상태 조정)
  const [tab, setTab] = useState<Tab>(isTab(pathname) ? pathname : '/');
  if (isTab(pathname) && pathname !== tab) setTab(pathname);
  const overlay = overlayOf(pathname, search);
  return (
    <>
      <div className="absolute inset-0" inert={!!overlay}>
        {Object.entries(PAGES).map(([path, page]) => (
          <main key={path} className={cn('absolute inset-0', path === tab ? 'animate-fade' : 'invisible')}>
            {page}
          </main>
        ))}
        <TabHeader tab={tab} />
        <TabBar tab={tab} />
      </div>
      <AnimatePresence>
        {overlay && (
          <motion.div
            key={key}
            className="absolute inset-0 z-30"
            initial={overlay.from}
            animate={{ x: 0, y: 0 }}
            exit={overlay.from}
            transition={{ duration: duration.panel, ease: easing.standard }}
          >
            {overlay.page}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
