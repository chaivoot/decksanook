import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';
import { Icon } from '../components/Icon';
import { GAMES } from '../data/games';
import type { NewsItem } from '../data/shops';
import { api, formatDate } from '../lib/api';
import './News.css';

export function News() {
  const { newsId } = useParams();
  const [item, setItem] = useState<NewsItem | null | undefined>(undefined);

  useEffect(() => {
    api<NewsItem[]>('/news?limit=100')
      .then((all) => setItem(all.find((n) => String(n.id) === newsId) ?? null))
      .catch(() => setItem(null));
  }, [newsId]);

  return (
    <div className="screen news">
      <header className="news__header">
        <Link to="/" aria-label="กลับหน้าแรก" className="icon-btn icon-btn--ghost"><Icon name="chevronLeft" size={22} strokeWidth={2} /></Link>
      </header>
      {item === null && <p className="news__missing">ไม่พบข่าวนี้</p>}
      {item && (
        <article className="news__article">
          <div className="news__meta">
            <span>{item.category}</span>
            {item.game && <span style={{ color: GAMES[item.game].color }}>{GAMES[item.game].name}</span>}
            <span className="muted">{formatDate(item.publishedAt)}</span>
          </div>
          <h1 className="page-title news__title">{item.title}</h1>
          {item.imageUrl && <img className="news__image" src={item.imageUrl} alt="" />}
          <div className="news__body">{item.body}</div>
        </article>
      )}
      <BottomNav />
    </div>
  );
}
