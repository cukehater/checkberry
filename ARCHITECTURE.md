# 아키텍처 하네스

`src/` 코드를 고치기 전에 읽는 문서. 구조 규칙과 그 규칙을 강제하는 검증 도구, 이 프로젝트에서 실제로 겪은 함정을 정리한다.

## 레이어 (Feature-Sliced Design)

```
src/
  app/       진입점(main), 라우터, 탭·시트 껍데기(Shell, TabHeader, TabBar)
  pages/     화면 단위. today, calendar, tasks, habits, event, habit-edit, settings, welcome
  features/  여러 페이지가 쓰는 사용자 기능. backup, theme
  entities/  도메인 데이터와 그 표현. habit, event(그룹 포함)
  shared/    도메인을 모르는 공용 코드. db, lib, ui
```

import는 위에서 아래로만 한다. `pages`는 `features`, `entities`, `shared`를 쓸 수 있고, `entities`는 `shared`만 쓸 수 있다. 같은 레이어의 다른 slice는 import하지 않는다(`entities/habit`이 `entities/event`를 부르면 안 된다).

### src/app

- `main.tsx`: DB를 열고(`ready`) 라우터를 만든다. 온보딩을 마치지 않았으면 loader가 `/welcome`으로 보낸다. 오류 화면(`ErrorScreen`), 스플래시, 서비스 워커 등록, `global.css` import도 여기 있다. 루트에 `UndoBar`·`ToastHost`·`DialogHost`를 하나씩만 둔다.
- `Shell.tsx`: 탭 네 개를 모두 그려 두고 고른 것만 보인다(안 보이는 탭은 `visibility: hidden`이라 스크롤 위치와 상태가 남는다). `/settings`와 시트(`/event`, `/habits/new`, `/habits/:id/edit`)는 주소를 보고 그 위에 덮는다. 새 화면을 더하면 `main.tsx`의 경로 목록과 `Shell.tsx`의 `overlayOf`에 같이 적는다.
- 페이지는 주소를 직접 읽지 않고 props로 받는다. 닫히며 내려가는 시트가 이미 바뀐 주소를 읽지 않게 하려는 것이다.
- 탭 이동은 `navigate(path, { replace: true })`, 시트와 설정은 `navigate(path)`. 그래서 뒤로 가기는 늘 덮인 화면을 닫는다.

### slice 내부

- 세그먼트는 `ui/`, `model/`을 쓴다. `components`, `hooks`, `utils` 같은 이름은 steiger가 막는다.
- slice 밖으로 내보낼 것은 `index.ts`(public API)에 적는다. 다른 slice는 `@/entities/habit`처럼 index만 import한다. `@/entities/habit/model/repo` 같은 내부 경로 import는 금지.
- slice 안에서는 상대 경로(`../model/schema`)를 쓴다.

### 새 코드를 어디에 둘까

| 상황                                                                       | 위치                                                     |
| -------------------------------------------------------------------------- | -------------------------------------------------------- |
| 한 화면에서만 쓰는 로직·스키마                                             | 그 페이지의 `model/` (예: `pages/event/model/schema.ts`) |
| 두 페이지 이상이 쓰는 사용자 동작                                          | `features/<이름>`                                        |
| 습관·일정 데이터를 읽고 쓰는 쿼리, 도메인 규칙, 그 데이터를 그리는 작은 UI | `entities/<이름>`                                        |
| 도메인과 무관한 유틸·훅·UI                                                 | `shared/lib`, `shared/ui`                                |

한 곳에서만 쓰는 코드를 미리 `features`나 `entities`로 빼지 않는다.

## UI

