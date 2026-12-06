import type { CSSProperties, ReactNode } from 'react';

type Props = {
  initial: string;
  size: number;
  radius: number;
  fontSize?: number;
  /** Use the display face (large avatars). */
  display?: boolean;
  style?: CSSProperties;
  children?: ReactNode;
};

/** Placeholder avatar: the player's first letter on a rounded square. */
export function Avatar({ initial, size, radius, fontSize, display, style, children }: Props) {
  return (
    <span
      className={`avatar${display ? ' avatar--display' : ''}`}
      style={{ width: size, height: size, borderRadius: radius, fontSize, ...style }}
    >
      {initial}
      {children}
    </span>
  );
}
