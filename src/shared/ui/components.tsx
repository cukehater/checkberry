import { cn } from '../lib/utils';
import MARK from '../../../assets/images/mark.png';
import EMPTY_TASKS from '../../../assets/lottie/empty-tasks-clipboard.json';
import EMPTY_TODAY from '../../../assets/lottie/empty-today-sprout.json';
import EMPTY_HABITS from '../../../assets/lottie/streak-1-ice.json';
import { GravityIcon, type GravityIconName } from './GravityIcon';
import { Lottie } from './Lottie';
import { Input } from './primitives';

// Gravity UI 아이콘 이름. [기본, 채운 모양]. 채운 모양이 없는 아이콘은 같은 이름을 둔다
const ICONS = {
  today: ['house', 'house-fill'],
  tasks: ['list-check', 'list-check'],
  habits: ['flame', 'flame'],
  calendar: ['calendar', 'calendar'],
  settings: ['gear', 'gear'],
  offline: ['cloud-slash', 'cloud-slash'],
  plus: ['plus', 'plus'],
  check: ['check', 'check'],
  'chevron-left': ['chevron-left', 'chevron-left'],
  'chevron-right': ['chevron-right', 'chevron-right'],
  'chevron-down': ['chevron-down', 'chevron-down'],
  repeat: ['arrows-rotate-right', 'arrows-rotate-right'],
  'arrow-up': ['arrow-up', 'arrow-up'],
  'arrow-down': ['arrow-down', 'arrow-down'],
  reorder: ['arrow-up-arrow-down', 'arrow-up-arrow-down'],
  equal: ['equal', 'equal'],
  search: ['magnifier', 'magnifier'],
  pencil: ['pencil', 'pencil'],
  book: ['book-open', 'book-open'],
  bolt: ['thunderbolt', 'thunderbolt'],
  weight: ['weight-hanging', 'weight-hanging'],
  news: ['square-article', 'square-article'],
  music: ['music-note', 'music-note'],
  moon: ['moon', 'moon'],
  drop: ['droplet', 'droplet'],
  walk: ['person', 'person'],
  study: ['graduation-cap', 'graduation-cap'],
  pill: ['pill', 'pill'],
  sparkles: ['sparkles', 'sparkles'],
  sun: ['sun', 'sun'],
  heart: ['heart', 'heart'],
  mug: ['mug', 'mug'],
  archive: ['archive', 'archive'],
  wallet: ['wallet', 'wallet'],
  phone: ['smartphone', 'smartphone'],
  dot: ['circle', 'circle'],
  upload: ['arrow-up-from-square', 'arrow-up-from-square'],
  download: ['arrow-down-to-square', 'arrow-down-to-square'],
  trash: ['trash-bin', 'trash-bin'],
  close: ['xmark', 'xmark'],
  smile: ['face-smile', 'face-smile'],
  export: ['file-arrow-down', 'file-arrow-down'],
  alert: ['circle-exclamation-fill', 'circle-exclamation-fill'],
} satisfies Record<string, readonly [GravityIconName, GravityIconName]>;

export type IconName = keyof typeof ICONS;

/** 아이콘(Gravity UI, 16 격자 채운 모양). 색은 글자색을 따르고 className으로 바꾼다 */
export function Icon({ name, size = 20, filled, className }: { name: IconName; size?: number; filled?: boolean; className?: string }) {
  return <GravityIcon name={ICONS[name][filled ? 1 : 0]} size={size} className={className} />;
}

/**
 * 탭 화면 머리. 헤더 바로 아래에 큰 제목(34px, 40 줄), 오른쪽에 accessory(순서 변경, 이번 주),
 * 그 아래 6px에 메타 칩 줄(chips, 칩 사이 6), 첫 콘텐츠까지 16px. 모든 탭이 같은 자리에 제목을 둔다
 */
export function LargeTitle({ title, accessory, chips }: { title: string; accessory?: React.ReactNode; chips?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-col gap-1.5">
      <div className="flex min-h-10 items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{title}</h1>
        {accessory}
      </div>
      {chips && <div className="flex flex-wrap gap-1.5">{chips}</div>}
    </div>
  );
}

/** 카드 안 첫 줄(52px)의 묶음 제목. 굵은 글자와 개수 배지, 오른쪽에 글자 버튼 */
export function ListHeader({
  title,
  count,
  danger,
  action,
}: {
  title: string;
  count?: string;
  danger?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-13 items-center gap-2">
      <h2 className={cn('text-lg font-semibold', danger && 'text-danger-ink')}>{title}</h2>
      {count && (
        <span className="flex min-h-6 min-w-7 items-center justify-center rounded-full bg-default px-2 text-sm font-semibold tabular-nums">
          {count}
        </span>
      )}
      {action && <div className="ml-auto">{action}</div>}
    </div>
  );
}