- 일반 DOM 요소와 Tailwind CSS v4 className으로 만든다. UI 라이브러리는 쓰지 않는다. 움직임은 CSS로 되는 것은 CSS로, 목록 이동·드나듦·손가락을 따라가는 것은 `motion`으로 한다.
- 공용 UI는 `shared/ui`에 있다. 새로 만들기 전에 여기부터 찾는다.
  - `components.tsx`: `Icon`, `LargeTitle`, `ListHeader`, `ListGroup`(카드), `Separator`, `Lozenge`, `IconChip`, `IconButton`, `PillButton`, `BrandMark`·`MARK`, `Chip`, `Segmented`, `Check`, `Toggle`, `Section`, `PeriodNav`, `EmptyState`, `SearchField`, `ActionButton`
  - `primitives.tsx`: `Input`(`invalid`, `shakeKey`, `multiline`), `FieldError` / `DatePicker` / `RollingNumber` / `Lottie` / `CheckGlyph` / `CelebrationBurst` / `BrandSplash`
  - `modal.tsx`: `Modal`(브라우저 `<dialog>`. 가운데 카드 또는 `sheet`) / `dialog.tsx`: `confirm`, `notify`, `showDialog`, `showMenu` / `toast.tsx`: `showToast` / `undo.tsx`: `showUndo`
  - `sheet.tsx`: `FormScreen`(시트 머리 + 스크롤), `useSheetGuard`(`close`, `once`), `useGoBack`
  - `chrome.tsx`: `TabScroll`(탭 화면 스크롤), `useChromeScroll`, `chromeHidden`·`showChrome`(헤더·탭 바가 숨은 정도), `useTabRepress`(보고 있는 탭 다시 누르기)
  - `gestures.ts`: `usePan`, `useLongPress` / `swipe.tsx`: `SwipeRow` / `reorder.tsx`: `ReorderButton`, `MoveButtons`
  - `motion.ts`: `duration`·`easing`·`spring`, `glide`(motion 값 움직이기), `play`·`popFrames`(한 번 튀기), `haptic`
  - `GravityIcon`(앱 UI 아이콘) / `PhosphorIcon`(습관 아이콘, 경로는 앱 시작 때 따로 받음)
- 색·그림자·곡선·키프레임은 `global.css`에만 있다. 컴포넌트에 hex를 쓰지 않는다. 아이콘은 `currentColor`라 글자색 클래스로 칠한다. 다크 전용은 `dark:`를 쓰는데, 기기 설정이 아니라 `html`의 `dark` 클래스를 따른다(`features/theme`).
- 앱은 `#root`에서 최대 500px(`--app-width`)로 막혀 있다. 폭이 필요하면 `window.innerWidth`나 `100vw` 대신 요소의 `offsetWidth`를 쓴다. `body`에 그리는 `Modal`은 같은 변수로 따로 막는다.
- 폭이 400px보다 좁으면 `html`의 `zoom`(`--scale` = 폭 / 400)이 앱 전체를 줄인다. 포인터 좌표, `getBoundingClientRect`, `innerHeight`는 화면 px이고 `offsetWidth`, `scrollTop`, transform은 줄이기 전 px이라, 섞어 쓸 때는 앞의 것을 `appScale()`(`shared/lib`)로 나눈다. `usePan`이 주는 거리는 이미 나눈 값이다.
- 화면 가장자리 치수는 CSS 변수다: `--safe-top`·`--safe-bottom`(안전 영역. `env()`를 직접 쓰지 않는다), `--status-bar`, `--tab-header`(헤더 띠 높이), `--tab-content-top`(탭 화면 본문이 시작하는 자리), `--tab-bar-bottom`, `--tab-bar-inset`(탭 화면 본문 아래 여백, 탭 바보다 낮다), `--keyboard`(화면 키보드가 가린 높이, `trackKeyboard`가 바꾼다). 탭 화면은 `TabScroll`을 쓰면 다 맞는다. 스크롤을 직접 만들면 위아래 여백과 `useChromeScroll()`을 챙긴다.
- 보이는 크기가 44px보다 작은 버튼은 `hit-4`·`hit-8`로 누르는 영역을 넓힌다. `hit-*`는 `position: relative`와 `::after`를 쓴다.
- 가로 줄에서 남는 폭을 채우는 칸에는 `min-w-0 flex-1`을 같이 준다. 빠지면 긴 글자가 줄을 밀어낸다.
- 동작 줄이기: CSS 움직임은 `global.css`가, `motion` 컴포넌트는 루트 `MotionConfig`가 끈다. motion 값을 직접 움직일 때는 `animate` 대신 `glide`, 요소를 한 번 튀길 때는 `play`를 쓴다(둘 다 동작 줄이기를 본다).
- 첫 입력칸 자동 포커스는 시트에서 `autoFocus` 대신 `useFocusAfterTransition`(`shared/lib`)을 쓴다. 올라오는 도중에 포커스하면 브라우저가 화면을 밀어 올린다.
- 앱 UI에 새 아이콘이 필요하면 Gravity UI의 SVG 경로를 `gravity-icons.data.ts`에 옮기고 `components.tsx`의 `ICONS`에 [기본, 채운 모양] 이름으로 추가한다. 습관 아이콘 데이터(`phosphor-icons.all.ts`, `phosphor-tags.ts`)는 `pnpm icons:gen`이 만든다(생성 파일이라 prettier 대상에서 뺐다). 값은 `ph:<이름>`이고, 옛 값은 `normalizeHabitIcons`가 앱 시작과 백업 복원 직후에 옮긴다.
- 글자 크기는 `global.css` `@theme`의 7단계(`text-xs` … `text-3xl`)만 쓴다. Tailwind 기본 크기는 지워서 목록에 없는 이름은 아무 스타일도 내지 않는다. 줄 높이와 자간이 함께 들어 있으니 `leading-*`·`tracking-*`를 덧붙이지 않는다. 간격·모서리 단계는 `DESIGN.md`에 있다.
- 비주얼 규칙(카드 묶음, 색 쓰임, 컴포넌트, 모션)은 `DESIGN.md`에 있다.

