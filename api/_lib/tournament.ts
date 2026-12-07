import { q, tx } from './db.js';
import { type Ctx, GAME_KEYS, HttpError, requireShopAccess, requireUser } from './http.js';
import { type Entrant, pairRound, playedKey } from './swiss.js';

type Handler = (c: Ctx, ...params: string[]) => Promise<unknown>;
type Run = typeof q;

/** Ranking points: a win is 2, a draw 1 each, and showing up to an event is 3. */
export const POINTS = { win: 2, draw: 1, attend: 3 };

type EventRow = {
  id: number; shopId: string; shopName: string; shopProvince: string | null; title: string; game: string; format: string;
  startsAt: string; fee: string; capacity: number | null; status: 'open' | 'live' | 'done' | 'cancelled'; totalRounds: number; currentRound: number;
};
type MatchRow = {
  id: number; eventId: number; round: number; tableNo: number; p1: number; p2: number | null; p1Name: string; p2Name: string | null;
  result: 'p1' | 'p2' | 'draw' | null; status: 'playing' | 'pending' | 'confirmed' | 'disputed'; reportedBy: number | null;
};

const EVENT_SQL = `select e.id, e.shop_id as "shopId", s.name as "shopName", s.province as "shopProvince", e.title, e.game, e.format,
  e.starts_at as "startsAt", e.fee, e.capacity, e.status, e.total_rounds as "totalRounds", e.current_round as "currentRound"
  from events e join shops s on s.id = e.shop_id where e.id = $1`;

const MATCH_SQL = `select m.id, m.event_id as "eventId", m.round, m.table_no as "tableNo", m.p1, m.p2, a.display_name as "p1Name",
  b.display_name as "p2Name", m.result, m.status, m.reported_by as "reportedBy"
  from matches m join users a on a.id = m.p1 left join users b on b.id = m.p2`;

async function getEvent(id: string, run: Run = q, lock = false) {
  const [event] = await run<EventRow>(EVENT_SQL + (lock ? ' for update of e' : ''), [Number(id) || 0]);
  if (!event) throw new HttpError(404, 'ไม่พบอีเวนต์นี้');
  return event;
}

async function getMatch(id: string, run: Run = q, lock = false) {
  const [match] = await run<MatchRow>(`${MATCH_SQL} where m.id = $1${lock ? ' for update of m' : ''}`, [Number(id) || 0]);
  if (!match) throw new HttpError(404, 'ไม่พบแมตช์นี้');
  return match;
}

async function canManage(c: Ctx, shopId: string) {
  if (!c.user) return false;
  if (c.user.role === 'admin') return true;
  const rows = await q(`select 1 from shop_staff where user_id = $1 and shop_id = $2 and status = 'approved'`, [c.user.id, shopId]);
  return rows.length > 0;
}

function resultValue(value: unknown) {
  if (value !== 'p1' && value !== 'p2' && value !== 'draw') throw new HttpError(400, 'กรุณาเลือกผลแมตช์');
  return value;
}

type Standing = { userId: number; name: string; dropped: boolean; wins: number; losses: number; draws: number; points: number };

async function standings(eventId: number, run: Run = q): Promise<Standing[]> {
  const players = await run<{ userId: number; name: string; dropped: boolean }>(
    `select r.user_id as "userId", u.display_name as name, r.dropped from registrations r join users u on u.id = r.user_id
     where r.event_id = $1 order by r.created_at`,
    [eventId],
  );
  const table = new Map<number, Standing>(players.map((p) => [p.userId, { ...p, wins: 0, losses: 0, draws: 0, points: 0 }]));
  const done = await run<{ p1: number; p2: number | null; result: string }>(
    `select p1, p2, result from matches where event_id = $1 and status = 'confirmed'`,
    [eventId],
  );
  for (const m of done) {
    const a = table.get(m.p1);
    const b = m.p2 === null ? undefined : table.get(m.p2);
    if (m.result === 'draw') {
      if (a) a.draws++;
      if (b) b.draws++;
    } else {
      const [winner, loser] = m.result === 'p1' ? [a, b] : [b, a];
      if (winner) winner.wins++;
      if (loser) loser.losses++;
    }
  }
  const list = [...table.values()];
  for (const s of list) s.points = s.wins * POINTS.win + s.draws * POINTS.draw;
  return list.sort((x, y) => y.points - x.points || y.wins - x.wins || x.name.localeCompare(y.name, 'th'));
}

