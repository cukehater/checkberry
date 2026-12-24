import { motion, useTransform } from 'motion/react';
import { useNavigate } from 'react-router';
import { useToday } from '@/shared/lib';
import { BrandMark, chromeHidden, emitTabRepress, IconButton } from '@/shared/ui';

/**
 * 탭 화면 헤더. 화면 위에 붙는 전체 폭 유리 띠(버튼 줄 60)에 앱 표식과 추가·설정 버튼을 담는다. 뒤로 지나가는 내용은 흐려진다.
 * 목록을 내리면 위로, 올리면 아래로 스크롤한 만큼 움직인다(탭 바와 반대 방향). 캘린더는 제목과 달력이 고정이라 헤더도 그대로 둔다
 */
export function TabHeader({ tab }: { tab: string }) {
  const navigate = useNavigate();
  const today = useToday();
  const y = useTransform(chromeHidden, (v) => `${v * -100}%`);
  // 탭마다 추가 대상이 다르다. 습관 탭은 새 습관, 나머지는 할 일(오늘·캘린더는 오늘 날짜로)
  const add = tab === '/habits' ? '/habits/new' : tab === '/tasks' ? '/event' : `/event?date=${today}`;
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20">
      <motion.div
        id="tab-header"
        className="pointer-events-auto h-(--tab-header) pt-(--status-bar) shadow-none! glass"
        style={{ y: tab === '/calendar' ? '0%' : y }}
      >
        {/* 제목은 각 화면 본문의 큰 제목(LargeTitle)이 맡는다 */}
        <div className="flex h-full items-center gap-1.5 pr-1 pl-4">
          {/* 로고는 오늘 탭으로. 이미 오늘 탭이면 탭 바처럼 맨 위로 올린다 */}
          <button
            type="button"
            onClick={() => (tab === '/' ? emitTabRepress('/') : navigate('/', { replace: true }))}
            className="mr-auto flex h-11 items-center gap-1.5 active:opacity-60"
            aria-label="Checkberry, 오늘 탭으로 이동"
          >
            <BrandMark size={28} />
            <span className="text-lg font-bold">Checkberry</span>
          </button>
          <IconButton
            name="plus"
            tone="accent"
            small
            size={16}
            onClick={() => navigate(add)}
            label={tab === '/habits' ? '습관 추가' : '할 일 추가'}
          />
          <IconButton name="settings" tone="plain" size={20} onClick={() => navigate('/settings')} label="설정" className="-ml-3" />
        </div>
      </motion.div>
      {/* 헤더가 빠져도 남는 상태 바 자리. 빠지는 버튼과 지나가는 내용이 시계와 겹쳐 보이지 않게 덮는다 */}
      <div className="absolute inset-x-0 top-0 h-(--status-bar) bg-linear-to-b from-background from-70% to-background/0" />
    </header>
  );
}