## 데이터

- 저장소는 브라우저 안 SQLite다. `shared/db/worker.ts`(웹 워커)가 wa-sqlite로 OPFS의 `checkberry/justdoit.db`를 연다. 쓰는 사람의 데이터가 든 이름이라 폴더와 파일 이름, VFS(`AccessHandlePoolVFS`)를 바꾸지 않는다. 예전 버전이 다른 이름의 폴더에 둔 데이터는 `adopt.ts`가 첫 실행 때 한 번 옮기고 `checkberry.ready`를 남긴다. 화면 쪽은 `SQLiteDatabase`(`client.ts`)로 문장을 보내고 `useDb()`로 받는다.
- 스키마는 `shared/db/schema.ts`의 `MIGRATIONS` 배열이고, 기존 항목은 고치지 않고 끝에 추가만 한다.
- 화면 조회는 `useQuery(sql, params)`를 쓴다. SQL의 `FROM`·`JOIN` 테이블이 바뀔 때만 다시 읽고, 결과가 같으면 리렌더하지 않는다(탭이 모두 마운트돼 있어 체크 한 번에 모든 조회가 깨어나기 때문). 읽는 테이블은 `tablesOf`가, 고치는 테이블은 `writesOf`가 SQL 글자에서 찾는다. 서브쿼리나 뷰를 쓰면 둘이 그 테이블도 잡는지 확인한다.
- 여러 쓰기를 묶을 때는 `db.withTransactionAsync`를 쓴다. 실패하면 롤백하고 다시 던진다. 바뀐 테이블은 끝난 뒤 한 번에 알려서 화면이 중간 상태를 그리지 않는다. 안에서 또 부르면 영원히 기다린다.
- 시트의 저장은 `useSheetGuard`의 `once`로 감싼다. 두 번 눌러도 한 번만 저장하고, 실패하면 토스트를 띄우고 시트를 열어 둔다. 뒤로 가기는 `navigate(-1)` 대신 `useGoBack()`을 쓴다(시트를 연 채 새로고침하면 돌아갈 화면이 없다).
- 삭제는 `deleted_at`을 채우는 soft delete다. 조회 쿼리는 `deleted_at IS NULL`로 거른다.
- 폼 검증은 페이지 `model/schema.ts`의 zod 스키마와 `fieldErrors`(`shared/lib`)로 한다. 저장을 누르면 해당 `Input`에 `invalid`와 `shakeKey`(저장 시도 횟수)를 주고, 입력칸이 있는 오류(제목·이름)는 칸 아래 `FieldError`로 알린다. 칸이 없는 오류(종료일, 요일)만 `showToast` error로 띄운다.

