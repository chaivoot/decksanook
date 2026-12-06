import { q } from './db.js';
import { type Ctx, GAME_KEYS, HttpError, requireUser, str } from './http.js';

type Handler = (c: Ctx, ...params: string[]) => Promise<unknown>;

/**
 * Deck visibility: 'public' anyone can read; 'request' followers ask and the owner approves;
 * 'private' only the owner.
 */
type Visibility = 'public' | 'request' | 'private';
type DeckRow = {
  id: number; userId: number; ownerName: string; name: string; game: string; list: string; note: string;
  visibility: Visibility; updatedAt: string;
};
/** What the viewer may do with a deck. */
export type Access = 'owner' | 'open' | 'approved' | 'pending' | 'rejected' | 'none';

const DECK_SQL = `select d.id, d.user_id as "userId", u.display_name as "ownerName", d.name, d.game, d.list, d.note,
  d.visibility, d.updated_at as "updatedAt" from decks d join users u on u.id = d.user_id`;

function deckFields(body: Record<string, unknown>) {
  const game = String(body.game ?? '');
  if (!GAME_KEYS.includes(game)) throw new HttpError(400, 'กรุณาเลือกเกม');
  const visibility = String(body.visibility ?? 'request');
  if (!['public', 'request', 'private'].includes(visibility)) throw new HttpError(400, 'กรุณาเลือกการมองเห็น');
  return {
    name: str(body.name, 'ชื่อเด็ค', { required: true, max: 120 }) as string,
    game,
    list: str(body.list, 'รายการการ์ด', { max: 8000 }) ?? '',
    note: str(body.note, 'โน้ต', { max: 2000 }) ?? '',
    visibility,
  };
}

async function ownDeck(c: Ctx, id: string) {
  const user = requireUser(c);
  const [deck] = await q<DeckRow>(`${DECK_SQL} where d.id = $1`, [Number(id) || 0]);
  if (!deck) throw new HttpError(404, 'ไม่พบเด็คนี้');
  if (deck.userId !== user.id) throw new HttpError(403, 'แก้ไขได้เฉพาะเด็คของตัวเอง');
  return deck;
}

async function follows(follower: number, followee: number) {
  return (await q('select 1 from follows where follower_id = $1 and followee_id = $2', [follower, followee])).length > 0;
}

