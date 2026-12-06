import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Home } from './pages/Home';
import { Gyms } from './pages/Gyms';
import { Gym } from './pages/Gym';
import { Event } from './pages/Event';
import { Report } from './pages/Report';
import { Confirm } from './pages/Confirm';
import { Rankings } from './pages/Rankings';
import { Profile } from './pages/Profile';
import { ShopAdmin } from './pages/ShopAdmin';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/gyms" element={<Gyms />} />
        <Route path="/gyms/:gymId" element={<Gym />} />
        <Route path="/event" element={<Event />} />
        <Route path="/event/report" element={<Report />} />
        <Route path="/event/confirm" element={<Confirm />} />
        <Route path="/rankings" element={<Rankings />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/shop" element={<ShopAdmin />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
