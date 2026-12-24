import { motion, useTransform } from 'motion/react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { cn } from '@/shared/lib';
import { chromeHidden, emitTabRepress, Icon, type IconName, showChrome } from '@/shared/ui';

const TABS: { path: string; title: string; icon: IconName }[] = [
  { path: '/', title: '오늘', icon: 'today' },
  { path: '/tasks', title: '할 일', icon: 'tasks' },
  { path: '/habits', title: '습관', icon: 'habits' },
  { path: '/calendar', title: '캘린더', icon: 'calendar' },
];

/**
 * 떠 있는 유리 탭 바(좌우 16, 높이 62, 안쪽 4). 고른 탭 뒤로 옅은 알약이 미끄러져 가고, 아이콘은 채워지고 글자와 함께 베리가 된다.
 * 목록을 내리면 화면 아래로, 올리면 위로 스크롤한 만큼 움직이고 탭을 옮기면 돌아온다(useChromeScroll).
 * 화면 위에 겹쳐 뜨므로 탭 화면의 스크롤은 --tab-bar-inset만큼 아래를 비우고, 목록 끝에서는 탭 바가 숨는다
 */
export function TabBar({ tab }: { tab: string }) {
  const navigate = useNavigate();
  const y = useTransform(chromeHidden, (v) => `${v * 100}%`);
  const index = TABS.findIndex((t) => t.path === tab);
  useEffect(showChrome, [tab]);
  return (
    // 윗변 20px 위부터 지나가는 내용이 바닥색으로 흐려진다
    <motion.nav className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-4 pt-5 pb-(--tab-bar-bottom)" style={{ y }}>
      <div className="absolute inset-0 bg-linear-to-t from-background/80 via-background/40 via-60% to-background/0 mask-t-from-50% backdrop-blur-[4px]" />
      <div className="pointer-events-auto relative h-[62px] rounded-full p-1 glass">
        <div className="relative flex h-full" role="tablist" aria-label="화면">
          {/* 고른 탭 알약. 살짝 넘쳤다가 붙는다 */}
          <motion.span
            className="absolute inset-y-0 left-0 w-1/4 rounded-full bg-foreground/8"
            initial={false}
            animate={{ x: `${index * 100}%` }}
            transition={{ type: 'spring', damping: 22, stiffness: 260 }}
          />
          {TABS.map((t) => {
            const on = t.path === tab;
            return (
              <button
                key={t.path}
                type="button"
                onClick={() => (on ? emitTabRepress(t.path) : navigate(t.path, { replace: true }))}
                className={cn(
                  'relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-xs transition-transform duration-[140ms] ease-standard active:scale-96',
                  on ? 'font-semibold text-accent-ink' : 'font-medium',
                )}
                role="tab"
                aria-selected={on}
              >
                <Icon name={t.icon} size={20} filled={on} />
                {t.title}
              </button>
            );
          })}
        </div>
      </div>
    </motion.nav>
  );
}
