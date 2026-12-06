import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { GAMES } from '../data/games';
import { api, formatDay, formatTime } from '../lib/api';
import { useAuth } from '../lib/auth';
import { EVENT_STATUS, MATCH_STATUS, errorText, record, useLoad, type EventDetail, type Match, type MatchResult } from '../lib/tournament';
import './ShopAdmin.css';
import './Admin.css';

/** Shop staff's control room for one event: start it, fix results, move to the next round. */
export function RunEvent() {
  const { eventId } = useParams();
  const { user, loading: authLoading } = useAuth();
  const { data, error, loading, reload } = useLoad<EventDetail>(`/events/${eventId}`, 6000);
  const [rounds, setRounds] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  if (!authLoading && !user) return <Navigate to={`/login?next=${encodeURIComponent(`/admin/events/${eventId}`)}`} replace />;

  const act = async (path: string, body: Record<string, unknown> = {}, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setActionError('');
    try {
      await api(path, { method: 'POST', body });
      await reload();
    } catch (err) {
      setActionError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const side = (
    <aside className="shop__side">
      <Logo size={26} fontSize={18} className="shop__logo"><span className="shop__logo-tag">หลังบ้าน</span></Logo>
      <nav aria-label="เมนูหลังบ้าน" className="shop__menu">
        <Link to="/admin">กลับหลังบ้าน</Link>
        <a href="#" aria-current="page" onClick={(e) => e.preventDefault()}>คุมงานแข่ง</a>
        <Link to={`/event/${eventId}`}>หน้าที่ผู้เล่นเห็น</Link>
      </nav>
    </aside>
  );

  if (!data) {
    return <div className="shop">{side}<main className="shop__main"><p className="shop-panel__note">{loading || authLoading ? 'กำลังโหลด...' : error || 'ไม่พบอีเวนต์นี้'}</p></main></div>;
  }

  const { event, standings, matches, canManage } = data;
  if (!canManage) {
    return <div className="shop">{side}<main className="shop__main"><section className="shop-panel"><h2 className="display">คุณไม่มีสิทธิ์จัดการอีเวนต์นี้</h2></section></main></div>;
  }

  const active = standings.filter((s) => !s.dropped);
  const round = event.currentRound;
  const current = matches.filter((m) => m.round === round);
  const tables = current.filter((m) => m.p2 !== null);
  const open = tables.filter((m) => m.status !== 'confirmed');
  const disputed = tables.filter((m) => m.status === 'disputed');
  const suggested = Math.max(1, Math.ceil(Math.log2(Math.max(active.length, 2))));
  const lastRound = round >= event.totalRounds;

  const resolveButtons = (m: Match) => (
    <div className="run-resolve" role="group" aria-label={`ตั้งผลโต๊ะ ${m.tableNo}`}>
      {([['p1', `${m.p1Name} ชนะ`], ['draw', 'เสมอ'], ['p2', `${m.p2Name} ชนะ`]] as [MatchResult, string][]).map(([r, label]) => (
        <button
          key={r}
          className={`btn admin-btn ${m.status === 'confirmed' && m.result === r ? '' : 'btn--outline'}`}
          disabled={busy}
          onClick={() => act(`/matches/${m.id}/resolve`, { result: r })}
        >
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="shop">
      {side}
      <main className="shop__main">
        <div className="shop__heading">
          <span>{event.shopName} · {GAMES[event.game].name} · {formatDay(event.startsAt)} {formatTime(event.startsAt)}</span>
          <h1 className="page-title">{event.title}</h1>
        </div>
        {actionError && <p className="form-error" role="alert">{actionError}</p>}

        <section className="shop-panel">
          <div className="shop-panel__head">
            <h2 className="display">
              {event.status === 'live' ? `กำลังแข่ง · รอบ ${round}/${event.totalRounds}` : EVENT_STATUS[event.status]}
            </h2>
            <span className="status-chip status-chip--accent">{active.length} คน</span>
          </div>

          {event.status === 'open' && (
            <>
              <p className="shop-panel__note">เมื่อกดเริ่ม ระบบจะปิดรับสมัครและจับคู่รอบแรกแบบ Swiss ให้ทันที แนะนำ {suggested} รอบสำหรับ {active.length} คน</p>
              <div className="run-start">
                <label className="field">จำนวนรอบ
                  <input className="input" type="number" min={1} max={12} placeholder={String(suggested)} value={rounds} onChange={(e) => setRounds(e.target.value)} />
                </label>
                <button className="btn admin-btn" disabled={busy || active.length < 2} onClick={() => act(`/events/${event.id}/start`, { rounds: Number(rounds) || suggested })}>
                  เริ่มแข่งและจับคู่รอบ 1
                </button>
              </div>
              {active.length < 2 && <p className="shop-panel__note">ต้องมีผู้สมัครอย่างน้อย 2 คน</p>}
            </>
          )}

          {event.status === 'live' && (
            <>
              <div className="progress" role="progressbar" aria-label="โต๊ะที่ยืนยันผลแล้ว" aria-valuemin={0} aria-valuemax={tables.length} aria-valuenow={tables.length - open.length}>
                <div className="progress__bar" style={{ width: `${tables.length ? Math.round(((tables.length - open.length) / tables.length) * 100) : 100}%` }} />
              </div>
              <p className="shop-panel__note">
                {open.length ? `ยืนยันผลแล้ว ${tables.length - open.length} จาก ${tables.length} โต๊ะ ต้องครบทุกโต๊ะก่อนไปรอบถัดไป` : 'ครบทุกโต๊ะแล้ว ไปรอบถัดไปได้'}
              </p>
              <div className="admin-form__buttons">
                <button className="btn admin-btn" disabled={busy || open.length > 0} onClick={() => act(`/events/${event.id}/next`, {}, lastRound ? 'จบงานและสรุปผล?' : undefined)}>
                  {lastRound ? 'จบงานและสรุปผล' : `จับคู่รอบ ${round + 1}`}
                </button>
                {!lastRound && (
                  <button className="btn btn--outline admin-btn" disabled={busy || open.length > 0} onClick={() => act(`/events/${event.id}/next`, { finish: true }, 'จบงานตอนนี้โดยไม่เล่นรอบที่เหลือ?')}>
                    จบงานตอนนี้
                  </button>
                )}
              </div>
            </>
          )}

          {event.status === 'done' && <p className="shop-panel__note">งานนี้จบแล้ว แต้มเข้า ranking เรียบร้อย ยังแก้ผลของรอบสุดท้ายได้ด้านล่างถ้าบันทึกผิด</p>}
        </section>

        {disputed.length > 0 && (
          <section className="shop-panel">
            <div className="shop-panel__head"><h2 className="display">ต้องตรวจสอบ ({disputed.length})</h2></div>
            {disputed.map((m) => (
              <div key={m.id} className="issue">
                <div className="issue__meta"><span className="status-chip status-chip--danger">ผลไม่ตรงกัน</span><span>โต๊ะ {m.tableNo}</span></div>
                <span className="issue__text">
                  {m.reportedBy === m.p1 ? m.p1Name : m.p2Name} ส่งผลว่า {m.result === 'draw' ? 'เสมอ' : `${m.result === 'p1' ? m.p1Name : m.p2Name} ชนะ`} แต่อีกฝ่ายแจ้งว่าไม่ถูกต้อง
                </span>
                {resolveButtons(m)}
              </div>
            ))}
          </section>
        )}

        {current.length > 0 && (
          <section className="shop-panel">
            <div className="shop-panel__head"><h2 className="display">โต๊ะรอบ {round}</h2></div>
            <ul className="admin-list">
              {current.map((m) => (
                <li key={m.id} className="run-table">
                  <span className="run-table__no">{m.p2 === null ? 'bye' : m.tableNo}</span>
                  <span className="run-table__names">{m.p1Name}{m.p2 !== null && <> <span className="muted">vs</span> {m.p2Name}</>}</span>
                  <span className={`status-chip status-chip--${MATCH_STATUS[m.status].tone}`}>
                    {m.status === 'confirmed' && m.p2 !== null ? (m.result === 'draw' ? 'เสมอ' : `${m.result === 'p1' ? m.p1Name : m.p2Name} ชนะ`) : MATCH_STATUS[m.status].label}
                  </span>
                  {m.p2 !== null && resolveButtons(m)}
                </li>
              ))}
            </ul>
            <p className="shop-panel__note">กดปุ่มผลเพื่อบันทึกหรือแก้ผลแทนผู้เล่น ผลที่ staff ตั้งถือว่ายืนยันทันที</p>
          </section>
        )}

        <section className="shop-panel">
          <div className="shop-panel__head"><h2 className="display">{event.status === 'open' ? 'ผู้สมัคร' : 'ตารางคะแนน'}</h2></div>
          {standings.length === 0 && <p className="shop-panel__note">ยังไม่มีผู้สมัคร ให้ผู้เล่นเปิดหน้าอีเวนต์แล้วกดสมัคร</p>}
          <ul className="admin-list">
            {standings.map((s, i) => (
              <li key={s.userId} className="run-table">
                <span className="run-table__no">{i + 1}</span>
                <span className="run-table__names">{s.name}{s.dropped && <span className="muted"> · ออกแล้ว</span>}</span>
                {event.status !== 'open' && <span className="muted">{record(s)} · {s.points} แต้ม</span>}
                {event.status !== 'done' && (
                  <button
                    className="btn btn--outline admin-btn"
                    disabled={busy}
                    onClick={() => act(`/events/${event.id}/drop`, { userId: s.userId, dropped: !s.dropped }, s.dropped ? undefined : `นำ ${s.name} ออกจากงาน?`)}
                  >
                    {s.dropped ? 'นำกลับเข้า' : <><Icon name="close" size={14} strokeWidth={2.4} />นำออก</>}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
