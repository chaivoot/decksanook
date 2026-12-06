import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { BottomNav } from '../components/BottomNav';
import { GameTag } from '../components/GameTag';
import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { ShopSearch } from '../components/ShopSearch';
import type { RankRowData } from '../lib/tournament';
import { RankRow, type RankEntry } from '../components/RankRow';
import { GAMES, type GameKey } from '../data/games';
import { provinceCounts, useShops, type NewsItem, type ShopEvent } from '../data/shops';
import { api, formatDate, formatDay, formatTime } from '../lib/api';
import './Home.css';

const gameFilters: GameKey[] = ['pkm', 'op', 'dg', 'ygo', 'ua'];

const events: {
  game: GameKey; day: string; time: string; title: string; gym: string;
  dist: string; format: string; seats: string; fee: string;
}[] = [
  { game: 'pkm', day: 'วันนี้', time: '19:00', title: 'Weekly Swiss คืนวันอาทิตย์', gym: 'โต๊ะกลาง สามย่าน', dist: '1.2 กม.', format: 'Swiss', seats: '18/32', fee: '฿100' },
  { game: 'op', day: 'พรุ่งนี้', time: '18:30', title: 'Store Tournament', gym: 'Side Deck อารีย์', dist: '3.4 กม.', format: 'Single Elim', seats: '9/16', fee: '฿150' },
  { game: 'dg', day: 'อ. 8 ธ.ค.', time: '19:30', title: 'มือใหม่หัดแข่ง', gym: 'การ์ดบ้านนา ลาดพร้าว', dist: '6.0 กม.', format: 'Swiss', seats: '6/16', fee: 'ฟรี' },
];

const ranks: RankEntry[] = [
  { no: 1, name: 'ภูมิ', gym: 'โต๊ะกลาง สามย่าน', pts: 42, dir: 'same' },
  { no: 2, name: 'มายด์', gym: 'Side Deck อารีย์', pts: 38, dir: 'up', move: 2 },
  { no: 3, name: 'โอ๊ต', gym: 'การ์ดบ้านนา ลาดพร้าว', pts: 35, dir: 'down', move: 1 },
  { no: 4, name: 'เฟิร์น', gym: 'โต๊ะกลาง สามย่าน', pts: 31, dir: 'up', move: 4 },
  { no: 5, name: 'บอส', gym: 'Side Deck อารีย์', pts: 29, dir: 'down', move: 2 },
];

const news: { cat: string; game: GameKey; title: string; when: string }[] = [
  { cat: 'ฝั่งเล่น', game: 'pkm', title: 'สรุป meta ระดับร้านสัปดาห์ที่ผ่านมา: เด็คไหนติด Top 8 บ่อยสุด', when: '2 ชม. ที่แล้ว' },
  { cat: 'ฝั่งสะสม', game: 'op', title: 'ตารางวางขายชุดใหม่เดือนหน้า [รอข้อมูลจริง]', when: 'เมื่อวาน' },
  { cat: 'ประกาศร้าน', game: 'dg', title: 'การ์ดบ้านนา ลาดพร้าว เปิดโต๊ะเพิ่ม 4 โต๊ะ รับคืนวันธรรมดา', when: '3 วันที่แล้ว' },
];

