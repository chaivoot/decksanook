import { Link } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { BottomNav } from '../components/BottomNav';
import { GameTag } from '../components/GameTag';
import { Icon, type IconName } from '../components/Icon';
import { GAMES, type GameKey } from '../data/games';
import './Gym.css';

const facts: { label: string; value: string; note?: string; positive?: boolean }[] = [
  { label: 'เวลาเปิด', value: '13:00-23:00', note: 'ปิดทุกวันจันทร์' },
  { label: 'โต๊ะเล่น', value: '12 โต๊ะ', note: 'นั่งฟรี ไม่ต้องจอง' },
  { label: 'รับซื้อการ์ด', value: 'รับ', positive: true },
  { label: 'ขายซิงเกิล', value: 'มี', positive: true },
];

const contacts: { label: string; icon: IconName }[] = [
  { label: 'LINE OA', icon: 'chat' },
  { label: 'Facebook', icon: 'facebook' },
  { label: 'โทร', icon: 'phone' },
  { label: 'นำทาง', icon: 'navigate' },
];

const schedule: { day: string; time: string; title: string; game: GameKey; format: string; fee: string; today?: boolean }[] = [
  { day: 'อา.', time: '19:00', title: 'Weekly Swiss คืนวันอาทิตย์', game: 'pkm', format: 'Swiss 5 รอบ', fee: '฿100', today: true },
  { day: 'พ.', time: '19:30', title: 'One Piece Night', game: 'op', format: 'Swiss 4 รอบ', fee: '฿120' },
  { day: 'พฤ.', time: '19:30', title: 'Duel Thursday', game: 'ygo', format: 'Single Elim', fee: '฿100' },
  { day: 'ศ.', time: '19:00', title: 'มือใหม่เล่นฟรี', game: 'pkm', format: 'Swiss 3 รอบ', fee: 'ฟรี' },
  { day: 'ส.', time: '14:00', title: 'Saturday Cup', game: 'op', format: 'Swiss + Top 8', fee: '฿200' },
];

const leaders: { game: GameKey; name: string; pts: number; streak: string }[] = [
  { game: 'pkm', name: 'ภูมิ', pts: 42, streak: '3 สัปดาห์ติด' },
  { game: 'op', name: 'มายด์', pts: 27, streak: 'ครั้งแรก' },
  { game: 'ygo', name: 'ก้อง', pts: 19, streak: '2 สัปดาห์ติด' },
];

const ranks = [
  { no: 1, name: 'ภูมิ', handle: '@phum.tcg', pts: 42 },
  { no: 2, name: 'เฟิร์น', handle: '@fern.deck', pts: 31 },
  { no: 3, name: 'นัท', handle: '@nut.pkm', pts: 26 },
  { no: 4, name: 'แบงค์', handle: '@bank99', pts: 22 },
  { no: 5, name: 'ใบเตย', handle: '@toey.tcg', pts: 18 },
];

export function Gym() {
  return (
    <div className="screen gym">
      <div className="gym__hero">
        <span className="gym__hero-label">รูปหน้าร้าน</span>
        <div className="gym__hero-actions">
          <Link to="/gyms" aria-label="กลับ" className="icon-btn icon-btn--scrim">
            <Icon name="chevronLeft" strokeWidth={2} />
          </Link>
          <button aria-label="แชร์ร้านนี้" className="icon-btn icon-btn--scrim"><Icon name="share" /></button>
        </div>
      </div>

      <section className="section gym__intro">
        <div className="gym__meta">
          <span className="status-chip status-chip--accent">GYM ยืนยันแล้ว</span>
          <span>ปทุมวัน กรุงเทพฯ · 1.2 กม.</span>
        </div>
        <h1 className="page-title gym__title">โต๊ะกลาง สามย่าน</h1>
        <div className="tag-row">
          <GameTag game="pkm" />
          <GameTag game="op" />
          <GameTag game="ygo" />
        </div>
        <div className="gym__cta">
          <button className="btn gym__cta-btn"><Icon name="plus" size={18} strokeWidth={2.2} />ติดตามร้าน</button>
          <button className="btn btn--surface gym__cta-btn"><Icon name="check" size={18} />เช็กอิน</button>
        </div>
      </section>

      <section className="section">
        <dl className="gym__facts">
          {facts.map((f) => (
            <div key={f.label} className="gym__fact">
              <dt>{f.label}</dt>
              <dd className={`gym__fact-value${f.positive ? ' is-positive' : ''}`}>{f.value}</dd>
              {f.note && <dd className="gym__fact-note">{f.note}</dd>}
            </div>
          ))}
        </dl>
      </section>

      <section className="gym__contacts">
        {contacts.map((c) => (
          <a key={c.label} href="#" className="gym__contact" onClick={(e) => e.preventDefault()}>
            <Icon name={c.icon} />
            {c.label}
          </a>
        ))}
      </section>

      <section className="section">
        <h2 className="section-title">ตารางอีเวนต์ประจำสัปดาห์</h2>
        <div className="list-card">
          {schedule.map((s) => (
            <Link key={s.day} to="/event" className={`list-row schedule-row${s.today ? ' is-today' : ''}`}>
              <div className="schedule-row__when">
                <span className="schedule-row__day">{s.day}</span>
                <span className="schedule-row__time">{s.time}</span>
              </div>
              <div className="schedule-row__body">
                <span className="schedule-row__title">{s.title}</span>
                <span className="schedule-row__game" style={{ color: GAMES[s.game].color }}>
                  {GAMES[s.game].name} <span>· {s.format}</span>
                </span>
              </div>
              <span className="schedule-row__fee">{s.fee}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="gym__block">
        <h2 className="section-title gym__block-title">Gym Leader ประจำร้าน</h2>
        <div className="hscroll gym__leaders">
          {leaders.map((l) => (
            <Link key={l.game} to="/profile" className="card leader-tile" style={{ borderTopColor: GAMES[l.game].color }}>
              <span className="leader-tile__game" style={{ color: GAMES[l.game].color }}>{GAMES[l.game].name}</span>
              <Avatar initial={l.name.charAt(0)} size={48} radius={12} fontSize={20} display />
              <div className="leader-tile__who">
                <span className="leader-tile__name">{l.name}</span>
                <span className="section-note">{l.pts} แต้ม · {l.streak}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head section-head--center">
          <h2 className="section-title">Ranking ร้าน</h2>
          <button className="gym__rank-filter">Pokémon · สัปดาห์นี้<Icon name="chevronDown" size={12} strokeWidth={2} /></button>
        </div>
        <ol className="list-card">
          {ranks.map((r) => (
            <li key={r.no} className="list-row gym-rank">
              <span className={`gym-rank__no${r.no === 1 ? ' is-first' : ''}`}>{r.no}</span>
              <span className="gym-rank__name">{r.name} <span>{r.handle}</span></span>
              <span className="gym-rank__pts">{r.pts}</span>
            </li>
          ))}
        </ol>
      </section>

      <BottomNav />
    </div>
  );
}