async function createRound(run: Run, eventId: number, round: number) {
  const table = (await standings(eventId, run)).filter((s) => !s.dropped);
  if (table.length < 2) throw new HttpError(400, 'ต้องมีผู้เล่นอย่างน้อย 2 คน');
  const earlier = await run<{ p1: number; p2: number | null }>('select p1, p2 from matches where event_id = $1', [eventId]);
  const played = new Set<string>();
  const byes = new Set<number>();
  for (const m of earlier) {
    if (m.p2 === null) byes.add(m.p1);
    else played.add(playedKey(m.p1, m.p2));
  }
  const entrants: Entrant[] = table.map((s) => ({ id: s.userId, points: s.points, hadBye: byes.has(s.userId) }));
  const pairs = pairRound(entrants, played);
  let tableNo = 1;
  for (const pair of pairs) {
    if (pair.p2 === null) {
      await run(`insert into matches (event_id, round, table_no, p1, p2, result, status) values ($1,$2,0,$3,null,'p1','confirmed')`, [eventId, round, pair.p1]);
    } else {
      await run('insert into matches (event_id, round, table_no, p1, p2) values ($1,$2,$3,$4,$5)', [eventId, round, tableNo++, pair.p1, pair.p2]);
    }
  }
}

/** Shared by the ranking list and player profiles. */
const SCORE_SQL = `
with played as (
  select m.p1 as user_id, m.event_id, case m.result when 'p1' then 'w' when 'p2' then 'l' else 'd' end as r from matches m where m.status = 'confirmed'
  union all
  select m.p2, m.event_id, case m.result when 'p2' then 'w' when 'p1' then 'l' else 'd' end from matches m where m.status = 'confirmed' and m.p2 is not null
),
per_event as (
  select p.user_id, p.event_id, e.game, e.shop_id, e.starts_at,
    count(*) filter (where r = 'w')::int as wins, count(*) filter (where r = 'l')::int as losses, count(*) filter (where r = 'd')::int as draws
  from played p join events e on e.id = p.event_id
  group by p.user_id, p.event_id, e.game, e.shop_id, e.starts_at
)`;

const SCORE_COLS = `sum(wins)::int as wins, sum(losses)::int as losses, sum(draws)::int as draws, count(*)::int as events,
  (sum(wins) * ${POINTS.win} + sum(draws) * ${POINTS.draw} + count(*) * ${POINTS.attend})::int as points`;

/** Start of the current period in Thai time; null means all time. */
function periodStart(period: string | null) {
  if (period === 'week') return `date_trunc('week', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok'`;
  if (period === 'month') return `date_trunc('month', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok'`;
  return null;
}

