<p align="center">
  <img src="assets/images/mark.png" width="120" alt="checkberry 로고" />
</p>

<h1 align="center">checkberry</h1>

<p align="center">오늘의 습관과 할 일을 한 화면에서 체크하고, 기록은 내 기기에만 남기는 앱</p>

<p align="center"><a href="https://checkberry.vercel.app">웹 앱 열기</a></p>

앱을 열면 오늘 할 습관과 할 일이 바로 보입니다. 가입 없이 쓰고, 인터넷이 끊겨도 동작합니다. 데이터는 서버로 보내지 않고 기기 안 SQLite 파일에만 저장합니다.

## 기능

- **오늘**: 오늘 할 습관과 할 일, 진행률, 지연된 할 일을 한 화면에 모아 봅니다.
- **할 일**: 날짜와 기간, 중요도 3단계, 그룹, 반복(매일·매주·매월), 검색을 지원합니다.
- **습관**: 매일, 요일 지정, 주 N회, 월 N회 주기로 만들고 연속 기록과 최근 30일 달성률을 봅니다.
- **캘린더**: 날짜가 있는 할 일을 월 단위로 봅니다.
- **공통**: 화살표로 순서 바꾸기, 삭제 후 5초 실행취소, 라이트·다크 모드를 지원합니다.
- **백업**: JSON으로 내보내고 복원합니다. CSV로도 내보낼 수 있습니다.

## 아이폰에 설치

1. Safari로 [checkberry.vercel.app](https://checkberry.vercel.app)을 엽니다.
2. 공유 버튼에서 "홈 화면에 추가"를 누릅니다.
3. 홈 화면 아이콘으로 앱을 연 뒤 데이터를 입력합니다.

Safari와 홈 화면 앱은 저장소가 따로라서 Safari에서 입력한 데이터는 홈 화면 앱에 보이지 않습니다.

> [!IMPORTANT]
> 앱을 삭제하거나 기기를 잃어버리면 데이터도 사라집니다. 설정에서 백업 파일을 주기적으로 저장해 두세요.

## 개발

Node.js와 pnpm이 필요합니다.

```bash
git clone https://github.com/cukehater/checkberry.git
cd checkberry
pnpm install
pnpm start
```

`pnpm start`를 실행한 뒤 Expo Go로 열거나, `pnpm web`으로 브라우저에서 엽니다.

| 명령             | 내용                                                      |
| ---------------- | --------------------------------------------------------- |
| `pnpm verify`    | ESLint, Prettier, steiger, knip 검사. 커밋할 때 자동 실행 |
| `pnpm typecheck` | 타입 검사                                                 |
| `pnpm test`      | 단위 테스트                                               |
| `pnpm build:web` | PWA를 `dist/`에 빌드                                      |

웹 버전은 SQLite를 쓰기 위해 COOP·COEP 응답 헤더가 필요합니다. Vercel 설정은 `vercel.json`에 있고, 다른 곳에 배포하려면 같은 헤더를 설정해야 합니다.

## 기술 스택

Expo SDK 58, React Native, Expo Router, TypeScript, expo-sqlite, HeroUI Native, Uniwind(Tailwind CSS v4), Reanimated, Workbox

코드는 Feature-Sliced Design 구조를 따릅니다.

```
src/
  app/       라우트와 전역 프로바이더
  pages/     화면
  features/  여러 화면이 쓰는 기능
  entities/  습관·할 일 데이터와 표현
  shared/    공용 DB, 유틸, UI
```

## 문서

- [PRODUCT.md](PRODUCT.md): 대상 사용자, 기능 범위, 제품 원칙
- [DESIGN.md](DESIGN.md): 색, 컴포넌트, 모션 규칙
- [ARCHITECTURE.md](ARCHITECTURE.md): 코드 구조, 검증 도구, 알려진 함정
