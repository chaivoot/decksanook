import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Home } from './pages/Home';
import { Gyms } from './pages/Gyms';
import { Gym } from './pages/Gym';
import { DeckEdit, DeckPage } from './pages/Deck';
import { Event } from './pages/Event';
import { Events } from './pages/Events';
import { MatchPage } from './pages/MatchPage';
import { RunEvent } from './pages/RunEvent';
import { Rankings } from './pages/Rankings';
import { Profile } from './pages/Profile';
import { Admin } from './pages/Admin';
import { Login } from './pages/Login';
import { News } from './pages/News';
import { Setup } from './pages/Setup';
import { AuthProvider } from './lib/auth';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <AuthProvider>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/gyms" element={<Gyms />} />
        <Route path="/gyms/:gymId" element={<Gym />} />
        <Route path="/event" element={<Events />} />
        <Route path="/event/:eventId" element={<Event />} />
        <Route path="/match/:matchId" element={<MatchPage />} />
        <Route path="/rankings" element={<Rankings />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/players/:playerId" element={<Profile />} />
        <Route path="/decks/new" element={<DeckEdit />} />
        <Route path="/decks/:deckId" element={<DeckPage />} />
        <Route path="/decks/:deckId/edit" element={<DeckEdit />} />
        <Route path="/shop" element={<Navigate to="/admin" replace />} />
        <Route path="/admin/events/:eventId" element={<RunEvent />} />
        <Route path="/news/:newsId" element={<News />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/admin/setup" element={<Setup />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
