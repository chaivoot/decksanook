import { Link, useParams } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';
import { GameTag } from '../components/GameTag';
import { Icon } from '../components/Icon';
import { findShop, mapsUrl, shopArea } from '../data/shops';
import './Gym.css';

function sourceLabel(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function Gym() {
  const { gymId } = useParams();
  const shop = findShop(gymId);

  if (!shop) {
    return (
      <div className="screen gym gym--missing">
        <p>ไม่พบร้านนี้ในระบบ</p>
        <Link to="/gyms" className="btn gym__back-btn">กลับไปหน้าค้นหาร้าน</Link>
        <BottomNav />
      </div>
    );
  }

  const facts = [
    { label: 'เวลาเปิด', value: shop.hours ?? 'ยังไม่มีข้อมูล', known: Boolean(shop.hours) },
    { label: 'จัดแข่งในร้าน', value: shop.hostsEvents ? 'มี' : 'ยังไม่มีข้อมูล', known: shop.hostsEvents, positive: shop.hostsEvents },
    { label: 'จังหวัด', value: shop.province ?? 'ไม่ระบุ', known: Boolean(shop.province) },
    { label: 'ข้อมูลยืนยันล่าสุด', value: `ปี ${shop.verified}`, known: true },
  ];

  return (
    <div className="screen gym">
      <div className="gym__hero">
        <span className="gym__hero-label">ยังไม่มีรูปหน้าร้าน</span>
        <div className="gym__hero-actions">
          <Link to="/gyms" aria-label="กลับ" className="icon-btn icon-btn--scrim">
            <Icon name="chevronLeft" strokeWidth={2} />
          </Link>
        </div>
      </div>

      <section className="section gym__intro">
        <div className="gym__meta">
          <span className="status-chip status-chip--accent">ร้านที่ค่ายรับรอง</span>
          <span>{shopArea(shop)}</span>
        </div>
        <h1 className="page-title gym__title">{shop.name}</h1>
        <div className="tag-row">
          {shop.games.map((g) => <GameTag key={g} game={g} />)}
        </div>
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

      <section className="section">
        <h2 className="section-title">ที่อยู่</h2>
        <p className="card gym__address">{shop.address}</p>
      </section>

      <section className="section">
        <h2 className="section-title">อีเวนต์และ Ranking</h2>
        <p className="gym__empty">ร้านนี้ยังไม่มีอีเวนต์หรือ ranking ในระบบ DeckSanook</p>
      </section>

      <section className="section">
        <h2 className="section-title">แหล่งข้อมูล</h2>
        <ul className="gym__sources">
          {shop.sources.map((url) => (
            <li key={url}><a href={url} target="_blank" rel="noreferrer">{sourceLabel(url)}</a></li>
          ))}
        </ul>
      </section>

      <BottomNav />
    </div>
  );
}
