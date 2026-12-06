import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { BottomNav } from '../components/BottomNav';
import { Icon } from '../components/Icon';
import { RankRow, type RankEntry } from '../components/RankRow';
import { Trend } from '../components/Trend';
import { GAMES } from '../data/games';
import './Rankings.css';

// Shown in podium order: 2nd, 1st, 3rd.
const podium = [
  { label: '#2', name: 'มายด์', gym: 'Side Deck อารีย์', pts: 38, height: 196 },
  { label: '#1 GYM LEADER', name: 'ภูมิ', gym: 'โต๊ะกลาง สามย่าน', pts: 42, height: 232, first: true },
  { label: '#3', name: 'โอ๊ต', gym: 'การ์ดบ้านนา', pts: 35, height: 180 },
];

const rest: RankEntry[] = [
  { no: 4, name: 'เฟิร์น', gym: 'โต๊ะกลาง สามย่าน', pts: 31, dir: 'up', move: 4 },
  { no: 5, name: 'บอส', gym: 'Side Deck อารีย์', pts: 29, dir: 'down', move: 2 },
  { no: 6, name: 'นัท', gym: 'โต๊ะกลาง สามย่าน', pts: 26, dir: 'up', move: 1 },
  { no: 7, name: 'ปาล์ม', gym: 'การ์ดบ้านนา', pts: 25, dir: 'new' },
  { no: 8, name: 'แบงค์', gym: 'โต๊ะกลาง สามย่าน', pts: 22, dir: 'down', move: 3 },
  { no: 9, name: 'วิว', gym: 'Side Deck อารีย์', pts: 22, dir: 'up', move: 2 },
  { no: 10, name: 'เจ', gym: 'การ์ดบ้านนา', pts: 22, dir: 'down', move: 1 },
  { no: 11, name: 'ใบเตย', gym: 'โต๊ะกลาง สามย่าน', pts: 20, dir: 'up', move: 6 },
  { no: 12, name: 'ก้อง', gym: 'Mana Corner บางนา', pts: 19, dir: 'down', move: 4 },
  { no: 13, name: 'ต้น', gym: 'Side Deck อารีย์', pts: 19, dir: 'new' },
];

export function Rankings() {
  const [period, setPeriod] = useState<'week' | 'season'>('week');

  return (
    <div className="screen rankings">
      <header className="rankings__header">
        <h1 className="page-title rankings__title">Ranking</h1>
        <div role="tablist" aria-label="ช่วงเวลา" className="period-switch">
          <button role="tab" aria-selected={period === 'week'} onClick={() => setPeriod('week')}>สัปดาห์นี้</button>
          <button role="tab" aria-selected={period === 'season'} onClick={() => setPeriod('season')}>Season ธ.ค.-ก.พ.</button>
        </div>
      </header>

      <div className="rankings__filters">
        <button className="rankings__select">
          <span className="rankings__select-game">
            <span className="rankings__select-dot" style={{ background: GAMES.pkm.color }} />Pokémon
          </span>
          <Icon name="chevronDown" size={14} strokeWidth={2} />
        </button>
        <button className="rankings__select">ทุกร้าน<Icon name="chevronDown" size={14} strokeWidth={2} /></button>
      </div>

      <div className="rankings__reset">
        <span className="muted">สัปดาห์ 30 พ.ย.-6 ธ.ค.</span>
        <strong>รีเซ็ตใน 10 ชม. 24 นาที</strong>
      </div>

      <section aria-label="Top 3" className="podium">
        {podium.map((p) => (
          <Link key={p.label} to="/profile" className={`podium__spot${p.first ? ' is-first' : ''}`}>
            <div className="podium__card" style={{ height: p.height }}>
              <span className="podium__label">{p.label}</span>
              <Avatar initial={p.name.charAt(0)} size={p.first ? 60 : 48} radius={14} fontSize={22} display />
              <span className="podium__name">{p.name}</span>
              <span className="podium__gym">{p.gym}</span>
              <span className="podium__pts">{p.pts}</span>
            </div>
          </Link>
        ))}
      </section>

      <ol start={4} className="list-card rankings__list">
        {rest.map((r) => <RankRow key={r.no} entry={r} dense as="li" />)}
      </ol>

      <Link to="/profile" className="my-rank">
        <div className="my-rank__top">
          <span className="my-rank__no">#14</span>
          <span className="my-rank__text">คุณ · 18 แต้ม</span>
          <Trend dir="up" move={5} />
        </div>
        <div className="progress my-rank__track"><div className="progress__bar" style={{ width: '72%' }} /></div>
        <span className="section-note">อีก 4 แต้มติด Top 10 · มาร่วมอีก 1 งานก็ถึง</span>
      </Link>

      <BottomNav />
    </div>
  );
}