/** 목록 묶음. 크림 바닥 위 흰 카드에 행을 담는다(행 사이는 Separator) */
export function ListGroup({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('overflow-hidden rounded-3xl bg-card px-4 shadow-card', className)}>{children}</div>;
}

/** 행 사이 머리카락 선. className으로 왼쪽 들여쓰기(ml-*)를 준다 */
export function Separator({ className }: { className?: string }) {
  return <div className={cn('h-[0.5px] bg-separator', className)} />;
}

const LOZENGE = {
  default: 'bg-default',
  accent: 'bg-accent-soft text-accent-ink',
  success: 'bg-success-soft text-success-ink',
  warning: 'bg-warning-soft text-warning-ink',
  danger: 'bg-danger-soft text-danger-ink',
  frost: 'bg-frost-soft text-frost-ink',
} as const;

/**
 * 상태 로젠지(soft 알약). 크기는 셋: sm 마감 칩(20px, 12 Bold), md 우선순위·보관(24px, 12 SemiBold),
 * lg 화면 머리의 메타 칩(28px, 14 SemiBold). icon을 주면 글자 앞에 같은 색 글리프, leading은 그 자리에 그릴 요소(연속 기록 메달)
 */
export function Lozenge({
  label,
  tone = 'default',
  size = 'md',
  icon,
  leading,
}: {
  label: string;
  tone?: keyof typeof LOZENGE;
  size?: 'sm' | 'md' | 'lg';
  icon?: IconName;
  leading?: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center gap-1 rounded-full whitespace-nowrap tabular-nums',
        size === 'sm' && 'min-h-5 px-1.5 text-xs font-bold',
        size === 'md' && 'min-h-6 px-2 text-xs font-semibold',
        size === 'lg' && ['min-h-7 pr-3 text-sm font-semibold', leading ? 'pl-1' : 'pl-3'],
        LOZENGE[tone],
      )}
    >
      {leading ?? (icon && <Icon name={icon} size={12} filled />)}
      {label}
    </span>
  );
}

/** 유형 아이콘 칩. 원 안 글리프(크기의 절반). accent는 베리 soft 면(환영 기능 목록), neutral은 회색 면 + 보조 글자색(설정 행·날짜 행) */
export function IconChip({ name, size = 32, tone = 'accent' }: { name: IconName; size?: number; tone?: 'accent' | 'neutral' }) {
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full',
        tone === 'accent' ? 'bg-accent-soft text-accent-ink' : 'bg-default text-muted',
      )}
      style={{ width: size, height: size }}
    >
      <Icon name={name} size={Math.round(size / 2)} filled />
    </span>
  );
}

/**
 * 아이콘 버튼. 40px 원형 칩(small이면 32px, 누르는 영역은 늘 44px), 누르면 살짝 줄어든다.
 * neutral은 회색 면, accent는 베리 면(헤더 +, 켜진 순서 변경), plain은 면 없이 아이콘만(유리 위).
 * glyph(이모지 등 글자)를 주면 아이콘 대신 그린다
 */
export function IconButton({
  name,
  glyph,
  tone = 'neutral',
  size = 20,
  small,
  label,
  className,
  ...props
}: Omit<React.ComponentProps<'button'>, 'children'> & {
  name: IconName;
  glyph?: string;
  tone?: 'neutral' | 'accent' | 'plain';
  size?: number;
  small?: boolean;
  /** 화면 읽기 프로그램용 이름 */
  label: string;
}) {
  return (
    <button
      type="button"
      className={cn('group flex size-11 shrink-0 items-center justify-center disabled:opacity-30', className)}
      aria-label={label}
      {...props}
    >
      <span
        className={cn(
          'flex items-center justify-center rounded-full transition-transform duration-[140ms] ease-standard group-active:scale-96',
          small ? 'size-8' : 'size-10',
          tone === 'neutral' && 'bg-default',
          tone === 'accent' && 'bg-accent text-white',
        )}
      >
        {glyph ? <span className="text-xl">{glyph}</span> : <Icon name={name} size={size} />}
      </span>
    </button>
  );
}

export { MARK };

/** 앱 표식. 바탕을 지운 베리 마크(20보다 작게 쓰지 않는다) */
export function BrandMark({ size = 30 }: { size?: number }) {
  return <img src={MARK} alt="" width={size} height={size} />;
}

/** 큰 제목 오른쪽의 회색 알약 버튼(36px) */
export function PillButton({ label, readLabel, onClick }: { label: string; readLabel?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="hit-4 h-9 shrink-0 rounded-full bg-default px-4 text-sm font-semibold active:opacity-60"
      aria-label={readLabel}
    >
      {label}
    </button>
  );
}

