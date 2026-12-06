import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { GameKey } from './games';
import raw from './shops.json';

/**
 * Trading-card-game shops in Thailand. The bundled list was compiled from each
 * publisher's official store lists; once the backend is set up it becomes the
 * starting data in the database and the site reads the live list from the API.
 */
export type Shop = {
  id: string;
  name: string;
  province: string | null;
  district: string | null;
  address: string;
  games: GameKey[];
  /** Year the listing was last confirmed (official list or an edit in the back office). */
  verified: number | null;
  /** Hosts organised in-store events. */
  hostsEvents: boolean;
  lat?: number | null;
  lng?: number | null;
  /** Opening hours, free text such as "13:00-23:00". */
  hours?: string | null;
  description?: string | null;
  phone?: string | null;
  lineId?: string | null;
  facebook?: string | null;
  imageUrl?: string | null;
  sources: string[];
};

export const BUNDLED_SHOPS = raw as Shop[];

export const SHOP_GAMES: GameKey[] = ['pkm', 'vg', 'mtg', 'op', 'ua', 'ygo', 'dg'];

type ShopState = { shops: Shop[]; /** true when the list came from the database */ live: boolean };

let cache: Promise<ShopState> | null = null;

/** Live list from the API, or the bundled list when the backend is not set up. */
export function loadShops(force = false): Promise<ShopState> {
  if (!cache || force) {
    cache = api<Shop[]>(force ? `/shops?t=${Date.now()}` : '/shops')
      .then((shops) => ({ shops, live: true }))
      .catch(() => ({ shops: BUNDLED_SHOPS, live: false }));
  }
  return cache;
}

export function useShops() {
  const [state, setState] = useState<ShopState & { loading: boolean }>({ shops: BUNDLED_SHOPS, live: false, loading: true });
  useEffect(() => {
    let alive = true;
    void loadShops().then((s) => alive && setState({ ...s, loading: false }));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

export function gameCounts(shops: Shop[]) {
  return SHOP_GAMES.map((game) => ({ game, count: shops.filter((s) => s.games.includes(game)).length })).filter((g) => g.count > 0);
}

/** Provinces with at least one shop, most shops first. */
export function provinceCounts(shops: Shop[]) {
  const counts = new Map<string, number>();
  for (const s of shops) if (s.province) counts.set(s.province, (counts.get(s.province) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'th'));
}

export function shopArea(shop: Pick<Shop, 'province' | 'district'>) {
  return [shop.province, shop.district].filter(Boolean).join(' · ') || 'ไม่ระบุจังหวัด';
}

export function mapsUrl(shop: Shop) {
  const query = shop.lat && shop.lng ? `${shop.lat},${shop.lng}` : `${shop.name} ${shop.address}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export type ShopEvent = {
  id: number;
  shopId: string;
  shopName: string;
  shopProvince: string | null;
  title: string;
  game: GameKey;
  format: string;
  startsAt: string;
  fee: string;
  capacity: number | null;
  status: 'open' | 'live' | 'done' | 'cancelled';
};

export type NewsItem = {
  id: number;
  title: string;
  category: string;
  game: GameKey | null;
  body: string;
  imageUrl: string | null;
  publishedAt: string;
};
