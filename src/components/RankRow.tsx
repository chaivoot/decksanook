import { Avatar } from './Avatar';
import { Trend, type TrendDir } from './Trend';

export type RankEntry = {
  no: number;
  name: string;
  gym: string;
  pts: number;
  dir: TrendDir;
  move?: number;
};

type Props = { entry: RankEntry; dense?: boolean; as?: 'div' | 'li' };

export function RankRow({ entry, dense, as: Tag = 'div' }: Props) {
  return (
    <Tag className={`list-row rank-row${dense ? ' rank-row--dense' : ''}`}>
      <span className={`rank-row__no${entry.no === 1 ? ' rank-row__no--first' : ''}`}>{entry.no}</span>
      <Avatar initial={entry.name.charAt(0)} size={dense ? 36 : 38} radius={10} />
      <div className="rank-row__who">
        <span className="rank-row__name">{entry.name}</span>
        <span className="rank-row__gym">{entry.gym}</span>
      </div>
      <Trend dir={entry.dir} move={entry.move} />
      <span className="rank-row__pts">{entry.pts}</span>
    </Tag>
  );
}
