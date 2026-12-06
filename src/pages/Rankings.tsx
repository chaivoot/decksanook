import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { BottomNav } from '../components/BottomNav';
import { RankRow } from '../components/RankRow';
import { GAMES, type GameKey } from '../data/games';
import { useShops } from '../data/shops';
import { useAuth } from '../lib/auth';
import { PERIODS, record, useLoad, type Period, type RankRowData, type ShopLeader } from '../lib/tournament';
import './Rankings.css';

const GAME_KEYS = Object.keys(GAMES) as GameKey[];
const periodNote: Record<Period, string> = {
  week: 'นับจากวันจันทร์ รีเซ็ตทุกจันทร์ 00:00',
  month: 'นับจากวันที่ 1 ของเดือนนี้',
  all: 'รวมทุกงานตั้งแต่เริ่มเก็บแต้ม',
};
const ALL = 'all';

/** Rankings belong to a shop first; the combined ranking across shops is a secondary view. */
export function Rankings() {
  const { user } = useAuth();
  const { shops } = useShops();
  const [params, setParams] = useSearchParams();
  const [period, setPeriod] = useState<Period>('week');
  const [game, setGame] = useState<GameKey | ''>('');

  // Shops that have any confirmed result, busiest first.
  const { data: active } = useLoad<ShopLeader[]>('/rankings/leaders?period=all');
  const { data: me } = useLoad<{ shops: { id: string }[] }>(user ? `/players/${user.id}` : null);
  const chosen = params.get('shop');
  // Without an explicit choice: the player's own shop, else the busiest one.
  const ready = Boolean(chosen) || (active !== null && (!user || me !== null));
  const shop = chosen ?? me?.shops[0]?.id ?? active?.[0]?.shopId ?? ALL;
  const setShop = (id: string) => setParams({ shop: id }, { replace: true });

  const shopOptions = (active ?? []).map((l) => ({ id: l.shopId, name: l.shopName }));
  if (shop !== ALL && !shopOptions.some((o) => o.id === shop)) {
    shopOptions.unshift({ id: shop, name: shops.find((s) => s.id === shop)?.name ?? shop });
  }
  const shopName = shopOptions.find((o) => o.id === shop)?.name;

  const query = new URLSearchParams({ period, ...(game && { game }), ...(shop !== ALL && { shop }) });
  const { data, error, loading } = useLoad<RankRowData[]>(ready ? `/rankings?${query}` : null, 30000);

  const rows = data ?? [];
  const hasPodium = rows.length >= 3;
  // Podium order on screen: 2nd, 1st, 3rd.
  const podium = hasPodium ? [
    { row: rows[1], label: '#2', height: 196 },
    { row: rows[0], label: shop === ALL ? '#1' : '#1 GYM LEADER', height: 232, first: true },
    { row: rows[2], label: '#3', height: 180 },
  ] : [];
  const rest = hasPodium ? rows.slice(3) : rows;
  const offset = hasPodium ? 4 : 1;
  const myIndex = user ? rows.findIndex((r) => r.userId === user.id) : -1;
  const mine = myIndex >= 0 ? rows[myIndex] : null;
  const next = myIndex > 0 ? rows[myIndex - 1] : null;

  return (
    <div className="screen rankings">
      <header className="rankings__header">
        <h1 className="page-title rankings__title">{shop === ALL ? 'Ranking รวมทุกร้าน' : 'Ranking ประจำร้าน'}</h1>
        {shop !== ALL && shopName && <Link to={`/gyms/${encodeURIComponent(shop)}`} className="rankings__shop">{shopName}</Link>}
        <div role="tablist" aria-label="ช่วงเวลา" className="period-switch">
          {PERIODS.map(([key, label]) => (
            <button key={key} role="tab" aria-selected={period === key} onClick={() => setPeriod(key)}>{label}</button>
          ))}
        </div>
      </header>

      <div className="rankings__filters">
        <select className="rankings__select rankings__select--shop" aria-label="ร้าน" value={shop} onChange={(e) => setShop(e.target.value)}>
          {shopOptions.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          <option value={ALL}>รวมทุกร้าน</option>
        </select>
        <select className="rankings__select" aria-label="เกม" value={game} onChange={(e) => setGame(e.target.value as GameKey | '')}>
          <option value="">ทุกเกม</option>
          {GAME_KEYS.map((g) => <option key={g} value={g}>{GAMES[g].name}</option>)}
        </select>
      </div>

      <div className="rankings__reset">
        <span className="muted">{periodNote[period]}</span>
        <strong>ชนะ +2 · เสมอ +1 · ร่วมงาน +3</strong>
      </div>

      {(error || (ready && !loading && rows.length === 0)) && (
        <div className="section">
          <p className="empty-note">{error || (shop === ALL ? 'ยังไม่มีผลแข่งในช่วงนี้ แต้มจะขึ้นทันทีเมื่อมีแมตช์ที่ยืนยันผลแล้ว' : 'ร้านนี้ยังไม่มีผลแข่งในช่วงนี้ ลองเปลี่ยนช่วงเวลา หรือเลือกร้านอื่น')}</p>
        </div>
      )}

      {hasPodium && (
        <section aria-label="Top 3" className="podium">
          {podium.map((p) => (
            <Link key={p.label} to={`/players/${p.row.userId}`} className={`podium__spot${p.first ? ' is-first' : ''}`}>
              <div className="podium__card" style={{ height: p.height }}>
                <span className="podium__label">{p.label}</span>
                <Avatar initial={p.row.name.charAt(0)} size={p.first ? 60 : 48} radius={14} fontSize={22} display />
                <span className="podium__name">{p.row.name}</span>
                <span className="podium__gym">{shop === ALL ? p.row.shop ?? '' : record(p.row)}</span>
                <span className="podium__pts">{p.row.points}</span>
              </div>
            </Link>
          ))}
        </section>
      )}

      {rest.length > 0 && (
        <ol start={offset} className="list-card rankings__list">
          {rest.map((r, i) => (
            <RankRow
              key={r.userId}
              as="li"
              dense
              highlight={r.userId === user?.id}
              entry={{ no: i + offset, name: r.name, gym: [shop === ALL ? r.shop : null, record(r), `ร่วม ${r.events} งาน`].filter(Boolean).join(' · '), pts: r.points, to: `/players/${r.userId}` }}
            />
          ))}
        </ol>
      )}

      {mine && (
        <Link to="/profile" className="my-rank">
          <div className="my-rank__top">
            <span className="my-rank__no">#{myIndex + 1}</span>
            <span className="my-rank__text">คุณ · {mine.points} แต้ม</span>
          </div>
          {next && (
            <>
              <div className="progress my-rank__track"><div className="progress__bar" style={{ width: `${Math.round((mine.points / Math.max(next.points, 1)) * 100)}%` }} /></div>
              <span className="section-note">อีก {next.points - mine.points + 1} แต้มแซงอันดับ {myIndex} · มาร่วมอีก 1 งานได้ +3</span>
            </>
          )}
        </Link>
      )}

      <BottomNav />
    </div>
  );
}
