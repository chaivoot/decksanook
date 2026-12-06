import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';
import { GameTag } from '../components/GameTag';
import { Icon } from '../components/Icon';
import { GAMES, type GameKey } from '../data/games';
import { ShopCover } from '../components/ShopCover';
import { ShopSearch } from '../components/ShopSearch';
import { gameCounts, provinceCounts, shopArea, useShops } from '../data/shops';
import './Gyms.css';

const PAGE_SIZE = 30;

export function Gyms() {
  const { shops: SHOPS } = useShops();
  const PROVINCES = useMemo(() => provinceCounts(SHOPS), [SHOPS]);
  const GAME_COUNTS = useMemo(() => gameCounts(SHOPS), [SHOPS]);
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [game, setGame] = useState<GameKey | ''>('');
  const [province, setProvince] = useState(params.get('province') ?? '');
  const [hostsOnly, setHostsOnly] = useState(false);
  const [shown, setShown] = useState(PAGE_SIZE);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SHOPS.filter(
      (s) =>
        (!game || s.games.includes(game)) &&
        (!province || s.province === province) &&
        (!hostsOnly || s.hostsEvents) &&
        (!q || `${s.name} ${s.address} ${s.province ?? ''}`.toLowerCase().includes(q)),
    );
  }, [SHOPS, query, game, province, hostsOnly]);

  // Any filter change starts the list from the top again.
  const resetPage = () => setShown(PAGE_SIZE);

  return (
    <div className="screen gyms">
      <header className="gyms__header">
        <h1 className="page-title gyms__title">ค้นหาร้าน</h1>
      </header>

      <div className="gyms__pad">
        <ShopSearch
          shops={SHOPS}
          value={query}
          onChange={(v) => { setQuery(v); resetPage(); }}
          onPickProvince={(p) => { setProvince(p); setQuery(''); resetPage(); }}
          onSubmit={() => undefined}
        />
      </div>

      <div role="group" aria-label="ตัวกรอง" className="gyms__filters">
        <label className={`filter filter--select${game ? ' is-active' : ''}`}>
          <select aria-label="เกม" value={game} onChange={(e) => { setGame(e.target.value as GameKey | ''); resetPage(); }}>
            <option value="">เกม: ทุกเกม</option>
            {GAME_COUNTS.map(({ game: g }) => <option key={g} value={g}>เกม: {GAMES[g].name}</option>)}
          </select>
          <Icon name="chevronDown" size={14} strokeWidth={2} />
        </label>
        <label className={`filter filter--select${province ? ' is-active' : ''}`}>
          <select aria-label="จังหวัด" value={province} onChange={(e) => { setProvince(e.target.value); resetPage(); }}>
            <option value="">ทุกจังหวัด</option>
            {PROVINCES.map((p) => <option key={p.name} value={p.name}>{p.name} ({p.count})</option>)}
          </select>
          <Icon name="chevronDown" size={14} strokeWidth={2} />
        </label>
        <button className="filter" aria-pressed={hostsOnly} onClick={() => { setHostsOnly((v) => !v); resetPage(); }}>
          {hostsOnly && <Icon name="check" size={14} strokeWidth={2.4} />}
          จัดแข่งในร้าน
        </button>
      </div>

      <section className="gyms__summary" aria-label="ภาพรวมร้านการ์ดเกมในประเทศไทย">
        <span className="gyms__summary-label">ร้านการ์ดเกมในประเทศไทย</span>
        <div className="gyms__summary-main">
          <span className="gyms__summary-number">{SHOPS.length}</span>
          <span className="gyms__summary-unit">ร้าน · {PROVINCES.length} จังหวัด</span>
        </div>
        <dl className="gyms__summary-games">
          {GAME_COUNTS.map(({ game: g, count }) => (
            <div key={g}>
              <dt><span style={{ background: GAMES[g].color }} />{GAMES[g].name}</dt>
              <dd>{count}</dd>
            </div>
          ))}
        </dl>
        <p className="gyms__summary-note">เริ่มต้นจากรายชื่อร้านที่ค่ายการ์ดเกมรับรอง และอัปเดตโดยร้านและทีมงาน ร้านหนึ่งอาจรองรับหลายเกม</p>
      </section>

      <div className="gyms__count">
        <span>พบ <strong>{results.length}</strong> ร้าน เรียงตามจังหวัด</span>
      </div>

      <div className="gyms__list">
        {results.length === 0 && <p className="gyms__empty">ไม่พบร้านที่ตรงกับตัวกรอง</p>}
        {results.slice(0, shown).map((s) => (
          <Link key={s.id} to={`/gyms/${encodeURIComponent(s.id)}`} className="card gym-card">
            <div className="gym-card__top">
              <div className="gym-card__thumb"><ShopCover shop={s} monogramSize={18} /></div>
              <div className="gym-card__info">
                <span className="gym-card__name">{s.name}</span>
                <span className="gym-card__area">{shopArea(s)}</span>
                {s.hours && <span className="gym-card__open">เปิด {s.hours}</span>}
              </div>
              <Icon name="chevronRight" size={18} strokeWidth={2} className="gym-card__chevron" />
            </div>
            <div className="tag-row">
              {s.games.map((key) => <GameTag key={key} game={key} />)}
            </div>
            <div className="gym-card__next">
              {s.hostsEvents ? (
                <>
                  <Icon name="calendar" size={15} />
                  <span className="gym-card__next-text">จัดแข่งในร้าน</span>
                </>
              ) : (
                <span className="muted">ยังไม่มีข้อมูลการจัดแข่ง</span>
              )}
              {s.verified && <span className="gym-card__verified">ยืนยันล่าสุด {s.verified}</span>}
            </div>
          </Link>
        ))}
        {shown < results.length && (
          <button className="btn btn--surface gyms__more" onClick={() => setShown((n) => n + PAGE_SIZE)}>
            แสดงเพิ่ม (เหลืออีก {results.length - shown} ร้าน)
          </button>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
