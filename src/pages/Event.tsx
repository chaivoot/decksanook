import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { BottomNav } from '../components/BottomNav';
import { GameTag } from '../components/GameTag';
import { Icon } from '../components/Icon';
import { GAMES } from '../data/games';
import { api, formatDay, formatTime } from '../lib/api';
import { EVENT_STATUS, MATCH_STATUS, errorText, record, useLoad, type EventDetail, type Match } from '../lib/tournament';
import './Event.css';

function matchAction(match: Match, me: number) {
  if (match.status === 'playing') return 'รายงานผลแมตช์นี้';
  if (match.status === 'pending') return match.reportedBy === me ? 'ส่งผลแล้ว รออีกฝ่ายยืนยัน' : 'อีกฝ่ายส่งผลแล้ว กดเพื่อยืนยัน';
  if (match.status === 'disputed') return 'รอ staff ร้านตรวจสอบ';
  return 'ดูผลแมตช์';
}

export function Event() {
  const { eventId } = useParams();
  const { data, error, loading, reload } = useLoad<EventDetail>(`/events/${eventId}`, 10000);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  if (!data) {
    return (
      <div className="screen event">
        <header className="event__header">
          <div className="event__bar">
            <Link to="/event" aria-label="กลับไปรายการอีเวนต์" className="icon-btn icon-btn--ghost event__back"><Icon name="chevronLeft" size={22} strokeWidth={2} /></Link>
          </div>
          <div className="event__heading"><h1 className="page-title event__title">{loading ? 'กำลังโหลด...' : error || 'ไม่พบอีเวนต์นี้'}</h1></div>
        </header>
        <BottomNav />
      </div>
    );
  }

  const { event, me, standings, matches, canManage } = data;
  const active = standings.filter((s) => !s.dropped);
  const round = event.currentRound;
  const current = matches.filter((m) => m.round === round);
  const tables = current.filter((m) => m.p2 !== null);
  const confirmed = tables.filter((m) => m.status === 'confirmed').length;
  const myMatch = me ? current.find((m) => m.p1 === me.id || m.p2 === me.id) : undefined;
  const recordOf = (id: number | null) => { const s = standings.find((x) => x.userId === id); return s ? record(s) : ''; };

  const act = async (path: string) => {
    setBusy(true);
    setActionError('');
    try {
      await api(path, { method: 'POST', body: {} });
      await reload();
    } catch (err) {
      setActionError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="screen event">
      <header className="event__header">
        <div className="event__bar">
          <Link to="/event" aria-label="กลับไปรายการอีเวนต์" className="icon-btn icon-btn--ghost event__back">
            <Icon name="chevronLeft" size={22} strokeWidth={2} />
          </Link>
          {event.status === 'live' ? (
            <span className="live-badge event__live"><span className="live-badge__dot live-badge__dot--pulse" />LIVE · รอบ {round}/{event.totalRounds}</span>
          ) : (
            <span className={`status-chip status-chip--${event.status === 'open' ? 'accent' : 'muted'}`}>{EVENT_STATUS[event.status]}</span>
          )}
        </div>
        <div className="event__heading">
          <GameTag game={event.game} label={[GAMES[event.game].name, event.format].filter(Boolean).join(' · ')} className="event__tag" />
          <h1 className="page-title event__title">{event.title}</h1>
          <span className="event__meta">
            <Link to={`/gyms/${encodeURIComponent(event.shopId)}`}>{event.shopName}</Link> · {formatDay(event.startsAt)} {formatTime(event.startsAt)} · {active.length}{event.capacity ? `/${event.capacity}` : ''} คน{event.fee ? ` · ${event.fee}` : ''}
          </span>
        </div>
      </header>

      {canManage && (
        <Link to={`/admin/events/${event.id}`} className="btn btn--surface event__manage"><Icon name="sliders" size={18} />จัดการแข่ง (staff ร้าน)</Link>
      )}

      {event.status === 'open' && (
        <section aria-label="สมัครเข้าร่วม" className="my-match">
          <div className="my-match__top">
            <span className="my-match__label">{me?.registered ? 'คุณสมัครแล้ว' : 'เปิดรับสมัคร'}</span>
            <span className="my-match__clock"><Icon name="clock" size={15} />เริ่ม {formatTime(event.startsAt)}</span>
          </div>
          {!me ? (
            <Link to={`/login?next=${encodeURIComponent(`/event/${event.id}`)}`} className="btn my-match__report">เข้าสู่ระบบเพื่อสมัคร</Link>
          ) : me.registered ? (
            <button className="btn btn--outline my-match__report" disabled={busy} onClick={() => act(`/events/${event.id}/unregister`)}>ยกเลิกการสมัคร</button>
          ) : (
            <button className="btn my-match__report" disabled={busy} onClick={() => act(`/events/${event.id}/register`)}>
              <Icon name="check" strokeWidth={2.2} />สมัครเข้าร่วม
            </button>
          )}
          {actionError && <p className="form-error" role="alert">{actionError}</p>}
        </section>
      )}

      {event.status === 'live' && myMatch && me && (
        <section aria-label="แมตช์ของคุณ" className="my-match">
          <div className="my-match__top">
            <span className="my-match__label">แมตช์ของคุณ · {myMatch.p2 === null ? 'ได้ bye รอบนี้' : `โต๊ะ ${myMatch.tableNo}`}</span>
            <span className={`status-chip status-chip--${MATCH_STATUS[myMatch.status].tone}`}>{MATCH_STATUS[myMatch.status].label}</span>
          </div>
          {myMatch.p2 !== null && (
            <>
              <div className="versus">
                <div className="versus__player">
                  <Avatar initial={myMatch.p1Name.charAt(0)} size={56} radius={14} fontSize={22} display />
                  <span className="versus__name">{myMatch.p1Name}{myMatch.p1 === me.id && ' (คุณ)'}</span>
                  <span className="section-note">{recordOf(myMatch.p1)}</span>
                </div>
                <span className="versus__vs">VS</span>
                <div className="versus__player">
                  <Avatar initial={(myMatch.p2Name ?? '?').charAt(0)} size={56} radius={14} fontSize={22} display />
                  <span className="versus__name">{myMatch.p2Name}{myMatch.p2 === me.id && ' (คุณ)'}</span>
                  <span className="section-note">{recordOf(myMatch.p2)}</span>
                </div>
              </div>
              <Link to={`/match/${myMatch.id}`} className={`btn my-match__report${myMatch.status === 'confirmed' ? ' btn--outline' : ''}`}>
                <Icon name="check" strokeWidth={2.2} />{matchAction(myMatch, me.id)}
              </Link>
            </>
          )}
        </section>
      )}

      {event.status === 'live' && tables.length > 0 && (
        <section className="section event__progress">
          <div className="event__progress-head">
            <span className="muted">ยืนยันผลรอบ {round} แล้ว</span>
            <strong>{confirmed} / {tables.length} โต๊ะ</strong>
          </div>
          <div className="progress event__progress-track" role="progressbar" aria-label={`ยืนยันผลรอบ ${round}`} aria-valuemin={0} aria-valuemax={tables.length} aria-valuenow={confirmed}>
            <div className="progress__bar" style={{ width: `${Math.round((confirmed / tables.length) * 100)}%` }} />
          </div>
        </section>
      )}

      {current.length > 0 && (
        <section className="section">
          <h2 className="section-title event__h2">{event.status === 'done' ? `ผลรอบสุดท้าย (รอบ ${round})` : `คู่แข่งรอบ ${round}`}</h2>
          <div className="list-card">
            {current.map((m) => {
              const won = m.status === 'confirmed' ? m.result : null;
              return (
                <div key={m.id} className="list-row pairing">
                  <span className="pairing__table">{m.p2 === null ? '-' : m.tableNo}</span>
                  <div className="pairing__players">
                    <span className={`pairing__player${won === 'p1' ? ' is-winner' : won === 'p2' ? ' is-loser' : ''}`}>{m.p1Name}{won === 'p1' && m.p2 !== null && <span className="pairing__won">ชนะ</span>}</span>
                    <span className={`pairing__player${won === 'p2' ? ' is-winner' : won === 'p1' ? ' is-loser' : ''}`}>{m.p2Name ?? 'bye (ได้ชนะรอบนี้)'}{won === 'p2' && <span className="pairing__won">ชนะ</span>}</span>
                  </div>
                  <span className={`status-chip pairing__status status-chip--${MATCH_STATUS[m.status].tone}`}>{won === 'draw' ? 'เสมอ' : MATCH_STATUS[m.status].label}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {standings.length > 0 && (
        <section className="section">
          <h2 className="section-title event__h2">{event.status === 'open' ? `ผู้สมัคร (${active.length})` : event.status === 'done' ? 'ตารางคะแนนสุดท้าย' : 'ตารางคะแนน'}</h2>
          <div className="list-card standings" role="table">
            <div className="list-row standings__row standings__row--head" role="row">
              <span role="columnheader">#</span>
              <span role="columnheader">ผู้เล่น</span>
              <span role="columnheader">ชนะ-แพ้-เสมอ</span>
              <span role="columnheader" className="standings__pts">แต้ม</span>
            </div>
            {standings.map((s, i) => (
              <Link key={s.userId} to={`/players/${s.userId}`} className={`list-row standings__row${s.userId === me?.id ? ' is-me' : ''}`} role="row">
                <span role="cell" className="display">{i + 1}</span>
                <span role="cell" className="standings__name">{s.name}{s.userId === me?.id && ' (คุณ)'}{s.dropped && ' · ออกแล้ว'}</span>
                <span role="cell" className="muted">{record(s)}</span>
                <span role="cell" className="display standings__pts">{s.points}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {event.status === 'open' && standings.length === 0 && (
        <section className="deck-policy"><Icon name="user" /><span>ยังไม่มีผู้สมัคร เป็นคนแรกของงานนี้ได้เลย</span></section>
      )}

      <section className="deck-policy">
        <Icon name="trophy" />
        <span><strong>แต้ม ranking:</strong> ชนะ +2 เสมอ +1 และมาร่วมงาน +3 ผู้ชนะส่งผล อีกฝ่ายกดยืนยัน แล้วแต้มเข้า ranking ทันที</span>
      </section>

      <BottomNav />
    </div>
  );
}
