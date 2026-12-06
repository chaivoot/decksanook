import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { GAMES, type GameKey } from '../data/games';
import './ShopAdmin.css';

const menu: { label: string; count?: number }[] = [
  { label: 'ภาพรวม' },
  { label: 'อีเวนต์' },
  { label: 'จัดแข่ง' },
  { label: 'ยืนยันผล', count: 3 },
  { label: 'หน้าร้าน' },
  { label: 'Staff' },
  { label: 'ตั้งค่า' },
];

const liveStats: { label: string; value: string; of?: string; warn?: boolean }[] = [
  { label: 'เช็กอินแล้ว', value: '24', of: '/26' },
  { label: 'ส่งผลรอบนี้', value: '7', of: '/12' },
  { label: 'รอผู้แพ้ยืนยัน', value: '2', warn: true },
  { label: 'เวลาที่เหลือ', value: '32:15' },
];

const issues: { tag: string; tone: 'danger' | 'warn'; where: string; text: string; action: string }[] = [
  { tag: 'แจ้งผลผิด', tone: 'danger', where: 'รอบ 3 · โต๊ะ 9', text: 'วิวแจ้งว่าผลที่ปาล์มส่งไม่ถูกต้อง', action: 'ไปที่โต๊ะแล้ว' },
  { tag: 'รอยืนยันนาน', tone: 'warn', where: 'รอบ 3 · โต๊ะ 2', text: 'บอสส่งผลชนะ เฟิร์นยังไม่กดยืนยัน 6 นาที', action: 'ยืนยันแทน' },
  { tag: 'รอยืนยันนาน', tone: 'warn', where: 'รอบ 3 · โต๊ะ 6', text: 'ปาล์มส่งผลชนะ วิวยังไม่กดยืนยัน 4 นาที', action: 'ยืนยันแทน' },
];

type WeekStatus = 'live' | 'open' | 'full';

const weekStatus: Record<WeekStatus, { label: string; tone: string }> = {
  live: { label: 'กำลังแข่ง', tone: 'danger' },
  open: { label: 'เปิดรับสมัคร', tone: 'accent' },
  full: { label: 'เต็มแล้ว', tone: 'warn' },
};

const week: { day: string; title: string; game: GameKey; reg: string; status: WeekStatus }[] = [
  { day: 'อา. 6', title: 'Weekly Swiss คืนวันอาทิตย์', game: 'pkm', reg: '24/32', status: 'live' },
  { day: 'พ. 9', title: 'One Piece Night', game: 'op', reg: '11/16', status: 'open' },
  { day: 'พฤ. 10', title: 'Duel Thursday', game: 'ygo', reg: '16/16', status: 'full' },
  { day: 'ส. 12', title: 'Saturday Cup', game: 'op', reg: '19/32', status: 'open' },
];

function Segmented({ label, options, value, onChange }: {
  label: string; options: string[]; value: string; onChange: (v: string) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="segmented">
      {options.map((o) => (
        <button key={o} role="radio" aria-checked={value === o} onClick={() => onChange(o)}>{o}</button>
      ))}
    </div>
  );
}

