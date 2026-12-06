import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { GameTag } from '../components/GameTag';
import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { ShopCover } from '../components/ShopCover';
import { GAMES, type GameKey } from '../data/games';
import { loadShops, shopArea, type NewsItem, type Shop, type ShopEvent } from '../data/shops';
import { api, ApiError, formatDate, formatDay, formatTime, fromLocalInput, toLocalInput, uploadImage } from '../lib/api';
import { useAuth } from '../lib/auth';
import './ShopAdmin.css';
import './Admin.css';

const GAME_KEYS = Object.keys(GAMES) as GameKey[];
const message = (err: unknown) => (err instanceof ApiError ? err.message : 'เกิดข้อผิดพลาด');

// ---------- Small form pieces ----------

function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return <label className={`field${wide ? ' admin-form__wide' : ''}`}>{label}{children}</label>;
}

function ImageField({ value, onChange }: { value: string | null; onChange: (url: string | null) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      onChange(await uploadImage(file));
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="field admin-form__wide">
      รูป
      <div className="image-field">
        {value ? <img src={value} alt="รูปที่อัปโหลด" /> : <span className="image-field__empty">ยังไม่มีรูป</span>}
        <div className="image-field__actions">
          <label className="btn btn--surface admin-btn">
            {busy ? 'กำลังอัปโหลด...' : value ? 'เปลี่ยนรูป' : 'อัปโหลดรูป'}
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={busy} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          {value && <button type="button" className="btn btn--outline admin-btn" onClick={() => onChange(null)}>ลบรูป</button>}
        </div>
      </div>
      {error && <p className="form-error">{error}</p>}
    </div>
  );
}

function FormFooter({ busy, error, saved, onCancel, onDelete }: { busy: boolean; error: string; saved: boolean; onCancel: () => void; onDelete?: () => void }) {
  return (
    <div className="admin-form__wide admin-form__footer">
      {error && <p className="form-error" role="alert">{error}</p>}
      {saved && <p className="form-ok" role="status">บันทึกแล้ว</p>}
      <div className="admin-form__buttons">
        <button className="btn admin-btn" disabled={busy}>{busy ? 'กำลังบันทึก...' : 'บันทึก'}</button>
        <button type="button" className="btn btn--outline admin-btn" onClick={onCancel}>กลับ</button>
        {onDelete && <button type="button" className="btn btn--outline admin-btn admin-btn--danger" onClick={onDelete}>ลบ</button>}
      </div>
    </div>
  );
}

// ---------- Shops ----------

const emptyShop: Shop = { id: '', name: '', province: '', district: '', address: '', games: [], verified: null, hostsEvents: false, sources: [] };

