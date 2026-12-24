import emojis from 'emojibase-data/ko/compact.json';
import messages from 'emojibase-data/ko/messages.json';
import { useDeferredValue, useRef, useState } from 'react';
import { useRecent } from '@/shared/db';
import { cn } from '@/shared/lib';
import { IconButton, Modal, SearchField } from '@/shared/ui';

// 피부색 조각 같은 구성 요소(2)는 혼자 고를 이모지가 아니다
const COMPONENT = 2;
// 묶음 이름과 탭에 보일 대표 이모지(묶음 번호 순)
const TAB_GLYPH = ['😀', '👋', '', '🐻', '🍎', '✈️', '⚽', '💡', '❤️', '🏁'];
const GROUPS = messages.groups
  .filter((g) => g.order !== COMPONENT)
  .map((g) => ({
    id: g.order,
    title: g.message,
    glyph: TAB_GLYPH[g.order],
    items: emojis.filter((e) => e.group === g.order).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
  }));
const ALL = GROUPS.flatMap((g) => g.items);
const LABELS = new Map(ALL.map((e) => [e.unicode, e.label]));

function Grid({ items, selected, onPick }: { items: string[]; selected: string; onPick: (emoji: string) => void }) {
  return (
    <div className="grid grid-cols-7">
      {items.map((e) => (
        <button
          key={e}
          type="button"
          onClick={() => onPick(e)}
          className={cn(
            'flex aspect-square items-center justify-center rounded-xl text-2xl active:bg-default',
            e === selected && 'bg-accent-soft',
          )}
          aria-label={LABELS.get(e)}
          aria-pressed={e === selected}
        >
          {e}
        </button>
      ))}
    </div>
  );
}

/** 할 일 제목 이모지 선택 창. 검색(한국어 이름·태그), 최근 사용 8개, 묶음별 목록과 바로 가기 탭. 데이터가 커서 처음 열 때만 불러온다 */
export function EmojiSheet({
  emoji,
  onSelect,
  onClose,
}: {
  emoji: string;
  /** 빈 글자면 이모지를 없앤다 */
  onSelect: (emoji: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const q = useDeferredValue(query.trim().toLowerCase());
  const [recent, addRecent] = useRecent('recentEmojis');
  const list = useRef<HTMLDivElement>(null);
  const pick = (e: string) => {
    if (e) addRecent(e);
    onSelect(e);
    onClose();
  };
  const found = q ? ALL.filter((e) => e.label.includes(q) || e.tags?.some((t) => t.includes(q))).map((e) => e.unicode) : [];
  const title = 'px-2 pt-3 pb-1 text-sm font-semibold';

  return (
    <Modal label="이모지 고르기" sheet onClose={onClose} className="flex h-[70%] flex-col bg-sheet">
      <div className="flex shrink-0 items-center justify-between pt-3 pr-4 pl-5">
        <h2 className="text-lg font-semibold">이모지 고르기</h2>
        <div className="-mr-0.5 flex gap-1">
          {emoji && (
            <button
              type="button"
              onClick={() => pick('')}
              className="hit-4 my-1 h-9 rounded-full bg-danger-soft px-4 text-sm font-semibold text-danger-ink active:opacity-70"
            >
              이모지 없애기
            </button>
          )}
          <IconButton name="close" size={16} onClick={onClose} label="닫기" />
        </div>
      </div>
      <div className="shrink-0 px-4 pt-2 pb-1">
        <SearchField value={query} onValueChange={setQuery} placeholder="찾기 (예: 운동, 커피)" aria-label="이모지 찾기" />
      </div>
      <div ref={list} className="min-h-0 flex-1 overflow-y-auto px-3 pb-[calc(var(--keyboard)+16px)]">
        {q ? (
          found.length ? (
            <Grid items={found} selected={emoji} onPick={pick} />
          ) : (
            <p className="py-10 text-center text-sm text-muted">찾는 이모지가 없어요.</p>
          )
        ) : (
          <>
            {recent.length > 0 && (
              <section>
                <h3 className={title}>최근 사용</h3>
                <Grid items={recent} selected={emoji} onPick={pick} />
              </section>
            )}
            {GROUPS.map((g) => (
              // 화면 밖 묶음은 그리지 않는다. 자리는 줄 수로 어림한다(7열)
              <section
                key={g.id}
                data-group={g.id}
                className="[content-visibility:auto]"
                style={{ containIntrinsicSize: `auto ${Math.ceil(g.items.length / 7) * 52 + 36}px` }}
              >
                <h3 className={title}>{g.title}</h3>
                <Grid items={g.items.map((e) => e.unicode)} selected={emoji} onPick={pick} />
              </section>
            ))}
          </>
        )}
      </div>
      {!q && (
        <div className="flex shrink-0 border-t-[0.5px] border-separator px-2 pt-1 pb-[max(var(--safe-bottom),8px)]">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => list.current?.querySelector(`[data-group="${g.id}"]`)?.scrollIntoView()}
              className="h-11 flex-1 text-xl active:opacity-60"
              aria-label={`${g.title} 보기`}
            >
              {g.glyph}
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}