## 제품 규칙

- 화면 용어는 "할 일" 하나로 쓴다. 코드의 `events` 테이블과 `EventRow`가 화면의 할 일이다. 날짜가 있으면 캘린더와 오늘 탭에도 보인다. "일정"이라는 말은 화면에 쓰지 않는다.
- 앱 화면 문구(안내, 모달, 검증·에러 메시지)는 해요체로 쓴다. 예: "항목이 없어요.", "삭제할까요?"
- 모든 삭제는 실행 전에 `confirm()`(`shared/ui/dialog.tsx`)으로 확인을 받는다. 확인하면 soft delete 후 `showUndo`로 5초 실행취소를 띄운다.
- 브라우저 `alert`·`confirm`은 쓰지 않는다. 확인은 `confirm()`(`shared/ui`), 짧은 안내·결과는 `showToast()`, 읽어야 하는 긴 안내는 `notify()`, 버튼이 여러 개면 `showDialog()`를 쓴다.
- 외부 통신은 없다.

## 검증 하네스

커밋하면 husky `pre-commit`이 `pnpm verify`를 실행하고, 하나라도 실패하면 커밋이 막힌다.

| 명령                 | 검사 내용                                                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `pnpm lint`          | ESLint(typescript-eslint, react-hooks). 경고 하나도 실패(`--max-warnings 0`)                                       |
| `prettier --check .` | 포맷. 설정은 `.prettierrc.json`, Tailwind 클래스 순서 정렬 플러그인 포함                                           |
| `pnpm arch`          | steiger. FSD 레이어 방향, slice 간 cross-import, public API 우회, 세그먼트 이름. 경고도 실패(`--fail-on-warnings`) |
| `pnpm knip`          | 안 쓰는 파일, export, 의존성. 설정은 `knip.json`                                                                   |
| `pnpm verify`        | 위 네 가지를 순서대로. 하나라도 오류·경고가 있으면 실패해 커밋이 막힌다                                            |

훅에 들어 있지 않아서 작업을 끝내기 전에 직접 돌려야 하는 것:

| 명령             | 내용                                                  |
| ---------------- | ----------------------------------------------------- |
| `pnpm typecheck` | `tsc --noEmit`                                        |
| `pnpm test`      | vitest. 테스트는 각 slice의 `model/__tests__/`에 둔다 |
| `pnpm format`    | 포맷 자동 수정                                        |
| `pnpm knip:fix`  | 안 쓰는 export·의존성 자동 정리(파일은 지우지 않음)   |

knip에는 예외를 두지 않는다. `steiger.config.mjs`·`workbox-config.cjs`만 entry로 등록했다. 예외를 추가하기 전에 실제로 지울 수 있는 코드인지 먼저 확인한다.

## 알려진 함정

