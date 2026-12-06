export type TrendDir = 'up' | 'down' | 'same' | 'new';

/** Rank movement since last week. */
export function Trend({ dir, move }: { dir: TrendDir; move?: number }) {
  return (
    <span className={`trend trend--${dir}`}>
      {dir === 'up' && (
        <svg width="10" height="10" viewBox="0 0 10 10" role="img" aria-label="ขึ้น">
          <path d="M5 1l4 7H1z" fill="currentColor" />
        </svg>
      )}
      {dir === 'down' && (
        <svg width="10" height="10" viewBox="0 0 10 10" role="img" aria-label="ลง">
          <path d="M5 9 1 2h8z" fill="currentColor" />
        </svg>
      )}
      {(dir === 'up' || dir === 'down') && move}
      {dir === 'same' && '-'}
      {dir === 'new' && 'ใหม่'}
    </span>
  );
}
