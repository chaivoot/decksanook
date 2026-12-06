import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PERIODS, record, useLoad, type Period, type RankRowData } from '../lib/tournament';
import { Icon } from './Icon';
import { LeaderCard } from './LeaderCard';
import { RankRow } from './RankRow';

/** A shop's own ranking: its Gym Leader and the players right behind them. */
export function ShopRanking({ shopId, shopName }: { shopId: string; shopName: string }) {
  const [period, setPeriod] = useState<Period>('week');
  const { data, loading } = useLoad<RankRowData[]>(`/rankings?shop=${encodeURIComponent(shopId)}&period=${period}&limit=6`);
  const rows = data ?? [];
  const leader = rows[0];
  const all = `/rankings?shop=${encodeURIComponent(shopId)}`;

  return (
    <section className="section shop-ranking">
      <div className="section-head section-head--center">
        <h2 className="section-title">Ranking ประจำร้าน</h2>
        <div role="tablist" aria-label="ช่วงเวลา" className="mini-switch">
          {PERIODS.map(([key, label]) => (
            <button key={key} role="tab" aria-selected={period === key} onClick={() => setPeriod(key)}>{label}</button>
          ))}
        </div>
      </div>
      {!loading && rows.length === 0 && (
        <p className="empty-note">ยังไม่มีผลแข่งของร้านนี้ในช่วงนี้ แต้มจะขึ้นเมื่อมีแมตช์ที่ยืนยันผลในงานของร้าน</p>
      )}
      {leader && (
        <LeaderCard
          to={`/players/${leader.userId}`}
          label="GYM LEADER"
          note={shopName}
          name={leader.name}
          sub={`${record(leader)} · ร่วม ${leader.events} งาน`}
          pts={leader.points}
        />
      )}
      {rows.length > 1 && (
        <div className="list-card">
          {rows.slice(1, 6).map((r, i) => (
            <RankRow key={r.userId} entry={{ no: i + 2, name: r.name, gym: `${record(r)} · ร่วม ${r.events} งาน`, pts: r.points, to: `/players/${r.userId}` }} />
          ))}
        </div>
      )}
      {rows.length > 0 && (
        <Link to={all} className="shop-ranking__all">ดู ranking ของร้านนี้ทั้งหมด<Icon name="chevronRight" size={16} strokeWidth={2} /></Link>
      )}
    </section>
  );
}
