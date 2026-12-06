import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomBytes } from 'node:crypto';
import { dbConfigured, q } from './_lib/db.js';
import { SCHEMA } from './_lib/schema.js';
import { socialRoutes } from './_lib/social.js';
import { tournamentRoutes } from './_lib/tournament.js';
import {
  type Ctx, GAME_KEYS, HttpError, checkPassword, currentUser, games, hashPassword, imageUrl, readBody,
  requireAdmin, requireShopAccess, requireUser, safeEqual, setSession, slugify, str,
} from './_lib/http.js';

type Handler = (c: Ctx, ...params: string[]) => Promise<unknown>;

const SHOP_COLS = `id, name, province, district, address, games, verified, hosts_events as "hostsEvents", lat, lng,
  hours, description, phone, line_id as "lineId", facebook, image_url as "imageUrl", sources`;

const EVENT_COLS = `e.id, e.shop_id as "shopId", s.name as "shopName", s.province as "shopProvince", e.title, e.game,
  e.format, e.starts_at as "startsAt", e.fee, e.capacity, e.status, e.total_rounds as "totalRounds", e.current_round as "currentRound"`;

const NEWS_COLS = `id, title, category, game, body, image_url as "imageUrl", published_at as "publishedAt"`;

function email(value: unknown) {
  const e = (str(value, 'อีเมล', { required: true, max: 200 }) as string).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new HttpError(400, 'อีเมลไม่ถูกต้อง');
  return e;
}

function password(value: unknown) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 200) throw new HttpError(400, 'รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร');
  return value;
}

function gameKey(value: unknown, required = true) {
  if ((value === null || value === undefined || value === '') && !required) return null;
  if (typeof value !== 'string' || !GAME_KEYS.includes(value)) throw new HttpError(400, 'กรุณาเลือกเกม');
  return value;
}

function isoDate(value: unknown) {
  const d = new Date(String(value ?? ''));
  if (Number.isNaN(d.getTime())) throw new HttpError(400, 'วันและเวลาไม่ถูกต้อง');
  return d.toISOString();
}

function shopFields(body: Record<string, unknown>) {
  const num = (v: unknown) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
  return {
    name: str(body.name, 'ชื่อร้าน', { required: true, max: 200 }),
    province: str(body.province, 'จังหวัด', { max: 80 }),
    district: str(body.district, 'เขต/อำเภอ', { max: 120 }),
    address: str(body.address, 'ที่อยู่', { max: 600 }) ?? '',
    games: games(body.games ?? []),
    hostsEvents: Boolean(body.hostsEvents),
    lat: num(body.lat),
    lng: num(body.lng),
    hours: str(body.hours, 'เวลาเปิด', { max: 120 }),
    description: str(body.description, 'รายละเอียดร้าน', { max: 2000 }),
    phone: str(body.phone, 'เบอร์โทร', { max: 60 }),
    lineId: str(body.lineId, 'LINE', { max: 120 }),
    facebook: str(body.facebook, 'Facebook', { max: 300 }),
    imageUrl: imageUrl(body.imageUrl),
  };
}

async function meWithShops(userId: number) {
  const [user] = await q('select id, email, display_name as "displayName", role from users where id = $1', [userId]);
  const shops = await q(
    `select s.id, s.name, s.province, st.status from shop_staff st join shops s on s.id = st.shop_id
     where st.user_id = $1 order by st.created_at`,
    [userId],
  );
  return { user, shops };
}

async function eventForEdit(c: Ctx, id: string) {
  const [ev] = await q<{ shopId: string }>('select shop_id as "shopId" from events where id = $1', [Number(id) || 0]);
  if (!ev) throw new HttpError(404, 'ไม่พบอีเวนต์นี้');
  await requireShopAccess(c, ev.shopId);
  return ev;
}