export const socialRoutes: [string, RegExp, Handler][] = [
  // ---------- Following ----------
  ['POST', /^players\/(\d+)\/follow$/, async (c, id) => {
    const user = requireUser(c);
    const target = Number(id);
    if (target === user.id) throw new HttpError(400, 'ติดตามตัวเองไม่ได้');
    if (!(await q('select 1 from users where id = $1', [target])).length) throw new HttpError(404, 'ไม่พบผู้เล่นนี้');
    await q('insert into follows (follower_id, followee_id) values ($1, $2) on conflict do nothing', [user.id, target]);
    return { ok: true };
  }],
  ['DELETE', /^players\/(\d+)\/follow$/, async (c, id) => {
    const user = requireUser(c);
    await q('delete from follows where follower_id = $1 and followee_id = $2', [user.id, Number(id)]);
    return { ok: true };
  }],
  ['GET', /^players\/(\d+)\/social$/, async (c, id) => {
    // Follow state and the decks this viewer is allowed to know about.
    const owner = Number(id);
    const viewer = c.user?.id ?? 0;
    const [counts] = await q<{ followers: number; following: number }>(
      `select (select count(*)::int from follows where followee_id = $1) as followers,
              (select count(*)::int from follows where follower_id = $1) as following`,
      [owner],
    );
    const decks = await q<{ id: number; name: string; game: string; visibility: Visibility; updatedAt: string; request: string | null; access?: Access }>(
      `select d.id, d.name, d.game, d.visibility, d.updated_at as "updatedAt", r.status as request
       from decks d left join deck_requests r on r.deck_id = d.id and r.requester_id = $2
       where d.user_id = $1 and ($1 = $2 or d.visibility <> 'private')
       order by d.updated_at desc`,
      [owner, viewer],
    );
    for (const d of decks) {
      d.access = owner === viewer ? 'owner' : d.visibility === 'public' ? 'open' : ((d.request as Access | null) ?? 'none');
    }
    return { ...counts, isFollowing: viewer ? await follows(viewer, owner) : false, decks };
  }],
  ['GET', /^me\/following$/, async (c) => {
    const user = requireUser(c);
    return q(
      `select u.id, u.display_name as name,
         (select count(*)::int from decks d where d.user_id = u.id and d.visibility <> 'private') as decks
       from follows f join users u on u.id = f.followee_id where f.follower_id = $1 order by f.created_at desc limit 200`,
      [user.id],
    );
  }],

  // ---------- Decks ----------
  ['POST', /^decks$/, async (c) => {
    const user = requireUser(c);
    const f = deckFields(c.body);
    const [{ n }] = await q<{ n: number }>('select count(*)::int as n from decks where user_id = $1', [user.id]);
    if (n >= 50) throw new HttpError(400, 'เก็บเด็คได้สูงสุด 50 เด็ค');
    const [row] = await q<{ id: number }>(
      'insert into decks (user_id, name, game, list, note, visibility) values ($1,$2,$3,$4,$5,$6) returning id',
      [user.id, f.name, f.game, f.list, f.note, f.visibility],
    );
    return { id: row.id };
  }],
  ['GET', /^decks\/(\d+)$/, async (c, id) => {
    const [deck] = await q<DeckRow>(`${DECK_SQL} where d.id = $1`, [Number(id) || 0]);
    const viewer = c.user?.id ?? 0;
    // A private deck looks the same as a missing one to everyone but its owner.
    if (!deck || (deck.visibility === 'private' && deck.userId !== viewer)) throw new HttpError(404, 'ไม่พบเด็คนี้');
    let access: Access = 'none';
    if (deck.userId === viewer) access = 'owner';
    else if (deck.visibility === 'public') access = 'open';
    else if (viewer) {
      const [req] = await q<{ status: Access }>('select status from deck_requests where deck_id = $1 and requester_id = $2', [deck.id, viewer]);
      access = req?.status ?? 'none';
    }
    const canRead = access === 'owner' || access === 'open' || access === 'approved';
    return {
      deck: canRead ? deck : { ...deck, list: null, note: null },
      access,
      isFollowing: viewer && viewer !== deck.userId ? await follows(viewer, deck.userId) : false,
    };
  }],
  ['PATCH', /^decks\/(\d+)$/, async (c, id) => {
    const deck = await ownDeck(c, id);
    const f = deckFields(c.body);
    await q('update decks set name=$2, game=$3, list=$4, note=$5, visibility=$6, updated_at=now() where id=$1', [deck.id, f.name, f.game, f.list, f.note, f.visibility]);
    return { ok: true };
  }],
  ['DELETE', /^decks\/(\d+)$/, async (c, id) => {
    const deck = await ownDeck(c, id);
    await q('delete from decks where id = $1', [deck.id]);
    return { ok: true };
  }],

  // ---------- Asking to see a deck ----------
  ['POST', /^decks\/(\d+)\/request$/, async (c, id) => {
    const user = requireUser(c);
    const [deck] = await q<DeckRow>(`${DECK_SQL} where d.id = $1`, [Number(id) || 0]);
    if (!deck || deck.visibility === 'private') throw new HttpError(404, 'ไม่พบเด็คนี้');
    if (deck.userId === user.id) throw new HttpError(400, 'นี่คือเด็คของคุณเอง');
    if (deck.visibility === 'public') throw new HttpError(400, 'เด็คนี้เปิดให้ทุกคนดูอยู่แล้ว');
    if (!(await follows(user.id, deck.userId))) throw new HttpError(403, `ต้องติดตาม ${deck.ownerName} ก่อนจึงจะขอดูเด็คได้`);
    // A rejected request may be sent again; an approved one stays approved.
    await q(
      `insert into deck_requests (deck_id, requester_id) values ($1, $2)
       on conflict (deck_id, requester_id) do update set status = 'pending', created_at = now(), decided_at = null
       where deck_requests.status = 'rejected'`,
      [deck.id, user.id],
    );
    return { ok: true };
  }],
  ['DELETE', /^decks\/(\d+)\/request$/, async (c, id) => {
    const user = requireUser(c);
    await q(`delete from deck_requests where deck_id = $1 and requester_id = $2 and status = 'pending'`, [Number(id), user.id]);
    return { ok: true };
  }],
  ['GET', /^me\/deck-requests$/, async (c) => {
    // Requests other players sent for this user's decks, pending first.
    const user = requireUser(c);
    return q(
      `select r.deck_id as "deckId", d.name as "deckName", d.game, r.requester_id as "requesterId", u.display_name as "requesterName",
         r.status, r.created_at as "createdAt"
       from deck_requests r join decks d on d.id = r.deck_id join users u on u.id = r.requester_id
       where d.user_id = $1 order by (r.status = 'pending') desc, r.created_at desc limit 100`,
      [user.id],
    );
  }],
  ['POST', /^decks\/(\d+)\/requests\/(\d+)$/, async (c, id, requester) => {
    const deck = await ownDeck(c, id);
    const rows = await q(
      `update deck_requests set status = $3, decided_at = now() where deck_id = $1 and requester_id = $2 returning 1`,
      [deck.id, Number(requester), c.body.approve ? 'approved' : 'rejected'],
    );
    if (!rows.length) throw new HttpError(404, 'ไม่พบคำขอนี้');
    return { ok: true };
  }],
];
