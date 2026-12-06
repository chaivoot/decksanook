import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

type Props = { size?: number; fontSize?: number; children?: ReactNode; className?: string };

export function Logo({ size = 28, fontSize = 20, children, className = '' }: Props) {
  return (
    <Link to="/" className={`logo ${className}`}>
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <rect x="3" y="6" width="13" height="18" rx="3" transform="rotate(-12 10 15)" fill="#232936" stroke="#C8F25A" strokeWidth="1.6" />
        <rect x="11" y="3" width="13" height="18" rx="3" transform="rotate(8 17 12)" fill="#C8F25A" />
      </svg>
      <span className="logo__word" style={{ fontSize }}>
        Deck<span>Sanook</span>
      </span>
      {children}
    </Link>
  );
}
