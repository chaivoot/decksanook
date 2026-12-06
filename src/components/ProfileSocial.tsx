import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GAMES, type GameKey } from '../data/games';
import { api, formatDate } from '../lib/api';
import { errorText, useLoad } from '../lib/tournament';
import { Icon } from './Icon';

export type DeckAccess = 'owner' | 'open' | 'approved' | 'pending' | 'rejected' | 'none';
type DeckSummary = { id: number; name: string; game: GameKey; visibility: 'public' | 'request' | 'private'; updatedAt: string; access: DeckAccess };
type Social = { followers: number; following: number; isFollowing: boolean; decks: DeckSummary[] };
type Incoming = { deckId: number; deckName: string; game: GameKey; requesterId: number; requesterName: string; status: string; createdAt: string };
type Followed = { id: number; name: string; decks: number };

export const ACCESS_LABEL: Record<DeckAccess, string> = {
  owner: 'เด็คของคุณ', open: 'เปิดให้ดู', approved: 'ได้รับอนุญาตแล้ว', pending: 'รอเจ้าของอนุมัติ', rejected: 'ไม่ได้รับอนุญาต', none: 'ต้องขอดู',
};
export const VISIBILITY_LABEL = { public: 'ทุกคนดูได้', request: 'ผู้ติดตามขอดูได้', private: 'เฉพาะฉัน' };

/** Follow button, decks and (on your own profile) deck requests and the players you follow. */
export function ProfileSocial({ playerId, playerName, isMe, signedIn }: { playerId: number; playerName: string; isMe: boolean; signedIn: boolean }) {
  const { data, reload } = useLoad<Social>(`/players/${playerId}/social`);
  const { data: incoming, reload: reloadIncoming } = useLoad<Incoming[]>(isMe ? '/me/deck-requests' : null);
  const { data: followed } = useLoad<Followed[]>(isMe ? '/me/following' : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const act = async (path: string, method: 'POST' | 'DELETE', body?: Record<string, unknown>) => {
    setBusy(true);
    setError('');
    try {
      await api(path, { method, body: body ?? {} });
      await Promise.all([reload(), reloadIncoming()]);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (!data) return null;
  const pending = incoming?.filter((r) => r.status === 'pending') ?? [];
  const login = `/login?next=${encodeURIComponent(`/players/${playerId}`)}`;

  return (
    <>
      <section className="section social">
        <div className="social__bar">
          <span className="social__counts"><strong>{data.followers}</strong> ผู้ติดตาม · <strong>{data.following}</strong> กำลังติดตาม</span>
          {!isMe && (signedIn ? (
            <button className={`btn social__follow${data.isFollowing ? ' btn--outline' : ''}`} disabled={busy}
              onClick={() => act(`/players/${playerId}/follow`, data.isFollowing ? 'DELETE' : 'POST')}>
              {data.isFollowing ? 'กำลังติดตาม' : <><Icon name="plus" size={16} strokeWidth={2.4} />ติดตาม</>}
            </button>
          ) : (
            <Link to={login} className="btn social__follow"><Icon name="plus" size={16} strokeWidth={2.4} />ติดตาม</Link>
          ))}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
      </section>

      {isMe && pending.length > 0 && (
        <section className="section">
          <h2 className="section-title">คำขอดูเด็ค ({pending.length})</h2>
          <div className="social__list">
            {pending.map((r) => (
              <div key={`${r.deckId}-${r.requesterId}`} className="card social__request">
                <span><Link to={`/players/${r.requesterId}`}>{r.requesterName}</Link> ขอดูเด็ค <strong>{r.deckName}</strong></span>
                <div className="social__actions">
                  <button className="btn social__follow" disabled={busy} onClick={() => act(`/decks/${r.deckId}/requests/${r.requesterId}`, 'POST', { approve: true })}>อนุญาต</button>
                  <button className="btn btn--outline social__follow" disabled={busy} onClick={() => act(`/decks/${r.deckId}/requests/${r.requesterId}`, 'POST', { approve: false })}>ปฏิเสธ</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">เด็ค</h2>
          {isMe && <Link to="/decks/new" className="section-link">+ เพิ่มเด็ค</Link>}
        </div>
        {data.decks.length === 0 ? (
          <p className="empty-note">{isMe ? 'ยังไม่มีเด็ค เพิ่มเด็คแล้วเลือกได้ว่าจะเปิดให้ใครดู' : `${playerName} ยังไม่ได้เพิ่มเด็ค`}</p>
        ) : (
          <div className="list-card">
            {data.decks.map((d) => {
              const locked = d.access === 'none' || d.access === 'pending' || d.access === 'rejected';
              return (
                <Link key={d.id} to={`/decks/${d.id}`} className="list-row deck-row">
                  <span className="deck-row__dot" style={{ background: GAMES[d.game].color }} />
                  <div className="deck-row__body">
                    <span className="deck-row__name">{d.name}</span>
                    <span className="section-note">{GAMES[d.game].name} · อัปเดต {formatDate(d.updatedAt)}</span>
                  </div>
                  <span className={`status-chip status-chip--${locked ? (d.access === 'pending' ? 'warn' : 'muted') : 'accent'}`}>
                    {isMe ? VISIBILITY_LABEL[d.visibility] : ACCESS_LABEL[d.access]}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
        {!isMe && data.decks.some((d) => d.access === 'none') && !data.isFollowing && (
          <p className="section-note social__hint">ติดตาม {playerName} ก่อน แล้วจึงกดขอดูเด็คได้</p>
        )}
      </section>

      {isMe && followed && followed.length > 0 && (
        <section className="section">
          <h2 className="section-title">ผู้เล่นที่ติดตาม</h2>
          <div className="list-card">
            {followed.map((f) => (
              <Link key={f.id} to={`/players/${f.id}`} className="list-row deck-row">
                <span className="avatar" style={{ width: 36, height: 36, borderRadius: 10 }}>{f.name.charAt(0)}</span>
                <div className="deck-row__body">
                  <span className="deck-row__name">{f.name}</span>
                  <span className="section-note">{f.decks ? `${f.decks} เด็ค` : 'ยังไม่มีเด็ค'}</span>
                </div>
                <Icon name="chevronRight" size={16} strokeWidth={2} />
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
