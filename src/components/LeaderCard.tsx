import { Link } from 'react-router-dom';
import { Avatar } from './Avatar';
import { Icon } from './Icon';

type Props = { to: string; label: string; note?: string; name: string; sub: string; pts: number };

/** The top player of a shop (or of everything) for the current period. */
export function LeaderCard({ to, label, note, name, sub, pts }: Props) {
  return (
    <Link to={to} className="leader-card">
      <div className="leader-card__inner">
        <div className="leader-card__top">
          <span className="leader-card__label">{label}</span>
          {note && <span className="section-note">{note}</span>}
        </div>
        <div className="leader-card__main">
          <Avatar initial={name.charAt(0)} size={64} radius={16} fontSize={26} display>
            <span className="leader-card__cup"><Icon name="cup" size={15} strokeWidth={2.2} /></span>
          </Avatar>
          <div className="leader-card__who">
            <span className="leader-card__name">{name}</span>
            <span className="leader-card__handle">{sub}</span>
          </div>
          <div className="leader-card__score">
            <div className="leader-card__pts">{pts}</div>
            <div className="section-note">แต้ม</div>
          </div>
        </div>
      </div>
    </Link>
  );
}