const routes: [string, RegExp, Handler][] = [
  // ---------- Status and one-time setup ----------
  ['GET', /^status$/, async () => {
    let initialized = false;
    if (dbConfigured()) {
      const [row] = await q<{ t: string | null }>("select to_regclass('public.shops') as t");
      initialized = Boolean(row?.t);
    }
    return {
      database: dbConfigured(),
      initialized,
      auth: Boolean(process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16),
      // Says why auth is off without revealing the value.
      authIssue: !process.env.AUTH_SECRET ? 'missing' : process.env.AUTH_SECRET.length < 16 ? 'too-short' : null,
      uploads: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      setupToken: Boolean(process.env.SETUP_TOKEN),
    };
  }],

  // Creates tables, loads the starting shop list and creates the first admin.
  // Guarded by SETUP_TOKEN; safe to run again (existing shops are not overwritten).
  ['POST', /^setup$/, async (c) => {
    const token = process.env.SETUP_TOKEN;
    if (!token || token.length < 12) throw new HttpError(503, 'ยังไม่ได้ตั้งค่า SETUP_TOKEN');
    if (typeof c.body.token !== 'string' || !safeEqual(c.body.token, token)) throw new HttpError(403, 'รหัสติดตั้งไม่ถูกต้อง');
    const adminEmail = email(c.body.email);
    const adminPassword = password(c.body.password);
    const name = str(c.body.displayName, 'ชื่อที่แสดง', { max: 80 }) ?? 'Admin';
    await q(SCHEMA);
    let seeded = 0;
    if (Array.isArray(c.body.shops) && c.body.shops.length) {
      const rows = await q(
        `insert into shops (id, name, province, district, address, games, verified, hosts_events, lat, lng, hours, sources)
         select x.id, x.name, x.province, x.district, coalesce(x.address, ''), coalesce(x.games, '{}'), x.verified,
                coalesce(x."hostsEvents", false), x.lat, x.lng, x.hours, coalesce(x.sources, '{}')
         from jsonb_to_recordset($1::jsonb) as x(id text, name text, province text, district text, address text,
              games text[], verified int, "hostsEvents" boolean, lat double precision, lng double precision, hours text, sources text[])
         where x.id is not null and x.name is not null
         on conflict (id) do nothing returning id`,
        [JSON.stringify(c.body.shops)],
      );
      seeded = rows.length;
    }
    const [admin] = await q<{ id: number }>(
      `insert into users (email, password_hash, display_name, role) values ($1, $2, $3, 'admin')
       on conflict (email) do update set password_hash = excluded.password_hash, role = 'admin' returning id`,
      [adminEmail, hashPassword(adminPassword), name],
    );
    setSession(c.res, admin.id);
    const [{ count }] = await q<{ count: string }>('select count(*) from shops');
    return { ok: true, seeded, shops: Number(count) };
  }],

  // ---------- Accounts ----------
  ['POST', /^auth\/register$/, async (c) => {
    const e = email(c.body.email);
    const p = password(c.body.password);
    const name = str(c.body.displayName, 'ชื่อที่แสดง', { required: true, max: 80 });
    const rows = await q<{ id: number }>(
      'insert into users (email, password_hash, display_name) values ($1, $2, $3) on conflict (email) do nothing returning id',
      [e, hashPassword(p), name],
    );
    if (!rows.length) throw new HttpError(409, 'อีเมลนี้มีบัญชีอยู่แล้ว');
    setSession(c.res, rows[0].id);
    return meWithShops(rows[0].id);
  }],
  ['POST', /^auth\/login$/, async (c) => {
    const e = email(c.body.email);
    const [row] = await q<{ id: number; password_hash: string }>('select id, password_hash from users where email = $1', [e]);
    if (!row || typeof c.body.password !== 'string' || !checkPassword(c.body.password, row.password_hash)) {
      throw new HttpError(401, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    }
    setSession(c.res, row.id);
    return meWithShops(row.id);
  }],
  ['POST', /^auth\/logout$/, async (c) => {
    setSession(c.res, null);
    return { ok: true };
  }],
  ['GET', /^auth\/me$/, async (c) => (c.user ? meWithShops(c.user.id) : { user: null, shops: [] })],

  // ---------- Shops ----------
  ['GET', /^shops$/, async (c) => {
    c.res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=300');
    return q(`select ${SHOP_COLS} from shops order by (province is null), (province <> 'กรุงเทพมหานคร'), province, lower(name)`);
  }],
  ['GET', /^shops\/([^/]+)$/, async (_c, id) => {
    const [shop] = await q(`select ${SHOP_COLS} from shops where id = $1`, [id]);
    if (!shop) throw new HttpError(404, 'ไม่พบร้านนี้');
    const events = await q(
      `select ${EVENT_COLS} from events e join shops s on s.id = e.shop_id
       where e.shop_id = $1 and e.status <> 'cancelled' and e.starts_at > now() - interval '6 hours' order by e.starts_at limit 20`,
      [id],
    );
    return { shop, events };
  }],
  ['POST', /^shops$/, async (c) => {
    requireAdmin(c);
    const f = shopFields(c.body);
    const base = slugify(f.name as string);
    let id = base;
    for (let i = 2; (await q('select 1 from shops where id = $1', [id])).length; i++) id = `${base}-${i}`;
    const [shop] = await q(
      `insert into shops (id, name, province, district, address, games, verified, hosts_events, lat, lng, hours, description, phone, line_id, facebook, image_url)
       values ($1,$2,$3,$4,$5,$6,extract(year from now())::int,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning ${SHOP_COLS}`,
      [id, f.name, f.province, f.district, f.address, f.games, f.hostsEvents, f.lat, f.lng, f.hours, f.description, f.phone, f.lineId, f.facebook, f.imageUrl],
    );
    return shop;
  }],
  ['PATCH', /^shops\/([^/]+)$/, async (c, id) => {
    await requireShopAccess(c, id);
    const f = shopFields(c.body);
    const [shop] = await q(
      `update shops set name=$2, province=$3, district=$4, address=$5, games=$6, hosts_events=$7, lat=$8, lng=$9, hours=$10,
         description=$11, phone=$12, line_id=$13, facebook=$14, image_url=$15,
         verified=extract(year from now())::int, updated_at=now()
       where id=$1 returning ${SHOP_COLS}`,
      [id, f.name, f.province, f.district, f.address, f.games, f.hostsEvents, f.lat, f.lng, f.hours, f.description, f.phone, f.lineId, f.facebook, f.imageUrl],
    );
    if (!shop) throw new HttpError(404, 'ไม่พบร้านนี้');
    return shop;
  }],
  ['DELETE', /^shops\/([^/]+)$/, async (c, id) => {
    requireAdmin(c);
    await q('delete from shops where id = $1', [id]);
    return { ok: true };
  }],

  // A signed-in user asks to manage a shop; an admin approves or rejects.
  ['POST', /^shops\/([^/]+)\/claim$/, async (c, id) => {
    const user = requireUser(c);
    if (!(await q('select 1 from shops where id = $1', [id])).length) throw new HttpError(404, 'ไม่พบร้านนี้');
    const note = str(c.body.note, 'ข้อความ', { max: 500 });
    await q(
      `insert into shop_staff (user_id, shop_id, note) values ($1, $2, $3)
       on conflict (user_id, shop_id) do update set note = excluded.note,
         status = case when shop_staff.status = 'rejected' then 'pending' else shop_staff.status end`,
      [user.id, id, note],
    );
    return meWithShops(user.id);
  }],
  ['GET', /^claims$/, async (c) => {
    requireAdmin(c);
    return q(
      `select st.user_id as "userId", u.email, u.display_name as "displayName", st.shop_id as "shopId", s.name as "shopName",
              s.province, st.status, st.note, st.created_at as "createdAt"
       from shop_staff st join users u on u.id = st.user_id join shops s on s.id = st.shop_id
       order by (st.status = 'pending') desc, st.created_at desc limit 200`,
    );
  }],
  ['POST', /^claims\/decide$/, async (c) => {
    requireAdmin(c);
    const status = c.body.approve ? 'approved' : 'rejected';
    const rows = await q('update shop_staff set status = $3 where user_id = $1 and shop_id = $2 returning 1', [
      Number(c.body.userId) || 0, String(c.body.shopId ?? ''), status,
    ]);
    if (!rows.length) throw new HttpError(404, 'ไม่พบคำขอนี้');
    return { ok: true, status };
  }],

  // ---------- Events ----------
  ['GET', /^events$/, async (c) => {
    const shop = c.query.get('shop');
    if (c.query.get('scope') === 'manage') {
      // Everything the signed-in user may edit, newest first.
      const user = requireUser(c);
      return q(
        `select ${EVENT_COLS} from events e join shops s on s.id = e.shop_id
         where ($1 or e.shop_id in (select shop_id from shop_staff where user_id = $2 and status = 'approved'))
         order by e.starts_at desc limit 300`,
        [user.role === 'admin', user.id],
      );
    }
    return q(
      `select ${EVENT_COLS} from events e join shops s on s.id = e.shop_id
       where e.status <> 'cancelled' and e.starts_at > now() - interval '6 hours' and ($1::text is null or e.shop_id = $1)
       order by e.starts_at limit 50`,
      [shop],
    );
  }],
  ['POST', /^events$/, async (c) => {
    const shopId = str(c.body.shopId, 'ร้าน', { required: true, max: 200 }) as string;
    const user = await requireShopAccess(c, shopId);
    if (!(await q('select 1 from shops where id = $1', [shopId])).length) throw new HttpError(404, 'ไม่พบร้านนี้');
    const [row] = await q<{ id: number }>(
      `insert into events (shop_id, title, game, format, starts_at, fee, capacity, created_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
      [shopId, str(c.body.title, 'ชื่ออีเวนต์', { required: true, max: 200 }), gameKey(c.body.game), str(c.body.format, 'รูปแบบ', { max: 80 }) ?? '',
        isoDate(c.body.startsAt), str(c.body.fee, 'ค่าสมัคร', { max: 40 }) ?? '', Number(c.body.capacity) > 0 ? Math.floor(Number(c.body.capacity)) : null, user.id],
    );
    await q('update shops set hosts_events = true where id = $1', [shopId]);
    return { id: row.id };
  }],
  ['PATCH', /^events\/(\d+)$/, async (c, id) => {
    await eventForEdit(c, id);
    const status = ['open', 'live', 'done', 'cancelled'].includes(String(c.body.status)) ? String(c.body.status) : 'open';
    await q(
      `update events set title=$2, game=$3, format=$4, starts_at=$5, fee=$6, capacity=$7, status=$8 where id=$1`,
      [Number(id), str(c.body.title, 'ชื่ออีเวนต์', { required: true, max: 200 }), gameKey(c.body.game), str(c.body.format, 'รูปแบบ', { max: 80 }) ?? '',
        isoDate(c.body.startsAt), str(c.body.fee, 'ค่าสมัคร', { max: 40 }) ?? '', Number(c.body.capacity) > 0 ? Math.floor(Number(c.body.capacity)) : null, status],
    );
    return { ok: true };
  }],
  ['DELETE', /^events\/(\d+)$/, async (c, id) => {
    await eventForEdit(c, id);
    await q('delete from events where id = $1', [Number(id)]);
    return { ok: true };
  }],

  // ---------- News ----------
  ['GET', /^news$/, async (c) => {
    const limit = Math.min(Math.max(Number(c.query.get('limit')) || 20, 1), 100);
    return q(`select ${NEWS_COLS} from news order by published_at desc limit $1`, [limit]);
  }],
  ['POST', /^news$/, async (c) => {
    const user = requireAdmin(c);
    const [row] = await q(
      `insert into news (title, category, game, body, image_url, author_id) values ($1,$2,$3,$4,$5,$6) returning ${NEWS_COLS}`,
      [str(c.body.title, 'หัวข้อข่าว', { required: true, max: 300 }), str(c.body.category, 'หมวด', { max: 60 }) ?? '', gameKey(c.body.game, false),
        str(c.body.body, 'เนื้อหา', { max: 20000 }) ?? '', imageUrl(c.body.imageUrl), user.id],
    );
    return row;
  }],
  ['PATCH', /^news\/(\d+)$/, async (c, id) => {
    requireAdmin(c);
    const [row] = await q(
      `update news set title=$2, category=$3, game=$4, body=$5, image_url=$6 where id=$1 returning ${NEWS_COLS}`,
      [Number(id), str(c.body.title, 'หัวข้อข่าว', { required: true, max: 300 }), str(c.body.category, 'หมวด', { max: 60 }) ?? '', gameKey(c.body.game, false),
        str(c.body.body, 'เนื้อหา', { max: 20000 }) ?? '', imageUrl(c.body.imageUrl)],
    );
    if (!row) throw new HttpError(404, 'ไม่พบข่าวนี้');
    return row;
  }],
  ['DELETE', /^news\/(\d+)$/, async (c, id) => {
    requireAdmin(c);
    await q('delete from news where id = $1', [Number(id)]);
    return { ok: true };
  }],

  // ---------- Image upload (Vercel Blob) ----------
  ['POST', /^upload$/, async (c) => {
    const user = requireUser(c);
    if (user.role !== 'admin') {
      const staff = await q("select 1 from shop_staff where user_id = $1 and status = 'approved' limit 1", [user.id]);
      if (!staff.length) throw new HttpError(403, 'เฉพาะแอดมินหรือเจ้าของร้านที่ได้รับอนุมัติ');
    }
    if (!process.env.BLOB_READ_WRITE_TOKEN) throw new HttpError(503, 'ยังไม่ได้เชื่อม Vercel Blob (BLOB_READ_WRITE_TOKEN)');
    const type = String(c.req.headers['x-file-type'] ?? '');
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[type];
    if (!ext) throw new HttpError(400, 'รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP');
    if (!c.raw || !c.raw.length) throw new HttpError(400, 'ไม่พบไฟล์รูป');
    if (c.raw.length > 4 * 1024 * 1024) throw new HttpError(413, 'รูปใหญ่เกิน 4 MB');
    const { put } = await import('@vercel/blob');
    const blob = await put(`uploads/${Date.now()}-${randomBytes(6).toString('hex')}.${ext}`, c.raw, { access: 'public', contentType: type });
    return { url: blob.url };
  }],
];

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://localhost');
  // vercel.json rewrites /api/<route> to /api?route=<route>; locally the path arrives as-is.
  const route = (url.searchParams.get('route') ?? url.pathname.replace(/^\/api\/?/, '')).replace(/^\/+|\/+$/g, '');
  const method = req.method ?? 'GET';
  const send = (status: number, data: unknown) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (!res.getHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(data));
  };
  const run = async () => {
    for (const [m, pattern, fn] of [...routes, ...tournamentRoutes, ...socialRoutes]) {
      const match = m === method ? pattern.exec(route) : null;
      if (!match) continue;
      if (route !== 'status' && !dbConfigured()) throw new HttpError(503, 'ยังไม่ได้เชื่อมฐานข้อมูล (DATABASE_URL)');
      body ??= await readBody(req);
      const user = route === 'status' || route === 'setup' ? null : await currentUser(req);
      const params = match.slice(1).map((p) => decodeURIComponent(p));
      return fn({ req, res, method, query: url.searchParams, body: body.json, raw: body.raw, user }, ...params);
    }
    throw new HttpError(404, 'ไม่พบเส้นทางนี้');
  };
  let body: Awaited<ReturnType<typeof readBody>> | undefined;
  try {
    try {
      return send(200, await run());
    } catch (err) {
      // A table added by a newer version is missing on an installed database: bring the schema up to date and retry once.
      if ((err as { code?: string }).code !== '42P01' || route === 'setup') throw err;
      const [{ installed }] = await q<{ installed: boolean }>(`select to_regclass('public.users') is not null as installed`);
      if (!installed) throw err;
      await q(SCHEMA);
      return send(200, await run());
    }
  } catch (err) {
    if (err instanceof HttpError) {
      res.removeHeader('Cache-Control');
      return send(err.status, { error: err.message });
    }
    // 42P01: tables missing, i.e. setup has not been run yet.
    if ((err as { code?: string }).code === '42P01') {
      res.removeHeader('Cache-Control');
      return send(503, { error: 'ยังไม่ได้ติดตั้งฐานข้อมูล เปิดหน้า /admin/setup ก่อน' });
    }
    console.error(err);
    res.removeHeader('Cache-Control');
    return send(500, { error: 'เกิดข้อผิดพลาดในระบบ' });
  }
}