export function Home() {
  const [game, setGame] = useState<GameKey | null>(null);
  const [search, setSearch] = useState('');
  const { shops, live } = useShops();
  const [liveEvents, setLiveEvents] = useState<ShopEvent[]>([]);
  const [liveNews, setLiveNews] = useState<NewsItem[]>([]);
  const [liveRanks, setLiveRanks] = useState<RankRowData[]>([]);

  useEffect(() => {
    if (!live) return;
    let alive = true;
    api<ShopEvent[]>('/events').then((e) => alive && setLiveEvents(e)).catch(() => undefined);
    api<NewsItem[]>('/news?limit=5').then((n) => alive && setLiveNews(n)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [live]);

  useEffect(() => {
    if (!live) return;
    let alive = true;
    api<RankRowData[]>(`/rankings?period=week&limit=5${game ? `&game=${game}` : ''}`).then((r) => alive && setLiveRanks(r)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [live, game]);

  const gameLabel = game ? GAMES[game].name.toUpperCase() : 'ทุกเกม';
  const rankRows: RankEntry[] = live
    ? liveRanks.slice(0, 5).map((r, n) => ({ no: n + 1, name: r.name, gym: r.shop ?? '', pts: r.points, to: `/players/${r.userId}` }))
    : ranks;
  const leader = live
    ? liveRanks[0] && { to: `/players/${liveRanks[0].userId}`, label: `GYM LEADER · ${gameLabel}`, shop: liveRanks[0].shop ?? '', name: liveRanks[0].name,
        sub: `ชนะ ${liveRanks[0].wins} · ร่วม ${liveRanks[0].events} งานสัปดาห์นี้`, pts: liveRanks[0].points }
    : { to: '/rankings', label: 'GYM LEADER · POKÉMON', shop: 'โต๊ะกลาง สามย่าน', name: 'ภูมิ', sub: '@phum.tcg · ครองตำแหน่ง 3 สัปดาห์ติด', pts: 42 };

  // With the backend set up, events and news come from the database; until
  // then the page shows the design's sample content.
  const eventCards = live
    ? liveEvents.map((e) => ({
        key: String(e.id), to: `/event/${e.id}`, game: e.game, day: formatDay(e.startsAt), time: formatTime(e.startsAt),
        title: e.title, sub: [e.shopName, e.shopProvince].filter(Boolean).join(' · '),
        foot: [e.format, e.capacity ? `รับ ${e.capacity} คน` : ''].filter(Boolean).join(' · '), fee: e.fee,
      }))
    : events.map((e) => ({
        key: e.title, to: '/event', game: e.game, day: e.day, time: e.time, title: e.title, sub: `${e.gym} · ${e.dist}`,
        foot: `${e.format} · สมัครแล้ว ${e.seats}`, fee: e.fee,
      }));
  const shownEvents = game ? eventCards.filter((e) => e.game === game) : eventCards;
  const newsCards = live
    ? liveNews.map((n) => ({ key: String(n.id), to: `/news/${n.id}`, cat: n.category, game: n.game, title: n.title, when: formatDate(n.publishedAt), imageUrl: n.imageUrl }))
    : news.map((n) => ({ key: n.title, to: '/', cat: n.cat, game: n.game as GameKey | null, title: n.title, when: n.when, imageUrl: null as string | null }));

  return (
    <div className="screen screen--dotted home">
      <header className="home__header">
        <Logo />
        <div className="home__actions">
          <button className="icon-btn" aria-label="การแจ้งเตือน">
            <Icon name="bell" />
            <span className="home__unread" />
          </button>
          <Link to="/profile" aria-label="โปรไฟล์ของฉัน" className="home__me">ภ</Link>
        </div>
      </header>

      <section className="home__hero">
        <h1 className="page-title home__title">คืนนี้ไปเล่นร้านไหนดี?</h1>
        <ShopSearch shops={shops} value={search} onChange={setSearch} placeholder="ค้นหาร้าน เขต หรือจังหวัด" />
        <Link to="/gyms" className="home__shops">
          <Icon name="pin" size={18} />
          <span>ร้านการ์ดเกม <strong>{shops.length}</strong> ร้าน ใน <strong>{provinceCounts(shops).length}</strong> จังหวัด</span>
          <Icon name="chevronRight" size={16} strokeWidth={2} />
        </Link>
      </section>

      <div role="group" aria-label="เลือกเกม" className="hscroll home__games">
        <button className="game-chip" aria-pressed={game === null} onClick={() => setGame(null)}>ทุกเกม</button>
        {gameFilters.map((key) => (
          <button key={key} className="game-chip" aria-pressed={game === key} onClick={() => setGame(key)}>
            <span className="game-chip__dot" style={{ background: GAMES[key].color }} />
            {GAMES[key].name}
          </button>
        ))}
      </div>

      <section className="home__block">
        <div className="section-head home__pad">
          <h2 className="section-title">อีเวนต์ใกล้คุณ</h2>
          <Link to="/event" className="section-link">ดูทั้งหมด</Link>
        </div>
        {shownEvents.length === 0 ? (
          <p className="home__empty">{game ? 'ยังไม่มีอีเวนต์ของเกมนี้' : 'ยังไม่มีอีเวนต์ที่กำลังจะมาถึง'}</p>
        ) : (
          <div className="hscroll home__events">
            {shownEvents.map((e) => (
              <Link key={e.key} to={e.to} className="card event-card">
                <div className="event-card__top">
                  <GameTag game={e.game} />
                  <span className="event-card__when">{e.day} · {e.time}</span>
                </div>
                <div className="event-card__body">
                  <span className="event-card__title">{e.title}</span>
                  <span className="event-card__gym">{e.sub}</span>
                </div>
                <div className="event-card__foot">
                  <span>{e.foot}</span>
                  <strong>{e.fee}</strong>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {leader && (
      <section className="section">
        <h2 className="section-title">Gym Leader สัปดาห์นี้</h2>
        <Link to={leader.to} className="leader-card">
          <div className="leader-card__inner">
            <div className="leader-card__top">
              <span className="leader-card__label">{leader.label}</span>
              <span className="section-note">{leader.shop}</span>
            </div>
            <div className="leader-card__main">
              <Avatar initial={leader.name.charAt(0)} size={64} radius={16} fontSize={26} display>
                <span className="leader-card__cup"><Icon name="cup" size={15} strokeWidth={2.2} /></span>
              </Avatar>
              <div className="leader-card__who">
                <span className="leader-card__name">{leader.name}</span>
                <span className="leader-card__handle">{leader.sub}</span>
              </div>
              <div className="leader-card__score">
                <div className="leader-card__pts">{leader.pts}</div>
                <div className="section-note">แต้ม</div>
              </div>
            </div>
          </div>
        </Link>
      </section>
      )}

      <section className="section">
        <div className="section-head section-head--center">
          <h2 className="section-title">Ranking สัปดาห์นี้</h2>
          <span className="section-note">รีเซ็ตทุกจันทร์ 00:00</span>
        </div>
        {rankRows.length === 0 && <p className="empty-note home__empty">ยังไม่มีผลแข่งสัปดาห์นี้ แต้มจะขึ้นเมื่อมีแมตช์ที่ยืนยันผล</p>}
        <div className="list-card">
          {rankRows.map((r) => <RankRow key={r.no} entry={r} />)}
          <Link to="/rankings" className="home__all-ranks">
            ดู ranking ทั้งหมด
            <Icon name="chevronRight" size={16} strokeWidth={2} />
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">ข่าวล่าสุด</h2>
          {!live && <Link to="/" className="section-link">ข่าวทั้งหมด</Link>}
        </div>
        <div className="home__news">
          {newsCards.length === 0 && <p className="home__empty home__empty--flush">ยังไม่มีข่าว</p>}
          {newsCards.map((n) => (
            <Link key={n.key} to={n.to} className="card news-card">
              {n.imageUrl
                ? <img className="news-card__thumb" src={n.imageUrl} alt="" loading="lazy" />
                : <div className="news-card__thumb stripes" aria-hidden="true" />}
              <div className="news-card__body">
                <div className="news-card__meta">
                  <span>{n.cat}</span>
                  {n.game && <span style={{ color: GAMES[n.game].color }}>{GAMES[n.game].name}</span>}
                </div>
                <span className="news-card__title">{n.title}</span>
                <span className="section-note">{n.when}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <BottomNav />
    </div>
  );
}
