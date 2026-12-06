import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { BUNDLED_SHOPS, loadShops } from '../data/shops';
import { api, ApiError } from '../lib/api';
import './Login.css';

type Status = { database: boolean; initialized: boolean; auth: boolean; uploads: boolean; setupToken: boolean; authIssue?: 'missing' | 'too-short' | null };

const checks: { key: keyof Status; label: string; env: string }[] = [
  { key: 'database', label: 'ฐานข้อมูล Neon', env: 'DATABASE_URL' },
  { key: 'auth', label: 'กุญแจเข้ารหัสการล็อกอิน', env: 'AUTH_SECRET' },
  { key: 'setupToken', label: 'รหัสติดตั้ง', env: 'SETUP_TOKEN' },
  { key: 'uploads', label: 'ที่เก็บรูป Vercel Blob', env: 'BLOB_READ_WRITE_TOKEN' },
];

/** One-time setup: creates tables, loads the starting shop list, creates the first admin. */
export function Setup() {
  const [status, setStatus] = useState<Status | null>(null);
  const [statusError, setStatusError] = useState('');
  const [form, setForm] = useState({ token: '', email: '', password: '', displayName: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ seeded: number; shops: number } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Status>('/status').then(setStatus).catch((e: ApiError) => setStatusError(e.message));
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await api<{ seeded: number; shops: number }>('/setup', { method: 'POST', body: { ...form, shops: BUNDLED_SHOPS } });
      setDone(result);
      void loadShops(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'ติดตั้งไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const ready = status?.database && status.auth && status.setupToken;

  return (
    <div className="screen screen--modal login">
      <form className="login__form" onSubmit={submit}>
        <Logo />
        <h1 className="page-title login__title">ติดตั้งระบบหลังบ้าน</h1>
        <p className="login__lead">ทำครั้งเดียว: สร้างตาราง นำรายชื่อร้านตั้งต้น {BUNDLED_SHOPS.length} ร้านเข้าฐานข้อมูล และสร้างบัญชีแอดมินคนแรก รันซ้ำได้โดยไม่ทับข้อมูลร้านที่แก้ไปแล้ว</p>

        {statusError && <p className="form-error">{statusError}</p>}
        {status && (
          <ul className="setup__checks">
            {checks.map((c) => (
              <li key={c.key} className={status[c.key] ? 'is-ok' : 'is-missing'}>
                <span>{status[c.key] ? 'พร้อม' : c.key === 'auth' && status.authIssue === 'too-short' ? 'สั้นเกินไป (ต้อง 16 ตัวอักษรขึ้นไป)' : 'ยังไม่ได้ตั้ง'}</span>{c.label} <code>{c.env}</code>
              </li>
            ))}
          </ul>
        )}

        {done ? (
          <>
            <p className="form-ok">ติดตั้งสำเร็จ เพิ่มร้านใหม่ {done.seeded} ร้าน ตอนนี้ในฐานข้อมูลมี {done.shops} ร้าน และคุณเข้าสู่ระบบเป็นแอดมินแล้ว</p>
            <Link to="/admin" className="btn login__submit">ไปหน้าหลังบ้าน</Link>
          </>
        ) : (
          <>
            <label className="field">รหัสติดตั้ง (ค่า SETUP_TOKEN ที่ตั้งไว้ใน Vercel)
              <input className="input" type="password" value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} required autoComplete="off" />
            </label>
            <label className="field">ชื่อแอดมิน
              <input className="input" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} maxLength={80} />
            </label>
            <label className="field">อีเมลแอดมิน
              <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoComplete="email" />
            </label>
            <label className="field">รหัสผ่านแอดมิน (อย่างน้อย 8 ตัวอักษร)
              <input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} autoComplete="new-password" />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="btn login__submit" disabled={busy || !ready}>{busy ? 'กำลังติดตั้ง...' : 'ติดตั้ง'}</button>
          </>
        )}
      </form>
    </div>
  );
}
