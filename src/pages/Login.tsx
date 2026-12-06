import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import './Login.css';

export function Login() {
  const { user, loading, login, register } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  // Only follow in-app paths, never an absolute URL from the query string.
  const nextParam = params.get('next') ?? '';
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/admin';
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!loading && user) return <Navigate to={next} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') await login(email, password);
      else await register(email, password, displayName);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'เข้าสู่ระบบไม่สำเร็จ');
      setBusy(false);
    }
  };

  return (
    <div className="screen screen--modal login">
      <header className="login__header">
        <Link to="/" aria-label="กลับหน้าแรก" className="icon-btn icon-btn--ghost"><Icon name="close" size={22} strokeWidth={2} /></Link>
      </header>
      <form className="login__form" onSubmit={submit}>
        <Logo />
        <h1 className="page-title login__title">{mode === 'login' ? 'เข้าสู่ระบบ' : 'สมัครบัญชี'}</h1>
        <p className="login__lead">ผู้เล่นใช้สมัครแข่งและเก็บแต้ม ranking ส่วนเจ้าของร้านใช้ดูแลข้อมูลร้านและจัดงานแข่ง</p>
        {mode === 'register' && (
          <label className="field">ชื่อที่แสดง
            <input className="input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} autoComplete="name" required maxLength={80} />
          </label>
        )}
        <label className="field">อีเมล
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label className="field">รหัสผ่าน{mode === 'register' && ' (อย่างน้อย 8 ตัวอักษร)'}
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={mode === 'register' ? 8 : undefined} />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn login__submit" disabled={busy}>{mode === 'login' ? 'เข้าสู่ระบบ' : 'สมัครและเข้าสู่ระบบ'}</button>
        <button type="button" className="login__switch" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
          {mode === 'login' ? 'ยังไม่มีบัญชี? สมัครใหม่' : 'มีบัญชีแล้ว? เข้าสู่ระบบ'}
        </button>
      </form>
    </div>
  );
}
