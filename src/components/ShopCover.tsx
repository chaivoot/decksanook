import { GAMES } from '../data/games';
import type { Shop } from '../data/shops';

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** First letter or digit of the shop name, skipping symbols and Thai leading vowels. */
function monogram(name: string) {
  const match = name.match(/[0-9A-Za-zก-ฮ]/);
  return (match ? match[0] : name.charAt(0)).toUpperCase();
}

type Props = { shop: Pick<Shop, 'id' | 'name' | 'games' | 'imageUrl'>; className?: string; monogramSize?: number };

/**
 * A shop's picture: the uploaded photo when there is one, otherwise a cover
 * generated from the shop's name and the colours of the games it carries.
 */
export function ShopCover({ shop, className = '', monogramSize = 22 }: Props) {
  if (shop.imageUrl) {
    return <img className={`shop-cover ${className}`} src={shop.imageUrl} alt={`รูปร้าน ${shop.name}`} loading="lazy" />;
  }
  const h = hash(shop.id);
  const colors = shop.games.map((g) => GAMES[g].color);
  const c1 = colors[0] ?? '#C8F25A';
  const c2 = colors[1] ?? '#2B3345';
  const tilt = (h % 17) - 8;
  const shift = ((h >> 5) % 21) - 10;
  return (
    <div className={`shop-cover shop-cover--auto ${className}`} aria-hidden="true">
      <svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice">
        <rect width="200" height="120" fill="#1A1F29" />
        <g transform={`translate(${100 + shift} 62)`}>
          <rect x="-58" y="-34" width="44" height="62" rx="7" transform={`rotate(${-22 + tilt})`} fill="#232936" stroke={c2} strokeWidth="2" />
          <rect x="14" y="-30" width="44" height="62" rx="7" transform={`rotate(${18 + tilt})`} fill={c2} opacity="0.85" />
          <rect x="-22" y="-38" width="44" height="62" rx="7" transform={`rotate(${-3 + tilt / 2})`} fill={c1} />
        </g>
      </svg>
      <span className="shop-cover__mark" style={{ fontSize: monogramSize }}>{monogram(shop.name)}</span>
    </div>
  );
}
