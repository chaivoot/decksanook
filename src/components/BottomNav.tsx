import { NavLink } from 'react-router-dom';
import { Icon, type IconName } from './Icon';

const items: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'หน้าแรก', icon: 'home', end: true },
  { to: '/gyms', label: 'ร้าน', icon: 'pin' },
  { to: '/event', label: 'อีเวนต์', icon: 'calendar' },
  { to: '/rankings', label: 'อันดับ', icon: 'trophy' },
  { to: '/profile', label: 'ฉัน', icon: 'user' },
];

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="เมนูหลัก">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => `bottom-nav__item${isActive ? ' is-active' : ''}`}
        >
          <Icon name={item.icon} size={22} />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
