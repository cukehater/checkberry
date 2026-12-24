import { useNavigate } from 'react-router';
import BG from '../../../../assets/images/splash-bg.jpg';
import APP_ICON from '../../../../assets/images/welcome-icon.png';
import { pickAndRestore } from '@/features/backup';
import { loadTheme } from '@/features/theme';
import { setSetting, useDb } from '@/shared/db';
import { ActionButton, IconChip, type IconName, ListGroup, notify, Separator } from '@/shared/ui';

const FEATURES: [IconName, string, string][] = [
  ['habits', '습관', '매일, 요일 지정, 주·월 N회 중에서 골라요'],
  ['tasks', '할 일', '날짜, 반복, 중요도를 정해요'],
  ['phone', '오프라인', '로그인 없이 이 기기에만 저장돼요'],
];

// S12 온보딩. 로그인 없음, 데이터는 이 기기에만 저장
export function WelcomePage() {
  const db = useDb();
  const navigate = useNavigate();
  const start = async () => {
    await setSetting(db, 'onboarded', '1');
    navigate('/', { replace: true });
  };
  const restore = () =>
    pickAndRestore(db)
      // 백업에 담긴 화면 모드도 바로 적용한다
      .then(async (ok) => {
        if (!ok) return;
        await loadTheme(db);
        navigate('/', { replace: true });
      })
      .catch((e: Error) => notify('복원하지 못했어요', e.message));

  return (
    <div className="flex h-full flex-col bg-background">
      {/* 앱 아이콘과 이름, 소개, 카드에 담은 기능 목록 */}
      <div className="relative min-h-0 flex-1">
        {/* 스플래시와 같은 꾸밈 배경. 아래 버튼 24px 위에서 끝내 베리 그림이 '시작하기'와 겹치지 않게 한다. 다크는 바탕색만 */}
        <img src={BG} alt="" className="absolute inset-x-0 top-0 h-[calc(100%-24px)] w-full object-cover dark:hidden" />
        <main className="relative h-full overflow-y-auto px-4 pt-[calc(var(--safe-top)+48px)] pb-6">
          <div className="flex animate-rise flex-col items-center gap-3">
            {/* 아이콘 칩의 베리빛 그림자(라이트만) */}
            <img src={APP_ICON} alt="" className="size-[104px] rounded-3xl shadow-[0_10px_12px_rgb(180_18_58/0.16)] dark:shadow-none" />
            <h1 className="mt-3 text-3xl font-bold">Checkberry</h1>
            <p className="text-center text-lg whitespace-pre-line text-muted">{'오늘의 습관과 할 일을\n한 화면에서 챙겨요.'}</p>
          </div>

          <ListGroup className="mt-8 animate-rise [animation-delay:100ms]">
            {FEATURES.map(([icon, title, desc], i) => (
              <div key={title}>
                {i > 0 && <Separator className="ml-13" />}
                <div className="flex items-center gap-3">
                  <IconChip name={icon} size={40} />
                  <div className="flex min-w-0 flex-1 flex-col py-3">
                    <h2 className="text-base font-semibold">{title}</h2>
                    <p className="text-sm text-muted">{desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </ListGroup>
        </main>
      </div>

      <div className="flex shrink-0 flex-col gap-2 px-4 pb-[calc(var(--safe-bottom)+8px)]">
        <ActionButton label="시작하기" size="lg" onClick={start} />
        <ActionButton label="백업 파일로 복원" tone="plain" onClick={restore} />
      </div>
    </div>
  );
}
