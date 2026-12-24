import SPLASH_BG from '../../../assets/images/splash-bg.jpg';
import { MARK } from './components';

/**
 * 다크 스플래시 배경. 라이트 그림(splash-bg: 모서리 파스텔 원, 작은 점, 잎)과 같은 자리에 어두운 바닥 위 빛으로 번지는 원을 그린다.
 * 베리와 잎 색. 390×844 기준 좌표를 화면에 맞춰 늘린다(slice). 마크 뒤 은은한 베리 빛이 가운데로 시선을 모은다
 */
function DarkSplashBackground() {
  return (
    <svg
      className="absolute inset-0 hidden h-full w-full dark:block"
      viewBox="0 0 390 844"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <defs>
        <radialGradient id="berry">
          <stop offset="0" stopColor="#E11D48" stopOpacity={0.42} />
          <stop offset="1" stopColor="#E11D48" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="leaf">
          <stop offset="0" stopColor="#6DBE2A" stopOpacity={0.3} />
          <stop offset="1" stopColor="#6DBE2A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="glow">
          <stop offset="0" stopColor="#E11D48" stopOpacity={0.22} />
          <stop offset="0.6" stopColor="#E11D48" stopOpacity={0.06} />
          <stop offset="1" stopColor="#E11D48" stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* 모서리 큰 원: 왼쪽 위·오른쪽 아래 베리, 왼쪽 아래 잎 */}
      <circle cx={-10} cy={-10} r={190} fill="url(#berry)" />
      <circle cx={420} cy={860} r={230} fill="url(#berry)" />
      <ellipse cx={30} cy={850} rx={220} ry={150} fill="url(#leaf)" />
      {/* 마크 뒤 빛 */}
      <circle cx={195} cy={400} r={190} fill="url(#glow)" />
      {/* 작은 점(라이트 그림의 파스텔 점 자리) */}
      <circle cx={88} cy={118} r={20} fill="#E11D48" fillOpacity={0.32} />
      <circle cx={318} cy={148} r={8} fill="#FF8FA6" fillOpacity={0.3} />
      <circle cx={104} cy={748} r={8} fill="#FF8FA6" fillOpacity={0.28} />
      <circle cx={316} cy={740} r={8} fill="#A6DA74" fillOpacity={0.3} />
      <ellipse cx={360} cy={690} rx={20} ry={34} fill="#6DBE2A" fillOpacity={0.22} transform="rotate(35 360 690)" />
    </svg>
  );
}

/** 브랜드 스플래시. 앱이 저장소를 여는 동안 보여 준다. 라이트는 꾸밈 그림, 다크는 같은 구성을 어두운 바닥 위 빛 원으로 그린다 */
export function BrandSplash() {
  return (
    <div className="absolute inset-0 bg-background" role="img" aria-label="Checkberry">
      <img src={SPLASH_BG} alt="" className="absolute inset-0 h-full w-full object-cover dark:hidden" />
      <DarkSplashBackground />
      <div className="relative flex h-full flex-col items-center justify-center gap-5 pb-6">
        <img src={MARK} alt="" className="size-[148px] animate-grow" />
        <p className="text-3xl font-bold">Checkberry</p>
      </div>
    </div>
  );
}
