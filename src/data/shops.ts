import type { GameKey } from './games';
import raw from './shops.json';

/**
 * Real trading-card-game shops in Thailand, compiled from each publisher's
 * official store lists (Pokémon TCG Thailand shop map and event search,
 * Wizards store locator, Thai Vanguard registered shops, Bandai official
 * store lists). Only fields a source states are present; nothing is estimated.
 */
export type Shop = {
  id: string;
  name: string;
  province: string | null;
  district: string | null;
  address: string;
  games: GameKey[];
  /** Year of the most recent official listing we found for this shop. */
  verified: number;
  /** Listed as a host of official in-store events. */
  hostsEvents: boolean;
  lat?: number;
  lng?: number;
  /** Opening hours as "HH:MM-HH:MM", when the official listing gives them. */
  hours?: string;
  sources: string[];
};

export const SHOPS = raw as Shop[];

export const SHOP_GAMES: GameKey[] = ['pkm', 'vg', 'mtg', 'op', 'ua', 'ygo'];

export const GAME_COUNTS = Object.fromEntries(
  SHOP_GAMES.map((g) => [g, SHOPS.filter((s) => s.games.includes(g)).length]),
) as Record<GameKey, number>;

/** Provinces with at least one shop, most shops first. */
export const PROVINCES: { name: string; count: number }[] = (() => {
  const counts = new Map<string, number>();
  for (const s of SHOPS) if (s.province) counts.set(s.province, (counts.get(s.province) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'th'));
})();

export function findShop(id: string | undefined) {
  return SHOPS.find((s) => s.id === id);
}

export function shopArea(shop: Shop) {
  return [shop.province, shop.district].filter(Boolean).join(' · ') || 'ไม่ระบุจังหวัด';
}

export function mapsUrl(shop: Shop) {
  const query = shop.lat && shop.lng ? `${shop.lat},${shop.lng}` : `${shop.name} ${shop.address}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