export const tournamentRoutes: [string, RegExp, Handler][] = [
  // ---------- Event page ----------
  ['GET', /^events\/(\d+)$/, async (c, id) => {
    const event = await getEvent(id);
    const table = await standings(event.id);
    const matches = await q<MatchRow>(`${MATCH_SQL} where m.event_id = $1 order by m.round desc, m.table_no = 0, m.table_no`, [event.id]);
    return {
      event,
      canManage: await canManage(c, event.shopId),
      me: c.user ? { id: c.user.id, registered: table.some((s) => s.userId === c.user!.id && !s.dropped) } : null,
      standings: table,
      matches,
    };
  }],
  ['GET', /^events\/all$/, async (c) => {
    // Live events first, then upcoming, then the most recent finished ones.
    const game = c.query.get('game');
    return q(
      `select e.id, e.shop_id as "shopId", s.name as "shopName", s.province as "shopProvince", e.title, e.game, e.format,
        e.starts_at as "startsAt", e.fee, e.capacity, e.status, e.total_rounds as "totalRounds", e.current_round as "currentRound",
        (select count(*)::int from registrations r where r.event_id = e.id and not r.dropped) as players
       from events e join shops s on s.id = e.shop_id
       where e.status <> 'cancelled' and ($1::text is null or e.game = $1)
         and (e.status in ('open', 'live') or e.starts_at > now() - interval '30 days')
         and not (e.status = 'open' and e.starts_at < now() - interval '1 day')
       order by (e.status = 'live') desc, (e.status = 'open') desc,
         case when e.status = 'done' then -extract(epoch from e.starts_at) else extract(epoch from e.starts_at) end
       limit 100`,
      [game && GAME_KEYS.includes(game) ? game : null],
    );
  }],
  ['POST', /^events\/(\d+)\/register$/, async (c, id) => {
    const user = requireUser(c);
    return tx(async (run) => {
      const event = await getEvent(id, run, true);
      if (event.status !== 'open') throw new HttpError(400, 'อีเวนต์นี้ปิดรับสมัครแล้ว');
      const [{ n }] = await run<{ n: number }>('select count(*)::int as n from registrations where event_id = $1 and not dropped and user_id <> $2', [event.id, user.id]);
      if (event.capacity && n >= event.capacity) throw new HttpError(400, 'อีเวนต์นี้เต็มแล้ว');
      await run(
        `insert into registrations (event_id, user_id) values ($1, $2) on conflict (event_id, user_id) do update set dropped = false`,
        [event.id, user.id],
      );
      return { ok: true };
    });
  }],
  ['POST', /^events\/(\d+)\/unregister$/, async (c, id) => {
    const user = requireUser(c);
    const event = await getEvent(id);
    if (event.status === 'open') await q('delete from registrations where event_id = $1 and user_id = $2', [event.id, user.id]);
    else if (event.status === 'live') await q('update registrations set dropped = true where event_id = $1 and user_id = $2', [event.id, user.id]);
    else throw new HttpError(400, 'อีเวนต์นี้จบแล้ว');
    return { ok: true };
  }],

  // ---------- Running an event (shop staff) ----------
  ['POST', /^events\/(\d+)\/start$/, async (c, id) => {
    const before = await getEvent(id);
    await requireShopAccess(c, before.shopId);
    return tx(async (run) => {
      const event = await getEvent(id, run, true);
      if (event.status !== 'open') throw new HttpError(400, 'อีเวนต์นี้เริ่มไปแล้ว');
      const [{ n }] = await run<{ n: number }>('select count(*)::int as n from registrations where event_id = $1 and not dropped', [event.id]);
      if (n < 2) throw new HttpError(400, 'ต้องมีผู้เล่นอย่างน้อย 2 คนจึงจะเริ่มได้');
      const asked = Math.floor(Number(c.body.rounds));
      const rounds = asked >= 1 && asked <= 12 ? asked : Math.max(1, Math.ceil(Math.log2(n)));
      await run(`update events set status = 'live', total_rounds = $2, current_round = 1 where id = $1`, [event.id, rounds]);
      await createRound(run, event.id, 1);
      return { ok: true, rounds };
    });
  }],
  ['POST', /^events\/(\d+)\/next$/, async (c, id) => {
    const before = await getEvent(id);
    await requireShopAccess(c, before.shopId);
    return tx(async (run) => {
      const event = await getEvent(id, run, true);
      if (event.status !== 'live') throw new HttpError(400, 'อีเวนต์นี้ไม่ได้กำลังแข่งอยู่');
      const [{ n }] = await run<{ n: number }>(
        `select count(*)::int as n from matches where event_id = $1 and round = $2 and status <> 'confirmed'`,
        [event.id, event.currentRound],
      );
      if (n > 0) throw new HttpError(400, `ยังมี ${n} โต๊ะที่ผลยังไม่ยืนยัน`);
      const [{ active }] = await run<{ active: number }>('select count(*)::int as active from registrations where event_id = $1 and not dropped', [event.id]);
      if (event.currentRound >= event.totalRounds || c.body.finish === true || active < 2) {
        await run(`update events set status = 'done' where id = $1`, [event.id]);
        return { ok: true, done: true };
      }
      await run('update events set current_round = current_round + 1 where id = $1', [event.id]);
      await createRound(run, event.id, event.currentRound + 1);
      return { ok: true, done: false };
    });
  }],
  ['POST', /^events\/(\d+)\/drop$/, async (c, id) => {
    // Staff removes a player (no-show or left early); they are skipped in later rounds.
    const event = await getEvent(id);
    await requireShopAccess(c, event.shopId);
    const userId = Number(c.body.userId) || 0;
    if (event.status === 'open') await q('delete from registrations where event_id = $1 and user_id = $2', [event.id, userId]);
    else await q('update registrations set dropped = $3 where event_id = $1 and user_id = $2', [event.id, userId, c.body.dropped !== false]);
    return { ok: true };
  }],

  // ---------- Match results ----------
  ['GET', /^matches\/(\d+)$/, async (c, id) => {
    const match = await getMatch(id);
    const event = await getEvent(String(match.eventId));
    return { match, event, canManage: await canManage(c, event.shopId), me: c.user?.id ?? null };
  }],
  ['GET', /^me\/matches$/, async (c) => {
    // Matches in live events that still need something from this player.
    const user = requireUser(c);
    return q(
      `${MATCH_SQL} join events e on e.id = m.event_id
       where e.status = 'live' and m.round = e.current_round and m.status <> 'confirmed' and (m.p1 = $1 or m.p2 = $1)
       order by m.id desc`,
      [user.id],
    );
  }],
  ['POST', /^matches\/(\d+)\/report$/, async (c, id) => {
    const user = requireUser(c);
    const result = resultValue(c.body.result);
    return tx(async (run) => {
      const match = await getMatch(id, run, true);
      const event = await getEvent(String(match.eventId), run);
      if (match.p1 !== user.id && match.p2 !== user.id) throw new HttpError(403, 'คุณไม่ได้อยู่ในแมตช์นี้');
      if (event.status !== 'live' || match.round !== event.currentRound) throw new HttpError(400, 'รอบนี้ปิดไปแล้ว');
      if (match.status === 'confirmed') throw new HttpError(400, 'ผลแมตช์นี้ยืนยันแล้ว ถ้าผิดให้แจ้ง staff ร้าน');
      if (match.status === 'disputed') throw new HttpError(400, 'แมตช์นี้รอ staff ร้านตรวจสอบอยู่');
      if (match.status === 'pending' && match.reportedBy !== user.id) throw new HttpError(400, 'อีกฝ่ายส่งผลมาแล้ว กรุณายืนยันหรือแจ้ง staff');
      await run(`update matches set result = $2, reported_by = $3, status = 'pending', updated_at = now() where id = $1`, [match.id, result, user.id]);
      return { ok: true };
    });
  }],
  ['POST', /^matches\/(\d+)\/(confirm|dispute|undispute)$/, async (c, id, action) => {
    const user = requireUser(c);
    return tx(async (run) => {
      const match = await getMatch(id, run, true);
      if (match.p1 !== user.id && match.p2 !== user.id) throw new HttpError(403, 'คุณไม่ได้อยู่ในแมตช์นี้');
      if (match.reportedBy === user.id) throw new HttpError(400, 'ต้องให้อีกฝ่ายเป็นคนยืนยันผล');
      const from = action === 'undispute' ? 'disputed' : 'pending';
      if (match.status !== from) throw new HttpError(400, 'สถานะของแมตช์เปลี่ยนไปแล้ว ลองโหลดหน้าใหม่');
      const to = action === 'confirm' ? 'confirmed' : action === 'dispute' ? 'disputed' : 'pending';
      await run('update matches set status = $2, updated_at = now() where id = $1', [match.id, to]);
      return { ok: true };
    });
  }],
  ['POST', /^matches\/(\d+)\/resolve$/, async (c, id) => {
    // Staff sets or corrects a result; it counts immediately.
    const match = await getMatch(id);
    const event = await getEvent(String(match.eventId));
    await requireShopAccess(c, event.shopId);
    if (match.p2 === null) throw new HttpError(400, 'แมตช์นี้เป็น bye');
    const result = resultValue(c.body.result);
    await q(`update matches set result = $2, status = 'confirmed', updated_at = now() where id = $1`, [match.id, result]);
    return { ok: true };
  }],

  // ---------- Rankings and players ----------
  ['GET', /^rankings$/, async (c) => {
    const game = c.query.get('game');
    // Rankings are per shop only; there is no combined ranking across shops.
    const shop = c.query.get('shop');
    if (!shop) throw new HttpError(400, 'กรุณาเลือกร้าน');
    const since = periodStart(c.query.get('period'));
    const limit = Math.min(Math.max(Number(c.query.get('limit')) || 100, 1), 200);
    const rows = await q(
      `${SCORE_SQL}
       select pe.user_id as "userId", u.display_name as name, ${SCORE_COLS},
         (select s.name from per_event x join shops s on s.id = x.shop_id where x.user_id = pe.user_id
          group by s.name order by count(*) desc, s.name limit 1) as shop
       from per_event pe join users u on u.id = pe.user_id
       where ($1::text is null or pe.game = $1) and ($2::text is null or pe.shop_id = $2)
         ${since ? `and pe.starts_at >= ${since}` : ''}
       group by pe.user_id, u.display_name
       order by points desc, wins desc, u.display_name
       limit $3`,
      [game && GAME_KEYS.includes(game) ? game : null, shop || null, limit],
    );
    return rows;
  }],
  ['GET', /^rankings\/leaders$/, async (c) => {
    // The top player of every shop that has confirmed results in the period: each shop's Gym Leader.
    const game = c.query.get('game');
    const since = periodStart(c.query.get('period'));
    return q(
      `${SCORE_SQL},
       per_shop as (
         select pe.shop_id, pe.user_id, ${SCORE_COLS}
         from per_event pe
         where ($1::text is null or pe.game = $1) ${since ? `and pe.starts_at >= ${since}` : ''}
         group by pe.shop_id, pe.user_id
       ),
       ranked as (
         select ps.*, u.display_name as name,
           row_number() over (partition by ps.shop_id order by ps.points desc, ps.wins desc, u.display_name) as place,
           count(*) over (partition by ps.shop_id)::int as players
         from per_shop ps join users u on u.id = ps.user_id
       )
       select r.shop_id as "shopId", s.name as "shopName", s.province as "shopProvince", r.user_id as "userId", r.name,
         r.points, r.wins, r.losses, r.draws, r.events, r.players
       from ranked r join shops s on s.id = r.shop_id
       where r.place = 1
       order by r.players desc, r.points desc, s.name
       limit 100`,
      [game && GAME_KEYS.includes(game) ? game : null],
    );
  }],
  ['GET', /^players\/(\d+)$/, async (_c, id) => {
    const userId = Number(id);
    const [player] = await q<{ id: number; name: string; createdAt: string }>(
      'select id, display_name as name, created_at as "createdAt" from users where id = $1',
      [userId],
    );
    if (!player) throw new HttpError(404, 'ไม่พบผู้เล่นนี้');
    const [total] = await q(`${SCORE_SQL} select ${SCORE_COLS} from per_event where user_id = $1`, [userId]);
    const byGame = await q(`${SCORE_SQL} select game, ${SCORE_COLS} from per_event where user_id = $1 group by game order by points desc`, [userId]);
    const shops = await q(
      `${SCORE_SQL} select s.id, s.name, count(*)::int as events from per_event pe join shops s on s.id = pe.shop_id
       where pe.user_id = $1 group by s.id, s.name order by events desc, s.name limit 5`,
      [userId],
    );
    const recent = await q(
      `${MATCH_SQL} join events e on e.id = m.event_id
       where m.status = 'confirmed' and (m.p1 = $1 or m.p2 = $1)
       order by m.updated_at desc limit 12`.replace('m.reported_by as "reportedBy"', 'm.reported_by as "reportedBy", e.title as "eventTitle", e.game'),
      [userId],
    );
    const events = await q<{ id: number; status: string; place?: number; of?: number; points?: number }>(
      `select e.id, e.title, e.game, e.status, e.starts_at as "startsAt", s.name as "shopName"
       from registrations r join events e on e.id = r.event_id join shops s on s.id = e.shop_id
       where r.user_id = $1 and e.status <> 'cancelled' order by e.starts_at desc limit 10`,
      [userId],
    );
    for (const ev of events) {
      if (ev.status === 'open') continue;
      const table = await standings(ev.id);
      const index = table.findIndex((s) => s.userId === userId);
      if (index < 0) continue;
      ev.place = index + 1;
      ev.of = table.length;
      ev.points = table[index].points + POINTS.attend;
    }
    return { player, total, byGame, shops, recent, events };
  }],
];
