import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icon';
import './MatchResult.css';

const options = [
  { id: 'me', initial: 'ภ', label: 'ภูมิ (คุณ) ชนะ', sub: 'คุณได้ +2 แต้ม' },
  { id: 'opp', initial: 'น', label: 'นัท ชนะ', sub: 'นัทได้ +2 แต้ม' },
  { id: 'draw', initial: '=', label: 'เสมอ', sub: 'ได้คนละ +1 แต้ม' },
] as const;

type OptionId = (typeof options)[number]['id'];

/** The winner submits the match result; the opponent then confirms it. */
export function Report() {
  const [pick, setPick] = useState<OptionId | null>(null);
  const [sent, setSent] = useState(false);
  const chosen = options.find((o) => o.id === pick);

  return (
    <div className="screen screen--modal result">
      <header className="result__header">
        <Link to="/event" aria-label="ปิด" className="icon-btn icon-btn--ghost"><Icon name="close" size={22} strokeWidth={2} /></Link>
        <span className="result__context">รอบ 3 · โต๊ะ 4</span>
        <span className="result__spacer" />
      </header>

      {!sent ? (
        <div className="result__body">
          <div className="result__intro">
            <h1 className="page-title result__title">ใครชนะแมตช์นี้?</h1>
            <p className="result__lead">ภูมิ (คุณ) vs นัท · ผู้ชนะส่งผล แล้วอีกฝ่ายกดยืนยันในมือถือของตัวเอง</p>
          </div>
          <div className="result__grow" />
          <div role="radiogroup" aria-label="ผลแมตช์" className="result__options">
            {options.map((o) => (
              <button key={o.id} role="radio" aria-checked={pick === o.id} className="result-option" onClick={() => setPick(o.id)}>
                <Avatar initial={o.initial} size={48} radius={12} fontSize={20} display />
                <span className="result-option__text">
                  <span className="result-option__label">{o.label}</span>
                  <span className="result-option__sub">{o.sub}</span>
                </span>
                <span className="result-option__ring"><Icon name="check" size={16} strokeWidth={3} /></span>
              </button>
            ))}
          </div>
          <button className="btn result__send" disabled={!pick} onClick={() => setSent(true)}>
            {pick ? 'ส่งผล' : 'เลือกผลก่อน'}
          </button>
        </div>
      ) : (
        <div className="result__done">
          <div className="result__halo"><div className="result__badge"><Icon name="check" size={34} strokeWidth={2.6} /></div></div>
          <h1 className="page-title result__done-title result__done-title--lg">ส่งผลแล้ว</h1>
          <p className="result__done-text">ผลที่ส่ง: <strong>{chosen?.label}</strong><br />รอ นัท กดยืนยัน แล้วแต้มจะเข้า ranking ทันที</p>
          <div className="result__hint">ถ้าผลผิด แจ้ง staff ร้านให้แก้ไขได้</div>
          <div className="result__actions">
            <Link to="/event" className="btn result__primary">กลับไปหน้าอีเวนต์</Link>
            <button className="btn btn--outline result__secondary" onClick={() => setSent(false)}>แก้ผลที่ส่ง</button>
          </div>
        </div>
      )}
    </div>
  );
}
