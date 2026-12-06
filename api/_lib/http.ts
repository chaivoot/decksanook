import type { IncomingMessage, ServerResponse } from 'node:http';
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { q } from './db.js';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export type User = { id: number; email: string; displayName: string; role: 'player' | 'admin' };

export type Ctx = {
  req: IncomingMessage;
  res: ServerResponse;
  method: string;
  query: URLSearchParams;
  /** Parsed JSON body ({} when there is none). */
  body: Record<string, unknown>;
  raw: Buffer | null;
  user: User | null;
};

const MAX_BODY = 4.5 * 1024 * 1024;

async function readStream(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new HttpError(413, 'ไฟล์หรือข้อมูลใหญ่เกินไป');
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks);
}

/** Works both on Vercel (body already parsed onto req.body) and on plain Node. */
export async function readBody(req: IncomingMessage): Promise<{ json: Record<string, unknown>; raw: Buffer | null }> {
  if (req.method === 'GET' || req.method === 'HEAD') return { json: {}, raw: null };
  let pre: unknown;
  try {
    pre = (req as { body?: unknown }).body;
  } catch {
    throw new HttpError(400, 'รูปแบบข้อมูลไม่ถูกต้อง');
  }
  if (Buffer.isBuffer(pre)) return { json: {}, raw: pre };
  if (pre && typeof pre === 'object') return { json: pre as Record<string, unknown>, raw: null };
  const raw = typeof pre === 'string' ? Buffer.from(pre) : await readStream(req);
  const type = String(req.headers['content-type'] ?? '');
  if (type.includes('application/json') && raw.length) {
    try {
      const json = JSON.parse(raw.toString('utf8'));
      if (json && typeof json === 'object') return { json, raw: null };
    } catch {
      /* fall through */
    }
    throw new HttpError(400, 'รูปแบบข้อมูลไม่ถูกต้อง');
  }
  return { json: {}, raw };
}

// ---------- Passwords and sessions ----------

export function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${scryptSync(password, salt, 64).toString('hex')}`;
}

export function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const actual = scryptSync(password, Buffer.from(salt, 'hex'), 64);
  const expected = Buffer.from(hash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new HttpError(503, 'ยังไม่ได้ตั้งค่า AUTH_SECRET');
  return s;
}

const COOKIE = 'ds_session';
const SESSION_DAYS = 30;

function sign(payload: string) {
  return createHmac('sha256', secret()).update(payload).digest('base64url');
}

export function setSession(res: ServerResponse, userId: number | null) {
  const secure = process.env.VERCEL ? ' Secure;' : '';
  if (userId === null) {
    res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly;${secure} SameSite=Lax; Max-Age=0`);
    return;
  }
  const payload = `${userId}.${Date.now() + SESSION_DAYS * 86400_000}`;
  const value = `${payload}.${sign(payload)}`;
  res.setHeader('Set-Cookie', `${COOKIE}=${value}; Path=/; HttpOnly;${secure} SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`);
}

export async function currentUser(req: IncomingMessage): Promise<User | null> {
  const cookie = String(req.headers.cookie ?? '')
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${COOKIE}=`));
  if (!cookie || !process.env.AUTH_SECRET) return null;
  const [uid, exp, sig] = cookie.slice(COOKIE.length + 1).split('.');
  if (!uid || !exp || !sig || !safeEqual(sig, sign(`${uid}.${exp}`)) || Number(exp) < Date.now()) return null;
  const rows = await q<User>('select id, email, display_name as "displayName", role from users where id = $1', [Number(uid)]);
  return rows[0] ?? null;
}

// ---------- Guards and input helpers ----------

export function requireUser(c: Ctx): User {
  if (!c.user) throw new HttpError(401, 'กรุณาเข้าสู่ระบบ');
  return c.user;
}

export function requireAdmin(c: Ctx): User {
  const user = requireUser(c);
  if (user.role !== 'admin') throw new HttpError(403, 'เฉพาะแอดมินเท่านั้น');
  return user;
}

/** Admins manage every shop; other users only shops where their claim was approved. */
export async function requireShopAccess(c: Ctx, shopId: string): Promise<User> {
  const user = requireUser(c);
  if (user.role === 'admin') return user;
  const rows = await q("select 1 from shop_staff where user_id = $1 and shop_id = $2 and status = 'approved'", [user.id, shopId]);
  if (!rows.length) throw new HttpError(403, 'คุณไม่มีสิทธิ์จัดการร้านนี้');
  return user;
}

export function str(value: unknown, label: string, opts: { max?: number; required?: boolean } = {}): string | null {
  const { max = 500, required = false } = opts;
  if (value === undefined || value === null || value === '') {
    if (required) throw new HttpError(400, `กรุณากรอก${label}`);
    return null;
  }
  if (typeof value !== 'string') throw new HttpError(400, `${label}ไม่ถูกต้อง`);
  const trimmed = value.trim();
  if (!trimmed && required) throw new HttpError(400, `กรุณากรอก${label}`);
  if (trimmed.length > max) throw new HttpError(400, `${label}ยาวเกินไป`);
  return trimmed || null;
}

export const GAME_KEYS = ['pkm', 'op', 'dg', 'ygo', 'ua', 'mtg', 'vg'];

export function games(value: unknown): string[] {
  if (!Array.isArray(value)) throw new HttpError(400, 'รายการเกมไม่ถูกต้อง');
  return GAME_KEYS.filter((g) => value.includes(g));
}

/** Only links we host ourselves (Vercel Blob) are accepted as images. */
export function imageUrl(value: unknown): string | null {
  const url = str(value, 'รูป', { max: 600 });
  if (!url) return null;
  if (!/^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//.test(url)) throw new HttpError(400, 'รูปต้องอัปโหลดผ่านระบบเท่านั้น');
  return url;
}

export function slugify(name: string) {
  return (
    name
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[^0-9a-zก-๙]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'shop'
  );
}
