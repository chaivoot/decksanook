import { Link } from 'react-router-dom';
import { Avatar } from './Avatar';
import { Trend, type TrendDir } from './Trend';

export type RankEntry = {
  no: number;
  name: string;
  gym: string;
  pts: number;
  dir?: TrendDir;
  move?: number;
  /** Player profile to open. */
  to?: string;
};

type Props = { entry: RankEntry; dense?: boolean; as?: 'div' | 'li'; highlight?: boolean };

export function RankRow({ entry, dense, as: Tag = 'div', highlight }: Props) {
  const body = (
    <>
      <span className={`rank-row__no${entry.no === 1 ? ' rank-row__no--first' : ''}`}>{entry.no}</span>
      <Avatar initial={entry.name.charAt(0)} size={dense ? 36 : 38} radius={10} />
      <div className="rank-row__who">
        <span className="rank-row__name">{entry.name}</span>
        <span className="rank-row__gym">{entry.gym}</span>
      </div>
      {entry.dir && <Trend dir={entry.dir} move={entry.move} />}
      <span className="rank-row__pts">{entry.pts}</span>
    </>
  );
  const className = `list-row rank-row${dense ? ' rank-row--dense' : ''}${highlight ? ' is-me' : ''}`;
  if (!entry.to) return <Tag className={className}>{body}</Tag>;
  return <Tag className="rank-row__wrap"><Link to={entry.to} className={className}>{body}</Link></Tag>;
}
