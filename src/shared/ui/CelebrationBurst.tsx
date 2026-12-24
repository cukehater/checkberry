const COUNT = 12;
const COLORS = ['bg-accent', 'bg-success', 'bg-accent-ink', 'bg-warning'];

/** 모두 완료한 순간 링 밖으로 베리 12개가 퍼진다. 동작 줄이기면 보이지 않는다. 다시 터뜨리려면 key를 바꾼다 */
export function CelebrationBurst({ size }: { size: number }) {
  return (
    <div className="pointer-events-none relative motion-reduce:hidden" style={{ width: size, height: size }} aria-hidden>
      {Array.from({ length: COUNT }, (_, i) => {
        const angle = (i / COUNT) * Math.PI * 2 + 0.2;
        const radius = size * (0.6 + (i % 3) * 0.055);
        const dot = Math.round(size * (0.043 + (i % 3) * 0.014));
        return (
          <div
            key={i}
            className={`absolute animate-burst rounded-full ${COLORS[i % COLORS.length]}`}
            style={
              {
                width: dot,
                height: dot,
                left: (size - dot) / 2,
                top: (size - dot) / 2,
                animationDelay: `${(i % 4) * 25}ms`,
                '--dx': `${Math.cos(angle) * radius}px`,
                '--dy': `${Math.sin(angle) * radius}px`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
