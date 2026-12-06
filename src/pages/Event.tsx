import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { BottomNav } from '../components/BottomNav';
import { GameTag } from '../components/GameTag';
import { Icon } from '../components/Icon';
import './Event.css';

const tabs = ['ภาพรวม', 'จับคู่ / ผล', 'ตารางคะแนน', 'เด็ค'];

type PairStatus = 'playing' | 'pending' | 'done';

const statusChip: Record<PairStatus, { label: string; tone: string }> = {
  playing: { label: 'กำลังเล่น', tone: 'neutral' },
  pending: { label: 'รอยืนยัน', tone: 'warn' },
  done: { label: 'ยืนยันแล้ว', tone: 'accent' },
};

const pairings: { table: number; a: string; b: string; status: PairStatus; winner?: 'a' | 'b' }[] = [
  { table: 1, a: 'มายด์', b: 'โอ๊ต', status: 'done', winner: 'a' },
  { table: 2, a: 'เฟิร์น', b: 'บอส', status: 'pending', winner: 'b' },
  { table: 3, a: 'แบงค์', b: 'ใบเตย', status: 'done', winner: 'b' },
  { table: 4, a: 'ภูมิ (คุณ)', b: 'นัท', status: 'playing' },
  { table: 5, a: 'ก้อง', b: 'เจ', status: 'playing' },
  { table: 6, a: 'ปาล์ม', b: 'วิว', status: 'pending', winner: 'a' },
];

const standings = [
  { no: 1, name: 'ภูมิ (คุณ)', rec: '2-0-0', pts: 6, me: true },
  { no: 2, name: 'นัท', rec: '2-0-0', pts: 6 },
  { no: 3, name: 'มายด์', rec: '2-0-0', pts: 6 },
  { no: 4, name: 'โอ๊ต', rec: '2-0-0', pts: 6 },
  { no: 5, name: 'เฟิร์น', rec: '1-0-1', pts: 4 },
];

function playerClass(side: 'a' | 'b', winner?: 'a' | 'b') {
  if (!winner) return 'pairing__player';
  return `pairing__player ${winner === side ? 'is-winner' : 'is-loser'}`;
}

export function Event() {
  const [tab, setTab] = useState(1);
  const reported = 7;
  const tables = 12;

  return (
    <div className="screen event">
      <header className="event__header">
        <div className="event__bar">
          <Link to="/gyms/tohklang-samyan" aria-label="กลับไปหน้าร้าน" className="icon-btn icon-btn--ghost event__back">
            <Icon name="chevronLeft" size={22} strokeWidth={2} />
          </Link>
          <span className="live-badge event__live">
            <span className="live-badge__dot live-badge__dot--pulse" />LIVE · รอบ 3/5
          </span>
        </div>
        <div className="event__heading">
          <GameTag game="pkm" label="Pokémon · Swiss 5 รอบ" className="event__tag" />
          <h1 className="page-title event__title">Weekly Swiss คืนวันอาทิตย์</h1>
          <span className="event__meta">โต๊ะกลาง สามย่าน · อา. 6 ธ.ค. 19:00 · 24 คน</span>
        </div>
      </header>

      <div role="tablist" aria-label="ส่วนของอีเวนต์" className="event__tabs">
        {tabs.map((label, i) => (
          <button key={label} role="tab" aria-selected={tab === i} onClick={() => setTab(i)}>{label}</button>
        ))}
      </div>

      <section aria-label="แมตช์ของคุณ" className="my-match">
        <div className="my-match__top">
          <span className="my-match__label">แมตช์ของคุณ · โต๊ะ 4</span>
          <span className="my-match__clock"><Icon name="clock" size={15} />เหลือ 32:15</span>
        </div>
        <div className="versus">
          <div className="versus__player">
            <Avatar initial="ภ" size={56} radius={14} fontSize={22} display />
            <span className="versus__name">ภูมิ (คุณ)</span>
            <span className="section-note">2-0-0</span>
          </div>
          <span className="versus__vs">VS</span>
          <div className="versus__player">
            <Avatar initial="น" size={56} radius={14} fontSize={22} display />
            <span className="versus__name">นัท</span>
            <span className="section-note">2-0-0</span>
          </div>
        </div>
        <Link to="/event/report" className="btn my-match__report">
          <Icon name="check" strokeWidth={2.2} />รายงานผลแมตช์นี้
        </Link>
      </section>

      <section className="section event__progress">
        <div className="event__progress-head">
          <span className="muted">ส่งผลรอบ 3 แล้ว</span>
          <strong>{reported} / {tables} โต๊ะ</strong>
        </div>
        <div className="progress event__progress-track" role="progressbar" aria-label="ส่งผลรอบ 3" aria-valuemin={0} aria-valuemax={tables} aria-valuenow={reported}>
          <div className="progress__bar" style={{ width: `${Math.round((reported / tables) * 100)}%` }} />
        </div>
      </section>

      <section className="section">
        <h2 className="section-title event__h2">คู่แข่งรอบ 3</h2>
        <div className="list-card">
          {pairings.map((p) => (
            <div key={p.table} className="list-row pairing">
              <span className="pairing__table">{p.table}</span>
              <div className="pairing__players">
                <span className={playerClass('a', p.winner)}>{p.a}{p.winner === 'a' && <span className="pairing__won">ชนะ</span>}</span>
                <span className={playerClass('b', p.winner)}>{p.b}{p.winner === 'b' && <span className="pairing__won">ชนะ</span>}</span>
              </div>
              <span className={`status-chip pairing__status status-chip--${statusChip[p.status].tone}`}>{statusChip[p.status].label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="section-title event__h2">ตารางคะแนนหลังรอบ 2</h2>
        <div className="list-card standings" role="table">
          <div className="list-row standings__row standings__row--head" role="row">
            <span role="columnheader">#</span>
            <span role="columnheader">ผู้เล่น</span>
            <span role="columnheader">ชนะ-แพ้-เสมอ</span>
            <span role="columnheader" className="standings__pts">แต้ม</span>
          </div>
          {standings.map((s) => (
            <div key={s.no} className={`list-row standings__row${s.me ? ' is-me' : ''}`} role="row">
              <span role="cell" className="display">{s.no}</span>
              <span role="cell" className="standings__name">{s.name}</span>
              <span role="cell" className="muted">{s.rec}</span>
              <span role="cell" className="display standings__pts">{s.pts}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="deck-policy">
        <Icon name="deck" />
        <span><strong>นโยบายเด็คของงานนี้:</strong> Top 4 เปิดเด็คอัตโนมัติ 24 ชม. หลังจบงาน ที่เหลือเลือกเองได้ ระหว่างแข่งไม่มีใครเห็นเด็คคุณ</span>
      </section>

      <BottomNav />
    </div>
  );
}