function ShopForm({ shop, isAdmin, onSaved, onDeleted, onCancel }: {
  shop: Shop; isAdmin: boolean; onSaved: (s: Shop) => void; onDeleted: (id: string) => void; onCancel: () => void;
}) {
  const [form, setForm] = useState<Shop>(shop);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const isNew = !shop.id;
  const set = <K extends keyof Shop>(key: K, value: Shop[K]) => { setForm((f) => ({ ...f, [key]: value })); setSaved(false); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await api<Shop>(isNew ? '/shops' : `/shops/${encodeURIComponent(shop.id)}`, { method: isNew ? 'POST' : 'PATCH', body: form });
      setForm(result);
      setSaved(true);
      onSaved(result);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`ลบร้าน "${shop.name}" ออกจากระบบ? อีเวนต์ของร้านนี้จะถูกลบด้วย`)) return;
    try {
      await api(`/shops/${encodeURIComponent(shop.id)}`, { method: 'DELETE' });
      onDeleted(shop.id);
    } catch (err) {
      setError(message(err));
    }
  };

  return (
    <form className="shop-panel admin-form" onSubmit={submit}>
      <h2 className="display admin-form__wide">{isNew ? 'เพิ่มร้านใหม่' : `แก้ไข: ${shop.name}`}</h2>
      <Field label="ชื่อร้าน" wide><input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} required maxLength={200} /></Field>
      <Field label="จังหวัด"><input className="input" value={form.province ?? ''} onChange={(e) => set('province', e.target.value)} placeholder="เช่น กรุงเทพมหานคร" /></Field>
      <Field label="เขต/อำเภอ"><input className="input" value={form.district ?? ''} onChange={(e) => set('district', e.target.value)} /></Field>
      <Field label="ที่อยู่" wide><textarea className="input" value={form.address} onChange={(e) => set('address', e.target.value)} rows={2} /></Field>
      <Field label="เวลาเปิด"><input className="input" value={form.hours ?? ''} onChange={(e) => set('hours', e.target.value)} placeholder="เช่น 13:00-23:00 ปิดวันจันทร์" /></Field>
      <Field label="เบอร์โทร"><input className="input" value={form.phone ?? ''} onChange={(e) => set('phone', e.target.value)} /></Field>
      <Field label="LINE"><input className="input" value={form.lineId ?? ''} onChange={(e) => set('lineId', e.target.value)} placeholder="@shopname" /></Field>
      <Field label="Facebook"><input className="input" value={form.facebook ?? ''} onChange={(e) => set('facebook', e.target.value)} placeholder="ลิงก์เพจ" /></Field>
      <fieldset className="admin-form__wide admin-checks">
        <legend>เกมที่ร้านรองรับ</legend>
        {GAME_KEYS.map((g) => (
          <label key={g} className="admin-check">
            <input type="checkbox" checked={form.games.includes(g)}
              onChange={(e) => set('games', e.target.checked ? [...form.games, g] : form.games.filter((x) => x !== g))} />
            {GAMES[g].name}
          </label>
        ))}
        <label className="admin-check">
          <input type="checkbox" checked={form.hostsEvents} onChange={(e) => set('hostsEvents', e.target.checked)} />จัดแข่งในร้าน
        </label>
      </fieldset>
      <Field label="รายละเอียดร้าน" wide><textarea className="input" value={form.description ?? ''} onChange={(e) => set('description', e.target.value)} maxLength={2000} /></Field>
      <ImageField value={form.imageUrl ?? null} onChange={(url) => set('imageUrl', url)} />
      <FormFooter busy={busy} error={error} saved={saved} onCancel={onCancel} onDelete={isAdmin && !isNew ? remove : undefined} />
    </form>
  );
}

