import { Link } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { BottomNav } from '../components/BottomNav';
import { GameTag } from '../components/GameTag';
import { Icon } from '../components/Icon';
import { GAMES, type GameKey } from '../data/games';
import './Profile.css';

const stats: { label: string; value: string; accent?: boolean }[] = [
  { label: 'แต้ม Season', value: '186' },
  { label: 'อีเวนต์ที่ร่วม', value: '23' },
  { label: 'Gym Leader', value: '4 ครั้ง', accent: true },
];

const earned = [
  { name: 'Gym Leader ครั้งแรก', mark: 'GL' },
  { name: 'มาติดกัน 4 สัปดาห์', mark: '4W' },
  { name: 'เล่นครบ 3 เกม', mark: '3G' },
];

const inProgress = [
  { name: 'เล่นครบ 5 ร้าน', now: 3, max: 5 },
  { name: 'แชร์เด็คครบ 10 ครั้ง', now: 6, max: 10 },
];

const history: { rank: number; of: number; title: string; date: string; gym: string; game: GameKey; pts: number }[] = [
  { rank: 1, of: 24, title: 'Weekly Swiss คืนวันอาทิตย์', date: '29 พ.ย.', gym: 'โต๊ะกลาง สามย่าน', game: 'pkm', pts: 21 },
  { rank: 3, of: 16, title: 'Store Tournament', date: '24 พ.ย.', gym: 'Side Deck อารีย์', game: 'op', pts: 15 },
  { rank: 1, of: 20, title: 'Weekly Swiss คืนวันอาทิตย์', date: '22 พ.ย.', gym: 'โต๊ะกลาง สามย่าน', game: 'pkm', pts: 21 },
  { rank: 9, of: 14, title: 'มือใหม่หัดแข่ง', date: '17 พ.ย.', gym: 'การ์ดบ้านนา ลาดพร้าว', game: 'dg', pts: 7 },
  { rank: 2, of: 22, title: 'Weekly Swiss คืนวันอาทิตย์', date: '15 พ.ย.', gym: 'โต๊ะกลาง สามย่าน', game: 'pkm', pts: 17 },
];

const HEX = 'M22 2 41 13v22L22 46 3 35V13z';

export function Profile() {
  return (
    <div className="screen profile">
      <header className="profile__header">
        <button className="icon-btn" aria-label="แชร์โปรไฟล์"><Icon name="share" /></button>
        <button className="icon-btn" aria-label="ตั้งค่า"><Icon name="sliders" /></button>
      </header>

      <section className="profile__identity">
        <div className="profile__avatar-ring">
          <Avatar initial="ภ" size={92} radius={23} fontSize={38} display />
        </div>
        <span className="profile__badge">GYM LEADER</span>
        <h1 className="page-title profile__name">ภูมิ</h1>
        <span className="profile__handle">@phum.tcg · ร้านประจำ <Link to="/gyms/tohklang-samyan">โต๊ะกลาง สามย่าน</Link></span>
        <div className="tag-row profile__games">
          <GameTag game="pkm" />
          <GameTag game="op" />
          <GameTag game="dg" />
        </div>
      </section>

      <section className="section">
        <dl className="profile__stats">
          {stats.map((s) => (
            <div key={s.label} className="profile__stat">
              <dt>{s.label}</dt>
              <dd className={s.accent ? 'is-accent' : undefined}>{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Badge</h2>
          <span className="profile__badge-count">ได้แล้ว {earned.length} จาก {earned.length + inProgress.length}</span>
        </div>
        <div className="profile__badges">
          {earned.map((b) => (
            <div key={b.mark} className="card badge-tile">
              <svg width="44" height="48" viewBox="0 0 44 48" aria-hidden="true">
                <path d={HEX} fill="#C8F25A" stroke="#C8F25A" strokeWidth="2" />
                <text x="22" y="30" textAnchor="middle" fontFamily="Bai Jamjuree, system-ui, sans-serif" fontSize="14" fontWeight="700" fill="#141A05">{b.mark}</text>
              </svg>
              <span>{b.name}</span>
            </div>
          ))}
        </div>
        {inProgress.map((p) => (
          <div key={p.name} className="card badge-progress">
            <svg width="36" height="40" viewBox="0 0 44 48" aria-hidden="true">
              <path d={HEX} fill="#1F2430" stroke="#4A5366" strokeWidth="2" strokeDasharray="4 3" />
            </svg>
            <div className="badge-progress__body">
              <div className="badge-progress__head"><span>{p.name}</span><span className="muted">{p.now}/{p.max}</span></div>
              <div className="progress badge-progress__track" role="progressbar" aria-label={p.name} aria-valuemin={0} aria-valuemax={p.max} aria-valuenow={p.now}>
                <div className="progress__bar" style={{ width: `${Math.round((p.now / p.max) * 100)}%` }} />
              </div>
            </div>
          </div>
        ))}
      </section>

      <section className="section">
        <h2 className="section-title">ประวัติแข่ง</h2>
        <div className="list-card">
          {history.map((h) => (
            <Link key={h.date} to="/event" className="list-row history-row">
              <div className="history-row__rank">
                <span className={`history-row__place${h.rank === 1 ? ' is-first' : ''}`}>{h.rank}</span>
                <span className="history-row__of">/{h.of}</span>
              </div>
              <div className="history-row__body">
                <span className="history-row__title">{h.title}</span>
                <span className="section-note">{h.date} · {h.gym} · <span style={{ color: GAMES[h.game].color }}>{GAMES[h.game].name}</span></span>
              </div>
              <span className="history-row__pts">+{h.pts}</span>
            </Link>
          ))}
        </div>
      </section>

      <BottomNav />
    </div>
  );
}
