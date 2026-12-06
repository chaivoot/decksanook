import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';
import { GameTag } from '../components/GameTag';
import { Icon } from '../components/Icon';
import type { GameKey } from '../data/games';
import './Gyms.css';

const gyms: {
  id: string; name: string; area: string; dist: string; open: string; isOpen: boolean;
  games: GameKey[]; seats: string; extras: string; next: string;
}[] = [
  { id: 'tohklang-samyan', name: 'โต๊ะกลาง สามย่าน', area: 'ปทุมวัน', dist: '1.2 กม.', open: 'เปิดอยู่ · ปิด 23:00', isOpen: true, games: ['pkm', 'op', 'ygo'], seats: '12 โต๊ะ', extras: 'รับซื้อการ์ด · ขายซิงเกิล', next: 'วันนี้ 19:00 Weekly Swiss' },
  { id: 'side-deck-ari', name: 'Side Deck อารีย์', area: 'พญาไท', dist: '3.4 กม.', open: 'เปิดอยู่ · ปิด 22:00', isOpen: true, games: ['op', 'dg', 'pkm'], seats: '8 โต๊ะ', extras: 'ขายซิงเกิล', next: 'พรุ่งนี้ 18:30 Store Tournament' },
  { id: 'card-baanna-ladprao', name: 'การ์ดบ้านนา ลาดพร้าว', area: 'จตุจักร', dist: '6.0 กม.', open: 'เปิด 13:00 พรุ่งนี้', isOpen: false, games: ['dg', 'pkm'], seats: '16 โต๊ะ', extras: 'รับซื้อการ์ด', next: 'อ. 8 ธ.ค. 19:30 มือใหม่หัดแข่ง' },
  { id: 'mana-corner-bangna', name: 'Mana Corner บางนา', area: 'บางนา', dist: '11 กม.', open: 'เปิดอยู่ · ปิด 21:00', isOpen: true, games: ['mtg', 'ygo'], seats: '6 โต๊ะ', extras: 'ขายซิงเกิล', next: 'ศ. 11 ธ.ค. 19:00 Friday Night' },
];

const toggles = [
  { key: 'tables', label: 'มีโต๊ะเล่น' },
  { key: 'buys', label: 'รับซื้อการ์ด' },
  { key: 'singles', label: 'ขายซิงเกิล' },
] as const;

type ToggleKey = (typeof toggles)[number]['key'];

function Pin({ x, y, selected }: { x: number; y: number; selected?: boolean }) {
  // Pin tip sits at (x, y).
  return selected ? (
    <g>
      <path d={`M${x} ${y}s-13-11-13-21a13 13 0 0 1 26 0c0 10-13 21-13 21z`} fill="#C8F25A" />
      <circle cx={x} cy={y - 21} r="4.5" fill="#141A05" />
    </g>
  ) : (
    <g>
      <path d={`M${x} ${y}s-11-9-11-18a11 11 0 0 1 22 0c0 9-11 18-11 18z`} fill="#EEF0F4" />
      <circle cx={x} cy={y - 18} r="4" fill="#0F1218" />
    </g>
  );
}

export function Gyms() {
  const [view, setView] = useState<'map' | 'list'>('map');
  const [filters, setFilters] = useState<Record<ToggleKey, boolean>>({ tables: true, buys: false, singles: false });

  return (
    <div className="screen gyms">
      <header className="gyms__header">
        <h1 className="page-title gyms__title">ค้นหาร้าน</h1>
        <div role="group" aria-label="มุมมอง" className="view-switch">
          <button aria-pressed={view === 'map'} onClick={() => setView('map')}>
            <Icon name="map" size={16} />แผนที่
          </button>
          <button aria-pressed={view === 'list'} onClick={() => setView('list')}>
            <Icon name="list" size={16} />รายการ
          </button>
        </div>
      </header>

      <div className="gyms__pad">
        <label className="search">
          <Icon name="search" />
          <input type="search" aria-label="ค้นหาร้าน" placeholder="ชื่อร้าน เขต หรือสถานี" />
        </label>
      </div>

      <div role="group" aria-label="ตัวกรอง" className="gyms__filters">
        <button className="filter">เกม: Pokémon<Icon name="chevronDown" size={14} strokeWidth={2} /></button>
        <button className="filter">กรุงเทพฯ · ทุกเขต<Icon name="chevronDown" size={14} strokeWidth={2} /></button>
        {toggles.map((t) => (
          <button
            key={t.key}
            className="filter"
            aria-pressed={filters[t.key]}
            onClick={() => setFilters((f) => ({ ...f, [t.key]: !f[t.key] }))}
          >
            {filters[t.key] && <Icon name="check" size={14} strokeWidth={2.4} />}
            {t.label}
          </button>
        ))}
      </div>

      {view === 'map' && (
        <div className="gyms__map">
          <svg viewBox="0 0 350 250" preserveAspectRatio="xMidYMid slice" role="img" aria-label="แผนที่ร้านใกล้คุณ 4 ร้าน">
            <path d="M-10 70 C80 60 150 110 360 90" stroke="#232A36" strokeWidth="14" fill="none" />
            <path d="M120 -10 C130 80 100 160 140 260" stroke="#232A36" strokeWidth="10" fill="none" />
            <path d="M-10 190 L360 170" stroke="#1E2430" strokeWidth="8" fill="none" />
            <path d="M250 -10 L230 260" stroke="#1E2430" strokeWidth="6" fill="none" />
            <path d="M0 130 C90 140 200 120 360 140" stroke="#1C3A4A" strokeWidth="18" fill="none" opacity="0.7" />
            <circle cx="168" cy="118" r="26" fill="#4FB3FF" opacity="0.12" />
            <circle cx="168" cy="118" r="7" fill="#4FB3FF" stroke="#0F1218" strokeWidth="3" />
            <Pin x={96} y={92} selected />
            <Pin x={226} y={66} />
            <Pin x={268} y={186} />
            <Pin x={60} y={214} />
          </svg>
          <div className="gyms__map-label">โต๊ะกลาง สามย่าน · 1.2 กม.</div>
          <button className="icon-btn gyms__locate" aria-label="ไปยังตำแหน่งของฉัน"><Icon name="locate" /></button>
        </div>
      )}

      <div className="gyms__count">
        <span>พบ <strong>{gyms.length}</strong> ร้าน เรียงตามระยะทาง</span>
        <button>เปลี่ยนการเรียง</button>
      </div>

      <div className="gyms__list">
        {gyms.map((g) => (
          <Link key={g.id} to={`/gyms/${g.id}`} className="card gym-card">
            <div className="gym-card__top">
              <div className="gym-card__thumb stripes" aria-hidden="true" />
              <div className="gym-card__info">
                <span className="gym-card__name">{g.name}</span>
                <span className="gym-card__area">{g.area} · {g.dist}</span>
                <span className={`gym-card__open${g.isOpen ? '' : ' is-closed'}`}>{g.open}</span>
              </div>
              <Icon name="chevronRight" size={18} strokeWidth={2} className="gym-card__chevron" />
            </div>
            <div className="tag-row">
              {g.games.map((key) => <GameTag key={key} game={key} />)}
            </div>
            <div className="gym-card__facts">
              <span><Icon name="table" size={15} />{g.seats}</span>
              <span>{g.extras}</span>
            </div>
            <div className="gym-card__next">
              <Icon name="calendar" size={15} />
              <span className="muted">อีเวนต์ถัดไป</span>
              <span className="gym-card__next-text">{g.next}</span>
            </div>
          </Link>
        ))}
      </div>

      <BottomNav />
    </div>
  );
}
