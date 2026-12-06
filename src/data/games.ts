/** Per-game colours are our own, not tied to any publisher's branding. */
export const GAMES = {
  pkm: { name: 'Pokémon', color: '#FFC845', bg: 'rgba(255,200,69,0.14)' },
  op: { name: 'One Piece', color: '#FF8B5C', bg: 'rgba(255,139,92,0.14)' },
  dg: { name: 'Digimon', color: '#4FB3FF', bg: 'rgba(79,179,255,0.14)' },
  ygo: { name: 'Yu-Gi-Oh!', color: '#3ED6B5', bg: 'rgba(62,214,181,0.14)' },
  ua: { name: 'Union Arena', color: '#B18CFF', bg: 'rgba(177,140,255,0.14)' },
  mtg: { name: 'Magic', color: '#E8E1D0', bg: 'rgba(232,225,208,0.12)' },
  vg: { name: 'Vanguard', color: '#FF8FC0', bg: 'rgba(255,143,192,0.14)' },
} as const;

export type GameKey = keyof typeof GAMES;