export function ShopAdmin() {
  const [active, setActive] = useState('ภาพรวม');
  const [delay, setDelay] = useState('24 ชม.');
  const [forced, setForced] = useState('Top 4');

  return (
    <div className="shop">
      <aside className="shop__side">
        <Logo size={26} fontSize={18} className="shop__logo">
          <span className="shop__logo-tag">ร้าน</span>
        </Logo>
        <button className="shop__switcher">
          <span className="shop__switcher-thumb" aria-hidden="true" />
          <span className="shop__switcher-text">
            <span>โต๊ะกลาง สามย่าน</span>
            <span>เจ้าของร้าน</span>
          </span>
          <Icon name="chevronDown" size={14} strokeWidth={2} />
        </button>
        <nav aria-label="เมนูร้าน" className="shop__menu">
          {menu.map((m) => (
            <a
              key={m.label}
              href="#"
              aria-current={active === m.label ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); setActive(m.label); }}
            >
              {m.label}
              {m.count && <span className="shop__menu-count">{m.count}</span>}
            </a>
          ))}
        </nav>
      </aside>

      <main className="shop__main">
        <div className="shop__top">
          <div className="shop__heading">
            <span>อาทิตย์ 6 ธันวาคม</span>
            <h1 className="page-title">แดชบอร์ดร้าน</h1>
          </div>
          <div className="shop__top-actions">
            <button className="btn btn--surface shop__edit">แก้หน้าร้าน</button>
            <button className="btn shop__create"><Icon name="plus" size={16} strokeWidth={2.4} />สร้างอีเวนต์</button>
          </div>
        </div>

        <section aria-label="อีเวนต์ที่กำลังแข่ง" className="shop-live">
          <div className="shop-live__top">
            <div className="shop-live__heading">
              <div className="shop-live__meta">
                <span className="live-badge shop-live__badge"><span className="live-badge__dot" />LIVE</span>
                <span style={{ color: GAMES.pkm.color }}>Pokémon · Swiss 5 รอบ</span>
              </div>
              <h2 className="display">Weekly Swiss คืนวันอาทิตย์ · รอบ 3</h2>
            </div>
            <div className="shop-live__actions">
              <button>หยุดเวลา</button>
              <button>พิมพ์ใบจับคู่</button>
              <button disabled>จับคู่รอบ 4 (รอผลอีก 5 โต๊ะ)</button>
            </div>
          </div>
          <dl className="shop-live__stats">
            {liveStats.map((s) => (
              <div key={s.label}>
                <dt>{s.label}</dt>
                <dd className={s.warn ? 'is-warn' : undefined}>{s.value}{s.of && <span>{s.of}</span>}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="shop__grid">
          <section className="shop-panel">
            <div className="shop-panel__head">
              <h2 className="display">ผลที่ต้องตรวจ</h2>
              <span className="section-note">{issues.length} รายการ</span>
            </div>
            {issues.map((i) => (
              <div key={i.where} className="issue">
                <div className="issue__meta">
                  <span className={`status-chip status-chip--${i.tone}`}>{i.tag}</span>
                  <span>{i.where}</span>
                </div>
                <span className="issue__text">{i.text}</span>
                <div className="issue__actions">
                  <button className="btn btn--outline">แก้ผล</button>
                  <button className="btn">{i.action}</button>
                </div>
              </div>
            ))}
          </section>

          <div className="shop__col">
            <section className="shop-panel shop-panel--tight">
              <h2 className="display shop-panel__title-gap">อีเวนต์สัปดาห์นี้</h2>
              <div className="shop-table-wrap">
                <table className="shop-table">
                  <thead>
                    <tr><th>วัน</th><th>อีเวนต์</th><th>สมัคร</th><th>สถานะ</th></tr>
                  </thead>
                  <tbody>
                    {week.map((w) => (
                      <tr key={w.day}>
                        <td className="shop-table__day">{w.day}</td>
                        <td>
                          <span className="shop-table__title">{w.title}</span>
                          <span className="shop-table__game" style={{ color: GAMES[w.game].color }}>{GAMES[w.game].name}</span>
                        </td>
                        <td className="shop-table__reg">{w.reg}</td>
                        <td><span className={`status-chip status-chip--${weekStatus[w.status].tone}`}>{weekStatus[w.status].label}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="shop-panel">
              <h2 className="display">นโยบายเปิดเด็ค (ค่าเริ่มต้นของร้าน)</h2>
              <div className="shop-field">
                <span>เปิดเด็คหลังจบงาน</span>
                <Segmented label="หน่วงเวลาเปิดเด็ค" options={['ทันที', '24 ชม.', '48 ชม.']} value={delay} onChange={setDelay} />
              </div>
              <div className="shop-field">
                <span>บังคับเปิดเด็คของ</span>
                <Segmented label="บังคับเปิดเด็ค" options={['ไม่บังคับ', 'Top 4', 'Top 8']} value={forced} onChange={setForced} />
              </div>
              <span className="shop-panel__note">สถิติรวมแบบไม่ระบุชื่อ (เช่น เด็ค A ใช้ 30%) แสดงได้เสมอ</span>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
