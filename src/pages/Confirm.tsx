import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icon';
import './MatchResult.css';

type Step = 'waiting' | 'confirmed' | 'disputed';

/** The opponent's view: confirm the submitted result, or flag it for shop staff. */
export function Confirm() {
  const [step, setStep] = useState<Step>('waiting');

  return (
    <div className="screen screen--modal result">
      <header className="result__header">
        <Link to="/event" aria-label="ปิด" className="icon-btn icon-btn--ghost"><Icon name="close" size={22} strokeWidth={2} /></Link>
        <span className="result__context">มุมมองของนัท · รอบ 3 · โต๊ะ 4</span>
        <span className="result__spacer" />
      </header>

      {step === 'waiting' && (
        <div className="result__body">
          <div className="result__intro">
            <h1 className="page-title result__title">ยืนยันผลแมตช์</h1>
            <p className="result__lead">ภูมิส่งผลมาเมื่อสักครู่</p>
          </div>

          <div className="confirm-card">
            <div className="versus">
              <div className="versus__player confirm-card__player">
                <Avatar initial="ภ" size={64} radius={16} fontSize={24} display style={{ border: '2px solid var(--accent)' }} />
                <span className="confirm-card__name">ภูมิ</span>
                <span className="confirm-card__pill is-win">ชนะ</span>
              </div>
              <span className="versus__vs">VS</span>
              <div className="versus__player confirm-card__player">
                <Avatar initial="น" size={64} radius={16} fontSize={24} display />
                <span className="confirm-card__name">นัท (คุณ)</span>
                <span className="confirm-card__pill">แพ้</span>
              </div>
            </div>
            <div className="confirm-card__note">ไม่เป็นไร คุณยังได้ <strong>+3 แต้ม</strong> จากการมาร่วมงานคืนนี้</div>
          </div>

          <div className="result__grow" />
          <div className="result__actions result__actions--inline">
            <button className="btn confirm__yes" onClick={() => setStep('confirmed')}>
              <Icon name="check" size={22} strokeWidth={2.4} />ถูกต้อง ยืนยันผล
            </button>
            <button className="btn btn--outline result__secondary confirm__no" onClick={() => setStep('disputed')}>ผลไม่ถูกต้อง แจ้ง staff ร้าน</button>
          </div>
        </div>
      )}

      {step === 'confirmed' && (
        <div className="result__done result__done--tight">
          <div className="result__badge"><Icon name="check" size={34} strokeWidth={2.6} /></div>
          <h1 className="page-title result__done-title">ยืนยันแล้ว</h1>
          <p className="result__done-text">รอจับคู่รอบ 4 ระบบจะแจ้งโต๊ะใหม่ให้ทันที</p>
          <Link to="/event" className="btn result__primary result__stretch">กลับไปหน้าอีเวนต์</Link>
        </div>
      )}

      {step === 'disputed' && (
        <div className="result__done result__done--tight">
          <div className="result__badge result__badge--danger"><Icon name="alert" size={30} strokeWidth={2.2} /></div>
          <h1 className="page-title result__done-title">แจ้ง staff แล้ว</h1>
          <p className="result__done-text">staff ของร้านจะเดินมาที่โต๊ะ 4 เพื่อตรวจสอบและแก้ผลให้</p>
          <button className="btn btn--outline result__secondary result__stretch" onClick={() => setStep('waiting')}>ยกเลิกการแจ้ง</button>
        </div>
      )}
    </div>
  );
}
