import { GAMES, type GameKey } from '../data/games';

type Props = { game: GameKey; label?: string; className?: string };

export function GameTag({ game, label, className = '' }: Props) {
  const g = GAMES[game];
  return (
    <span className={`game-tag ${className}`} style={{ background: g.bg, color: g.color }}>
      <span className="game-tag__dot" />
      {label ?? g.name}
    </span>
  );
}
