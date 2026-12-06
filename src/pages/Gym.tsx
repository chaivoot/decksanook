import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';
import { GameTag } from '../components/GameTag';
import { Icon } from '../components/Icon';
import { ShopRanking } from '../components/ShopRanking';
import { ShopCover } from '../components/ShopCover';
import { GAMES } from '../data/games';
import { mapsUrl, shopArea, useShops, type Shop, type ShopEvent } from '../data/shops';
import { api, ApiError, formatDay, formatTime } from '../lib/api';
import { useAuth, type MyShop } from '../lib/auth';
import './Gym.css';

function sourceLabel(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Lets a signed-in user ask to manage this shop; an admin approves the request. */
function ClaimBox({ shop }: { shop: Shop }) {
  const { user, shops, setMe } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const mine = shops.find((s) => s.id === shop.id);

  if (user?.role === 'admin' || mine?.status === 'approved') {
    return <Link to={`/admin?shop=${encodeURIComponent(shop.id)}`} className="btn btn--surface gym__manage">จัดการร้านนี้ในหลังบ้าน</Link>;
  }
  if (mine?.status === 'pending') return <p className="gym__empty">ส่งคำขอดูแลร้านนี้แล้ว รอแอดมินอนุมัติ</p>;

  const claim = async () => {
    if (!user) return navigate(`/login?next=${encodeURIComponent(`/gyms/${shop.id}`)}`);
    setBusy(true);
    setError('');
    try {
      setMe(await api<{ user: typeof user; shops: MyShop[] }>(`/shops/${encodeURIComponent(shop.id)}/claim`, { method: 'POST', body: {} }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'ส่งคำขอไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button className="btn btn--surface gym__manage" onClick={claim} disabled={busy}>เป็นเจ้าของร้านนี้? ขอสิทธิ์ดูแลร้าน</button>
      {mine?.status === 'rejected' && <p className="form-error">คำขอก่อนหน้าไม่ได้รับอนุมัติ ส่งใหม่ได้</p>}
      {error && <p className="form-error">{error}</p>}
    </>
  );
}

export function Gym() {
  const { gymId } = useParams();
  const { shops, live, loading } = useShops();
  const shop = shops.find((s) => s.id === gymId);
  const [events, setEvents] = useState<ShopEvent[]>([]);

  useEffect(() => {
    if (!live || !gymId) return;
    let alive = true;
    api<ShopEvent[]>(`/events?shop=${encodeURIComponent(gymId)}`).then((e) => alive && setEvents(e)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [live, gymId]);

  if (!shop) {
    return (
      <div className="screen gym gym--missing">
        {!loading && (
          <>
            <p>ไม่พบร้านนี้ในระบบ</p>
            <Link to="/gyms" className="btn gym__back-btn">กลับไปหน้าค้นหาร้าน</Link>
          </>
        )}
        <BottomNav />
      </div>
    );
  }

  const facts = [
    { label: 'เวลาเปิด', value: shop.hours ?? 'ยังไม่มีข้อมูล', known: Boolean(shop.hours) },
    { label: 'จัดแข่งในร้าน', value: shop.hostsEvents ? 'มี' : 'ยังไม่มีข้อมูล', known: shop.hostsEvents, positive: shop.hostsEvents },
    { label: 'จังหวัด', value: shop.province ?? 'ไม่ระบุ', known: Boolean(shop.province) },
    { label: 'ข้อมูลยืนยันล่าสุด', value: shop.verified ? `ปี ${shop.verified}` : 'ไม่ระบุ', known: Boolean(shop.verified) },
  ];
  const facebookUrl = shop.facebook && (/^https?:\/\//.test(shop.facebook) ? shop.facebook : `https://facebook.com/${shop.facebook}`);

  return (
    <div className="screen gym">
      <div className="gym__hero">
        <ShopCover shop={shop} monogramSize={44} />
        <div className="gym__hero-actions">
          <Link to="/gyms" aria-label="กลับ" className="icon-btn icon-btn--scrim">
            <Icon name="chevronLeft" strokeWidth={2} />
          </Link>
        </div>
      </div>

      <section className="section gym__intro">
        <div className="gym__meta">
          <span>{shopArea(shop)}</span>
        </div>
        <h1 className="page-title gym__title">{shop.name}</h1>
        <div className="tag-row">
          {shop.games.map((g) => <GameTag key={g} game={g} />)}
        </div>
        {shop.description && <p className="gym__description">{shop.description}</p>}
        <a href={mapsUrl(shop)} target="_blank" rel="noreferrer" className="btn gym__cta-btn gym__navigate">
          <Icon name="navigate" size={18} />นำทางไปร้าน
        </a>
      </section>

      <section className="section">
        <dl className="gym__facts">
          {facts.map((f) => (
            <div key={f.label} className="gym__fact">
              <dt>{f.label}</dt>
              <dd className={`gym__fact-value${f.positive ? ' is-positive' : ''}${f.known ? '' : ' is-unknown'}`}>{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {(shop.phone || shop.lineId || facebookUrl) && (
        <section className="gym__contacts">
          {shop.lineId && <span className="gym__contact"><Icon name="chat" />LINE: {shop.lineId}</span>}
          {facebookUrl && <a className="gym__contact" href={facebookUrl} target="_blank" rel="noreferrer"><Icon name="facebook" />Facebook</a>}
          {shop.phone && <a className="gym__contact" href={`tel:${shop.phone.replace(/[^0-9+]/g, '')}`}><Icon name="phone" />{shop.phone}</a>}
        </section>
      )}

      {shop.address && (
        <section className="section">
          <h2 className="section-title">ที่อยู่</h2>
          <p className="card gym__address">{shop.address}</p>
        </section>
      )}

      {live && <ShopRanking shopId={shop.id} shopName={shop.name} />}

      <section className="section">
        <h2 className="section-title">อีเวนต์ที่กำลังจะมาถึง</h2>
        {events.length === 0 ? (
          <p className="gym__empty">ร้านนี้ยังไม่มีอีเวนต์ในระบบ DeckSanook</p>
        ) : (
          <div className="list-card">
            {events.map((e) => (
              <Link key={e.id} to={`/event/${e.id}`} className="list-row schedule-row">
                <div className="schedule-row__when">
                  <span className="schedule-row__day">{formatDay(e.startsAt)}</span>
                  <span className="schedule-row__time">{formatTime(e.startsAt)}</span>
                </div>
                <div className="schedule-row__body">
                  <span className="schedule-row__title">{e.title}</span>
                  <span className="schedule-row__game" style={{ color: GAMES[e.game]?.color }}>
                    {GAMES[e.game]?.name ?? e.game}{e.format && <span> · {e.format}</span>}
                  </span>
                </div>
                <span className="schedule-row__fee">{e.fee}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {shop.sources.length > 0 && (
        <section className="section">
          <h2 className="section-title">แหล่งข้อมูล</h2>
          <ul className="gym__sources">
            {shop.sources.map((url) => (
              <li key={url}><a href={url} target="_blank" rel="noreferrer">{sourceLabel(url)}</a></li>
            ))}
          </ul>
        </section>
      )}

      {live && (
        <section className="section">
          <ClaimBox shop={shop} />
        </section>
      )}

      <BottomNav />
    </div>
  );
}
