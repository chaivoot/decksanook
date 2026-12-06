import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameKey } from '../data/games';
import { api, ApiError } from './api';

export type EventStatus = 'open' | 'live' | 'done' | 'cancelled';
export type EventInfo = {
  id: number; shopId: string; shopName: string; shopProvince: string | null; title: string; game: GameKey; format: string;
  startsAt: string; fee: string; capacity: number | null; status: EventStatus; totalRounds: number; currentRound: number; players?: number;
};
export type MatchResult = 'p1' | 'p2' | 'draw';
export type Match = {
  id: number; eventId: number; round: number; tableNo: number; p1: number; p2: number | null; p1Name: string; p2Name: string | null;
  result: MatchResult | null; status: 'playing' | 'pending' | 'confirmed' | 'disputed'; reportedBy: number | null;
};
export type Standing = { userId: number; name: string; dropped: boolean; wins: number; losses: number; draws: number; points: number };
export type EventDetail = { event: EventInfo; canManage: boolean; me: { id: number; registered: boolean } | null; standings: Standing[]; matches: Match[] };
export type RankRowData = { userId: number; name: string; wins: number; losses: number; draws: number; events: number; points: number; shop: string | null };

export const EVENT_STATUS: Record<EventStatus, string> = { open: 'เปิดรับสมัคร', live: 'กำลังแข่ง', done: 'จบแล้ว', cancelled: 'ยกเลิก' };
export const MATCH_STATUS: Record<Match['status'], { label: string; tone: string }> = {
  playing: { label: 'กำลังเล่น', tone: 'muted' },
  pending: { label: 'รอยืนยัน', tone: 'warn' },
  confirmed: { label: 'ยืนยันแล้ว', tone: 'accent' },
  disputed: { label: 'รอ staff', tone: 'danger' },
};

export const record = (s: Pick<Standing, 'wins' | 'losses' | 'draws'>) => `${s.wins}-${s.losses}-${s.draws}`;
export const errorText = (err: unknown) => (err instanceof ApiError ? err.message : 'เกิดข้อผิดพลาด ลองใหม่อีกครั้ง');

/** Loads a resource and optionally refreshes it on an interval (live events change under the reader). */
export function useLoad<T>(path: string | null, refreshMs = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(Boolean(path));
  const current = useRef(path);
  current.current = path;

  const reload = useCallback(async () => {
    if (!path) return;
    try {
      const result = await api<T>(path);
      if (current.current !== path) return;
      setData(result);
      setError('');
    } catch (err) {
      if (current.current === path) setError(errorText(err));
    } finally {
      if (current.current === path) setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    setData(null);
    setLoading(Boolean(path));
    void reload();
    if (!refreshMs || !path) return;
    const timer = window.setInterval(() => { if (!document.hidden) void reload(); }, refreshMs);
    return () => window.clearInterval(timer);
  }, [path, refreshMs, reload]);

  return { data, error, loading, reload };
}

export type ShopLeader = {
  shopId: string; shopName: string; shopProvince: string | null; userId: number; name: string;
  points: number; wins: number; losses: number; draws: number; events: number; players: number;
};
export type Period = 'week' | 'month' | 'all';
export const PERIODS: [Period, string][] = [['week', 'สัปดาห์นี้'], ['month', 'เดือนนี้'], ['all', 'ตลอดกาล']];
