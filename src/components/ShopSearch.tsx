import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { provinceCounts, shopArea, type Shop } from '../data/shops';
import { Icon } from './Icon';

type Props = {
  shops: Shop[];
  value: string;
  onChange: (value: string) => void;
  /** Picking a province suggestion; defaults to opening the shop list filtered by it. */
  onPickProvince?: (province: string) => void;
  /** Enter with nothing highlighted; defaults to opening the shop list with the query. */
  onSubmit?: (query: string) => void;
  placeholder?: string;
};

type Suggestion = { key: string; kind: 'province' | 'shop'; title: string; sub: string; shop?: Shop };

const MAX_SHOPS = 7;

/** Shop search box that suggests matching provinces and shops while typing. */
export function ShopSearch({ shops, value, onChange, onPickProvince, onSubmit, placeholder }: Props) {
  const navigate = useNavigate();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const provinces = useMemo(() => provinceCounts(shops), [shops]);
  const suggestions = useMemo<Suggestion[]>(() => {
    const q = value.trim().toLowerCase();
    if (!q) return [];
    const out: Suggestion[] = provinces
      .filter((p) => p.name.toLowerCase().includes(q))
      .slice(0, 2)
      .map((p) => ({ key: `p-${p.name}`, kind: 'province', title: p.name, sub: `${p.count} ร้าน` }));
    // Names that start with the query come before names that merely contain it.
    const starts: Shop[] = [];
    const contains: Shop[] = [];
    for (const s of shops) {
      const name = s.name.toLowerCase();
      if (name.startsWith(q)) starts.push(s);
      else if (name.includes(q) || (s.district ?? '').toLowerCase().includes(q)) contains.push(s);
      if (starts.length >= MAX_SHOPS) break;
    }
    for (const s of [...starts, ...contains].slice(0, MAX_SHOPS)) {
      out.push({ key: s.id, kind: 'shop', title: s.name, sub: shopArea(s), shop: s });
    }
    return out;
  }, [shops, provinces, value]);

  const show = open && suggestions.length > 0;

  const pick = (s: Suggestion) => {
    setOpen(false);
    setActive(-1);
    if (s.shop) return navigate(`/gyms/${encodeURIComponent(s.shop.id)}`);
    if (onPickProvince) onPickProvince(s.title);
    else navigate(`/gyms?province=${encodeURIComponent(s.title)}`);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!suggestions.length) return;
      e.preventDefault();
      setOpen(true);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => (i + step + suggestions.length + (i < 0 && step < 0 ? 1 : 0)) % suggestions.length);
    } else if (e.key === 'Enter') {
      if (show && active >= 0) {
        e.preventDefault();
        pick(suggestions[active]);
      } else {
        setOpen(false);
        if (onSubmit) onSubmit(value.trim());
        else if (value.trim()) navigate(`/gyms?q=${encodeURIComponent(value.trim())}`);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    }
  };

  return (
    <div className="shop-search">
      <label className="search">
        <Icon name="search" />
        <input
          type="search"
          role="combobox"
          aria-label="ค้นหาร้าน"
          aria-expanded={show}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={show && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          placeholder={placeholder ?? 'ชื่อร้าน เขต หรือจังหวัด'}
          value={value}
          onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
        />
      </label>
      {show && (
        <ul id={listId} role="listbox" aria-label="คำแนะนำ" className="shop-search__list">
          {suggestions.map((s, i) => (
            <li
              key={s.key}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className={`shop-search__item${i === active ? ' is-active' : ''}`}
              // mousedown fires before the input's blur closes the list.
              onMouseDown={(e) => { e.preventDefault(); pick(s); }}
              onMouseEnter={() => setActive(i)}
            >
              <Icon name={s.kind === 'province' ? 'pin' : 'search'} size={16} />
              <span className="shop-search__title">{s.title}</span>
              <span className="shop-search__sub">{s.kind === 'province' ? `จังหวัด · ${s.sub}` : s.sub}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