- **DB는 한 탭만 열 수 있다.** OPFS 파일 핸들을 한 워커가 독점한다. 두 번째 탭은 1.5초쯤 다시 시도하다 오류 화면을 보여 준다. 새로고침 직후 앞 화면의 워커가 파일을 놓기까지 걸리는 시간 때문에 재시도가 있다.
- **wa-sqlite는 미리 묶지 않는다.** `vite.config.ts`의 `optimizeDeps.exclude`가 빠지면 개발 서버가 옆에 있는 wasm을 찾지 못한다.
- **Safari와 홈 화면 앱은 저장소가 따로다.** 안전 영역 값은 `viewport-fit=cover`가 있어야 온다. iOS 26 이후는 위쪽에 고정 요소가 없으면 화면 상단을 흐리게 덮어 `#root`를 `position: fixed`로 둔다. 상태 바 색은 `theme-color`(iOS 18)와 `html` 바탕(iOS 27)을 따른다. iOS 27은 앱을 켜 둔 채 화면 모드를 바꾸면 다시 열 때까지 상태 바에 옛 색이 남는다.
- **iOS 키보드는 화면 크기를 줄이지 않는다.** 스크롤 영역이 키보드에 가린 높이를 모르므로 아래 여백과 `scroll-padding-bottom`에 `var(--keyboard)`를 더한다. 빠지면 다이얼로그가 닫히며 포커스가 돌아올 때 입력칸이 키보드 뒤에 남는다.
- **끌기와 스크롤.** iOS는 터치가 시작된 뒤 붙인 `touchmove` 리스너의 `preventDefault`를 무시해서 `gestures.ts`가 처음부터 달아 둔다. 끌거나 길게 누른 뒤 오는 click은 처음 누른 자리로 가므로 문서 전체에서 한 번 막는다. 가로 끌기 요소에는 `touch-action: pan-y`가 있어야 세로 스크롤이 된다(`usePan`이 준다).
- **`:active`.** iOS는 문서에 터치 리스너가 하나라도 있어야 `:active`를 그린다(`main.tsx`).
- **입력칸 글자는 실제 16px 이상.** iOS는 더 작은 입력칸을 누르면 화면을 확대한다. 400px보다 좁은 아이폰(390px 등)은 앱을 줄여 그리므로 `global.css`가 iOS에서만 입력칸 글자를 16px로 되돌린다.
- **입력칸 자체에 transform을 주지 않는다.** iOS가 안의 글자를 아래로 밀어 칸 밖으로 떨어뜨린다. 흔들림은 바깥 상자가 맡는다.
- **햅틱.** iOS Safari에는 `navigator.vibrate`가 없어 숨긴 스위치(`<input type="checkbox" switch>`)를 누른다. 이 click이 화면의 click 처리에 걸리지 않게 `detail === 0`은 막지 않는다.
- **`layout` 애니메이션.** 순서가 바뀐 행만 움직이게 `layoutDependency={index}`를 준다. 빠지면 카드 높이가 바뀔 때마다 행이 미끄러진다.
- **`#root`는 `overflow: clip`.** 숨은 탭 바가 화면 아래로 나가 있어 `hidden`이면 보이지 않는 스크롤 공간이 생기고, 포커스 이동 같은 자동 스크롤이 앱 전체를 밀어 시트 머리가 사라진다.
- **스크롤 위치 보정.** 브라우저의 보정은 `overflow-anchor: none`으로 끈다. 순서를 옮길 때 화면이 한 행만큼 튄다.
- **CSS 앞뒤 순서.** `absolute`인 형제 뒤의 요소를 위에 보이려면 그 요소에도 `relative`를 준다(`Segmented`의 글자와 흰 알약).
- **이모지 데이터.** `emojibase-data` 버전이 곧 Unicode 이모지 버전이다. 새 버전에는 iOS 글꼴에 아직 없는 이모지가 있어 깨져 보인다(18은 iOS 27.2에서 깨져 17을 쓴다). 올릴 때 시뮬레이터에서 이모지 시트를 확인한다.
- **서비스 워커.** `pnpm build`가 workbox로 `dist/sw.js`를 만들고 빌드 파일을 모두 미리 받는다. 새 배포는 앱을 한 번 열 때 받고 그다음 열 때 보인다. 앱은 `localhost`에서는 등록하지 않으니 확인은 `127.0.0.1`로 한다. `sw.js` 주소를 바꾸면 이미 설치한 사람이 갱신을 받지 못한다.
- **렌더 중 ref 읽기 금지.** eslint(React Compiler 규칙)가 막는다. 렌더 결과에 영향을 주는 값은 `useState`로 둔다. 훅 인자로 받은 ref의 속성도 고칠 수 없다(`scrollTop =` 대신 `scrollBy`).