function ShopsTab({ isAdmin, allowedIds, initialId }: { isAdmin: boolean; allowedIds: string[]; initialId: string | null }) {
  const [shops, setShops] = useState<Shop[] | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Shop | null>(null);

  useEffect(() => {
    void loadShops(true).then(({ shops: all, live }) => {
      if (!live) return setError('เชื่อมต่อฐานข้อมูลไม่ได้');
      const mine = isAdmin ? all : all.filter((s) => allowedIds.includes(s.id));
      setShops(mine);
      const first = mine.find((s) => s.id === initialId) ?? (!isAdmin && mine.length === 1 ? mine[0] : null);
      if (first) setEditing(first);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (shops ?? []).filter((s) => !q || `${s.name} ${s.province ?? ''} ${s.address}`.toLowerCase().includes(q));
  }, [shops, query]);

  if (editing) {
    return (
      <ShopForm
        key={editing.id || 'new'}
        shop={editing}
        isAdmin={isAdmin}
        onCancel={() => setEditing(null)}
        onSaved={(s) => { setShops((list) => (list?.some((x) => x.id === s.id) ? list.map((x) => (x.id === s.id ? s : x)) : [s, ...(list ?? [])])); void loadShops(true); }}
        onDeleted={(id) => { setShops((list) => (list ?? []).filter((x) => x.id !== id)); setEditing(null); void loadShops(true); }}
      />
    );
  }

  return (
    <section className="shop-panel">
      <div className="shop-panel__head">
        <h2 className="display">ร้าน{shops && ` (${shops.length})`}</h2>
        {isAdmin && <button className="btn admin-btn" onClick={() => setEditing(emptyShop)}><Icon name="plus" size={16} strokeWidth={2.4} />เพิ่มร้าน</button>}
      </div>
      {error && <p className="form-error">{error}</p>}
      <label className="search">
        <Icon name="search" />
        <input type="search" aria-label="ค้นหาร้าน" placeholder="ค้นหาชื่อร้านหรือจังหวัด" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <ul className="admin-list">
        {results.slice(0, 60).map((s) => (
          <li key={s.id}>
            <button className="admin-row" onClick={() => setEditing(s)}>
              <span className="admin-row__thumb"><ShopCover shop={s} monogramSize={14} /></span>
              <span className="admin-row__main">
                <span className="admin-row__title">{s.name}</span>
                <span className="admin-row__sub">{shopArea(s)}</span>
              </span>
              <span className="tag-row admin-row__tags">{s.games.map((g) => <GameTag key={g} game={g} />)}</span>
              <Icon name="chevronRight" size={16} strokeWidth={2} />
            </button>
          </li>
        ))}
      </ul>
      {results.length > 60 && <p className="shop-panel__note">แสดง 60 จาก {results.length} ร้าน พิมพ์ค้นหาเพื่อเจาะจง</p>}
      {shops && results.length === 0 && <p className="shop-panel__note">ไม่พบร้าน</p>}
    </section>
  );
}

// ---------- Events ----------

type EventForm = { id: number | null; shopId: string; title: string; game: GameKey; format: string; startsAt: string; fee: string; capacity: string; status: ShopEvent['status'] };

const statusLabel: Record<ShopEvent['status'], string> = { open: 'เปิดรับสมัคร', live: 'กำลังแข่ง', done: 'จบแล้ว', cancelled: 'ยกเลิก' };

function EventsTab({ isAdmin, allowedIds }: { isAdmin: boolean; allowedIds: string[] }) {
  const [events, setEvents] = useState<ShopEvent[] | null>(null);
  const [shops, setShops] = useState<Shop[]>([]);
  const [form, setForm] = useState<EventForm | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(() => api<ShopEvent[]>('/events?scope=manage').then(setEvents).catch((e) => setError(message(e))), []);
  useEffect(() => {
    void reload();
    void loadShops().then(({ shops: all }) => setShops(isAdmin ? all : all.filter((s) => allowedIds.includes(s.id))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const blank = (): EventForm => ({ id: null, shopId: shops.length === 1 ? shops[0].id : '', title: '', game: 'pkm', format: '', startsAt: '', fee: '', capacity: '', status: 'open' });
  const edit = (e: ShopEvent): EventForm => ({ id: e.id, shopId: e.shopId, title: e.title, game: e.game, format: e.format, startsAt: toLocalInput(e.startsAt), fee: e.fee, capacity: e.capacity ? String(e.capacity) : '', status: e.status });

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!form) return;
    setBusy(true);
    setError('');
    try {
      const body = { ...form, startsAt: fromLocalInput(form.startsAt), capacity: form.capacity ? Number(form.capacity) : null };
      await api(form.id ? `/events/${form.id}` : '/events', { method: form.id ? 'PATCH' : 'POST', body });
      await reload();
      setForm(null);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!form?.id || !window.confirm(`ลบอีเวนต์ "${form.title}"?`)) return;
    try {
      await api(`/events/${form.id}`, { method: 'DELETE' });
      await reload();
      setForm(null);
    } catch (err) {
      setError(message(err));
    }
  };

  if (form) {
    const set = <K extends keyof EventForm>(key: K, value: EventForm[K]) => setForm({ ...form, [key]: value });
    return (
      <form className="shop-panel admin-form" onSubmit={submit}>
        <h2 className="display admin-form__wide">{form.id ? 'แก้ไขอีเวนต์' : 'สร้างอีเวนต์'}</h2>
        <Field label="ร้าน" wide>
          <select className="input" value={form.shopId} onChange={(e) => set('shopId', e.target.value)} required disabled={Boolean(form.id)}>
            <option value="">เลือกร้าน</option>
            {shops.map((s) => <option key={s.id} value={s.id}>{s.name}{s.province ? ` (${s.province})` : ''}</option>)}
          </select>
        </Field>
        <Field label="ชื่ออีเวนต์" wide><input className="input" value={form.title} onChange={(e) => set('title', e.target.value)} required maxLength={200} /></Field>
        <Field label="เกม">
          <select className="input" value={form.game} onChange={(e) => set('game', e.target.value as GameKey)}>
            {GAME_KEYS.map((g) => <option key={g} value={g}>{GAMES[g].name}</option>)}
          </select>
        </Field>
        <Field label="รูปแบบ"><input className="input" value={form.format} onChange={(e) => set('format', e.target.value)} placeholder="เช่น Swiss 4 รอบ" /></Field>
        <Field label="วันและเวลาเริ่ม (เวลาไทย)"><input className="input" type="datetime-local" value={form.startsAt} onChange={(e) => set('startsAt', e.target.value)} required /></Field>
        <Field label="ค่าสมัคร"><input className="input" value={form.fee} onChange={(e) => set('fee', e.target.value)} placeholder="เช่น ฿100 หรือ ฟรี" /></Field>
        <Field label="รับสูงสุด (คน)"><input className="input" type="number" min={2} value={form.capacity} onChange={(e) => set('capacity', e.target.value)} /></Field>
        {form.id && (
          <Field label="สถานะ">
            <select className="input" value={form.status} onChange={(e) => set('status', e.target.value as ShopEvent['status'])}>
              {(Object.keys(statusLabel) as ShopEvent['status'][]).map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}
            </select>
          </Field>
        )}
        {form.id && (
          <div className="admin-form__wide">
            <Link to={`/admin/events/${form.id}`} className="btn btn--surface admin-btn">คุมงานแข่ง: ผู้สมัคร จับคู่ และผลแข่ง</Link>
          </div>
        )}
        <FormFooter busy={busy} error={error} saved={false} onCancel={() => { setForm(null); setError(''); }} onDelete={form.id ? remove : undefined} />
      </form>
    );
  }

  return (
    <section className="shop-panel">
      <div className="shop-panel__head">
        <h2 className="display">อีเวนต์{events && ` (${events.length})`}</h2>
        <button className="btn admin-btn" onClick={() => setForm(blank())}><Icon name="plus" size={16} strokeWidth={2.4} />สร้างอีเวนต์</button>
      </div>
      {error && <p className="form-error">{error}</p>}
      <ul className="admin-list">
        {events?.map((e) => (
          <li key={e.id}>
            <button className="admin-row" onClick={() => setForm(edit(e))}>
              <span className="admin-row__date">{formatDay(e.startsAt)}<small>{formatTime(e.startsAt)}</small></span>
              <span className="admin-row__main">
                <span className="admin-row__title">{e.title}</span>
                <span className="admin-row__sub">{e.shopName} · {statusLabel[e.status]}</span>
              </span>
              <span className="tag-row admin-row__tags"><GameTag game={e.game} /></span>
              <Icon name="chevronRight" size={16} strokeWidth={2} />
            </button>
          </li>
        ))}
      </ul>
      {events?.length === 0 && <p className="shop-panel__note">ยังไม่มีอีเวนต์ กด "สร้างอีเวนต์" เพื่อเพิ่ม</p>}
    </section>
  );
}

// ---------- News (admin only) ----------

type NewsForm = { id: number | null; title: string; category: string; game: GameKey | ''; body: string; imageUrl: string | null };

function NewsTab() {
  const [items, setItems] = useState<NewsItem[] | null>(null);
  const [form, setForm] = useState<NewsForm | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(() => api<NewsItem[]>('/news?limit=100').then(setItems).catch((e) => setError(message(e))), []);
  useEffect(() => { void reload(); }, [reload]);

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!form) return;
    setBusy(true);
    setError('');
    try {
      await api(form.id ? `/news/${form.id}` : '/news', { method: form.id ? 'PATCH' : 'POST', body: { ...form, game: form.game || null } });
      await reload();
      setForm(null);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!form?.id || !window.confirm(`ลบข่าว "${form.title}"?`)) return;
    try {
      await api(`/news/${form.id}`, { method: 'DELETE' });
      await reload();
      setForm(null);
    } catch (err) {
      setError(message(err));
    }
  };

  if (form) {
    const set = <K extends keyof NewsForm>(key: K, value: NewsForm[K]) => setForm({ ...form, [key]: value });
    return (
      <form className="shop-panel admin-form" onSubmit={submit}>
        <h2 className="display admin-form__wide">{form.id ? 'แก้ไขข่าว' : 'เขียนข่าว'}</h2>
        <Field label="หัวข้อ" wide><input className="input" value={form.title} onChange={(e) => set('title', e.target.value)} required maxLength={300} /></Field>
        <Field label="หมวด"><input className="input" value={form.category} onChange={(e) => set('category', e.target.value)} placeholder="เช่น ฝั่งเล่น, ประกาศร้าน" /></Field>
        <Field label="เกม (ถ้ามี)">
          <select className="input" value={form.game} onChange={(e) => set('game', e.target.value as GameKey | '')}>
            <option value="">ไม่ระบุ</option>
            {GAME_KEYS.map((g) => <option key={g} value={g}>{GAMES[g].name}</option>)}
          </select>
        </Field>
        <Field label="เนื้อหา" wide><textarea className="input admin-form__body" value={form.body} onChange={(e) => set('body', e.target.value)} /></Field>
        <ImageField value={form.imageUrl} onChange={(url) => set('imageUrl', url)} />
        <FormFooter busy={busy} error={error} saved={false} onCancel={() => { setForm(null); setError(''); }} onDelete={form.id ? remove : undefined} />
      </form>
    );
  }

  return (
    <section className="shop-panel">
      <div className="shop-panel__head">
        <h2 className="display">ข่าว{items && ` (${items.length})`}</h2>
        <button className="btn admin-btn" onClick={() => setForm({ id: null, title: '', category: '', game: '', body: '', imageUrl: null })}>
          <Icon name="plus" size={16} strokeWidth={2.4} />เขียนข่าว
        </button>
      </div>
      {error && <p className="form-error">{error}</p>}
      <ul className="admin-list">
        {items?.map((n) => (
          <li key={n.id}>
            <button className="admin-row" onClick={() => setForm({ id: n.id, title: n.title, category: n.category, game: n.game ?? '', body: n.body, imageUrl: n.imageUrl })}>
              <span className="admin-row__main">
                <span className="admin-row__title">{n.title}</span>
                <span className="admin-row__sub">{[n.category, formatDate(n.publishedAt)].filter(Boolean).join(' · ')}</span>
              </span>
              <Icon name="chevronRight" size={16} strokeWidth={2} />
            </button>
          </li>
        ))}
      </ul>
      {items?.length === 0 && <p className="shop-panel__note">ยังไม่มีข่าว</p>}
    </section>
  );
}

// ---------- Ownership requests (admin only) ----------

type Claim = { userId: number; email: string; displayName: string; shopId: string; shopName: string; province: string | null; status: string; note: string | null; createdAt: string };

function ClaimsTab({ onCount }: { onCount: (n: number) => void }) {
  const [claims, setClaims] = useState<Claim[] | null>(null);
  const [error, setError] = useState('');

  const reload = useCallback(
    () => api<Claim[]>('/claims').then((c) => { setClaims(c); onCount(c.filter((x) => x.status === 'pending').length); }).catch((e) => setError(message(e))),
    [onCount],
  );
  useEffect(() => { void reload(); }, [reload]);

  const decide = async (c: Claim, approve: boolean) => {
    try {
      await api('/claims/decide', { method: 'POST', body: { userId: c.userId, shopId: c.shopId, approve } });
      await reload();
    } catch (err) {
      setError(message(err));
    }
  };

  const label: Record<string, string> = { pending: 'รออนุมัติ', approved: 'อนุมัติแล้ว', rejected: 'ไม่อนุมัติ' };
  const tone: Record<string, string> = { pending: 'warn', approved: 'accent', rejected: 'danger' };

  return (
    <section className="shop-panel">
      <div className="shop-panel__head"><h2 className="display">คำขอดูแลร้าน</h2></div>
      {error && <p className="form-error">{error}</p>}
      {claims?.length === 0 && <p className="shop-panel__note">ยังไม่มีคำขอ</p>}
      {claims?.map((c) => (
        <div key={`${c.userId}-${c.shopId}`} className="issue">
          <div className="issue__meta">
            <span className={`status-chip status-chip--${tone[c.status]}`}>{label[c.status]}</span>
            <span>{formatDate(c.createdAt)}</span>
          </div>
          <span className="issue__text">{c.displayName} ({c.email}) ขอดูแลร้าน {c.shopName}{c.province ? ` · ${c.province}` : ''}</span>
          {c.note && <span className="admin-row__sub">{c.note}</span>}
          <div className="issue__actions">
            {c.status !== 'approved' && <button className="btn" onClick={() => decide(c, true)}>อนุมัติ</button>}
            {c.status !== 'rejected' && <button className="btn btn--outline" onClick={() => decide(c, false)}>{c.status === 'approved' ? 'ถอนสิทธิ์' : 'ไม่อนุมัติ'}</button>}
          </div>
        </div>
      ))}
    </section>
  );
}

// ---------- Shell ----------

type Tab = 'shops' | 'events' | 'news' | 'claims';

export function Admin() {
  const { user, shops: myShops, loading, logout } = useAuth();
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>('shops');
  const [pending, setPending] = useState(0);

  const isAdmin = user?.role === 'admin';
  useEffect(() => {
    if (isAdmin) api<Claim[]>('/claims').then((c) => setPending(c.filter((x) => x.status === 'pending').length)).catch(() => undefined);
  }, [isAdmin]);

  if (loading) return null;
  if (!user) return <Navigate to="/login?next=/admin" replace />;

  const allowedIds = myShops.filter((s) => s.status === 'approved').map((s) => s.id);
  const canManage = isAdmin || allowedIds.length > 0;
  const menu: { key: Tab; label: string; count?: number }[] = [
    { key: 'shops', label: isAdmin ? 'ร้านทั้งหมด' : 'ร้านของฉัน' },
    { key: 'events', label: 'อีเวนต์' },
    ...(isAdmin ? [{ key: 'news' as Tab, label: 'ข่าว' }, { key: 'claims' as Tab, label: 'คำขอดูแลร้าน', count: pending }] : []),
  ];

  return (
    <div className="shop">
      <aside className="shop__side">
        <Logo size={26} fontSize={18} className="shop__logo"><span className="shop__logo-tag">หลังบ้าน</span></Logo>
        <div className="admin-user">
          <span className="admin-user__name">{user.displayName}</span>
          <span className="admin-user__role">{isAdmin ? 'แอดมิน' : 'เจ้าของร้าน'} · {user.email}</span>
        </div>
        {canManage && (
          <nav aria-label="เมนูหลังบ้าน" className="shop__menu">
            {menu.map((m) => (
              <a key={m.key} href="#" aria-current={tab === m.key ? 'page' : undefined} onClick={(e) => { e.preventDefault(); setTab(m.key); }}>
                {m.label}
                {m.count ? <span className="shop__menu-count">{m.count}</span> : null}
              </a>
            ))}
          </nav>
        )}
        <div className="admin-side__foot">
          <Link to="/" className="btn btn--surface admin-btn">กลับหน้าเว็บ</Link>
          <button className="btn btn--outline admin-btn" onClick={() => void logout()}>ออกจากระบบ</button>
        </div>
      </aside>

      <main className="shop__main">
        <div className="shop__heading">
          <span>ระบบหลังบ้าน DeckSanook</span>
          <h1 className="page-title">{menu.find((m) => m.key === tab)?.label}</h1>
        </div>
        {!canManage ? (
          <section className="shop-panel">
            <h2 className="display">ยังไม่มีร้านที่คุณดูแล</h2>
            <p className="shop-panel__note">เปิดหน้าร้านของคุณจาก <Link to="/gyms">ค้นหาร้าน</Link> แล้วกด "ขอสิทธิ์ดูแลร้าน" แอดมินจะตรวจและอนุมัติให้</p>
            {myShops.map((s) => (
              <div key={s.id} className="issue">
                <span className="issue__text">{s.name}</span>
                <span className="admin-row__sub">{s.status === 'pending' ? 'รอแอดมินอนุมัติ' : 'คำขอไม่ได้รับอนุมัติ'}</span>
              </div>
            ))}
          </section>
        ) : (
          <>
            {tab === 'shops' && <ShopsTab isAdmin={isAdmin} allowedIds={allowedIds} initialId={params.get('shop')} />}
            {tab === 'events' && <EventsTab isAdmin={isAdmin} allowedIds={allowedIds} />}
            {tab === 'news' && isAdmin && <NewsTab />}
            {tab === 'claims' && isAdmin && <ClaimsTab onCount={setPending} />}
          </>
        )}
      </main>
    </div>
  );
}