/**
 * 선택 칩(32px 알약). 고르면 옅은 강조색 면 + 베리 글자와 체크, 아니면 회색 면.
 * outline이면 테두리만 있는 동작 칩(+ 새 그룹처럼 고르는 값이 아닌 것). icon을 주면 체크 대신 그것을 앞에 둔다
 */
export function Chip({
  label,
  on,
  onClick,
  icon,
  outline,
}: {
  label: string;
  on?: boolean;
  onClick: () => void;
  icon?: IconName;
  outline?: boolean;
}) {
  const glyph = icon ?? (on ? 'check' : undefined);
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'hit-4 flex h-8 max-w-full items-center gap-1 rounded-full px-3 text-sm font-medium active:opacity-70',
        on ? 'bg-accent-soft text-accent-ink' : outline ? 'border border-border' : 'bg-default',
      )}
      aria-pressed={outline ? undefined : !!on}
    >
      {glyph && <Icon name={glyph} size={12} />}
      <span className="truncate">{label}</span>
    </button>
  );
}

/**
 * 보기 전환(알약 세그먼트). 회색 알약 트랙(전체 폭, 안쪽 4px) 위 흰 알약이 고른 칸이다.
 * 칸은 모두 같은 폭(36px). 고르면 알약이 220ms 동안 미끄러져 가고 글자색이 함께 바뀐다.
 * value가 어느 칸에도 없으면 흰 알약을 그리지 않는다(할 일 시작일이 오늘·내일이 아닐 때 날짜 세그먼트)
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly (readonly [T, string])[];
  value: T | null;
  onChange: (v: T) => void;
  /** 화면 읽기 프로그램용 이름 */
  label: string;
}) {
  const index = options.findIndex(([v]) => v === value);
  const n = options.length;
  return (
    <div className="relative flex gap-0.5 rounded-full bg-default p-1" role="radiogroup" aria-label={label}>
      {index >= 0 && (
        <span
          className="absolute inset-y-1 left-1 rounded-full bg-segment shadow-thumb transition-transform duration-[220ms] ease-standard"
          style={{ width: `calc((100% - ${8 + 2 * (n - 1)}px) / ${n})`, transform: `translateX(calc(${index} * (100% + 2px)))` }}
        />
      )}
      {options.map(([v, text], i) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className={cn(
            'relative h-9 min-w-0 flex-1 truncate text-sm font-medium transition-colors duration-[220ms] ease-standard',
            i !== index && 'text-muted',
          )}
          role="radio"
          aria-checked={i === index}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/**
 * 할 일 완료 체크. 24px 둥근 사각. 빈 칸은 채움 없이 1.5px 테두리(카드 대비 3:1 이상이라 누를 컨트롤로 보인다),
 * 완료하면 할 일 색으로 160ms 차오른 뒤 체크가 200ms 동안 그어진다. 누르면 0.92배로 눌렸다 돌아온다. 칸 전체가 눌린다
 */
export function Check({
  done,
  onClick,
  label,
  disabled,
  className,
}: {
  done: boolean;
  onClick: () => void;
  label: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn('group flex size-11 shrink-0 items-center justify-center', className)}
      role="checkbox"
      aria-checked={done}
      aria-label={label}
    >
      <span
        className={cn(
          'flex size-6 items-center justify-center rounded-lg border-[1.5px] text-task-foreground transition duration-[160ms] ease-standard group-active:scale-92',
          done ? 'border-task bg-task' : 'border-border-strong',
        )}
      >
        <svg width={21} height={21} viewBox="0 0 20 20" aria-hidden>
          <path
            d="M5.5 10.5 L8.7 13.7 L14.5 7"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            pathLength={1}
            strokeDasharray={1}
            // 해제할 때는 바로 지운다. 선 길이가 0이어도 둥근 선끝이 점으로 남아서 함께 숨긴다
            className={done ? 'transition-[stroke-dashoffset] delay-[80ms] duration-200' : 'opacity-0'}
            style={{ strokeDashoffset: done ? 0 : 1 }}
          />
        </svg>
      </span>
    </button>
  );
}

/** 폼 필드 묶음. 14 SemiBold 머리글 아래 내용 */
export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** 기간 이동 줄(40px). 습관 탭(‹ 2026년 11월 3주차 ›)과 캘린더(‹ 2026년 11월 ›)가 같이 쓴다. 가운데 20 Bold */
export function PeriodNav({
  label,
  readLabel,
  onPrev,
  onNext,
  prevLabel,
  nextLabel,
}: {
  label: string;
  /** 화면 읽기 프로그램용 라벨(날짜 범위 등) */
  readLabel?: string;
  onPrev: () => void;
  onNext: () => void;
  prevLabel: string;
  nextLabel: string;
}) {
  return (
    <div className="-mx-0.5 flex h-10 items-center">
      <IconButton name="chevron-left" size={16} onClick={onPrev} label={prevLabel} />
      <h2 className="min-w-0 flex-1 truncate text-center text-xl font-bold tabular-nums" aria-label={readLabel} aria-live="polite">
        {label}
      </h2>
      <IconButton name="chevron-right" size={16} onClick={onNext} label={nextLabel} />
    </div>
  );
}

// 빈 상태 그림(Lottie 128 캔버스). 습관은 연속 기록 1단계(얼음)를 미리 보여 준다
const EMPTY_ART = { today: EMPTY_TODAY, tasks: EMPTY_TASKS, habits: EMPTY_HABITS };

/**
 * 빈 상태 한 가지 구성: 흰 카드 안 그림 112 · 제목 18 SemiBold · 설명 14/20 · soft 버튼 하나(44px).
 * 버튼은 할 일 = 잎 soft, 습관 = 베리 soft. 데이터가 0개인 화면은 검색·필터·기간 이동 줄을 숨기고 이 카드만 둔다
 */
export function EmptyState({
  art,
  title,
  body,
  action,
}: {
  art: keyof typeof EMPTY_ART;
  title: string;
  body: string;
  action: { label: string; tone: 'habit' | 'task'; onClick: () => void };
}) {
  return (
    <ListGroup className="flex flex-col items-center p-6 text-center">
      <Lottie data={EMPTY_ART[art]} size={112} loop />
      <h2 className="mt-2 text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-[270px] text-sm whitespace-pre-line text-muted">{body}</p>
      <button
        type="button"
        onClick={action.onClick}
        className={cn(
          'mt-4 flex h-11 items-center gap-1.5 rounded-full px-4 text-base font-semibold active:opacity-80',
          action.tone === 'habit' ? 'bg-accent-soft text-accent-ink' : 'bg-task-soft text-task-ink',
        )}
      >
        <Icon name="plus" size={16} />
        {action.label}
      </button>
    </ListGroup>
  );
}

/** 검색창. 48px 흰 칸(테두리 없이 옅은 그림자, 다크는 1px 윤곽선) 안 돋보기 */
export function SearchField(props: Omit<React.ComponentProps<typeof Input>, 'className' | 'type'>) {
  return (
    <div className="flex h-12 items-center gap-2 rounded-2xl bg-field pl-4 shadow-card">
      <Icon name="search" size={16} className="text-muted" />
      <div className="min-w-0 flex-1">
        <Input
          type="search"
          enterKeyHint="search"
          className="min-h-11 rounded-none border-0 bg-transparent px-0 pr-2 focus:border-0"
          {...props}
        />
      </div>
    </div>
  );
}

const ACTION = {
  primary: 'bg-accent text-white',
  plain: 'bg-default',
  danger: 'bg-danger-soft text-danger-ink',
} as const;

/** 폼·화면 하단의 큰 알약 버튼(48px, size="lg"는 56px). icon을 주면 글자 앞에 16px 글리프를 붙인다 */
export function ActionButton({
  label,
  onClick,
  tone = 'primary',
  size = 'md',
  icon,
}: {
  label: string;
  onClick: () => void;
  tone?: keyof typeof ACTION;
  size?: 'md' | 'lg';
  icon?: IconName;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center justify-center gap-2 rounded-full px-4 font-semibold active:opacity-70',
        size === 'lg' ? 'h-14 text-lg' : 'h-12 text-base',
        ACTION[tone],
      )}
    >
      {icon && <Icon name={icon} size={16} />}
      {label}
    </button>
  );
}

/** 켜고 끄는 스위치. 트랙 51×31 안 27px 손잡이. 켜짐은 베리, 꺼짐은 track. 손잡이는 220ms 동안 미끄러진다 */
export function Toggle({ value, onValueChange, label }: { value: boolean; onValueChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      onClick={() => onValueChange(!value)}
      className={cn(
        'hit-8 h-[31px] w-[51px] shrink-0 rounded-full p-0.5 transition-colors duration-[220ms] ease-standard',
        value ? 'bg-accent' : 'bg-track',
      )}
      role="switch"
      aria-checked={value}
      aria-label={label}
    >
      <span
        className={cn(
          'block size-[27px] rounded-full bg-white shadow-thumb transition-transform duration-[220ms] ease-standard',
          value && 'translate-x-5',
        )}
      />
    </button>
  );
}
