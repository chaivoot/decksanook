import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';
import { GameTag } from '../components/GameTag';
import { Icon } from '../components/Icon';
import { GAMES, type GameKey } from '../data/games';
import { formatDay, formatTime } from '../lib/api';
import { useAuth } from '../lib/auth';
import { EVENT_STATUS, useLoad, type EventInfo, type Match } from '../lib/tournament';
import './Events.css';

const GAME_KEYS = Object.keys(GAMES) as GameKey[];

function EventRow({ event }: { event: EventInfo }) {
  return (
    <Link to={`/event/${event.id}`} className="card ev-card">
      <div className="ev-card__top">
        <GameTag game={event.game} />
        {event.status === 'live' ? (
          <span className="live-badge"><span className="live-badge__dot live-badge__dot--pulse" />LIVE · รอบ {event.currentRound}/{event.totalRounds}</span>
        ) : (
          <span className="ev-card__when">{formatDay(event.startsAt)} · {formatTime(event.startsAt)}</span>
        )}
      </div>
      <span className="ev-card__title">{event.title}</span>
      <span className="ev-card__shop">{event.shopName}{event.shopProvince ? ` · ${event.shopProvince}` : ''}</span>
      <div className="ev-card__foot">
        <span>{[event.format, `${event.players ?? 0}${event.capacity ? `/${event.capacity}` : ''} คน`].filter(Boolean).join(' · ')}</span>
        <strong>{event.status === 'open' ? event.fee || EVENT_STATUS.open : EVENT_STATUS[event.status]}</strong>
      </div>
    </Link>
  );
}

/** Every event across shops: live first, then upcoming, then recent results. */
export function Events() {
  const { user } = useAuth();
  const [game, setGame] = useState<GameKey | ''>('');
  const { data, error, loading } = useLoad<EventInfo[]>(`/events/all${game ? `?game=${game}` : ''}`, 30000);
  const { data: mine } = useLoad<Match[]>(user ? '/me/matches' : null, 15000);

  const groups: [string, EventInfo[]][] = [
    ['กำลังแข่งตอนนี้', data?.filter((e) => e.status === 'live') ?? []],
    ['กำลังจะมาถึง', data?.filter((e) => e.status === 'open') ?? []],
    ['จบแล้ว', data?.filter((e) => e.status === 'done') ?? []],
  ];

  return (
    <div className="screen events">
      <header className="events__header">
        <h1 className="page-title">อีเวนต์</h1>
      </header>

      {mine?.map((m) => (
        <Link key={m.id} to={`/match/${m.id}`} className="events__mine">
          <Icon name="alert" size={20} />
          <span>คุณมีแมตช์ที่ต้องจัดการ · โต๊ะ {m.tableNo} · {m.p1Name} vs {m.p2Name}</span>
          <Icon name="chevronRight" size={16} strokeWidth={2} />
        </Link>
      ))}

      <div className="hscroll events__chips" role="group" aria-label="กรองตามเกม">
        <button className="game-chip" aria-pressed={game === ''} onClick={() => setGame('')}>ทุกเกม</button>
        {GAME_KEYS.map((g) => (
          <button key={g} className="game-chip" aria-pressed={game === g} onClick={() => setGame(g)}>
            <span className="game-chip__dot" style={{ background: GAMES[g].color }} />{GAMES[g].name}
          </button>
        ))}
      </div>

      {error && <p className="events__empty">{error}</p>}
      {!loading && !error && data?.length === 0 && (
        <p className="events__empty">ยังไม่มีอีเวนต์{game ? `ของ ${GAMES[game].name}` : ''} ร้านที่เข้าร่วมจะประกาศงานแข่งที่นี่</p>
      )}

      {groups.map(([title, list]) => list.length > 0 && (
        <section key={title} className="section">
          <h2 className="section-title">{title}</h2>
          <div className="events__list">{list.map((e) => <EventRow key={e.id} event={e} />)}</div>
        </section>
      ))}

      <BottomNav />
    </div>
  );
}
