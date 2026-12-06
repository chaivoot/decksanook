import { Link, useParams } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { BottomNav } from '../components/BottomNav';
import { GameTag } from '../components/GameTag';
import { Icon } from '../components/Icon';
import { ProfileSocial } from '../components/ProfileSocial';
import { GAMES, type GameKey } from '../data/games';
import { formatDate } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useLoad } from '../lib/tournament';
import './Profile.css';

type Score = { wins: number | null; losses: number | null; draws: number | null; events: number; points: number | null };
type PlayerData = {
  player: { id: number; name: string; createdAt: string };
  total: Score;
  byGame: (Score & { game: GameKey })[];
  shops: { id: string; name: string; events: number }[];
  events: { id: number; title: string; game: GameKey; status: string; startsAt: string; shopName: string; place?: number; of?: number; points?: number }[];
};

const HEX = 'M22 2 41 13v22L22 46 3 35V13z';

/** A player's public profile; without an id it shows the signed-in player. */
export function Profile() {
  const { playerId } = useParams();
  const { user, loading: authLoading, logout, shops: myShops } = useAuth();
  const id = playerId ? Number(playerId) : user?.id;
  const isMe = Boolean(user && id === user.id);
  const { data, error, loading } = useLoad<PlayerData>(id ? `/players/${id}` : null);

  if (!id || !data) {
    const waiting = authLoading || loading;
    return (
      <div className="screen profile">
        <section className="profile__identity profile__identity--empty">
          <h1 className="page-title profile__name">{waiting ? 'กำลังโหลด...' : id ? error || 'ไม่พบผู้เล่นนี้' : 'โปรไฟล์ของคุณ'}</h1>
          {!waiting && !id && (
            <>
              <span className="profile__handle">เข้าสู่ระบบเพื่อสมัครแข่ง เก็บแต้ม และดูประวัติของคุณ</span>
              <Link to="/login?next=/profile" className="btn profile__login">เข้าสู่ระบบ / สมัครสมาชิก</Link>
            </>
          )}
        </section>
        <BottomNav />
      </div>
    );
  }

  const { player, total, byGame, shops, events } = data;
  const wins = total.wins ?? 0;
  const stats = [
    { label: 'แต้มสะสม', value: String(total.points ?? 0) },
    { label: 'อีเวนต์ที่ร่วม', value: String(total.events) },
    { label: 'ชนะ-แพ้-เสมอ', value: `${wins}-${total.losses ?? 0}-${total.draws ?? 0}`, accent: true },
  ];
  const firsts = events.filter((e) => e.status === 'done' && e.place === 1).length;
  const badges = [
    { name: 'ร่วมงานครั้งแรก', mark: '1st', now: total.events, max: 1 },
    { name: 'ชนะแมตช์แรก', mark: 'W', now: wins, max: 1 },
    { name: 'แชมป์งานแข่ง', mark: 'GL', now: firsts, max: 1 },
    { name: 'เล่นครบ 3 เกม', mark: '3G', now: byGame.length, max: 3 },
    { name: 'เล่นครบ 5 ร้าน', mark: '5S', now: shops.length, max: 5 },
    { name: 'ร่วมครบ 10 งาน', mark: '10', now: total.events, max: 10 },
  ];
  const earned = badges.filter((b) => b.now >= b.max);
  const inProgress = badges.filter((b) => b.now < b.max);
  const canAdmin = isMe && (user?.role === 'admin' || myShops.some((s) => s.status === 'approved'));

  return (
    <div className="screen profile">
      <header className="profile__header">
        {isMe ? (
          <>
            <button className="btn btn--outline profile__logout" onClick={() => void logout()}>ออกจากระบบ</button>
            <Link to="/admin" className="icon-btn" aria-label="ระบบหลังบ้าน"><Icon name="sliders" /></Link>
          </>
        ) : (
          <Link to="/rankings" className="icon-btn" aria-label="กลับไปหน้า ranking"><Icon name="chevronLeft" size={22} strokeWidth={2} /></Link>
        )}
      </header>

      <section className="profile__identity">
        <div className="profile__avatar-ring">
          <Avatar initial={player.name.charAt(0)} size={92} radius={23} fontSize={38} display />
        </div>
        {firsts > 0 && <span className="profile__badge">GYM LEADER</span>}
        <h1 className="page-title profile__name">{player.name}</h1>
        <span className="profile__handle">
          {shops[0] ? <>ร้านประจำ <Link to={`/gyms/${encodeURIComponent(shops[0].id)}`}>{shops[0].name}</Link></> : `สมาชิกตั้งแต่ ${formatDate(player.createdAt)}`}
        </span>
        {byGame.length > 0 && <div className="tag-row profile__games">{byGame.map((g) => <GameTag key={g.game} game={g.game} />)}</div>}
        {canAdmin && <Link to="/admin" className="btn btn--surface profile__login">เปิดระบบหลังบ้าน</Link>}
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

      <ProfileSocial playerId={player.id} playerName={player.name} isMe={isMe} signedIn={Boolean(user)} />

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Badge</h2>
          <span className="profile__badge-count">ได้แล้ว {earned.length} จาก {badges.length}</span>
        </div>
        {earned.length > 0 && (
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
        )}
        {inProgress.slice(0, 3).map((p) => (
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
        {events.length === 0 ? (
          <p className="empty-note">ยังไม่มีประวัติแข่ง {isMe && <Link to="/event">ดูอีเวนต์ที่เปิดรับสมัคร</Link>}</p>
        ) : (
          <div className="list-card">
            {events.map((h) => (
              <Link key={h.id} to={`/event/${h.id}`} className="list-row history-row">
                <div className="history-row__rank">
                  <span className={`history-row__place${h.place === 1 ? ' is-first' : ''}`}>{h.place ?? '-'}</span>
                  {h.of && <span className="history-row__of">/{h.of}</span>}
                </div>
                <div className="history-row__body">
                  <span className="history-row__title">{h.title}</span>
                  <span className="section-note">{formatDate(h.startsAt)} · {h.shopName} · <span style={{ color: GAMES[h.game].color }}>{GAMES[h.game].name}</span></span>
                </div>
                <span className="history-row__pts">{h.status === 'open' ? 'สมัครแล้ว' : h.status === 'live' ? 'กำลังแข่ง' : `+${h.points ?? 0}`}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <BottomNav />
    </div>
  );
}
