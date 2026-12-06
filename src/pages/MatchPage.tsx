import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icon';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { errorText, useLoad, type EventInfo, type Match, type MatchResult } from '../lib/tournament';
import './MatchResult.css';

type Detail = { match: Match; event: EventInfo; canManage: boolean; me: number | null };

/**
 * One match, seen by one of its two players: the winner reports the result,
 * the opponent confirms it or flags it for shop staff.
 */
export function MatchPage() {
  const { matchId } = useParams();
  const { user, loading: authLoading } = useAuth();
  const { data, error, loading, reload } = useLoad<Detail>(`/matches/${matchId}`, 8000);
  const [pick, setPick] = useState<MatchResult | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  if (!authLoading && !user) return <Navigate to={`/login?next=${encodeURIComponent(`/match/${matchId}`)}`} replace />;

  const back = data ? `/event/${data.event.id}` : '/event';
  const header = (context: string) => (
    <header className="result__header">
      <Link to={back} aria-label="ปิด" className="icon-btn icon-btn--ghost"><Icon name="close" size={22} strokeWidth={2} /></Link>
      <span className="result__context">{context}</span>
      <span className="result__spacer" />
    </header>
  );

  if (!data || !user) {
    return (
      <div className="screen screen--modal result">
        {header('')}
        <div className="result__done result__done--tight"><p className="result__done-text">{loading || authLoading ? 'กำลังโหลด...' : error || 'ไม่พบแมตช์นี้'}</p></div>
      </div>
    );
  }

  const { match, event } = data;
  const side = match.p1 === user.id ? 'p1' : match.p2 === user.id ? 'p2' : null;
  const other = side === 'p1' ? 'p2' : 'p1';
  const myName = side === 'p2' ? match.p2Name ?? '' : match.p1Name;
  const oppName = side === 'p2' ? match.p1Name : match.p2Name ?? '';
  const context = `รอบ ${match.round} · โต๊ะ ${match.tableNo}`;
  const iReported = match.reportedBy === user.id;
  const resultLabel = (r: MatchResult | null) => (r === 'draw' ? 'เสมอ' : r === 'p1' ? `${match.p1Name} ชนะ` : r === 'p2' ? `${match.p2Name} ชนะ` : '');
  const closed = event.status !== 'live' || match.round !== event.currentRound;

  const act = async (action: string, body: Record<string, unknown> = {}) => {
    setBusy(true);
    setActionError('');
    try {
      await api(`/matches/${match.id}/${action}`, { method: 'POST', body });
      setEditing(false);
      await reload();
    } catch (err) {
      setActionError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const backButton = <Link to={back} className="btn result__primary result__stretch">กลับไปหน้าอีเวนต์</Link>;
  const errorLine = actionError && <p className="form-error" role="alert">{actionError}</p>;

  let body;
  if (!side) {
    body = (
      <div className="result__done result__done--tight">
        <h1 className="page-title result__done-title">{match.p1Name} vs {match.p2Name ?? 'bye'}</h1>
        <p className="result__done-text">{match.status === 'confirmed' ? `ผล: ${resultLabel(match.result)}` : 'แมตช์นี้ยังไม่มีผลยืนยัน'}<br />เฉพาะผู้เล่นในแมตช์เท่านั้นที่ส่งผลได้</p>
        {backButton}
      </div>
    );
  } else if (match.status === 'confirmed') {
    const won = match.result === side;
    body = (
      <div className="result__done result__done--tight">
        <div className="result__badge"><Icon name="check" size={34} strokeWidth={2.6} /></div>
        <h1 className="page-title result__done-title">ยืนยันแล้ว</h1>
        <p className="result__done-text">
          ผล: <strong>{resultLabel(match.result)}</strong><br />
          {match.result === 'draw' ? 'ได้คนละ +1 แต้ม' : won ? 'คุณได้ +2 แต้ม' : 'ไม่เป็นไร คุณยังได้ +3 แต้มจากการมาร่วมงาน'}
          {!closed && <><br />รอจับคู่รอบถัดไป</>}
        </p>
        <div className="result__hint">ถ้าผลผิด แจ้ง staff ร้านให้แก้ไขได้</div>
        {backButton}
      </div>
    );
  } else if (match.status === 'disputed') {
    body = (
      <div className="result__done result__done--tight">
        <div className="result__badge result__badge--danger"><Icon name="alert" size={30} strokeWidth={2.2} /></div>
        <h1 className="page-title result__done-title">{iReported ? 'อีกฝ่ายแจ้งว่าผลไม่ถูกต้อง' : 'แจ้ง staff แล้ว'}</h1>
        <p className="result__done-text">staff ของร้านจะมาที่โต๊ะ {match.tableNo} เพื่อตรวจสอบและแก้ผลให้</p>
        {errorLine}
        {!iReported && <button className="btn btn--outline result__secondary result__stretch" disabled={busy} onClick={() => act('undispute')}>ยกเลิกการแจ้ง</button>}
        {backButton}
      </div>
    );
  } else if (match.status === 'pending' && !iReported) {
    const reporterWon = match.result === other;
    const draw = match.result === 'draw';
    body = (
      <div className="result__body">
        <div className="result__intro">
          <h1 className="page-title result__title">ยืนยันผลแมตช์</h1>
          <p className="result__lead">{oppName} ส่งผลมาแล้ว</p>
        </div>
        <div className="confirm-card">
          <div className="versus">
            <div className="versus__player confirm-card__player">
              <Avatar initial={oppName.charAt(0)} size={64} radius={16} fontSize={24} display style={reporterWon ? { border: '2px solid var(--accent)' } : undefined} />
              <span className="confirm-card__name">{oppName}</span>
              <span className={`confirm-card__pill${reporterWon ? ' is-win' : ''}`}>{draw ? 'เสมอ' : reporterWon ? 'ชนะ' : 'แพ้'}</span>
            </div>
            <span className="versus__vs">VS</span>
            <div className="versus__player confirm-card__player">
              <Avatar initial={myName.charAt(0)} size={64} radius={16} fontSize={24} display style={!reporterWon && !draw ? { border: '2px solid var(--accent)' } : undefined} />
              <span className="confirm-card__name">{myName} (คุณ)</span>
              <span className={`confirm-card__pill${!reporterWon && !draw ? ' is-win' : ''}`}>{draw ? 'เสมอ' : reporterWon ? 'แพ้' : 'ชนะ'}</span>
            </div>
          </div>
          <div className="confirm-card__note">
            {draw ? <>ได้คนละ <strong>+1 แต้ม</strong></> : reporterWon ? <>ไม่เป็นไร คุณยังได้ <strong>+3 แต้ม</strong> จากการมาร่วมงาน</> : <>คุณได้ <strong>+2 แต้ม</strong> จากแมตช์นี้</>}
          </div>
        </div>
        <div className="result__grow" />
        {errorLine}
        <div className="result__actions result__actions--inline">
          <button className="btn confirm__yes" disabled={busy} onClick={() => act('confirm')}><Icon name="check" size={22} strokeWidth={2.4} />ถูกต้อง ยืนยันผล</button>
          <button className="btn btn--outline result__secondary confirm__no" disabled={busy} onClick={() => act('dispute')}>ผลไม่ถูกต้อง แจ้ง staff ร้าน</button>
        </div>
      </div>
    );
  } else if (match.status === 'pending' && !editing) {
    body = (
      <div className="result__done">
        <div className="result__halo"><div className="result__badge"><Icon name="check" size={34} strokeWidth={2.6} /></div></div>
        <h1 className="page-title result__done-title result__done-title--lg">ส่งผลแล้ว</h1>
        <p className="result__done-text">ผลที่ส่ง: <strong>{resultLabel(match.result)}</strong><br />รอ {oppName} กดยืนยัน แล้วแต้มจะเข้า ranking ทันที</p>
        <div className="result__hint">ถ้าผลผิด แจ้ง staff ร้านให้แก้ไขได้</div>
        <div className="result__actions">
          <Link to={back} className="btn result__primary">กลับไปหน้าอีเวนต์</Link>
          {!closed && <button className="btn btn--outline result__secondary" onClick={() => { setPick(match.result); setEditing(true); }}>แก้ผลที่ส่ง</button>}
        </div>
      </div>
    );
  } else if (closed) {
    body = (
      <div className="result__done result__done--tight">
        <h1 className="page-title result__done-title">รอบนี้ปิดไปแล้ว</h1>
        <p className="result__done-text">ถ้าผลยังไม่ถูกบันทึก แจ้ง staff ร้านให้แก้ไขได้</p>
        {backButton}
      </div>
    );
  } else {
    const options: { id: MatchResult; initial: string; label: string; sub: string }[] = [
      { id: side, initial: myName.charAt(0), label: `${myName} (คุณ) ชนะ`, sub: 'คุณได้ +2 แต้ม' },
      { id: other, initial: oppName.charAt(0), label: `${oppName} ชนะ`, sub: `${oppName}ได้ +2 แต้ม` },
      { id: 'draw', initial: '=', label: 'เสมอ', sub: 'ได้คนละ +1 แต้ม' },
    ];
    body = (
      <div className="result__body">
        <div className="result__intro">
          <h1 className="page-title result__title">ใครชนะแมตช์นี้?</h1>
          <p className="result__lead">{myName} (คุณ) vs {oppName} · ผู้ชนะส่งผล แล้วอีกฝ่ายกดยืนยันในมือถือของตัวเอง</p>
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
        {errorLine}
        <button className="btn result__send" disabled={!pick || busy} onClick={() => pick && act('report', { result: pick })}>
          {pick ? (busy ? 'กำลังส่ง...' : 'ส่งผล') : 'เลือกผลก่อน'}
        </button>
      </div>
    );
  }

  return <div className="screen screen--modal result">{header(context)}{body}</div>;
}
