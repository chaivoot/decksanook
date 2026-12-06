import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ACCESS_LABEL, VISIBILITY_LABEL, type DeckAccess } from '../components/ProfileSocial';
import { GameTag } from '../components/GameTag';
import { Icon } from '../components/Icon';
import { GAMES, type GameKey } from '../data/games';
import { api, formatDate } from '../lib/api';
import { useAuth } from '../lib/auth';
import { errorText, useLoad } from '../lib/tournament';
import './Deck.css';

type Visibility = 'public' | 'request' | 'private';
type Deck = { id: number; userId: number; ownerName: string; name: string; game: GameKey; list: string | null; note: string | null; visibility: Visibility; updatedAt: string };
type Detail = { deck: Deck; access: DeckAccess; isFollowing: boolean };

const GAME_KEYS = Object.keys(GAMES) as GameKey[];

/** A deck: its card list if the viewer may see it, otherwise the way to ask for it. */
export function DeckPage() {
  const { deckId } = useParams();
  const { user } = useAuth();
  const { data, error, loading, reload } = useLoad<Detail>(`/decks/${deckId}`);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const act = async (path: string, method: 'POST' | 'DELETE') => {
    setBusy(true);
    setActionError('');
    try {
      await api(path, { method, body: {} });
      await reload();
    } catch (err) {
      setActionError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return (
      <div className="screen screen--modal deck">
        <header className="deck__header"><Link to="/profile" aria-label="กลับ" className="icon-btn icon-btn--ghost"><Icon name="chevronLeft" size={22} strokeWidth={2} /></Link></header>
        <p className="empty-note deck__pad">{loading ? 'กำลังโหลด...' : error || 'ไม่พบเด็คนี้'}</p>
      </div>
    );
  }

  const { deck, access, isFollowing } = data;
  const canRead = deck.list !== null;
  const login = `/login?next=${encodeURIComponent(`/decks/${deck.id}`)}`;

  return (
    <div className="screen screen--modal deck">
      <header className="deck__header">
        <Link to={`/players/${deck.userId}`} aria-label="กลับไปโปรไฟล์" className="icon-btn icon-btn--ghost"><Icon name="chevronLeft" size={22} strokeWidth={2} /></Link>
        {access === 'owner' && <Link to={`/decks/${deck.id}/edit`} className="btn btn--surface deck__edit">แก้ไข</Link>}
      </header>
      <div className="deck__pad deck__intro">
        <GameTag game={deck.game} />
        <h1 className="page-title deck__title">{deck.name}</h1>
        <span className="deck__meta">โดย <Link to={`/players/${deck.userId}`}>{deck.ownerName}</Link> · อัปเดต {formatDate(deck.updatedAt)}</span>
        <span className={`status-chip status-chip--${canRead ? 'accent' : access === 'pending' ? 'warn' : 'muted'}`}>
          {access === 'owner' ? VISIBILITY_LABEL[deck.visibility] : ACCESS_LABEL[access]}
        </span>
      </div>

      {canRead ? (
        <div className="deck__pad deck__content">
          <pre className="card deck__list">{deck.list || 'ยังไม่ได้ใส่รายการการ์ด'}</pre>
          {deck.note && <p className="card deck__note">{deck.note}</p>}
        </div>
      ) : (
        <div className="deck__pad deck__locked">
          <div className="card deck__lock">
            <Icon name="deck" size={28} />
            {access === 'pending' ? (
              <>
                <strong>ส่งคำขอแล้ว</strong>
                <span>รอ {deck.ownerName} อนุญาต แล้วรายการการ์ดจะแสดงที่หน้านี้</span>
                <button className="btn btn--outline deck__action" disabled={busy} onClick={() => act(`/decks/${deck.id}/request`, 'DELETE')}>ยกเลิกคำขอ</button>
              </>
            ) : !user ? (
              <>
                <strong>เด็คนี้ต้องขอดูจากเจ้าของ</strong>
                <span>เข้าสู่ระบบ ติดตาม {deck.ownerName} แล้วกดขอดูเด็ค</span>
                <Link to={login} className="btn deck__action">เข้าสู่ระบบ</Link>
              </>
            ) : !isFollowing ? (
              <>
                <strong>ติดตาม {deck.ownerName} ก่อน</strong>
                <span>ขอดูเด็คได้เฉพาะผู้เล่นที่คุณติดตาม</span>
                <button className="btn deck__action" disabled={busy} onClick={() => act(`/players/${deck.userId}/follow`, 'POST')}>
                  <Icon name="plus" size={16} strokeWidth={2.4} />ติดตาม {deck.ownerName}
                </button>
              </>
            ) : (
              <>
                <strong>{access === 'rejected' ? 'คำขอครั้งก่อนไม่ได้รับอนุญาต' : 'เด็คนี้ต้องขอดูจากเจ้าของ'}</strong>
                <span>{deck.ownerName} จะเห็นคำขอของคุณในหน้าโปรไฟล์ และเลือกอนุญาตหรือปฏิเสธได้</span>
                <button className="btn deck__action" disabled={busy} onClick={() => act(`/decks/${deck.id}/request`, 'POST')}>{access === 'rejected' ? 'ขอดูอีกครั้ง' : 'ขอดูเด็คนี้'}</button>
              </>
            )}
            {actionError && <p className="form-error" role="alert">{actionError}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

/** Add or edit one of your own decks. */
export function DeckEdit() {
  const { deckId } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { data } = useLoad<Detail>(deckId ? `/decks/${deckId}` : null);
  const [form, setForm] = useState({ name: '', game: 'pkm' as GameKey, visibility: 'request' as Visibility, list: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (data?.access === 'owner') {
      const d = data.deck;
      setForm({ name: d.name, game: d.game, visibility: d.visibility, list: d.list ?? '', note: d.note ?? '' });
    }
  }, [data]);

  if (!authLoading && !user) return <Navigate to={`/login?next=${encodeURIComponent(deckId ? `/decks/${deckId}/edit` : '/decks/new')}`} replace />;
  if (data && data.access !== 'owner') return <Navigate to={`/decks/${deckId}`} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const saved = await api<{ id?: number }>(deckId ? `/decks/${deckId}` : '/decks', { method: deckId ? 'PATCH' : 'POST', body: form });
      navigate(`/decks/${deckId ?? saved.id}`, { replace: true });
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`ลบเด็ค "${form.name}"?`)) return;
    try {
      await api(`/decks/${deckId}`, { method: 'DELETE' });
      navigate('/profile', { replace: true });
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <div className="screen screen--modal deck">
      <header className="deck__header">
        <Link to={deckId ? `/decks/${deckId}` : '/profile'} aria-label="ปิด" className="icon-btn icon-btn--ghost"><Icon name="close" size={22} strokeWidth={2} /></Link>
      </header>
      <form className="deck__pad deck__form" onSubmit={submit}>
        <h1 className="page-title deck__title">{deckId ? 'แก้ไขเด็ค' : 'เพิ่มเด็ค'}</h1>
        <label className="field">ชื่อเด็ค
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={120} />
        </label>
        <label className="field">เกม
          <select className="input" value={form.game} onChange={(e) => setForm({ ...form, game: e.target.value as GameKey })}>
            {GAME_KEYS.map((g) => <option key={g} value={g}>{GAMES[g].name}</option>)}
          </select>
        </label>
        <fieldset className="deck__visibility">
          <legend>ใครดูรายการการ์ดได้</legend>
          {([['request', 'ผู้ติดตามขอดูได้', 'คนที่ติดตามคุณส่งคำขอ แล้วคุณเลือกอนุญาตเป็นรายคน'], ['public', 'ทุกคนดูได้', 'เปิดให้ทุกคนเห็นทันที'], ['private', 'เฉพาะฉัน', 'ไม่แสดงในโปรไฟล์ของคุณ']] as [Visibility, string, string][]).map(([key, label, sub]) => (
            <label key={key} className={`deck__choice${form.visibility === key ? ' is-on' : ''}`}>
              <input type="radio" name="visibility" checked={form.visibility === key} onChange={() => setForm({ ...form, visibility: key })} />
              <span><strong>{label}</strong><small>{sub}</small></span>
            </label>
          ))}
        </fieldset>
        <label className="field">รายการการ์ด
          <textarea className="input deck__textarea" value={form.list} onChange={(e) => setForm({ ...form, list: e.target.value })} maxLength={8000} placeholder={'4 ชื่อการ์ด\n3 ชื่อการ์ด\n...'} />
        </label>
        <label className="field">โน้ต (ถ้ามี)
          <textarea className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} maxLength={2000} rows={3} />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn deck__action" disabled={busy}>{busy ? 'กำลังบันทึก...' : 'บันทึกเด็ค'}</button>
        {deckId && <button type="button" className="btn btn--outline deck__action deck__delete" onClick={remove}>ลบเด็คนี้</button>}
      </form>
    </div>
  );
}
